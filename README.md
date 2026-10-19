# 우리집 노트캠 · React 프론트엔드

React 18 + Vite 프론트엔드입니다. 현재 서비스 화면과 기존 예시 데이터 미리보기 코드를 함께 보관합니다.

## 실행

```powershell
cd frontend
npm ci
npm run dev
```

터미널에 표시되는 주소로 접속합니다. 기본 주소는 `http://localhost:5173`입니다.

```powershell
npm run build    # 프로덕션 빌드 → frontend/dist
npm run preview  # 빌드 결과 미리보기
npm run check    # 기존 미리보기 + 실제 사용자 화면 렌더링·API 계약 검사
```

## 기능별 구조

```text
frontend/
├── index.html
├── vite.config.js
├── scripts/
│   └── check-render.mjs
├── legacy/
│   └── supabase/
│       └── App.jsx                # 이전 독립 로그인 예제, 현재 실행 경로에서 제외
└── src/
    ├── main.jsx                   # React 마운트
    ├── app/
    │   ├── Dashboard.jsx          # 현재 서비스의 메뉴와 화면 조합
    │   ├── Dashboard.css          # 대시보드 공통 레이아웃 스타일
    │   ├── dashboardApi.js        # 대시보드에서 사용하는 API 묶음
    │   ├── PreviewApp.jsx         # 기존 역할·해시 기반 예시 데이터 미리보기
    │   └── AppLayout.jsx          # 기존 미리보기 레이아웃
    ├── assets/
    │   ├── notecam-laptop-hero.png
    │   └── motion-snapshot.jpg
    ├── features/
    │   ├── auth/
    │   │   ├── AuthApp.jsx        # 현재 로그인·회원가입과 인증 상태 관리
    │   │   └── Login.css
    │   ├── landing/
    │   │   ├── Landing.jsx        # 로그인 전 소개 화면
    │   │   └── Landing.css
    │   ├── live/
    │   │   ├── LivePanel.jsx      # 현재 대시보드 패널
    │   │   └── LivePage.jsx       # 기존 미리보기 페이지
    │   ├── overview/
    │   │   ├── StatusPanel.jsx
    │   │   ├── OverviewPage.jsx
    │   │   └── TrendChart.jsx
    │   ├── events/
    │   │   ├── EventPanel.jsx
    │   │   └── EventsPage.jsx
    │   ├── feedback/
    │   │   ├── Feedback.jsx       # 현재 API 연결 화면
    │   │   ├── Feedback.css
    │   │   ├── feedbackApi.js
    │   │   ├── FeedbackPage.jsx   # 기존 미리보기 페이지
    │   │   ├── FeedbackForm.jsx
    │   │   └── useFeedback.js
    │   ├── profile/
    │   │   ├── ProfilePanel.jsx
    │   │   └── ProfilePage.jsx
    │   ├── accounts/
    │   │   ├── AccountPanel.jsx
    │   │   ├── AccountsPage.jsx
    │   │   └── AccountForm.jsx
    │   └── notifications/
    │       └── NotificationDialog.jsx
    └── shared/
        ├── components/
        │   ├── Metric.jsx         # 현재 대시보드 공통 지표
        │   ├── UI.jsx
        │   └── Dialog.jsx
        ├── utils/
        │   └── formatDate.js      # 현재 패널의 공통 날짜 표시
        ├── data/
        │   └── previewData.js
        ├── hooks/
        │   └── useLocalStorage.js
        └── styles/
            ├── reference.css
            └── global.css
```

현재 실행 경로는 `index.html → src/main.jsx → features/auth/AuthApp.jsx → app/Dashboard.jsx`입니다. 대시보드는 각 기능의 패널을 조합하며, 피드백 메뉴에서는 `features/feedback/Feedback.jsx`를 표시합니다.

인증 화면과 로그인 요청은 `features/auth`에, 기능별 컴포넌트와 스타일·API는 해당 기능 폴더에 둡니다. 여러 기능에서 사용하는 UI와 유틸리티는 `shared`에 둡니다. 여러 기능을 조합하는 대시보드와 API 묶음은 `app`에서 관리합니다.

