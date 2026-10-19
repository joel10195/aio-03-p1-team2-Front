import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Server rendering catches module, JSX and initial-state errors without a browser.
// The application bundle uses the same React instance as the renderer.
const storage = new Map()
globalThis.window = { localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } }
globalThis.location = { hash: '' }
const require = createRequire(import.meta.url)
const modules = new Map()

async function component(path) {
  if (modules.has(path)) return modules.get(path)
  const output = await build({ entryPoints: [path], bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.jpg': 'dataurl', '.png': 'dataurl', '.css': 'empty' }, define: { 'import.meta.env.VITE_API_BASE_URL': '"http://127.0.0.1:8000"' }, external: ['react', 'react/*'] })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', output.outputFiles[0].text)(require, module, module.exports)
  modules.set(path, module.exports.default)
  return module.exports.default
}

async function check(path, props, expected) {
  const Component = await component(path)
  const html = renderToStaticMarkup(createElement(Component, props))
  for (const text of expected) assert.ok(html.includes(text), `${path}: missing ${text}`)
  assert.ok(!html.includes('[object Object]'), `${path}: unexpected object rendered`)
  console.log(`PASS ${path} ${props?.admin ? '(admin)' : ''}`)
  return html
}

await check('src/app/PreviewApp.jsx', {}, ['우리집 노트캠', '페이지 메뉴', '실시간 보기', '예시 데이터'])
for (const page of ['profile', 'status', 'events', 'feedback']) {
  location.hash = `#${page}`
  await check('src/app/PreviewApp.jsx', {}, ['aria-current="page"'])
}
await check('src/features/live/LivePage.jsx', { admin: false }, ['거실', '최근 움직임', '커튼 움직임'])
await check('src/features/live/LivePage.jsx', { admin: true }, ['카메라 선택', 'user02 · 현관'])
for (const admin of [false, true]) {
  await check('src/features/overview/OverviewPage.jsx', { admin }, ['운영현황', '<svg', admin ? '24명' : '18건'])
  await check('src/features/events/EventsPage.jsx', { admin }, ['이벤트 로그', admin ? '분석 요청 한도 초과' : '사람 형태의 움직임 감지'])
  await check('src/features/feedback/FeedbackPage.jsx', { admin }, ['고객 피드백', admin ? '처리 상태' : '+ 피드백 작성'])
}
await check('src/features/profile/ProfilePage.jsx', { profile: { name: '희래', email: 'heerae@example.com' } }, ['나의 프로필', 'heerae@example.com', 'disabled'])
await check('src/features/accounts/AccountsPage.jsx', {}, ['계정 관리', 'user01@example.com', '+ 계정 추가'])
await check('src/features/notifications/NotificationDialog.jsx', { open: true, onClose() {} }, ['움직임 알림', 'data:image/jpeg;base64,', '거실에서 움직임이 감지됐어요.'])
await check('src/features/feedback/FeedbackForm.jsx', {}, ['피드백 작성', '피드백 제목', '피드백 내용'])
await check('src/features/accounts/AccountForm.jsx', { accounts: [] }, ['계정 추가', 'account-email'])
storage.set('notecam:feedback:v1', '[]')
storage.set('notecam:events:v1', '[]')
storage.set('notecam:accounts:v1', '[]')
await check('src/features/feedback/FeedbackPage.jsx', { admin: false }, ['작성한 피드백이 없어요'])
await check('src/features/feedback/FeedbackPage.jsx', { admin: true }, ['등록된 피드백이 없어요'])
await check('src/features/events/EventsPage.jsx', { admin: false }, ['표시할 이벤트가 없어요'])
await check('src/features/accounts/AccountsPage.jsx', {}, ['등록된 계정이 없어요'])
// Also cover the components reached by main.jsx; preview-only checks are insufficient.
location.hash = ''
await check('src/features/auth/AuthApp.jsx', {}, ['로그인', '우리집 노트캠'])
await check('src/app/Dashboard.jsx', { accessToken: 'render-test', user: { role: 'user' }, apiBaseUrl: 'http://127.0.0.1:8000' }, ['일반 사용자 메뉴', '아직 연결된 영상이 없어요.', '최근 이벤트'])
const userProfileHtml = await check('src/features/profile/UserProfilePanel.jsx', { resource: { data: { id: 'render-user', email: 'member@example.com', display_name: '사용자' }, loading: false, error: '' } }, ['member@example.com', '표시 이름'])
assert.match(userProfileHtml, /maxlength="40"/i)
assert.match(userProfileHtml, /readonly/i)
await check('src/features/profile/UserProfilePanel.jsx', { resource: { data: null, loading: true, error: '' } }, ['프로필을 불러오고 있어요'])
await check('src/features/profile/UserProfilePanel.jsx', { resource: { data: null, loading: false, error: '프로필 조회 오류' } }, ['프로필 조회 오류', '다시 시도'])
await import('./check-user-api.mjs')
console.log('All render and API contract checks passed. Run check:user:browser for browser interactions and layout.')
