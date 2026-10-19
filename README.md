# 우리집 노트캠 · React 프론트엔드

제공된 HTML 시안을 기준으로 구현한 React 18 + Vite 프론트엔드입니다. **실시간 보기와 이벤트 로그는 백엔드 `backend/vision`의 `/api/motion` API에 연결**합니다. 다른 화면은 기존 예시 데이터를 사용합니다.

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
npm test         # 인증 요청·카메라 전송 및 중지 검사
```

## 비전 API 연결

1. 비전 DB·Storage·YOLO 설정이 준비된 팀 백엔드 `backend.main:app`을 실행합니다. 자동 AI 분석에는 백엔드 Gemini 설정도 필요합니다.
2. 로그인 상태에서 **실시간 보기 상단의 빨간 원형 녹화 버튼**을 누르고 브라우저 카메라 권한을 허용합니다. 기본 웹캠 선택·서버 UUID 등록·감지 시작을 한 번에 처리합니다. 같은 웹캠 재연결 시에는 현재 사용자의 카메라 목록에서 확인된 UUID만 재사용합니다. API 주소·토큰·UUID 입력란과 카메라 선택 목록은 없습니다.
3. 기본 API 주소는 `http://localhost:8000`입니다. 별도 서버를 쓰면 `.env`의 `VITE_API_BASE_URL`을 변경하고 개발 서버를 재시작합니다. 해당 서버가 프런트 origin을 CORS로 허용해야 합니다.
4. **분석 설정** 팝업에서 질문을 직접 추가해 질문 1~5개(전체 4,000자)를 저장합니다. **같은 녹화 버튼을 다시 누르면** 웹캠과 프레임 전송을 즉시 끕니다. 준비 중에는 같은 버튼으로 취소할 수 있고, 서버 정리가 끝날 때까지 ‘종료 중’ 상태로 재시작을 막습니다. 질문 변경은 이후 DB에 처음 등록되는 새 사건부터 적용됩니다. 녹화 중 움직임이 발생하면 기존 비전 API가 증거 사진을 저장합니다.
5. 최근 움직임과 이벤트 로그는 사건 하나 안에 질문별 판단·설명을 표시합니다. 질문 ID는 서버가 발급하고 당시 질문 문장과 결과를 연결합니다. 확인됨·미확인·판단 어려움은 완료된 분석이며 분석 실패와 구분합니다. 항목을 누르면 저장 사진과 질문별 상세 결과 팝업을 엽니다.
6. 이벤트 로그는 서버의 `finished_only=true` 필터로 종료·중단된 최근 20건을 조회합니다. 화면 진입 시와 보고 있는 동안 10초마다 갱신하며 수동 새로고침 버튼은 없습니다. 촬영 종료 후 AI 분석이 진행 중일 수 있으며 분석 상태는 상세 팝업에서 확인합니다.

카메라 조회·등록도 비전의 `/api/motion/cameras`만 사용합니다. `App`은 상위 로그인 화면으로부터 `accessToken`, `userId`를 받습니다. 인증 연결이 없으면 비전 작업은 비활성화됩니다. 관리자 화면 미리보기를 선택해도 비전 API는 토큰 소유자의 데이터만 요청합니다. 새 카메라 API가 없는 이전 백엔드라면 최신 코드로 재시작해야 합니다.

개인 개발용 `frontend/src/local/LocalApp.jsx`가 있으면 개발 모드에서만 선택적인 진입점으로 불러옵니다. 이 폴더는 개인 `.git/info/exclude`에서 제외하며 커밋과 배포에 포함하지 않습니다. 팀 로그인 구현은 별도 작업입니다.

감지는 브라우저 원본 해상도의 JPEG를 최대 10fps 목표로 한 장씩 전송합니다. 화면 이동 중에도 촬영 컴포넌트를 유지하고 녹화 중지·화면 해제 시 카메라와 요청을 정리합니다. 탭 종료·휴대폰 화면 잠금 후 상시 촬영은 지원하지 않으며, 입력 중단은 서버의 10초 제한으로 종료됩니다. 휴대폰 카메라는 HTTPS가 필요합니다.