이번 정리는 파일 이동, 기존 패널 분리, import 경로 변경을 위한 작업입니다. API 요청, 권한 처리, 화면 동작은 기존 구현을 유지합니다. vision·Gemini·카메라 연동 기능은 이번 작업에서 추가하지 않았습니다.

## 일반 사용자 프로필 및 화면 보완

`main.jsx`는 수정하지 않습니다. `Dashboard.jsx`에서 서버가 확인한 `role === 'user'`를 `app/UserDashboard.jsx`로 연결합니다. 관리자와 방문자는 기존 화면을 사용하며 기존 관리자 패널·대시보드 API·스타일은 유지합니다.

- `app/userDashboardApi.js`, `app/useUserResource.js`: 기존 API를 사용하는 사용자 전용 클라이언트와 독립 조회·취소·재시도 처리. 프로필·이벤트·알림 중 하나가 실패해도 나머지는 표시됩니다.
- `features/profile/UserProfilePanel.jsx`: 이메일 읽기 전용, 표시 이름 1~40자 검증, PATCH 저장, 실패·성공 안내, 저장 중 중복 요청 및 메뉴 이동 방지. 401이면 기존 로그인 화면으로 이동합니다.
- `app/UserDashboard.css`: 일반 사용자 범위에서만 모바일 너비를 수정합니다. 피드백에서도 일반 사용자 메뉴를 유지하고 해시 이동·뒤로가기를 지원합니다.
- 영상이 연결되지 않은 상태에는 안내를 표시합니다. 조회된 최대 20건을 전체 통계나 AI 분석 완료 건수로 표시하지 않습니다.
- `features/auth/userSession.js`: 일반 사용자 access token과 만료 시각만 `sessionStorage`에 저장합니다. 같은 탭의 새로고침에서는 `/api/auth/me`로 권한을 다시 확인합니다. 비밀번호·refresh token·관리자 세션은 저장하지 않으며, 로그아웃·401·만료 시 삭제합니다. 브라우저가 저장을 차단하면 메모리 로그인만 가능합니다. 토큰 갱신 API는 추가하지 않습니다.

사용 API는 기존 `GET /api/auth/me`, `GET /api/users/me`, `PATCH /api/users/me` (`display_name`만 전송), `GET /api/motion/events?limit=20`, `GET /api/notifications?limit=20&offset=0`입니다. 피드백은 기존 구현과 API를 사용합니다. 백엔드·DB·테이블·API 경로는 변경하지 않습니다.

브라우저 회귀 검증은 `npm run check:user:browser`입니다. 개발 검증용 Playwright와 Microsoft Edge가 필요합니다. Playwright가 별도 도구 환경에 설치되어 있다면 `PLAYWRIGHT_MODULE`에 해당 `index.mjs`의 절대 경로를 지정할 수 있습니다. 이 검사는 실행 중인 서비스를 사용하지 않고 별도 로컬 Vite 서버와 테스트 API 응답으로 동작합니다. 실제 계정·DB에 요청을 보내지 않습니다.

## 기존 미리보기와 예제

`app/PreviewApp.jsx`는 `features/*/*Page.jsx`, `shared/data/previewData.js`, `useLocalStorage`를 사용하는 이전 미리보기 진입점입니다. 역할 선택, 해시 이동, 예시 데이터 수정 등은 이 미리보기 구현에 속합니다. 현재 `main.jsx`에서는 실행하지 않으며 `npm run check`에서 검사합니다.

`legacy/supabase/App.jsx`는 저장소 루트에 있던 이전 독립 예제를 옮긴 파일입니다. 현재 앱이나 빌드에서 사용하지 않습니다. 예제가 참조하는 `supabase` 모듈도 현재 저장소에 없으므로 단독 실행용으로 연결된 상태는 아닙니다.

## 검증 범위

`npm run build`로 현재 서비스 진입점과 이동된 파일의 import 연결을 확인합니다. `npm run check`로 기존 사용자·관리자 미리보기 페이지, 모달과 예시 목록을 검사합니다.

현재 서비스의 실제 로그인·API 연동 및 브라우저 클릭·레이아웃 검증은 별도로 필요합니다.
