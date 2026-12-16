# 로컬 통합 테스트 실행

관리자 웹, Spring 백엔드, 사용자 앱 에뮬레이터를 순서대로 켜려면 관리자 프로젝트 폴더에서 PowerShell을 열고 실행한다.

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\start-local-test.ps1
```

실행 순서는 PostgreSQL → MinIO(선택) → 백엔드 → 관리자 웹 → Android 에뮬레이터/Expo Metro → 사용자 앱이다. 백엔드 포트가 열리고 Metro가 준비된 다음 앱을 시작해 초기 데이터 요청이 서버보다 먼저 나가는 문제를 막는다. 이미 실행 중인 서비스는 다시 띄우지 않는다.

- 관리자 웹: `http://localhost:3001/login`
- 백엔드: `http://localhost:8082`
- Expo Metro: `http://localhost:8081`
- 앱 API 주소: Android 에뮬레이터에서 `http://10.0.2.2:8082`
- 로그: `%LOCALAPPDATA%\CheckInClub\logs`

PostgreSQL이 꺼져 있으면 서비스를 시작해야 하므로 PowerShell을 관리자 권한으로 실행한다. Docker 엔진을 사용할 수 없으면 백엔드와 앱은 실행되지만 MinIO가 필요한 이미지 업로드/저장은 준비되지 않을 수 있다. 에뮬레이터 없이 웹/백엔드만 켜려면 `-SkipEmulator`, MinIO 확인을 건너뛰려면 `-SkipMinio`를 붙인다.

Next.js 16.3.4에서 Turbopack 실행 중 발생했던 로컬 CSS worker 오류를 피하도록 관리자 개발 명령은 Webpack을 사용한다. 일반 `npm run dev`에도 같은 설정이 적용된다.
