# gogs-cli CHECKPOINT — 2026-06-11

## 현재 상태
GitHub 스타일 Gogs CLI — FreeLang v11 구현체. Claude가 토큰 없이 Gogs 작업할 수 있도록 설계.

## 설치된 서버
| 서버 | 경로 | 상태 |
|------|------|------|
| 회사(WSL) | `/home/kim/repos/gogs-cli` | ✅ |
| 73서버 | `/home/kim/repos/gogs-cli-new` | ✅ |
| 253서버 | — | ❌ SSH 불가 (추후 설치) |
| 232서버 | — | ❌ SSH 불가 (추후 설치) |

## wrapper 위치
- 회사: `/home/kim/.local/bin/gogs`
- 73서버: `/home/kim/.local/bin/gogs`

## 로그인 현황
- 회사: `gogs.dclub.kr` (만료: 2026-07-11), `localhost:5501` (만료: 2026-07-11)
- 73서버: `gogs.dclub.kr` (만료: 2026-07-11)

## 완성된 모듈

### lib/auth.fl ✅
```
gogs auth login --host gogs.dclub.kr --token TOKEN [--expires 30]
gogs auth status
gogs auth switch <host>
gogs auth logout
```
- config: `~/.gogs-cli/config.json`
- 만료일 자동 관리 (기본 30일, 선택 가능)
- localhost/127./192. → http://, 나머지 → https:// 자동 구분

### lib/push.fl ✅
```
gogs push <파일/디렉토리> --repo <저장소명> --msg "커밋메시지"
gogs push . --repo myapp --msg "전체 푸시"
```
- 저장소 없으면 자동 생성
- bare repo 있으면 직접 접근, 없으면 git clone 후 push

### lib/repo.fl ✅
```
gogs repo list [--limit N]
gogs repo view <repo>
gogs repo create <name> [--desc "설명"] [--private] [--clone]
gogs repo fork <owner/repo>
gogs repo search <query>
gogs repo clone <repo> [--dir 경로]
```
- ⚠ delete 의도적 제외 (실수 방지)

### lib/issue.fl ✅
```
gogs issue list --repo <repo> [--state open/closed] [--limit N]
gogs issue create --repo <repo> --title "제목" [--body "내용"]
gogs issue close <number> --repo <repo>
gogs issue reopen <number> --repo <repo>
```

### lib/api.fl ✅
- `api-get`, `api-post`, `api-patch`, `api-delete`, `api-raw`
- 토큰 자동 주입 (auth 모듈에서)

## 미구현 (다음 작업)
- [ ] `release` 모듈 (list/create)
- [ ] `label` 모듈 (list/create)
- [ ] 253·232서버 설치
- [ ] `--json` 출력 파이프라인 정비
- [ ] 모바일 서버 설치

## 재개 방법
```bash
cd /home/kim/repos/gogs-cli
gogs auth status  # 로그인 확인
# 다음 작업: release 모듈 또는 253서버 설치
```

## Gogs 저장소
https://gogs.dclub.kr/kim/gogs-cli
