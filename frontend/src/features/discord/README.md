# Discord 컴포넌트 (App 통합 전)

기존 auth/profile/App/shared 코드를 변경하지 않고 feature 안에서 구현·검증합니다.
새 의존성을 추가하지 않으며 HTTP는 기존 `shared/api/client.js`를 재사용합니다.

## 통합 시 전달할 값

- `createDiscordApi(baseUrl, accessToken)` 인스턴스를 `useMemo`로 유지합니다. 로그인 전에는 빈 토큰을 사용합니다.
- `api.config()`의 `auth_ready`가 true일 때 `DiscordLoginButton`을 로그인 화면 슬롯에 넣습니다.
- `DiscordSettings`는 `{api,onUnauthorized}`만 받습니다. App에서 프로필 화면 슬롯에 전달합니다.
- App 최상단에서 `/auth/discord/callback`이면 `DiscordCallback`을 렌더합니다. 기존 세션을 복원한 후 link용 api를 전달해야 합니다.
- `onComplete(result)`에서 기존 `/api/auth/me` 확인과 세션 저장을 거쳐 `result.tokens`를 반영합니다. 이 feature가 전역 로그인 상태를 직접 수정하지 않습니다.
- OAuth를 취소한 경우 기존 로그인은 유지하고 `onBack`에서 로그인/프로필로 돌아갑니다.
- DM의 `/?event=...`는 `readDiscordEventLink(location.href)`로 읽고, 로그인 전이면 보관했다가 로그인 후 기존 `EventDetailDialog`를 엽니다. API의 소유권 검사는 그대로 둡니다.

인증 진행 정보는 같은 탭의 sessionStorage에 보관합니다. 다른 탭·만료·저장소 차단 시 임의로 코드를 교환하지 않습니다.
code는 URL에서 지우며, 봇 토큰·OAuth Client Secret은 프론트 설정에 포함하지 않습니다.

## 검증

`frontend/`에서:

```sh
node --test src/features/discord/discord.test.mjs
npm run build
```

기존 package.json의 scripts는 수정하지 않았으므로 신규 테스트는 위 명령으로 별도 실행합니다.
`preview.html`/`preview.jsx`는 가짜 API를 쓰는 컴포넌트 검증 화면입니다. 실제 로그인·DM 발송을 하지 않습니다.
Vite 개발 서버에서 `/src/features/discord/preview.html`로 열면 미연결/연결됨/DM 차단/조회 실패/유일한 로그인 수단 상태를 확인할 수 있습니다.
실제 App 빌드에는 import되지 않습니다.
