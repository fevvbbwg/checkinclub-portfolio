# CheckInClub

### 목표를 오늘의 행동으로 바꾸는 AI 코칭 서비스

목표를 세우는 순간보다 어려운 건 **오늘 뭘 해야 할지 정하고, 며칠 놓친 뒤 다시 시작하는 일**임. CheckInClub은 목표를 실행할 행동으로 나누고, 체크인과 크루 활동으로 계속 이어가도록 만든 앱임. 관리자는 같은 서버의 활동 기록과 신고를 보며 서비스를 운영함.

### 팀 프로젝트에서 내가 맡은 일

- **관리자 웹과 API 연동** — 회원·크루·체크인 운영 화면의 조회와 조치 흐름을 정리하고, 백엔드의 관리자 통계·크루 피드 API를 개선함. [관리자 코드](https://github.com/fevvbbwg/checkinclub-source/tree/main/admin) · [백엔드 코드](https://github.com/fevvbbwg/checkinclub-source/tree/main/backend)
- **사용자 앱의 실행 흐름 개선** — AI 코스 생성 요청이 시간 제한으로 끊기고, 행동 상세에서 오늘의 체크인 할 일 ID가 비어 있던 문제를 수정함. [앱 요청 코드](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/ActionService.ts) · [할 일 생성 코드](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/personal/action/service/ActionService.java)
- **실제 동작 확인** — Android 에뮬레이터에서 코스 선택 후 체크인 완료까지 확인하고, 앱 타입 검사와 백엔드 테스트를 통과함. [체크인 완료 화면](screenshots/app-checkin-complete.png)

> **사용자 앱** Expo · React Native · TypeScript<br>
> **백엔드** Java 21 · Spring Boot · PostgreSQL<br>
> **관리자 웹** Next.js · SSE<br>
> **AI** GPT 모델(Tigris AI+ 게이트웨이) → Llama 3.3 70B(Groq) → Llama 3(Ollama) 대체 경로

[사용자 앱 코드](https://github.com/fevvbbwg/checkinclub-source/tree/main/app) · [백엔드 코드](https://github.com/fevvbbwg/checkinclub-source/tree/main/backend) · [관리자 웹 코드](https://github.com/fevvbbwg/checkinclub-source/tree/main/admin) · [앱 기능·설계 깊게 보기](APP_DEEP_DIVE.md)

---

## 한 장으로 보는 서비스

| 사용자 앱 | 관리자 웹 |
| :---: | :---: |
| <img src="screenshots/app-home.png" width="290" alt="CheckInClub 사용자 앱 홈 화면"> | <img src="screenshots/admin-dashboard.jpg" width="600" alt="CheckInClub 관리자 운영 대시보드"> |
| 목표를 만들고, 실행하고, 함께 이어감 | 활동과 신고를 살피고 필요한 조치를 함 |

**핵심 흐름**　목표 입력 → 생활 패턴 파악 → 실행 코스 선택 → 오늘의 체크인 → 기록·크루·AI 회고

앱과 관리자 웹은 동일한 Spring Boot API와 PostgreSQL 데이터를 사용함. 서버가 변경 알림을 보내면 관리자 웹이 관련 조회 API를 다시 호출해 최신 상태를 표시하는 구조임. 아래 캡처는 실제 Android 에뮬레이터와 로컬 관리자 웹에서 촬영했으며, 데이터는 개발 환경의 시연용 계정 기준임.

---

## 01. 사용자 앱을 화면으로 따라가기

### 홈 — 오늘 할 일을 찾는 출발점

<img src="screenshots/app-home.png" width="300" alt="홈: 인사, 활동 지표, 목표와 체크인 메뉴">

홈에서 연속 기록·에너지·달성률을 보고 목표 관리, 체크인, 피드, 크루, AI 코치로 이동함. 오늘 할 일이 없을 때도 빈 화면으로 두지 않고 휴식 안내를 보여줌. 홈 숫자는 고정 문구가 아니라 서버 응답을 읽어 표시함.

### 목표 — 막연한 결심을 실행 가능한 조건으로

| 1. 목표 입력 | 2. 저장된 목표 | 3. 진행 상황 |
| :---: | :---: | :---: |
| <img src="screenshots/app-goal.png" width="260" alt="목표 이름과 기간을 입력하는 화면"> | <img src="screenshots/app-goals.png" width="260" alt="진행 중인 목표 목록"> | <img src="screenshots/app-goal-detail.png" width="260" alt="목표 상세 진행 화면"> |
| 목표 문장·시작일·마감일을 정함 | 서버에 저장한 목표를 다시 찾음 | 기간·체크인 수·트랙 진행률을 봄 |

목표는 이름만 저장하고 끝나지 않음. 설계 흐름은 **목표 점검 → 생활·가능 시간·취약 시간 등의 설문 → AI 추가 질문 → 실행 코스 후보 → 사용자 선택**으로 이어짐. AI가 제안한 코스가 마음에 들지 않으면 다시 추천받거나 직접 행동을 만들 수 있게 설계함. Android 에뮬레이터에서 ‘매일 아침 30분 걷기’ 목표의 코스 후보를 생성하고, 한 코스를 선택해 세 가지 행동이 목표 상세에 나타나는 것까지 확인함.

| 선택한 코스의 목표 진행 | 행동 상세 | 체크인 완료 |
| :---: | :---: | :---: |
| <img src="screenshots/app-goal-progress.png" width="260" alt="선택한 코스와 체크인 1회가 표시된 목표 상세"> | <img src="screenshots/app-action-detail.png" width="260" alt="스트레칭 행동의 인증 방법과 최근 기록"> | <img src="screenshots/app-checkin-complete.png" width="260" alt="실제 체크인 뒤 표시된 완료 화면"> |
| 코스 선택 뒤 행동 3개가 생성됨 | 오늘의 할 일과 인증 방식을 확인함 | 5분 스트레칭 체크인 뒤 1일 연속·EXP가 표시됨 |

체크인은 시연용 계정의 로컬 서버에 저장된 실제 기록임. 코스 후보 화면 자체는 이번에 저장하지 못했으므로 위 사진은 **선택 후 결과**를 보여줌.

<details>
<summary><strong>목표가 루틴이 되는 설계도 보기</strong></summary>

![목표 입력부터 코스 선택과 오늘의 체크인까지 이어지는 앱 설계도](diagrams/goal-to-routine.svg)

설계도는 앱 프로젝트의 목표 생성 설계 자료를 포트폴리오에 옮긴 것임. 이번 시연에서는 코스 생성·선택·체크인까지 확인했고, 리포트 등 이후 모든 경로를 확인한 것은 아님.

</details>

### 크루 — 혼자 하는 목표를 함께 이어가기

| 내 크루 | 크루 상세 |
| :---: | :---: |
| <img src="screenshots/app-crew.png" width="280" alt="아침 걷기 크루가 보이는 목록"> | <img src="screenshots/app-crew-detail.png" width="280" alt="아침 걷기 크루 상세와 탭"> |

시연용 **‘아침 걷기 크루’**를 서버에 만든 뒤 앱의 목록과 상세에 표시되는 것을 확인함. 상세에서는 멤버·피드·공지·분석·내 코스로 이동함. 크루 활동을 목표 수행과 분리된 장식이 아니라, 계속할 이유를 만드는 공간으로 둠. 현재 캡처의 크루는 멤버 1명의 초기 상태임.

### AI 코치 — 기록을 다음 행동의 근거로

| AI 코치 메뉴 | 오늘의 브리핑 |
| :---: | :---: |
| <img src="screenshots/app-coach.png" width="280" alt="브리핑, 분석, 재설계, 대화가 있는 AI 코치 메뉴"> | <img src="screenshots/app-briefing.png" width="280" alt="설문 근거를 보여주는 오늘의 브리핑 화면"> |

코치 메뉴에는 브리핑·분석·재설계·대화가 있음. 브리핑 화면은 단순한 격려 문구 대신 **“왜 이렇게 판단했나요”**에서 설문 등 판단에 쓴 근거를 보여줌. 사진 속 브리핑은 실제로 앱에서 조회한 화면이지만, 오늘의 할 일이 아직 없는 시연 계정이어서 `0개`로 표시됨.

### 화면을 넘어, 기능을 연결한 방법

| 기능 | 사용자에게 중요한 이유 | 구현에서 눈여겨볼 점 |
| --- | --- | --- |
| 행동별 체크인 | 모든 목표에 같은 인증을 요구하지 않음 | 수행형·측정형과 인증 방식에 따라 사진·메모·숫자 필수값을 다르게 검사함 |
| 기록 다시 보기 | 쌓인 기록을 숫자뿐 아니라 장면으로 기억함 | 통계·맵·타임라인·필름·캘린더·기록 탭을 제공함 |
| 크루 피드 | 함께할 이유를 만들면서 문제가 생기면 처리함 | 좋아요·댓글과 함께 게시물 신고 → 관리자 처리 경로를 둠 |
| AI 브리핑·리포트 | 왜 이런 제안을 받았는지 이해함 | 수치는 서버 규칙으로 계산하고, AI 문장과 판단 근거를 분리해 표시함 |
| 프로필·차고 | 반복한 행동의 변화를 눈으로 확인함 | 연속 일수·EXP·차고 레벨·메달을 실제 활동 기록에 연결함 |

시연 계정의 체크인 1건과 완료 화면은 확인함. 데이터가 쌓인 피드·리포트 결과는 이번에 촬영하지 않았음. 기능의 구현 경로와 확인 범위는 **[사용자 앱 기능·설계 깊게 보기](APP_DEEP_DIVE.md)**에 화면·데이터·코드별로 적어 둠.

---

## 02. AI를 어디에, 어떻게 썼나

### 목표 설계: 사용자의 말을 행동 후보로

앱 설계도에는 목표를 구체화하는 세 구간이 있음.

1. **목표 점검** — 입력한 목표가 측정 가능한지 확인하고, 지표·단위·기간을 더 구체적으로 제안함.
2. **맥락 수집** — 기본 설문과 AI 추가 질문으로 가능한 시간, 자주 실패하는 상황, 동기를 모음.
3. **코스 제안** — 모은 조건으로 여러 행동 코스를 제안하고, 사용자가 선택·재추천·직접 만들기 중 결정함.

이 흐름은 [앱 목표 생성 화면·훅](https://github.com/fevvbbwg/checkinclub-source/tree/main/app/src/hooks/goal)과 [서버 목표 서비스](https://github.com/fevvbbwg/checkinclub-source/tree/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/personal/goal/service)에 연결됨. **AI가 사용자를 대신해 목표를 확정하지 않고 선택지를 제공**하도록 설계함.

### 코칭: 계산과 문장을 나눔

오늘의 브리핑에서 **할 일 분량과 우선순위는 서버 규칙으로 계산**함. AI는 계산 결과와 허용된 사용자 맥락을 참고해 설명 문장을 작성함. 문장이 검증을 통과하지 못하거나 모델 호출에 실패하면 규칙 기반 문장으로 대체함. 같은 판단 결과에는 저장된 브리핑을 재사용하고, 판단이 달라질 때 새 문장을 생성함. 이 방식은 [BriefingService](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/ai/coach/briefing/BriefingService.java)에서 확인할 수 있음.

화면의 **근거 보기**, 서버의 **모델 호출 기록·프롬프트 버전**은 왜 그 제안이 나왔는지 추적하기 위한 설계임. AI 문장이 맞지 않으면 사용자가 의견을 남기는 화면도 앱에 둠.

서버는 대화·브리핑·재설계·리포트처럼 **요청 목적에 따라 참고할 기록을 다르게 고름**. 후보 근거를 관련도·신뢰도·최신성으로 정렬해 최대 5줄만 모델에 넘김. 사용자 데이터를 전부 한 번에 붙이는 방식 대신, 필요한 근거를 고르고 화면에서 설명할 수 있게 만든 구조임. [선택 로직과 코칭 기능 상세](APP_DEEP_DIVE.md#ai를-설계한-방식)

[ContextAssembler 실제 코드](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/ai/brain/ContextAssembler.java)에서는 후보 근거에 점수를 매기고, 높은 순서로 제한함.

```java
double score = relevance * line.confidence() * recency(line.observedOn(), today);
if (score >= MIN_SCORE) scored.add(new Scored(line, score));

List<EvidenceLine> picked = scored.stream()
        .sorted(Comparator.comparingDouble(Scored::score).reversed()
                .thenComparing(s -> s.line().layer()))
        .limit(MAX_LINES)
        .map(Scored::line)
        .sorted(Comparator.comparing(EvidenceLine::layer))
        .toList();
```

### 사용 모델과 대체 경로

| 순서 | 코드에 설정된 모델 | 역할 |
| --- | --- | --- |
| 우선 | Tigris AI+ 게이트웨이의 GPT (`gpt-6-sol` 기본값) | 키가 설정돼 있을 때 외부 모델 호출 |
| 대체 1 | Groq의 `llama-3.3-70b-versatile` | 우선 경로 미설정 또는 실패 시 호출 |
| 대체 2 | 로컬 Ollama의 `llama3` | 외부 호출이 모두 실패한 경우 사용 |

모델 선택 순서는 [CloudLlmClient](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/infra/ai/client/CloudLlmClient.java)와 [OllamaAIService](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/infra/ollama/OllamaAIService.java)에 근거함. **실제로 호출되는 모델은 실행 환경의 키와 서버 상태에 따라 달라짐.** 설정 파일에 Gemini 항목도 있지만 현재 주 호출 경로라고 소개하지 않음.

---

## 03. 기술이 사용자 경험으로 이어지는 방식

```mermaid
flowchart LR
  U[Expo 사용자 앱] -->|로그인·목표·체크인·크루| API[Spring Boot API]
  API --> DB[(PostgreSQL)]
  API --> AI[AI 호출 경로]
  A[Next.js 관리자 웹] -->|권한 확인 후 조회·조치| API
  API -. 변경 알림 SSE .-> A
  A -->|알림 후 최신 데이터 재조회| API
```

| 영역 | 쓴 기술 | 이 프로젝트에서 하는 일 |
| --- | --- | --- |
| 사용자 앱 | Expo, React Native, Expo Router, TypeScript | 화면 이동과 모바일 인터랙션, API 응답 타입 관리 |
| 통신 | Axios, REST API | 목표·체크인·크루·코칭 데이터를 서버와 주고받음 |
| 서버 | Java 21, Spring Boot, Spring Security, JPA | 로그인/JWT, 업무 규칙, 관리자 권한 검사, AI 호출 |
| 데이터 | PostgreSQL | 사용자 활동과 관리자 조치의 공통 원본 저장 |
| 관리자 웹 | Next.js, React | 활동·신고·요청·통계 조회와 운영 조치 |
| 갱신 | Server-Sent Events(SSE) | 변경 신호를 받은 관리 화면이 최신 데이터를 재조회 |

SSE로 화면에 전체 데이터를 밀어 넣는 구조가 아님. 서버가 **무엇이 바뀌었는지 알리고**, 관리자 웹이 **권한이 확인된 API에서 최신 데이터를 다시 읽음**. 사용자 앱과 운영 화면의 관계를 분명하게 유지하기 위한 선택임.

### 실제 코드로 본 연결 지점

AI 코스 생성은 외부 모델 응답에 시간이 걸릴 수 있어, [앱의 코스 후보 요청](https://github.com/fevvbbwg/checkinclub-source/blob/main/app/src/services/ActionService.ts)에만 120초 제한을 적용함. 공통 API 요청 제한을 늘리지 않아 일반 화면의 오류 감지는 그대로 유지함.

```ts
const response = await apiClient.post(
    `/actions/${goalId}/actions/generate-candidates`,
    null,
    { params: userContext ? { userContext } : undefined, timeout: 120000 }
);
```

[서버의 행동 상세 조회](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/main/java/com/checkinclub/checkinclub_back/domain/personal/action/service/ActionService.java)는 오늘 할 일을 먼저 준비한 뒤 `todayTaskId`를 돌려줌. 앱은 그 ID로 체크인을 제출함.

```java
dailyCheckinTaskService.createTodayTasksForUser(userId);
LocalDate todayKst = LocalDate.now(ZoneId.of("Asia/Seoul"));
Long todayTaskId = dailyCheckinTaskRepository
        .findAllByActionIdAndUserIdAndTaskDate(actionId, userId, todayKst)
        .stream()
        .filter(t -> !t.isCompleted())
        .map(t -> t.getId())
        .findFirst()
        .orElse(null);
```

위 코드는 흐름을 보여주는 발췌임. 전체 구현과 [오늘 할 일 ID 반환 테스트](https://github.com/fevvbbwg/checkinclub-source/blob/main/backend/src/test/java/com/checkinclub/checkinclub_back/domain/personal/action/service/ActionDetailTaskTest.java)는 공개 코드에서 볼 수 있음.

---

## 04. 사용자 활동을 운영하는 화면

| 운영 대시보드 | 기간별 신고·처리 통계 |
| :---: | :---: |
| <img src="screenshots/admin-dashboard.jpg" width="620" alt="미처리 업무와 지표가 보이는 관리자 대시보드"> | <img src="screenshots/admin-report-stats.jpg" width="620" alt="기간별 신고 접수와 처리 상태 통계"> |

대시보드는 미처리 신고, 회원 요청, 앱 의견을 우선 보여줌. 통계는 접수와 처리 추이를 기간별로 읽게 함. 사용자가 앱에서 체크인·피드·신고를 남기면 서버에 기록되고, 관리자는 해당 목록에서 확인·조치함. 위 두 캡처는 앱 화면과 다른 시점에 촬영했으므로 **한 번의 연속 동작을 증명하는 사진으로 쓰지 않음**.

---

## 05. 확인한 범위와 남은 점검

**직접 확인함** — Android 에뮬레이터 로그인, 목표 저장·조회, AI 코스 후보 생성·선택, 행동 상세, 체크인 완료와 서버 기록, 크루 생성 후 앱 표시, AI 브리핑 조회, 로컬 관리자 대시보드·통계 표시.

**추가 점검 중** — 이번 계정에서 피드·리포트의 누적 데이터 화면과 관리자 화면의 동시 갱신 장면은 촬영하지 못함. 외부 설정이 필요한 실제 휴대폰 푸시 수신도 이 포트폴리오에서 검증했다고 주장하지 않음.

캡처의 계정·목표·크루·수치는 개발용 데이터임. 앱 화면 상단의 회색 톱니는 Expo 개발 도구임.

---

### 더 살펴보기

- [사용자 앱 화면별 동작과 서버 접점](USER_APP.md)
- [사용자 앱 기능·AI 설계 깊게 보기](APP_DEEP_DIVE.md)
- [공개 소스: 앱·백엔드·관리자 웹](https://github.com/fevvbbwg/checkinclub-source)
- [목표 → 루틴 설계 다이어그램](diagrams/goal-to-routine.svg)

> 공개 소스는 현재 코드를 묶은 사본이며, 원래 개발 저장소의 Git 기록과 비밀 설정은 제외함.
