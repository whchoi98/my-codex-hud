# Codex HUD 0.9.0 Verification

2026-12-06 · Linux arm64 · Codex CLI 0.174.0

## English

In a disposable Codex profile with a loopback-only provider, we started a
persisted thread and changed its model to `gpt-5.1`, then its effort to `high`
with `thread/settings/update`. No additional turn was submitted between changes.
The actual rollout contained `(gpt-5, null)`, `(gpt-5.1, null)` and
`(gpt-5.1, high)` in successive `thread_settings_applied` records. `status --json`
reported the final pair. A new thread with no persisted rollout has no HUD data yet.

A separate automated test mounted the inline HUD between real PTYs and appended
model-only and effort-only records to the same fixture rollout. It checked the
painted model after each change without restarting or sending input to Codex.
Before the fix the first repaint timed out. Rendering tests also cover a long
model name at 40 columns, per-turn versus cumulative tokens and missing cache data.

| Local check | Result |
| --- | --- |
| Node 22.22.0 / 24.22.0 suites | 347 passed on each, no skips |
| `npm run check` | 43 JavaScript files |
| `npm run test:installer` on Python 3.9.25 | 112 passed; one Zsh test skipped because Zsh was unavailable |
| Source and linked `codex-hud --version` | Both `0.9.0` |
| Linked command's `doctor --json --bundle …` | `inline.available: true`, `inline.probe.status: ok`, bundle `same` |
| Distribution checks | Lengths and contents of both ZIP listings, SHA-256 of the TGZ, embedded version, changelog and packaged files compared with the checkout |

On 2026-12-06 two separate temporary profiles registered the local checkout and
the GitHub marketplace, respectively. The GitHub profile fetched public `main`
at `874ee8d2713b5ea707f86e3286ebcd5aeba72fd7`; `plugin list` showed 0.9.0
installed and enabled. Its cached TGZ matched that checkout byte for byte.
The downloaded installer then installed HUD 0.9.0 into a disposable project
with `--scope project --shell none`. The installed executable reported 0.9.0;
its doctor returned `inline.available: true`, probe `ok` and bundle `same`.

The [first hosted CI run](https://github.com/whchoi98/my-codex-hud/actions/runs/47659438283)
passed on Linux (Node 22 and 24) and macOS (Node 22). On macOS/Node 24 the timed-out
PTY child exited with `SIGHUP` during cleanup; the test required `SIGKILL`.
The adapter requests `SIGKILL` and node-pty also sends `SIGHUP` on close. The
test now accepts those two signals and still requires the child PID to be gone.
See the [release notes](https://github.com/whchoi98/my-codex-hud/releases/tag/v0.9.0) for CI on the tagged revision.

## 한국어

외부 모델을 호출하지 않는 로컬 전용 제공자와 임시 Codex 프로필을 사용했습니다.
기록이 있는 스레드에서 `thread/settings/update`로 모델을 `gpt-5.1`로 바꾸고,
새 턴을 시작하지 않은 채 effort를 `high`로 바꿨습니다. 실제 rollout의
`thread_settings_applied`에는 `(gpt-5, null)`, `(gpt-5.1, null)`,
`(gpt-5.1, high)`가 차례로 남았고, `status --json`에도 마지막 설정이
표시됐습니다. 아직 rollout이 없는 새 스레드는 HUD에 표시할 기록도 없습니다.

별도 자동 테스트에서는 실제 PTY에서 inline HUD를 실행한 뒤 같은 예시 rollout에
모델 변경과 effort 변경을 차례로 추가했습니다. 재시작하거나 Codex에 입력하지
않고도 화면에 새 값이 각각 표시되는지 검사했습니다. 수정 전에는 첫 변경에서
시간이 초과됐습니다. 렌더링 테스트는 40열 화면의 긴 모델명, 턴 토큰과 누적
토큰의 구분, 캐시 값이 없는 경우도 확인했습니다.

| 로컬 검사 | 결과 |
| --- | --- |
| Node 22.22.0 / 24.22.0 전체 테스트 | 각각 347개 통과, 건너뛴 항목 없음 |
| `npm run check` | JavaScript 43개 파일 |
| Python 3.9.25의 `npm run test:installer` | 112개 통과, Zsh 미설치로 1개 생략 |
| 소스와 연결된 `codex-hud --version` | 모두 `0.9.0` |
| 연결된 명령의 `doctor --json --bundle …` | `inline.available: true`, `inline.probe.status: ok`, 동봉 버전 `same` |
| 배포 파일 | 두 ZIP의 파일 목록·내용, TGZ의 SHA-256·버전·변경 이력 및 동봉 파일을 체크아웃과 비교 |

2026-12-06에 임시 프로필 두 개를 만들어 하나는 로컬 체크아웃에서, 다른 하나는
GitHub 마켓플레이스에서 플러그인을 등록했습니다. GitHub 프로필이 받은 공개 `main`은
`874ee8d2713b5ea707f86e3286ebcd5aeba72fd7`이었으며, `plugin list`에서 0.9.0의
설치·활성 상태를 확인했습니다. 캐시의 TGZ는 이 커밋의 동봉 파일과 바이트 단위로
일치했습니다. 내려받은 설치기에 `--scope project --shell none`을 지정해 임시
프로젝트에 설치한 실행 파일은 버전 0.9.0, `inline.available: true`, 프로브 `ok`,
동봉 버전 비교 `same`을 보고했습니다.

[첫 GitHub CI 실행](https://github.com/whchoi98/my-codex-hud/actions/runs/47659438283)에서
Linux의 Node 22·24와 macOS의 Node 22가 통과했습니다. macOS·Node 24에서는
시간 초과된 PTY 자식이 정리 중 `SIGHUP`으로 종료됐는데, 테스트가 `SIGKILL`만
허용해 실패했습니다. 어댑터는 `SIGKILL`을 요청하고 node-pty도 PTY를 닫을 때
`SIGHUP`을 보냅니다. 테스트에서 이 두 신호를 허용하되 자식 PID가 사라졌는지는
계속 검사합니다. 태그된 커밋의 CI 결과는 [릴리스 노트](https://github.com/whchoi98/my-codex-hud/releases/tag/v0.9.0)에서 확인할 수 있습니다.
