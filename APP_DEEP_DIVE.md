# CheckInClub 사용자 앱, 조금 더 깊게 보기

[포트폴리오 첫 화면](README.md) · [공개 앱 코드](https://github.com/fevvbbwg/checkinclub-source/tree/main/app) · [공개 서버 코드](https://github.com/fevvbbwg/checkinclub-source/tree/main/backend)

> 이 글은 앱 설계 자료와 현재 앱·서버 코드를 대조해 정리함. **설계된 흐름**, **코드에 구현된 기능**, **에뮬레이터에서 이번에 직접 확인한 화면**을 구분함. 화면과 수치는 로컬 시연용 계정 기준임.

## 이 앱이 해결하려는 순간

“운동하기” 같은 목표를 적어도 다음 날 무엇부터 해야 할지 막막함. 한 번 놓치면 원래 계획으로 돌아가기도 어려움. 그래서 앱의 중심을 **목표 입력**이 아니라 **오늘의 행동을 정하고, 실행 결과를 다음 계획에 반영하는 과정**에 둠.

```mermaid
flowchart LR
  A[목표를 구체화] --> B[생활 조건 수집]
  B --> C[실행 코스 선택]
  C --> D[오늘의 할 일]
  D --> E[체크인]
  E --> F[기록·리포트·크루]
  F --> G[AI 브리핑·재설계]
  G --> D
```

이 그림은 [목표→루틴 설계도](diagrams/goal-to-routine.svg)와 현재 기능 구조를 한 바퀴로 줄인 것임. 이번 시연에서는 코스 후보 생성·선택과 실제 체크인 완료까지 이어졌음.

### 화면을 이렇게 배치한 이유

홈은 긴 설명보다 **오늘 상태와 다음 행동**을 먼저 보여줌. 목표 관리·체크인·기록·피드·크루·AI 코치가 홈에서 가까운 이유도 사용자가 매일 같은 경로를 반복하기 때문임. 자동차·트랙·차고는 장식만을 위한 요소가 아니라 목표 진행, 연속 기록, 보상을 한 이야기로 묶는 표현임. [실제 홈 화면](screenshots/app-home.png)과 [목표 상세 화면](screenshots/app-goal-detail.png)에서 이 구조를 볼 수 있음.

기술적으로는 Expo Router가 화면 이동을 맡고, 목표·체크인·크루·코칭 서비스가 서버 요청을 나눠 처리함. 앱이 데이터를 전부 자체 계산해 보여주는 대신 서버의 진행 상태를 다시 읽는 구조라, 관리자 웹과 같은 기록을 기준으로 설명할 수 있음.

## 기능을 화면과 데이터로 연결하면

| 사용자가 보는 기능 | 사용 경험 | 앱·서버에서 처리하는 것 | 이번 캡처 |
| --- | --- | --- | --- |
| 홈 | 오늘 상태를 보고 다음 메뉴로 이동 | 홈 API의 연속 기록·에너지·달성률·차고 레벨 표시 | [홈](screenshots/app-home.png) 확인 |
| 목표 만들기 | 목표·기간 입력 → 검증 → 설문 → 코스 후보 | 목표 문장과 생활 맥락 저장, 후보 생성·선택/직접 만들기 경로 | [입력](screenshots/app-goal.png), [목록](screenshots/app-goals.png), [코스 선택 후 상세](screenshots/app-goal-progress.png) 확인 |
| 오늘의 체크인 | 행동에 맞는 인증을 채우고 기록 | 오늘의 할 일 ID, 메모·사진·측정값·인증 상태 저장 | [행동 상세](screenshots/app-action-detail.png), [완료 화면](screenshots/app-checkin-complete.png), 서버 기록 확인 |
| 기록 | 내가 한 일을 여러 관점에서 돌아봄 | 통계·맵·타임라인·필름·캘린더·기록 탭 | 코드 확인, 데이터 있는 화면 미촬영 |
| 크루 | 함께하는 사람의 활동을 보고 반응 | 멤버·피드, 좋아요·댓글·신고 API | [목록](screenshots/app-crew.png), [상세](screenshots/app-crew-detail.png) 확인. 피드 게시물 미촬영 |
| AI 코치 | 오늘의 브리핑, 분석, 재설계, 대화 | 규칙 계산, 필요한 맥락 선택, 모델 호출, 결과 검증 | [메뉴](screenshots/app-coach.png), [브리핑](screenshots/app-briefing.png) 확인 |
| 리포트 | 한 주 또는 완주 결과를 읽음 | 수행률·유형·강점·약점 분석 후 문장 작성 | 코드 확인, 리포트 결과 미촬영 |
| 프로필·차고 | 기록이 쌓인 결과를 확인 | 연속 일수·EXP·차고 레벨·메달 표시 | 프로필 UI 확인, 유의미한 누적 기록 미촬영 |

### 1. 목표를 적으면 곧바로 코스를 강제하지 않음

목표 생성은 세 단계로 나눔. 먼저 목표 문장과 기간을 점검하고, 생활 패턴 설문과 추가 질문으로 가능한 시간·취약한 시간·과거 시도·동기를 모음. 그다음 여러 실행 코스 후보를 제안함. **재추천과 직접 만들기** 경로를 둬 사용자가 자기 계획을 고르게 함.

이 흐름은 [목표 생성 훅](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/hooks/goal/useCreateGoal.ts), [코스 후보 API](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/ActionService.ts), [원본 설계 다이어그램](diagrams/goal-to-routine.svg)에 나타남. 에뮬레이터에서 후보 생성 화면을 보고 한 코스를 선택한 뒤, 목표 상세의 세 행동을 확인함. 후보 화면 캡처는 저장하지 못했음.

### 2. 체크인 입력은 행동의 성격에 맞게 달라짐

측정형 행동은 **숫자**가 필요하고, 인증 방법에 따라 **사진·메모**가 필수로 바뀜. 필수 입력이 빠지면 제출 버튼을 활성화하지 않음. 사진만 필요한 일과 숫자+사진이 필요한 일을 같은 양식으로 처리하지 않기 위한 설계임. 버튼을 누르면 바로 저장되는 대신 출발 확인 단계를 거침.

근거: [CheckInModal](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/components/ui/checkin/CheckInModal.tsx)의 `verificationMethod`별 필수값 검사와 [체크인 서비스](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/checkinService.ts). 이번 시연에서는 ‘5분의 스트레칭’에 메모를 넣어 체크인했고, 완료 화면과 서버의 체크인 기록을 확인함.

### 3. 기록은 숫자와 장면을 모두 남김

같은 체크인도 궁금한 질문이 다름. “얼마나 했나”는 **통계**, “언제 쉬었나”는 **맵·캘린더**, “그날 뭐라고 썼나”는 **타임라인·필름·기록**에서 봄. 필터는 기록 탭에서만 적용해 통계 수치가 조용히 바뀌지 않도록 화면 로직을 분리함.

체크인 카드에는 목표명, 행동명, 수행형/측정형, 메모·사진·측정값, 코치 코멘트와 거리 보상이 들어갈 수 있음. 근거: [체크인 기록 화면](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/components/ui/checkin/CheckInHistoryView.tsx), [체크인 카드](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/components/ui/checkin/CheckInPostItem.tsx).

### 4. 크루는 응원과 운영 책임을 함께 가짐

크루 피드에서 다른 사람의 체크인에 좋아요와 댓글을 남길 수 있음. 문제가 있는 게시물에는 **신고하기**를 두고, 신고 사유를 선택하거나 직접 적어 관리자에게 전달함. 즐겁게 함께하는 공간이 실제 서비스가 되려면 문제를 접수·처리하는 경로도 필요하다고 봄.

근거: [크루 피드](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/components/ui/crew/CrewFeedTab2.tsx), [신고 시트](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/components/ui/crew/ReportModal.tsx), [크루 API](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/CrewService.ts). 시연용 크루에는 피드 게시물이 없어 좋아요·신고 화면은 이번 촬영에 포함하지 않음.

### 5. 오래 쓰게 하는 보상은 활동에서 나옴

홈과 프로필에 **연속 일수·에너지·체크인 수·차고 레벨**을 보여주고, 목표를 끝까지 달리면 결과에 따라 메달을 받을 수 있게 구성함. 차고에서는 EXP에 따라 차량이 열리고, 일부 차체 색은 연속 기록 조건과 연결됨. 빈 숫자를 임의로 채우지 않고 실제 계정의 상태를 표시함.

근거: [프로필](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/components/ui/profile/ProfileView.tsx), [차고](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/app/profile/garage.tsx). 체크인 완료 화면에는 이번 활동의 1일 연속과 EXP가 보임. 장기간 누적 성과는 이번에 촬영하지 않았음.

## AI를 설계한 방식

### 코치 메뉴가 답하려는 질문

| 앱에서 고르는 기능 | 사용자의 질문 | 구현에서 하는 일 |
| --- | --- | --- |
| 오늘의 브리핑 | “오늘은 뭘 먼저 할까?” | 할 일·컨디션·일정을 보고 분량과 순서를 설명함 |
| AI 분석 | “나는 언제 잘하고, 어디서 막히나?” | 체크인 기록과 설문·캘린더 사용 여부를 근거와 함께 보여줌 |
| 코스 재설계 | “지금 계획이 나한테 안 맞는 것 같아” | 지난 수행과 생활 조건을 반영해 다음 코스 후보를 제안함 |
| 대화 | “쉬어도 될까? 이번 주는 어땠지?” | 질문에 맞는 근거를 골라 답하고 사용한 근거를 추적함 |
| 완주 전망 | “이 속도라면 목표일에 닿을까?” | 현재 속도와 필요한 속도를 규칙으로 계산하고 선택지를 제안함 |
| 만약 플랜 | “바빠서 못 할 때는?” | 막히는 상황과 그때 할 행동을 미리 정해 기억함 |
| 주간·완주 리포트 | “지난 기록에서 뭘 배울 수 있지?” | 수행률과 경향을 분석하고 강점·약점·다음 행동으로 정리함 |

이 표는 [코치 메뉴](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/app/coach/index.tsx)와 연결 화면의 기능을 정리한 것임. 이번 시연에서 결과 화면까지 직접 확인한 것은 **오늘의 브리핑**임.

### 목적에 맞는 근거만 고름

AI에 모든 사용자 데이터를 통째로 보내는 구조로 두지 않음. 서버의 `ContextPlanner`가 **대화·브리핑·재설계·리포트·완주 전망·체크인 피드백**별로 어떤 정보가 필요한지 정함. 예를 들어 브리핑은 오늘의 할 일과 컨디션·캘린더를 보고, 재설계는 앞으로의 코스를 바꾸는 일이므로 오늘의 컨디션보다 생활 리듬과 이전 실패 패턴을 우선함.

`ContextAssembler`는 후보 근거를 **관련도 × 신뢰도 × 최신성**으로 정렬하고 최대 5줄을 고름. 한 근거를 읽지 못해도 나머지로 계속 진행함. 이건 추천을 더 그럴듯하게 꾸미기 위한 장치가 아니라, 모델에 전달하는 근거를 제한하고 답변 출처를 설명하기 위한 서버 로직임.

근거: [ContextPlanner](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/ai/brain/ContextPlanner.java), [ContextAssembler](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/ai/brain/ContextAssembler.java).

### 수치 계산과 AI 문장을 분리함

오늘의 브리핑은 **할 일 분량·우선순위**를 규칙으로 계산하고 AI가 한마디를 작성함. 리포트도 **수행률·유형·강점/약점의 주제**를 서버에서 먼저 만들고, AI가 초안의 문장을 다듬음. 모델이 실패하거나 문장 검증에 실패하면 규칙 문장을 보여줌. 그래서 AI 응답이 없더라도 근거 없는 숫자가 새로 생기지 않도록 함.

기록이 충분하지 않을 때 사람을 섣불리 유형으로 분류하지 않도록 최소 데이터 조건도 둠. 예를 들어 리포트의 유형 판정에는 최소 5개의 할 일이 필요함. 근거: [BriefingService](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/ai/coach/briefing/BriefingService.java), [ReportAnalyzer](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/personal/report/service/ReportAnalyzer.java).

### 어떤 모델이 답했는지 환경에 따라 달라짐

서버의 외부 LLM 경로는 **Tigris AI+ 게이트웨이의 GPT**가 설정돼 있으면 우선 호출하고, 실패하거나 미설정이면 **Groq의 Llama 3.3 70B**로 넘어감. 두 외부 경로가 실패하면 **로컬 Ollama Llama 3**를 시도함. 모델명 기본값은 각각 `gpt-6-sol`, `llama-3.3-70b-versatile`, `llama3`임. 모든 기능이 항상 GPT로 실행됐다는 뜻은 아님.

근거: [CloudLlmClient](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/infra/ai/client/CloudLlmClient.java), [OllamaAIService](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/infra/ollama/OllamaAIService.java).

### 사용자가 AI를 이해하고 고칠 수 있게 함

브리핑과 분석 화면에는 판단 근거와 사용한 데이터가 보임. 말투를 고르고, 학습에 기록을 사용할지와 대화에서 배운 내용을 기억할지를 따로 설정할 수 있음. 학습 동의를 거두면 이전 호출 기록도 학습 후보에서 제외하도록 서버 로직을 둠. 기억한 내용은 별도 화면에서 확인하고 지우는 경로가 있음.

이 설정은 **모델 호출 자체를 끄는 버튼은 아님**. 대화와 브리핑을 만들 때 고른 근거 몇 줄은 외부 모델에 전달될 수 있다는 점을 앱에 안내함. 근거: [코칭 스타일·기록 설정 화면](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/app/coach/style.tsx), [동의 서비스](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/ai/eventlog/service/AiConsentService.java).

## 사용자 행동이 관리자 화면에 닿는 경로

```mermaid
sequenceDiagram
  actor U as 사용자
  participant App as Expo 앱
  participant API as Spring Boot API
  participant DB as PostgreSQL
  participant Admin as Next.js 관리자 웹
  U->>App: 체크인·댓글·신고
  App->>API: 인증된 요청
  API->>DB: 활동과 상태 저장
  API-->>Admin: 변경 알림(SSE)
  Admin->>API: 관련 목록·통계 재조회
  API-->>Admin: 권한 확인 후 최신 데이터
```

앱의 피드 신고는 서버에 남고 관리자가 처리함에서 확인함. SSE는 전체 데이터를 복제하는 통로가 아니라 **화면을 갱신할 시점을 알리는 신호**임. 관리자 화면은 그 신호를 받고 최신 데이터를 다시 읽음. 이 설계가 모든 메뉴·모든 버튼의 실시간 동작을 자동으로 보장한다는 뜻은 아님.

## 현재 공개 화면의 확인 범위

- **실제 캡처**: Android 에뮬레이터의 홈·목표 입력·목표 목록/상세·코스 선택 후 목표·행동 상세·체크인 완료·크루 목록/상세·AI 코치 메뉴·브리핑, 로컬 관리자 웹의 대시보드·통계.
- **코드로 확인한 기능**: 인증 방법별 체크인 입력, 기록의 여러 보기 방식, 크루 반응·댓글·신고, 리포트, 차고·메달, AI 근거 선택·동의·대체 문장.
- **이번 시연에서 미확인**: 데이터가 쌓인 리포트·피드 화면과 관리자 화면의 동시 갱신 장면은 촬영하지 못함. 실제 휴대폰 푸시 수신도 별도 설정이 필요함.

이 문서는 코드를 근거로 **제품이 어떻게 설계·구현됐는지** 설명함. 검증하지 않은 결과를 성공 화면처럼 만들거나 성능 수치를 새로 지어내지 않음.
