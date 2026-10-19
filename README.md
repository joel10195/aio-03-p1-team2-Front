# 우리집 노트캠 · React 프론트엔드

React 18 + Vite 기반 NoteCam 프론트엔드입니다. 현재 서비스에서 사용하는 코드와 동작 검사만 관리합니다.

## 실행

```powershell
cd frontend
npm ci
npm run dev
```

기본 접속 주소는 `http://localhost:5173`입니다. 백엔드는 `../aio-03-p1-team2` 저장소의 실행 안내를 따릅니다.

API 기본 주소는 `http://127.0.0.1:8000`입니다. 변경하려면 `frontend/.env`에 아래 값을 설정하고 개발 서버를 다시 실행합니다.

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

실제 프론트 주소를 백엔드의 `CORS_ORIGINS`에도 등록해야 합니다. 프론트 환경 변수에는 서버 전용 비밀 키를 넣지 않습니다.

## 디렉터리 구조

```text
frontend/
├── scripts/
│   └── check-render.mjs          # 현재 서비스 동작 검사 (모의 API)
└── src/
    ├── main.jsx                 # React 마운트와 전역 스타일
    ├── app/
    │   ├── App.jsx              # 인증 여부·현재 페이지에 따라 화면 조합
    │   ├── AppLayout.jsx        # 서비스 전체 공통 헤더·메뉴·콘텐츠 영역
    │   ├── AppLayout.css
    │   └── navigation.js        # 사용자·관리자 메뉴와 기본 페이지
    ├── features/
<<<<<<< HEAD
    │   ├── live/
    │   │   ├── LivePage.jsx
    │   │   ├── QuestionSettingsDialog.jsx # 자동 분석 질문 설정 팝업
    │   │   ├── useMotionCamera.js # 카메라 실행 상태와 종료 처리
    │   │   ├── browserCamera.js   # 기본 웹캠 열기·JPEG 순차 전송
    │   │   └── registerCamera.js  # UUID 등록·본인 카메라 재사용
    │   ├── overview/
    │   │   ├── OverviewPage.jsx
    │   │   └── TrendChart.jsx
    │   ├── events/
    │   │   ├── EventsPage.jsx
    │   │   └── EventDetailDialog.jsx # 사진 묶음·사건 분석 조회
    │   ├── feedback/
    │   │   ├── FeedbackPage.jsx
    │   │   ├── FeedbackForm.jsx
    │   │   └── useFeedback.js
    │   ├── profile/
    │   │   └── ProfilePage.jsx
    │   ├── accounts/
    │   │   ├── AccountsPage.jsx
    │   │   └── AccountForm.jsx
    │   └── notifications/
    │       └── NotificationDialog.jsx
    └── shared/
        ├── api/
        │   └── request.js        # Bearer·JSON/multipart·취소·오류 처리
        ├── components/
        │   ├── UI.jsx            # 제목, 패널, 상태, 지표, 표
        │   └── Dialog.jsx        # 포커스·Escape·배경 닫기 공통 모달
        ├── data/
        │   └── previewData.js
        ├── hooks/
        │   └── useLocalStorage.js
        └── styles/
            ├── reference.css     # 원본 HTML 스타일
            └── global.css        # 앱 기본 설정 및 보완 스타일
=======
    │   ├── auth/
    │   │   ├── AuthPage.jsx      # 인증 페이지
    │   │   ├── AuthForm.jsx      # 로그인·회원가입 입력 폼
    │   │   ├── useAuth.js        # 인증 상태·로그인·가입·로그아웃 처리
    │   │   ├── authApi.js
    │   │   └── Login.css
    │   ├── feedback/
    │   │   ├── FeedbackPage.jsx
    │   │   ├── FeedbackList.jsx
    │   │   ├── FeedbackEditor.jsx
    │   │   ├── FeedbackProcessForm.jsx
    │   │   ├── FeedbackFilters.jsx
    │   │   ├── useFeedback.js
    │   │   ├── feedbackApi.js
    │   │   ├── constants.js
    │   │   └── feedback-page.css
    │   ├── accounts/            # 사용자 목록·페이지 이동·권한/상태 수정
    │   ├── profile/             # 프로필 조회·수정
    │   ├── notifications/       # 최근 알림 조회
    │   ├── events/              # 관리자 감사 로그, 사용자 이벤트 준비 화면
    │   ├── overview/            # 관리자 전체 사용자 수, 통계 준비 화면
    │   ├── live/                # 영상 준비 화면과 최근 알림
    │   └── landing/             # 로그인 전 소개 화면
    ├── shared/
    │   ├── api/
    │   │   ├── client.js        # 인증 헤더·JSON·오류·취소·타임아웃 공통 처리
    │   │   └── config.js        # API 기본 주소
    │   ├── components/          # PageHeading·Pagination·ResourceState·Metric
    │   ├── hooks/               # useApiResource·useNavigationLock
    │   ├── styles/              # 전역 기본 스타일·공통 폼/패널 스타일
    │   └── utils/formatDate.js
    └── assets/                  # 서비스 소개 이미지
>>>>>>> upstream/main
```

