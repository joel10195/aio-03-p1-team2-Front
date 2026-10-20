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
    │   │   ├── sessionStorage.js # 탭 단위 토큰·만료 시각 보관
    │   │   ├── SessionRestore.jsx # 로그인 복원 대기·재시도 화면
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
    │   ├── events/              # 사용자 이벤트 로그(사건 목록·상세), 관리자 감사 로그
    │   ├── overview/            # 관리자 전체 사용자 수, 통계 준비 화면
    │   ├── live/                # 브라우저 카메라 녹화, 최근 움직임, 분석 질문 설정
    │   └── landing/             # 로그인 전 소개 화면
    ├── shared/
    │   ├── api/
    │   │   ├── client.js        # 인증 헤더·JSON·오류·취소·타임아웃 공통 처리
    │   │   ├── config.js        # API 기본 주소
    │   │   └── request.js       # 비전 전용 요청(사진 multipart·blob 다운로드)
    │   ├── components/          # PageHeading·Pagination·ResourceState·Metric·AnalysisResults·Dialog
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

로그인·회원가입, 서버에서 사용자 권한 확인, 프로필 조회·수정, 최근 알림 조회, 피드백 CRUD와 관리자 처리, 사용자 목록·권한·활성 상태 관리, 관리자 감사 로그를 연결합니다.

프로필에서는 부엉이·라쿤·곰·토끼 아바타를 선택하고 계정 요약과 가입일을 확인할 수 있습니다. 선택한 아바타는 계정별로 현재 브라우저에만 저장되며, 닉네임은 이름 옆 수정 버튼에서 기존 프로필 API로 변경합니다.

로그인하면 홈 화면과 서비스 화면 상단에 선택한 아바타와 닉네임이 표시됩니다. 이를 누르면 프로필 화면으로 이동합니다.

일반 사용자와 관리자 모두 같은 탭에서 새로고침해도 로그인을 복원합니다. `sessionStorage`에 access token과 만료 시각만 보관하고, 앱 시작 시 `/api/auth/me`로 사용자와 권한을 다시 확인한 뒤 서비스 화면을 표시합니다. 비밀번호·refresh token·사용자 권한은 저장하지 않습니다. 로그아웃·토큰 만료·인증 실패 시 저장 정보를 삭제합니다. 서버 연결 실패 시에는 토큰을 보존하고 재시도 또는 다시 로그인을 선택할 수 있습니다. 저장소 사용이 차단된 브라우저에서는 기존 메모리 로그인으로 동작합니다.

탭이 닫히거나 토큰이 만료되면 다시 로그인해야 합니다. 자동 토큰 갱신과 새로고침 전 메뉴·카메라 실행 상태 복원은 포함하지 않습니다.

실시간 보기와 이벤트 로그는 로그인 토큰 소유자의 비전 데이터를 사용합니다. 실시간 보기에서 브라우저 카메라로 녹화를 시작·중지하고, 최근 움직임과 분석 설정 질문을 확인합니다. 이벤트 로그는 촬영이 끝난 사건 목록과 사진·AI 분석 상세를 표시합니다. 모션 실행·이벤트·프레임·분석 API는 로그인 상태에서만 호출합니다. 소개 이미지는 예시이며 실제 영상이 아닙니다.

알림은 기존 `/api/notifications`의 목록을 조회합니다. SSE 구독, 읽음 처리와 자동 새로고침은 연결하지 않았습니다. 계정 메뉴에서는 현재 백엔드가 제공하는 조회와 권한·상태 수정만 지원합니다.

## 검사와 포맷

```powershell
npm run build          # 현재 서비스 프로덕션 빌드
npm run check          # 서비스 동작 검사
npm run check:app      # 실제 서비스 컴포넌트의 모의 API 동작 검사
npm test               # 비전 요청·카메라 등록 단위 검사
npm run format         # 실제 서비스 코드와 동작 검사 스크립트 포맷
npm run format:check   # 포맷 일치 여부 확인
```

서비스 검사에는 일반/관리자 로그인과 새로고침 복원, 복원 전 서버 권한 확인, 로그아웃·만료 정보 삭제, 복원 실패 재시도, 저장소 차단 시 로그인, 회원가입 검증, 공통 메뉴 이동, 피드백 등록·수정·삭제·필터·관리자 처리, 사용자 목록 페이지 이동·상태 수정, 프로필 저장 오류와 성공, API 인증 만료, 페이지 이동 시 요청 취소, 실시간 보기와 이벤트 로그 화면을 포함합니다. 모션 이벤트 API는 모의 응답으로 확인합니다.

검사는 모의 서버 응답과 React Test Renderer를 사용합니다. 실제 Supabase·백엔드 연결과 브라우저 레이아웃 검증은 별도 확인이 필요합니다.
