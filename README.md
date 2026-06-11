# gogs-cli

> GitHub `gh` 스타일 **Gogs CLI** — FreeLang v11 구현체
> Claude/AI 에이전트가 토큰 한 번만 등록하면 Gogs를 명령줄에서 다룰 수 있도록 설계.

```
$ gogs repo list --limit 5
NAME            VISIBILITY  UPDATED  DESCRIPTION
----            ----------  -------  -----------
gogs-cli        public               GitHub 스타일 Gogs CLI
asset-identity  private              경험을 자산으로 승격시키는 AI 전용 정체성 엔진
...
```

---

## 특징

- **gh 스타일 UX** — `gogs <명사> <동사> [옵션]` (`repo list`, `issue create` …)
- **토큰 자동 주입** — 한 번 `auth login` 하면 이후 모든 호출에 토큰 자동 적용
- **다중 호스트** — `auth switch`로 여러 Gogs 호스트 전환, 호스트별 만료 관리
- **파일 직접 푸시** — Gogs 0.13의 `contents` API 부재를 git push로 우회 (`gogs push`)
- **의존성 최소** — FreeLang v11 + 시스템 `curl`만 필요

## 요구사항

| 항목 | 설명 |
|------|------|
| FreeLang v11 | `node freelang-v11/bootstrap.js run gogs-cli.fl` |
| `curl` | API 호출에 사용 (HTTP 레이어) |
| Gogs | 0.13.3 기준 (`gogs.dclub.kr`에서 검증) |

## 빠른 시작

```bash
# 1. 로그인 (토큰은 ~/.gogs-cli/config.json 에 저장, 기본 30일 만료)
gogs auth login --host gogs.dclub.kr --token <TOKEN> [--expires 30]

# 2. 상태 확인
gogs auth status

# 3. 저장소 목록
gogs repo list --limit 10

# 4. 파일 푸시 (저장소 없으면 자동 생성)
gogs push README.md --repo myapp --msg "docs: README 추가"
```

> `gogs`는 `node …/bootstrap.js run gogs-cli.fl` 를 호출하는 wrapper입니다
> (예: `~/.local/bin/gogs`).

## 커맨드 레퍼런스

구현 상태는 실제 실행으로 검증한 결과입니다.

| 커맨드 | 서브커맨드 | 상태 |
|--------|-----------|:----:|
| `auth`    | login / status / switch / logout            | ✅ |
| `repo`    | list / view / create / fork / search / clone | ✅ |
| `issue`   | list / create / close / reopen              | ✅ |
| `push`    | `<파일\|디렉토리> --repo <name> --msg "..."`  | ✅ |
| `api`     | 원시 API 호출 (`api <METHOD> <path>`)        | ✅ |
| `label`   | list / create / delete                      | ✅ `lib/label.fl` — color는 hex(`#` 자동 부착) |
| `release` | list                                        | ✅ list 동작 |
| `release` | create / delete                             | ⚠️ **Gogs 0.13.3 서버 한계** — release 쓰기 API 미지원(실측 404). 0.14+ 필요 |

공통 옵션: `--json` (JSON 출력) · `--limit N` (기본 30) · `--repo REPO` (대상 저장소)

### Gogs API 한계 (설계 시 전수조사)

Gogs 0.13.3은 다음 API가 **없어** CLI로도 제공하지 않습니다: `pull request`, `contents read/write`(→ git push로 우회), `org`, `topics`, `stargazers`. 자세한 내용은 [`gogs-cli-design`](https://gogs.dclub.kr/kim/gogs-cli-design) 리포 참조.

## 설정 파일

```
~/.gogs-cli/config.json
```
- 호스트별 토큰 · 로그인일 · 만료일 저장
- `localhost` / `127.` / `192.` → `http://`, 그 외 → `https://` 자동 판별

## 아키텍처

```
gogs-cli.fl          # 진입점: 커맨드 라우팅 + 플래그 파서(pf-loop)
└── lib/
    ├── auth.fl      # login/status/switch/logout, 만료 관리
    ├── api.fl       # HTTP 공통 레이어 (get/post/delete/patch/raw, 토큰 자동 주입)
    ├── repo.fl      # 저장소 list/view/create/fork/search/clone
    ├── issue.fl     # 이슈 list/create/close/reopen
    └── push.fl      # 파일/디렉토리 직접 푸시 (저장소 자동 생성)
```

## 라이선스

내부 도구 (kim/dclub).