현재 실행 흐름은 `index.html → main.jsx → app/App.jsx`입니다. 로그인 여부를 판단한 후 소개·인증 화면 또는 공통 레이아웃 안의 기능 페이지를 표시합니다. 피드백과 계정 관리도 같은 헤더·메뉴를 사용합니다.

## 코드 배치 기준

<<<<<<< HEAD
| 기능 | 동작 |
| --- | --- |
| 사용자·관리자 미리보기 | 역할별 메뉴와 기본 화면 전환 |
| 실시간 보기 | 카메라 녹화·중지·해제, 분석 설정 팝업, Gemini 요약·기본 문구, 사건 상세 팝업 |
| 운영현황 | 역할별 지표, SVG 차트, 카메라·서비스 활동 예시 |
| 이벤트 로그 | 종료·중단된 본인 사건 최근 20건, 10초 자동 갱신, 사건 전체 AI 결과·인증 사진 조회 |
| 고객 피드백 | 작성·수정·삭제, 빈 목록, 관리자 처리 상태 저장 |
| 나의 프로필 | 이름 변경, 헤더 이름 반영 |
| 계정 관리 | 예시 계정 추가·수정·삭제, 이메일 중복 검사, 변경 이력 |
| 움직임 알림 | 원본 사진 모달, 확인·닫기 버튼, Escape·배경 클릭으로 닫기 |
=======
- `app`: 여러 기능을 연결하는 앱 구성과 탐색 메뉴. 기능별 API 요청은 여기에 두지 않습니다.
- `features/기능명`: 페이지, 기능 전용 컴포넌트, 상태 관리 훅, API, 스타일을 함께 둡니다.
- `shared`: 여러 기능에서 사용하는 컴포넌트와 통신·상태 처리 도구만 둡니다. 특정 기능을 import하지 않습니다.
>>>>>>> upstream/main

페이지는 기능 훅의 상태를 화면 컴포넌트에 전달합니다. API 모듈은 요청 경로와 입력 데이터를 정의하고, `shared/api/client.js`가 네트워크 처리를 담당합니다. 현재 API별 취소·재시도 처리는 `useApiResource` 또는 기능 훅에서 관리합니다.

<<<<<<< HEAD
프로필·고객 피드백·계정의 예시 작성 내용은 `notecam:` 접두사의 localStorage에 저장됩니다. 카메라는 재연결용 UUID만 저장하고 소유권은 서버로 다시 확인합니다. 비전 사건·사진·분석은 서버에서 조회하며 예시 저장소를 사용하지 않습니다. 기존 `notecam:events:*` 데이터도 더 이상 읽지 않습니다.
=======
저장 중에는 공통 메뉴와 로그아웃을 비활성화해 진행 중인 작업이 화면 이동으로 끊기는 것을 방지합니다. 화면별 스타일은 해당 기능에, 버튼·페이지 이동 등의 공통 스타일은 `shared/styles`에 둡니다.
>>>>>>> upstream/main

## 현재 기능 범위

<<<<<<< HEAD
비전 외 기능은 **예시 데이터로 동작하는 프론트엔드**입니다. 비밀번호 변경·로그아웃 버튼은 인증 연결 전이므로 비활성화했습니다. 비전 연결을 위한 새 런타임 의존성은 추가하지 않았습니다.

