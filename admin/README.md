<p align="center"><img src="docs/portfolio/readme-banner.svg" alt="CheckInClub 관리자 웹 소개 배너" width="100%" /></p>

<p align="center"><strong>활동을 확인하고, 문제를 처리하고, 서비스 상태를 살피는 운영 화면</strong></p>

<p align="center">
  <a href="https://github.com/fevvbbwg/checkinclub-portfolio">전체 프로젝트</a> ·
  <a href="https://github.com/fevvbbwg/checkinclub-app">사용자 앱</a> ·
  <a href="https://github.com/fevvbbwg/checkinclub-backend">백엔드</a> ·
  <strong>관리자 웹</strong>
</p>

# CheckInClub · 관리자 웹

**사용자 앱에서 일어난 일을 운영자가 확인하고 조치하는 관리자 웹**

CheckInClub은 목표를 세우고 체크인하며 크루와 함께 달리는 서비스입니다. 이 저장소는 그 활동을 운영하는 관리자 화면입니다. 신고와 회원 요청을 한곳에서 처리하고, 체크인·크루·통계를 원본 데이터와 연결해 보여줍니다.

## 먼저 보는 화면

| 운영 대시보드 | 신고·요청 통계 |
| :---: | :---: |
| <img src="docs/portfolio/admin-dashboard.jpg" alt="미처리 신고와 회원 요청이 보이는 운영 대시보드" width="550" /> | <img src="docs/portfolio/admin-report-stats.jpg" alt="기간별 신고 접수와 처리 추이를 보여주는 통계 화면" width="550" /> |
| 처리할 신고·회원 요청·앱 의견을 우선 확인 | 기간별 접수·처리 추이로 운영 상태 파악 |

운영자는 첫 화면에서 처리할 일을 보고 관련 화면으로 이동합니다. 통계에서는 기간을 바꿔 신고 접수와 처리 현황을 비교합니다. 화면의 수치는 촬영 당시 개발용 데이터입니다.

기간별 통계는 서버에 저장된 체크인·목표·신고·회원 요청 기록을 조회합니다. 신고 완료 시각과 과거 크루 멤버십은 저장되지 않아 평균 처리 시간과 크루별 참여율은 추측하지 않고 표시하지 않습니다.

## 사용자 앱과 이어지는 흐름

사용자가 목표를 정하고 체크인한 뒤 피드에서 반응하거나 신고하면, 운영자는 변경된 기록을 확인하고 필요한 조치를 남깁니다.

앱의 화면별 예시는 [사용자 앱 화면](https://github.com/fevvbbwg/checkinclub-app#먼저-보는-화면)에서 볼 수 있습니다. 아래는 변경이 관리자 웹까지 전달되는 기술 흐름입니다.

```mermaid
flowchart LR
    A[사용자 앱<br/>체크인·반응·신고] --> B[Spring Boot API]
    B --> C[(PostgreSQL)]
    B --> D[변경 알림 SSE]
    D --> E[관리자 웹]
    E -->|관련 API 재조회| B
    E -->|검토·조치| B
```

앱의 변경 요청이 저장되면 서버가 변경 유형과 ID를 SSE로 알립니다. 관리자 웹은 해당 API를 다시 조회해 목록과 대시보드를 갱신합니다. SSE 자체에 회원 정보나 전체 데이터를 실어 보내지 않고, 조회 권한과 화면 상태는 API에서 다시 확인합니다. 일부 화면은 새로고침이나 재조회가 필요할 수 있어 모든 화면의 즉시 갱신을 보장하는 구조로 소개하지 않습니다.

## 구현 범위

| 영역 | 화면에서 하는 일 |
| --- | --- |
| 운영 대시보드·통합 처리함 | 신고, 회원 요청, 앱 의견과 운영 지표 확인 |
| 회원·권한 | 회원 상태와 요청 조회, 관리자 계정·권한 관리 |
| 피드·체크인·크루 | 체크인 상세와 신고 확인, 크루 및 참여 활동 조회 |
| 목표·레이스 | 목표 진행과 관련 운영 데이터 확인 |
| 알림 운영 | 대상별 발송 화면과 자동 안내 규칙 관리 |
| 통계·시스템 | 기간별 통계, 관리자 조치 기록과 시스템 상태 확인 |

관리자 인증은 백엔드의 권한 검사를 거칩니다. 조회 오류와 연결 상태는 화면에 표시해 운영자가 빈 데이터와 서버 오류를 구분할 수 있게 했습니다.

## 코드 읽는 순서

| 확인할 질문 | 구현 위치 |
| --- | --- |
| 관리자는 첫 화면에서 무엇을 보는가? | [대시보드 화면](src/components/admin-dashboard-page.tsx) |
| 접수된 일을 어디에서 처리하는가? | [통합 처리함](src/components/admin-inbox-page.tsx) |
| 서버 변경 알림과 조회는 어디서 시작하는가? | [관리자 API 서비스](src/services/adminApi.ts) |

화면은 서버의 저장 결과를 조회해 보여줍니다. 모든 메뉴의 즉시 갱신이나 실제 휴대폰 푸시 수신을 이 README만으로 검증했다고 주장하지 않습니다.

**갱신이 끊겼을 때:** [관리자 API 서비스](src/services/adminApi.ts)는 SSE를 다시 연결하고, 화면이 다시 보일 때와 주기적 재조회 시점에도 최신 데이터를 요청합니다. 인증이 만료되면 로그인 화면으로 이동합니다. 실시간 알림 한 번에만 의존하지 않도록 만든 부분입니다.

## 기술과 실행

Next.js 16 · React 19 · TypeScript · Tailwind CSS · Spring Boot API 연동

```bash
npm ci
# .env.local에 NEXT_PUBLIC_API_BASE_URL=http://localhost:8082 설정
npm run dev
```

기본 개발 주소는 `http://localhost:3000`입니다. 다른 포트를 쓰려면 `npm run dev -- -p 3001`로 실행합니다. 로그인과 데이터 조회에는 백엔드와 PostgreSQL이 필요합니다. 관리자 계정은 저장소에 포함하지 않습니다.

## 더 자세한 자료

- [서버의 데이터 소유와 실시간 갱신 흐름](docs/portfolio/architecture.md)
- [관리자 기능 정리](docs/관리자페이지-기능정리.md)

이 저장소는 로컬 시연 기준으로 정리했습니다. 화면 예시는 실제 운영 성과 수치가 아니며, 설계 문서의 제안 항목은 구현 완료 기능과 구분해 읽어주세요.
