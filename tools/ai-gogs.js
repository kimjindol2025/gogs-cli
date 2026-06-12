'use strict';
// AI 전용 Gogs 도구 — razor 내장.
//   사람용 gp/gogs와 정반대 설계:
//     ① 암묵 추론 금지   — repo 명시 필수(현재폴더 자동 안 함)
//     ② false-200 불가  — push 후 원격을 재조회해 실제 HEAD 변화로 committed 판정
//     ③ 구조화 반환     — "성공" 텍스트가 아니라 JSON(검증된 실제 상태)
//   "성공했다"고 말하지 않는다. 재조회한 원격 상태만 보고한다.

const { execSync } = require('node:child_process');
const fs = require('node:fs');

const TOKEN = (fs.readFileSync('/root/kim/.env', 'utf8').match(/^GOGS_TOKEN=(.+)$/m) || [])[1]?.trim();
const HOST = 'https://gogs.dclub.kr';

async function remoteHead(repo) {
  try {
    const r = await fetch(`${HOST}/api/v1/repos/kim/${repo}/commits/master?token=${TOKEN}`);
    if (!r.ok) return null;
    const d = await r.json();
    return d.sha || null;
  } catch { return null; }
}

async function push({ repo, msg, dir }) {
  if (!repo) return { ok: false, error: 'repo 명시 필수 (AI용: 현재폴더 자동 추론 안 함)' };
  dir = dir || process.cwd();
  const before = await remoteHead(repo);            // WRITE 전 상태
  try {
    execSync(
      `node /root/kim/freelang-v11/bootstrap.js run /root/kim/gogs-cli/gogs-cli.fl push . --repo ${repo} --msg ${JSON.stringify(msg || 'update')}`,
      { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${process.env.HOME}/.local/bin:${process.env.PATH}` } });
  } catch (e) {
    return { ok: false, error: 'push 실행 실패', detail: String(e.message).slice(0, 200) };
  }
  const after = await remoteHead(repo);             // READ → VERIFY
  const committed = !!(after && before !== after);
  return {
    ok: true, repo, dir,
    committed,                                       // false면 변경 없었음 — 거짓 "완료" 안 함
    before_sha: before ? before.slice(0, 8) : null,
    after_sha: after ? after.slice(0, 8) : null,
    note: committed ? '재조회로 실제 반영 확인(false-200 불가)' : '변경 없음 — 원격 HEAD 불변(no-op·안전·멱등)',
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
