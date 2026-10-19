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
```

현재 실행 흐름은 `index.html → main.jsx → app/App.jsx`입니다. 로그인 여부를 판단한 후 소개·인증 화면 또는 공통 레이아웃 안의 기능 페이지를 표시합니다. 피드백과 계정 관리도 같은 헤더·메뉴를 사용합니다.

## 코드 배치 기준

- `app`: 여러 기능을 연결하는 앱 구성과 탐색 메뉴. 기능별 API 요청은 여기에 두지 않습니다.
- `features/기능명`: 페이지, 기능 전용 컴포넌트, 상태 관리 훅, API, 스타일을 함께 둡니다.
- `shared`: 여러 기능에서 사용하는 컴포넌트와 통신·상태 처리 도구만 둡니다. 특정 기능을 import하지 않습니다.

페이지는 기능 훅의 상태를 화면 컴포넌트에 전달합니다. API 모듈은 요청 경로와 입력 데이터를 정의하고, `shared/api/client.js`가 네트워크 처리를 담당합니다. 현재 API별 취소·재시도 처리는 `useApiResource` 또는 기능 훅에서 관리합니다.

저장 중에는 공통 메뉴와 로그아웃을 비활성화해 진행 중인 작업이 화면 이동으로 끊기는 것을 방지합니다. 화면별 스타일은 해당 기능에, 버튼·페이지 이동 등의 공통 스타일은 `shared/styles`에 둡니다.

## 현재 기능 범위

로그인·회원가입, 서버에서 사용자 권한 확인, 프로필 조회·수정, 최근 알림 조회, 피드백 CRUD와 관리자 처리, 사용자 목록·권한·활성 상태 관리, 관리자 감사 로그를 연결합니다. 관리자는 기존 메모리 로그인 흐름을 유지합니다.

vision·Gemini·카메라 실행 연동은 작업 범위에서 제외합니다. 직전 사용자 작업에 있던 기존 `GET /api/motion/events?limit=20` 읽기 기능만 유지하며, 실행·중지·프레임 전송·분석 API는 호출하지 않습니다. 영상은 연결 전 안내를 표시하고 통계는 최근 조회된 최대 20건으로 한정합니다. 관리자 감사 로그는 계정·피드백 변경 내역입니다. 소개 이미지는 예시이며 실제 영상이 아닙니다.

알림은 기존 `/api/notifications`의 목록을 조회합니다. SSE 구독, 읽음 처리와 자동 새로고침은 연결하지 않았습니다. 계정 메뉴에서는 현재 백엔드가 제공하는 조회와 권한·상태 수정만 지원합니다.

## 검사와 포맷

```powershell
npm run build          # 현재 서비스 프로덕션 빌드
npm run check          # 서비스 동작 검사
npm run check:app      # 실제 서비스 컴포넌트의 모의 API 동작 검사
npm run format         # 실제 서비스 코드와 동작 검사 스크립트 포맷
npm run format:check   # 포맷 일치 여부 확인
```

서비스 검사에는 일반/관리자 로그인, 회원가입 검증, 공통 메뉴 이동, 피드백 등록·수정·삭제·필터·관리자 처리, 사용자 목록 페이지 이동·상태 수정, 프로필 저장 오류와 성공, API 인증 만료, 페이지 이동 시 요청 취소를 포함합니다. 기존 사용자 이벤트 읽기 이외의 vision 관련 API가 호출되면 실패합니다.

검사는 모의 서버 응답과 React Test Renderer를 사용합니다. 실제 Supabase·백엔드 연결과 브라우저 레이아웃 검증은 별도 확인이 필요합니다.

## 일반 사용자 개선 내용과 최신 구조 통합

직전 `2e8eddf`의 개선을 최신 `app/App.jsx` 실행 경로에 연결합니다. `main.jsx`는 최신 원격 버전을 유지합니다. 관리자 페이지·API·테이블 구조는 변경하지 않습니다.

- `app/UserDashboard.jsx`는 최신 `AppLayout`과 `FeedbackPage`를 사용하며 일반 사용자에게만 연결됩니다. 프로필·이벤트·알림을 독립 조회하고, 피드백에서도 공통 메뉴를 유지합니다.
- `features/profile/UserProfilePanel.jsx`에서 이름 1~40자 검증, 중복 제출 방지, 저장 중 메뉴 잠금, 저장 성공·실패·401 처리를 유지합니다. 사용자 전용 스타일로 모바일 너비를 보완합니다.
- `features/auth/useAuth.js`, `userSession.js`, `SessionRestore.jsx`에서 같은 탭의 새로고침 복원을 처리합니다. access token과 만료 시각만 `sessionStorage`에 저장하고 `/api/auth/me`로 사용자 권한을 재확인합니다. 비밀번호·refresh token·관리자 세션은 저장하지 않습니다. 로그아웃·만료·401이면 삭제하며 자동 토큰 갱신 API는 추가하지 않습니다.
- 사용자 API 계약 검사는 `check-user-api.mjs`, 브라우저 회귀 검사는 `npm run check:user:browser`입니다. 브라우저 검사는 Playwright와 Microsoft Edge가 필요하며 외부 설치본은 `PLAYWRIGHT_MODULE`에 `index.mjs` 경로를 지정할 수 있습니다. 모든 응답을 모의 처리해 실제 계정·DB에는 요청하지 않습니다.
