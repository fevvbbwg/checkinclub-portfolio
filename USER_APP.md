# 사용자 앱 자세히 보기

[포트폴리오 첫 화면으로 돌아가기](README.md)

## 앱이 해결하려는 일

큰 목표만 적어 두면 오늘 무엇을 해야 할지 막막하고, 며칠 놓친 뒤에는 다시 시작하기도 어렵습니다. CheckInClub은 **목표를 실행할 일로 나누고 → 매일 체크인하고 → 기록을 돌아보며 → 크루와 함께 이어가는** 흐름을 한 앱에 모았습니다. 운영자가 필요한 신고와 활동 기록은 같은 서버에 저장해 관리자 화면에서도 확인할 수 있게 설계했습니다.

## 사용자가 한 바퀴 도는 과정

```mermaid
flowchart TD
    A[로그인] --> B[홈: 오늘 상태와 이동 메뉴]
    B --> C[목표 문장과 기간 입력]
    C --> D[목표 점검·생활 패턴 설문]
    D --> E[실행 코스 후보 생성·선택]
    E --> F[오늘의 할 일]
    F --> G[메모·사진·측정값으로 체크인]
    G --> H[목표 진행률과 기록]
    H --> I[체크인 피드]
    I --> J[크루 피드·반응·댓글]
    H --> K[주간 리포트·AI 코치]
    J --> L[문제 있는 게시물 신고]
    L --> M[관리자 처리함]
```

이 그림은 **설계된 전체 사용 경로**임. 이번 로컬 시연에서는 로그인, 목표 저장·조회, 코스 후보 생성·선택, 체크인 완료, 크루 표시와 상세 조회를 확인함. 피드·리포트까지 한 계정으로 연속 촬영한 것은 아님.

## 실제 화면을 따라 보기

### 1. 홈: 다음 행동을 찾는 곳

<img src="screenshots/app-home.png" width="300" alt="사용자 앱 홈" />

홈에는 닉네임, 연속 기록, 에너지, 평균 달성률과 차고 레벨이 보입니다. 아래 메뉴에서 목표 관리, 체크인 관리, 리포트, 재설계, 피드, 크루, AI 대화로 이동합니다. 화면의 숫자는 고정 문구가 아니라 서버의 `/home` 응답을 읽어 표시합니다. 촬영 계정에는 오늘 할 일이 없어 ‘쉬어 가요’ 안내가 나왔습니다.

### 2. 목표 입력: 하고 싶은 일을 기간이 있는 문장으로

<img src="screenshots/app-goal.png" width="300" alt="목표 입력 첫 단계" />

목표 이름과 시작·마감일을 정한 뒤 목표 점검, 생활 패턴 설문, 추가 질문을 거칩니다. 앱은 이 정보를 서버에 보내 실행 코스 후보를 요청합니다. 사진은 **저장 전 1단계** 화면입니다. 시연용으로 저장한 목표는 화면의 예시 문장과 다른 ‘매일 아침 30분 걷기’입니다.

### 3. 목표 관리와 상세: 저장된 결과를 다시 찾기

<table>
  <tr>
    <td align="center"><img src="screenshots/app-goals.png" width="270" alt="목표 관리 목록" /></td>
    <td align="center"><img src="screenshots/app-goal-detail.png" width="270" alt="목표별 진행 상세" /></td>
  </tr>
</table>

목표를 저장하면 진행 중 목록에 목표명, 분야, 남은 기간과 진행률이 나타남. 카드를 열면 트랙 형태의 진행 상황과 시작일·마감일·체크인 수를 볼 수 있음. 위의 첫 상세 사진은 코스를 선택하기 전 모습임. 이후 코스를 선택한 [목표 상세](screenshots/app-goal-progress.png)에는 행동 세 개와 체크인 1회가 표시됨.

### 4. 코스의 행동을 실제로 체크인

| 행동 상세 | 완료 결과 |
| :---: | :---: |
| <img src="screenshots/app-action-detail.png" width="280" alt="5분 스트레칭 행동 상세"> | <img src="screenshots/app-checkin-complete.png" width="280" alt="5분 스트레칭 체크인 완료"> |

AI가 제안한 코스에서 ‘5분의 스트레칭’을 선택함. 앱에서 인증 메모를 입력하고 출발 확인을 거친 뒤, 완료 화면에 1일 연속과 EXP가 표시됨. 서버에서도 이 행동의 체크인 기록을 확인함. 코스 후보를 고르는 순간은 실제 앱에서 확인했지만 캡처는 남기지 못함.

### 5. 크루: 개인 목표를 함께하는 활동으로 확장

<table>
  <tr>
    <td align="center"><img src="screenshots/app-crew.png" width="270" alt="내 크루 목록" /></td>
    <td align="center"><img src="screenshots/app-crew-detail.png" width="270" alt="크루 상세 대시보드" /></td>
  </tr>
</table>