연결한 비전 경로는 `GET/POST /api/motion/cameras`, `GET/PUT /api/motion/questions`, `POST /api/motion/runs`, `GET /api/motion/runs/{id}`, `POST /api/motion/runs/{id}/frames`, `POST /api/motion/runs/{id}/stop`, `GET /api/motion/events`, `GET /api/motion/events/{id}/analysis`, `GET /api/motion/events/{id}/parts`, `GET /api/motion/parts/{id}`, `GET /api/motion/photos/{id}/content`입니다. 사진은 Bearer 헤더로 받아 Blob URL로 표시하고 화면에서 제거할 때 URL을 해제합니다. 상세 모달을 닫거나 다른 사건을 선택하면 이전 요청·타이머를 취소합니다.

수동 재분석, ROI 편집, 서버 미리보기 스트림, 비전 기록 수정·삭제는 이번 구현 범위에 포함하지 않습니다.
=======
로그인·회원가입, 서버에서 사용자 권한 확인, 프로필 조회·수정, 최근 알림 조회, 피드백 CRUD와 관리자 처리, 사용자 목록·권한·활성 상태 관리, 관리자 감사 로그를 연결합니다. 로그인 상태는 메모리에서 관리하므로 새로고침하면 다시 로그인해야 합니다.
>>>>>>> upstream/main

vision·Gemini·카메라 연동은 작업 범위에서 제외합니다. 현재 서비스 코드에서 모션 실행·이벤트·프레임·분석 API를 호출하지 않습니다. 실시간 영상·사용자 이벤트·AI 통계는 ‘준비 중’으로 표시합니다. 관리자 감사 로그는 계정·피드백 변경 내역입니다. 소개 이미지는 예시이며 실제 영상이 아닙니다.

알림은 기존 `/api/notifications`의 목록을 조회합니다. SSE 구독, 읽음 처리와 자동 새로고침은 연결하지 않았습니다. 계정 메뉴에서는 현재 백엔드가 제공하는 조회와 권한·상태 수정만 지원합니다.

<<<<<<< HEAD
원본 UI의 고객 문의 형식(`title`, `kind`, `content`, 처리 상태)과 기존 문서의 피드백 형식(`event_id`, `rating: good/bad`, `comment`)은 서로 다릅니다. 비전 외 화면을 연결할 때는 최신 백엔드 계약을 먼저 확인해야 합니다. 이번 작업은 해당 API를 변경하거나 연결하지 않습니다.
=======
## 검사와 포맷
>>>>>>> upstream/main

```powershell
npm run build          # 현재 서비스 프로덕션 빌드
npm run check          # 서비스 동작 검사
npm run check:app      # 실제 서비스 컴포넌트의 모의 API 동작 검사
npm run format         # 실제 서비스 코드와 동작 검사 스크립트 포맷
npm run format:check   # 포맷 일치 여부 확인
```

서비스 검사에는 일반/관리자 로그인, 회원가입 검증, 공통 메뉴 이동, 피드백 등록·수정·삭제·필터·관리자 처리, 사용자 목록 페이지 이동·상태 수정, 프로필 저장 오류와 성공, API 인증 만료, 페이지 이동 시 요청 취소를 포함합니다. 실제 서비스 동작 검사 중 vision 관련 API가 호출되면 실패합니다.

<<<<<<< HEAD
`npm run build`로 번들 생성을, `npm run check`로 사용자·관리자 페이지와 모달의 기본 렌더링 및 연결 설정 제거를 검사합니다. `npm test`는 Node 기본 테스트 러너로 인증 헤더·multipart·오류·요청 취소, 기본 웹캠 선택, 카메라 UUID 재사용과 소유권 확인, 중지 즉시 웹캠 해제, 준비 취소와 지연된 서버 응답 정리, 프레임 순차 전송과 실패 정리를 검사합니다. 실제 카메라·Supabase·Gemini 통합은 해당 실행 환경에서 별도로 확인해야 합니다.
=======
검사는 모의 서버 응답과 React Test Renderer를 사용합니다. 실제 Supabase·백엔드 연결과 브라우저 레이아웃 검증은 별도 확인이 필요합니다.
>>>>>>> upstream/main
