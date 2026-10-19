# 우리집 노트캠 · React 프론트엔드

제공된 `notecam-ui-preview 최종본.html`을 기준으로 구현한 React 18 + Vite 프론트엔드입니다. 원본의 색상, 레이아웃, 차트, 반응형 화면과 알림 사진을 유지하고, HTML의 직접 DOM 조작을 React 상태와 컴포넌트로 변경했습니다.

## 실행

```powershell
cd C:\Notecam_project\aio-03-p1-team2-Front\frontend
npm ci
npm run dev
```

터미널에 표시되는 로컬 주소로 접속합니다. 기본 주소는 `http://localhost:5173`입니다.

```powershell
npm run build    # 프로덕션 빌드 → frontend/dist
npm run preview  # 빌드 결과 미리보기
npm run check    # 사용자·관리자 화면 렌더링 검사
```

## 기능별 구조

백엔드의 기능별 구분 방식을 참고하되, 프론트엔드에 맞게 페이지·컴포넌트·훅을 같은 기능 폴더에 배치했습니다.

```text
frontend/
├── index.html
├── vite.config.js
├── scripts/
│   └── check-render.mjs           # 화면 렌더링 검사
└── src/
    ├── main.jsx                  # React 진입점
    ├── app/
    │   ├── App.jsx               # 역할 미리보기, 페이지 상태, 해시 이동
    │   └── AppLayout.jsx         # 헤더, 사이드바, 메뉴
    ├── assets/
    │   └── motion-snapshot.jpg   # 원본 HTML의 알림 사진
    ├── features/
    │   ├── live/
    │   │   └── LivePage.jsx
    │   ├── overview/
    │   │   ├── OverviewPage.jsx
    │   │   └── TrendChart.jsx
    │   ├── events/
    │   │   └── EventsPage.jsx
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
```

새 기능은 `features/기능명/` 아래에 추가합니다. 해당 기능에만 쓰이는 폼·훅·API 연결 코드는 그 폴더에 두고, 여러 기능이 사용하는 UI만 `shared/`에 둡니다. 백엔드의 router/repository 구조를 그대로 복사하지 않습니다.

## 구현된 화면과 동작

| 기능 | 동작 |
| --- | --- |
| 사용자·관리자 미리보기 | 역할별 메뉴와 기본 화면 전환 |
| 실시간 보기 | 원본 CSS 카메라 예시, 최근 움직임, 관리자 카메라 선택 |
| 운영현황 | 역할별 지표, SVG 차트, 카메라·서비스 활동 예시 |
| 이벤트 로그 | 사용자별 예시 목록, 관리자 요약 수정·삭제 및 원본 포함 변경 이력 |
| 고객 피드백 | 작성·수정·삭제, 빈 목록, 관리자 처리 상태 저장 |
| 나의 프로필 | 이름 변경, 헤더 이름 반영 |
| 계정 관리 | 예시 계정 추가·수정·삭제, 이메일 중복 검사, 변경 이력 |
| 움직임 알림 | 원본 사진 모달, 확인·닫기 버튼, Escape·배경 클릭으로 닫기 |

화면 이동은 `#live`, `#profile` 등의 해시를 사용하며 브라우저 뒤로/앞으로 이동을 지원합니다. 역할 선택은 개발용 미리보기로, 실제 인증·권한 검사가 아닙니다. 새로고침하면 일반 사용자 미리보기로 돌아갑니다.

작성 내용은 `notecam:` 접두사의 localStorage에 저장됩니다. 프로필, 피드백, 이벤트, 계정과 관리자 변경 이력만 이 브라우저에 남으며 서버 데이터에는 영향을 주지 않습니다. 초기 예시 데이터로 돌아가려면 개발자 도구의 로컬 저장소에서 해당 접두사의 항목만 삭제하고 새로고침합니다.

## 백엔드 연결 시 참고

현재 구현은 **예시 데이터로 동작하는 프론트엔드**이며 API 요청을 보내지 않습니다. 실제 카메라 스트림이나 실시간 AI 분석도 연결하지 않았습니다. 비밀번호 변경·로그아웃 버튼은 인증 연결 전이므로 비활성화했습니다.

기존 `aio-03-p1-team2/docs/API_CONTRACT.md`에서 확인한 연결 지점은 다음과 같습니다.

| 기능 | 현재 백엔드 계약 | 연결할 위치 |
| --- | --- | --- |
| 인증 | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | 새 `features/auth/` 및 `app/` |
| 움직임 알림 | `GET /api/notifications`, `PATCH /api/notifications/{id}/read`, `GET /api/notifications/stream` | `features/notifications/` |
| 이벤트 분석 피드백 | `POST /api/events/{event_id}/feedback` | `features/feedback/` |
| 관리자 피드백 조회 | `GET /api/admin/feedback` | `features/feedback/` |

원본 UI의 고객 문의 형식(`title`, `kind`, `content`, 처리 상태)과 현재 백엔드 피드백 형식(`event_id`, `rating: good/bad`, `comment`)은 서로 다릅니다. 실제 연결 시 데이터 모델을 먼저 맞춰야 합니다. 고객 문의 삭제·관리자 처리 상태 변경, 프로필 수정, 계정 관리, 이벤트 수정·삭제, 카메라 스트리밍·통계는 추가 API 계약이 필요합니다.

실제 권한은 서버가 반환하는 인증 정보와 보호 API에서 검증해야 합니다. 브라우저의 미리보기 역할과 localStorage 변경 이력은 운영 환경의 접근 제어나 감사 로그로 사용하지 않습니다.

## 검증 범위

`npm run build`로 번들 생성을, `npm run check`로 모든 사용자·관리자 페이지와 열린 모달의 렌더링 및 초기 예시 목록을 검사합니다. 브라우저에서 클릭·키보드·화면 크기별 레이아웃을 직접 확인하는 검증은 별도로 필요합니다.