로컬 서버에 시연용 ‘아침 걷기 크루’를 만든 뒤 앱의 **내 크루**에서 표시되는지 확인했습니다. 상세 화면에는 크루 소개, 멤버 수, 미션 수, 연속 기록과 대시보드·피드·멤버·분석·공지·내 코스 탭이 있습니다. 현재는 멤버 1명, 미션 0개인 모집 단계입니다. 크루 피드의 좋아요·반응·댓글 요청을 보내는 앱 코드가 있지만, 이 시연용 크루에는 아직 게시물이 없습니다.

### 6. AI 코치: 기록을 해석하는 기능의 입구

<img src="screenshots/app-coach.png" width="300" alt="AI 코치 메뉴" />

AI 브리핑, 분석, 재설계, 리포트, 대화, 컨디션, 주간 회고 등으로 들어가는 메뉴임. **이 사진은 메뉴가 열린 모습**이며, 각 분석 결과를 모두 확인했다는 뜻은 아님.

## 체크인 한 건이 운영 화면에 도착하는 방식

```mermaid
sequenceDiagram
    actor U as 사용자
    participant App as Expo 앱
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant Admin as 관리자 웹
    U->>App: 오늘의 할 일 선택·인증 내용 입력
    App->>API: 체크인 저장 요청
    API->>DB: 수행 기록 저장
    API-->>App: 결과와 진행 정보 응답
    API-->>Admin: 변경 알림(SSE)
    Admin->>API: 관련 목록·통계 다시 조회
    API-->>Admin: 최신 기록 응답
```

체크인은 **목표 ID가 아니라 오늘의 할 일 ID**를 기준으로 보냄. 인증 방식에 따라 메모, 사진 또는 측정값을 요구하며, 결과가 저장되면 홈·목표 진행·기록 화면에서 사용함. 관리자 웹은 SSE에 실린 변경 신호를 받은 다음 권한이 확인된 API를 재조회함. 이번 시연에서는 앱의 체크인 완료 화면과 서버 저장 기록을 확인함. 관리자 웹의 같은 시점 자동 갱신 장면은 이번 촬영에 포함하지 않았음.

## 앱 기능과 관리자 화면의 접점

| 앱에서 일어나는 일 | 서버에 남는 것 | 관리자가 확인하는 곳 |
| --- | --- | --- |
| 목표 생성·진행 | 목표와 실행 상태 | 목표·레이스, 운영 통계 |
| 할 일 체크인 | 수행 시간, 인증 내용, 상태 | 체크인 피드와 상세, 대시보드 |
| 크루 생성·참여 | 크루, 멤버, 활동 | 크루 목록과 상세 |
| 피드의 반응·댓글·신고 | 반응·댓글·신고 기록 | 체크인·신고 처리 화면 |
| 회원 요청 | 요청 사유와 처리 상태 | 통합 처리함, 회원 관리 |

위 표는 앱과 관리자 웹의 **기능 연결 구조**입니다. 각 항목의 실제 화면 갱신을 이번 촬영에서 모두 재검증했다는 의미는 아닙니다.

## 이번 시연에서 직접 확인한 범위

| 항목 | 결과 |
| --- | --- |
| Android 에뮬레이터에서 로그인 | 확인 |
| 홈과 목표 관리에 서버 데이터 표시 | 확인 |
| 새 목표 저장 후 목록·상세에 표시 | 확인 |
| 시연용 크루 생성 후 내 크루·상세에 표시 | 확인 |
| AI 실행 코스 후보 생성·선택 | 에뮬레이터에서 확인. 후보 선택 장면은 미촬영 |
| 선택한 행동의 체크인 | 앱 완료 화면과 서버 저장 기록 확인 |
| 데이터가 쌓인 피드·리포트 | 이번 촬영에서 미확인 |

화면 상단의 회색 톱니 버튼은 Expo 개발 환경의 도구입니다. 제품 화면의 일부로 소개하지 않습니다.

## 코드에서 더 살펴보기

| 화면과 흐름 | 공개 코드 |
| --- | --- |
| 홈 데이터 조회 | [홈 화면](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/app/main/MainScreen.tsx), [홈 서비스](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/HomeService.ts) |
| 목표 점검·생성·코스 후보 | [목표 생성 훅](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/hooks/goal/useCreateGoal.ts), [목표 API](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/goalService.ts) |
| 목표 목록과 진행 | [목표 관리 화면](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/app/goal/MyGoalsScreen.tsx) |
| 체크인 저장과 피드 | [체크인 API](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/checkinService.ts), [피드 화면](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/app/checkin/CheckInFeedScreen.tsx) |
| 크루와 반응·댓글 | [크루 화면 로직](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/hooks/crew/useMyCrew.tsx), [크루 API](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/CrewService.ts) |

코드는 기능의 구현 위치를 보여줍니다. 위 시연 결과 표는 실제 에뮬레이터에서 이번에 확인한 동작만 표시합니다.
