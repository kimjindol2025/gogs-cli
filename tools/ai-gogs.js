'use strict';
// AI 전용 Gogs 도구 — razor 내장.
//   사람용 gp/gogs와 정반대 설계:
//     ① 암묵 추론 금지   — repo 명시 필수(현재폴더 자동 안 함)
//     ② false-200 불가  — push 후 원격 HEAD를 재조회해 "내 로컬 HEAD가 원격에 있는가"로 판정
//     ③ 모름≠아님       — 재조회 실패는 synced:false 가 아니라 synced:'unknown'(3-상태)
//     ④ 구조화 반환     — "성공" 텍스트가 아니라 JSON(검증된 실제 상태)
//   "성공했다"고 말하지 않는다. 재조회한 원격 상태만 보고한다.
//
//   razor 정정(2026-06-12, 코드검수):
//     - 옛 판정 `committed = before !== after` 는 "원격이 변함"이지 "내가 변경함"이 아님.
//       멀티워커(회사WSL·73·모바일 동시 push)에서 타 세션 push가 before≠after 를 만들면
//       내 push가 no-op/실패여도 committed:true = 바로 false-200. → 제거.
//     - 새 판정 `synced = (after === localHead)`: 내가 방금 만든 로컬 커밋이 실제로 원격에 있는가.
//       타 워커가 다른 걸 올려도 내 HEAD와 일치하지 않으면 synced:false = 정직.
//     - `after === null`(읽기 실패)을 "불변"으로 단정하던 것 → 'unknown' 으로 분리.

const { execSync } = require('node:child_process');
const fs = require('node:fs');

const TOKEN = (fs.readFileSync('/root/kim/.env', 'utf8').match(/^GOGS_TOKEN=(.+)$/m) || [])[1]?.trim();
const HOST = 'https://gogs.dclub.kr';
const OWNER = 'kim';

function git(cmd, dir) {
  // stderr는 버린다 — JSON 출력을 오염시키면 안 됨(기계판독 도구).
  try { return execSync(`git ${cmd}`, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}

async function remoteHead(repo, branch) {
  try {
    // 토큰은 헤더로 (URL 쿼리스트링은 프록시·로그에 남음)
    const r = await fetch(`${HOST}/api/v1/repos/${OWNER}/${repo}/commits/${branch}`,
      { headers: { Authorization: `token ${TOKEN}` } });
    if (!r.ok) return null;
    const d = await r.json();
    return d.sha || null;
  } catch { return null; }
}

async function push({ repo, msg, dir }) {
  if (!repo) return { ok: false, error: 'repo 명시 필수 (AI용: 현재폴더 자동 추론 안 함)' };
  dir = dir || process.cwd();

  const branch = git('rev-parse --abbrev-ref HEAD', dir);
  if (!branch) return { ok: false, error: 'git 레포 아님 (현재 브랜치 확인 불가)', dir };

  const before = await remoteHead(repo, branch);    // WRITE 전 원격 상태
  try {
    execSync(
      `node /root/kim/freelang-v11/bootstrap.js run /root/kim/gogs-cli/gogs-cli.fl push . --repo ${repo} --msg ${JSON.stringify(msg || 'update')}`,
      { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${process.env.HOME}/.local/bin:${process.env.PATH}` } });
  } catch (e) {
    return { ok: false, error: 'push 실행 실패', detail: String(e.message).slice(0, 200) };
  }

  const localHead = git('rev-parse HEAD', dir);     // 내가 올리려는 로컬 커밋
  const after = await remoteHead(repo, branch);     // READ → VERIFY

  // synced = "내 로컬 HEAD가 원격에 실제로 있는가". 모르면 'unknown'(읽기 실패 ≠ 불변).
  let synced, note;
  if (after === null) {
    synced = 'unknown';
    note = '재조회 실패 — 원격 상태 미확인, 반영 여부 모름';
  } else if (after === localHead) {
    synced = true;
    note = before !== after
      ? '원격 전진 + 내 로컬 HEAD 일치 — 반영 확인(false-200 불가)'
      : '이미 반영됨 — 원격 불변(no-op·안전·멱등)';
  } else {
    synced = false;
    note = before !== after
      ? '원격이 변했으나 내 로컬 HEAD ≠ 원격 — 타 워커 선행 가능, 내 콘텐츠 미반영'
      : '원격 불변 + 내 로컬 HEAD ≠ 원격 — push 미반영(거부/실패/뒤처짐)';
  }

  return {
    ok: true, repo, dir, branch,
    synced,                                          // true | false | 'unknown' — 절대 false-200 안 함
    local_sha: localHead ? localHead.slice(0, 8) : null,
    before_sha: before ? before.slice(0, 8) : null,
    after_sha: after ? after.slice(0, 8) : null,
    note,
  };
}

(async () => {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === 'push') {
    const [repo, msg] = rest;
    console.log(JSON.stringify(await push({ repo, msg }), null, 2));
  } else {
    console.log(JSON.stringify({ ok: false, error: 'usage: ai-gogs.js push <repo> <msg>' }));
  }
})();
