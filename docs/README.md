# Documentation

[![English](https://img.shields.io/badge/lang-English-blue)](#english) [![한국어](https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-red)](#한국어)

<a id="english"></a>
## English

- [Architecture](architecture.md): session data and terminal rendering.
- [HUD screenshot](../my-codex-hud.png): an actual terminal view of the HUD beneath Codex.
- [Onboarding](onboarding.md): prerequisites and development commands.
- [Implementation references](reference/INDEX.md): code entrypoints and invariants.
- [Installation internals](reference/installation.md): diagnostics, version guards, saved state, updates, and native helper recovery.
- [Installer and plugin](../plugins/codex-hud/README.md): user/project scopes, skill registration, and shell autostart.
- [Troubleshooting](runbooks/troubleshooting.md): macOS helper permissions, terminal activation, scrolling, and session diagnostics.
- [Release runbook](runbooks/release.md): versioning, validation, and packaging.
- [Contributing](../CONTRIBUTING.md): documentation and Git preparation.
- [GitHub installation verification](verification-github-install.md): public 0.5.2 downloads and 0.6.0 GitHub plugin/ZIP trials.
- [0.7.0 verification](verification-0.7.0.md): Linux update/PTY checks, the user's Mac confirmation, and README coverage-command checks.
- [0.8.0 verification](verification-0.8.0.md): worktree discovery, Node 22/24, installer preflight, PTY resize and CI configuration.
- [0.9.0 verification](verification-0.9.0.md): live model and effort changes, status lines, Linux PTYs and packages.
- Historical validation: [0.1.0](verification-0.1.0.md),
  [inline 0.2.0](verification.md), [installer](verification-plugin.md).

Historical validation reports describe the versions and environments tested at
the time. They are not rewritten to claim validation of a newer release.

<a id="korean"></a>
## 한국어

- [아키텍처](architecture.md): 세션 데이터와 터미널 렌더링.
- [HUD 스크린샷](../my-codex-hud.png): Codex 아래 HUD가 표시된 실제 터미널 화면.
- [온보딩](onboarding.md): 준비 사항과 개발 명령.
- [구현 참조](reference/INDEX.md): 코드 진입점과 유지해야 할 조건.
- [설치 내부 동작](reference/installation.md): 진단, 버전 차단, 설정 저장, 업데이트와 네이티브 helper 복구.
- [설치 도구와 플러그인](../plugins/codex-hud/README.md): 사용자·프로젝트 범위, 스킬 등록과 셸 자동 실행.
- [문제 해결](runbooks/troubleshooting.md): macOS helper 권한, 터미널 활성화, 스크롤과 세션 진단.
- [릴리스 런북](runbooks/release.md): 버전·검증·패키징.
- [기여 지침](../CONTRIBUTING.md): 문서와 Git 작업 준비.
- [GitHub 설치 검증](verification-github-install.md): 공개 0.5.2 다운로드와 0.6.0 GitHub 플러그인·ZIP 검증.
- [0.7.0 검증](verification-0.7.0.md): Linux 업데이트·PTY 검사, Mac 사용자 확인과 README 커버리지 명령 검사.
- [0.8.0 검증](verification-0.8.0.md): 작업 트리 탐색, Node 22/24, 설치 사전 검사, PTY 크기 변경과 CI 설정.
- [0.9.0 검증](verification-0.9.0.md): 대기 중 모델·effort 변경, 상태줄, Linux PTY와 배포 파일.
- 과거 검증 기록: [0.1.0](verification-0.1.0.md),
  [inline 0.2.0](verification.md), [설치 도구](verification-plugin.md).

과거 검증 문서는 당시 버전과 환경을 설명합니다. 새 릴리스를 검증한 것처럼
버전이나 결과를 일괄 변경하지 않습니다.