배포에서는 `.env`의 `VITE_API_BASE_URL`에 API 주소를 설정한 뒤 빌드합니다. 기본 주소와 다른 서버를 쓸 때에도 화면에서 주소를 입력하지 않습니다.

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
```

새 기능은 `features/기능명/` 아래에 추가합니다. 해당 기능에만 쓰이는 폼·훅·API 연결 코드는 그 폴더에 두고, 여러 기능이 사용하는 UI만 `shared/`에 둡니다. 백엔드의 router/repository 구조를 그대로 복사하지 않습니다.

## 구현된 화면과 동작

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

화면 이동은 `#live`, `#profile` 등의 해시를 사용하며 브라우저 뒤로/앞으로 이동을 지원합니다. 역할 선택은 개발용 미리보기로, 실제 인증·권한 검사가 아닙니다. 새로고침하면 일반 사용자 미리보기로 돌아갑니다.

프로필·고객 피드백·계정의 예시 작성 내용은 `notecam:` 접두사의 localStorage에 저장됩니다. 카메라는 재연결용 UUID만 저장하고 소유권은 서버로 다시 확인합니다. 비전 사건·사진·분석은 서버에서 조회하며 예시 저장소를 사용하지 않습니다. 기존 `notecam:events:*` 데이터도 더 이상 읽지 않습니다.

## 백엔드 연결 시 참고

비전 외 기능은 **예시 데이터로 동작하는 프론트엔드**입니다. 비밀번호 변경·로그아웃 버튼은 인증 연결 전이므로 비활성화했습니다. 비전 연결을 위한 새 런타임 의존성은 추가하지 않았습니다.

연결한 비전 경로는 `GET/POST /api/motion/cameras`, `GET/PUT /api/motion/questions`, `POST /api/motion/runs`, `GET /api/motion/runs/{id}`, `POST /api/motion/runs/{id}/frames`, `POST /api/motion/runs/{id}/stop`, `GET /api/motion/events`, `GET /api/motion/events/{id}/analysis`, `GET /api/motion/events/{id}/parts`, `GET /api/motion/parts/{id}`, `GET /api/motion/photos/{id}/content`입니다. 사진은 Bearer 헤더로 받아 Blob URL로 표시하고 화면에서 제거할 때 URL을 해제합니다. 상세 모달을 닫거나 다른 사건을 선택하면 이전 요청·타이머를 취소합니다.

수동 재분석, ROI 편집, 서버 미리보기 스트림, 비전 기록 수정·삭제는 이번 구현 범위에 포함하지 않습니다.

기존 `aio-03-p1-team2/docs/API_CONTRACT.md`에서 확인한 연결 지점은 다음과 같습니다.

| 기능 | 현재 백엔드 계약 | 연결할 위치 |
| --- | --- | --- |
| 인증 | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | 새 `features/auth/` 및 `app/` |
| 움직임 알림 | `GET /api/notifications`, `PATCH /api/notifications/{id}/read`, `GET /api/notifications/stream` | `features/notifications/` |
| 이벤트 분석 피드백 | `POST /api/events/{event_id}/feedback` | `features/feedback/` |
| 관리자 피드백 조회 | `GET /api/admin/feedback` | `features/feedback/` |

원본 UI의 고객 문의 형식(`title`, `kind`, `content`, 처리 상태)과 기존 문서의 피드백 형식(`event_id`, `rating: good/bad`, `comment`)은 서로 다릅니다. 비전 외 화면을 연결할 때는 최신 백엔드 계약을 먼저 확인해야 합니다. 이번 작업은 해당 API를 변경하거나 연결하지 않습니다.

실제 권한은 서버가 반환하는 인증 정보와 보호 API에서 검증해야 합니다. 브라우저의 미리보기 역할과 localStorage 변경 이력은 운영 환경의 접근 제어나 감사 로그로 사용하지 않습니다.

## 검증 범위

`npm run build`로 번들 생성을, `npm run check`로 사용자·관리자 페이지와 모달의 기본 렌더링 및 연결 설정 제거를 검사합니다. `npm test`는 Node 기본 테스트 러너로 인증 헤더·multipart·오류·요청 취소, 기본 웹캠 선택, 카메라 UUID 재사용과 소유권 확인, 중지 즉시 웹캠 해제, 준비 취소와 지연된 서버 응답 정리, 프레임 순차 전송과 실패 정리를 검사합니다. 실제 카메라·Supabase·Gemini 통합은 해당 실행 환경에서 별도로 확인해야 합니다.
