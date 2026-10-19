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
  const output = await build({ entryPoints: [path], bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.jpg': 'dataurl' }, define: { 'import.meta.env': '{}' }, external: ['react', 'react/*'] })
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

const appHtml = await check('src/app/App.jsx', {}, ['우리집 노트캠', '페이지 메뉴', '실시간 보기', '예시 데이터'])
for (const removed of ['비전 API 연결 설정', 'access token', '등록 카메라 UUID', '<select']) assert.ok(!appHtml.includes(removed), `Removed setting rendered: ${removed}`)
for (const page of ['profile', 'status', 'events', 'feedback']) {
  location.hash = `#${page}`
  await check('src/app/App.jsx', {}, ['aria-current="page"'])
}
const liveHtml = await check('src/features/live/LivePage.jsx', {}, ['최근 움직임', 'aria-label="카메라 녹화"', 'record-control', '분석 설정'])
for (const removed of ['<h1', '기본 웹캠</h2>', '브라우저의 기본 카메라를 자동으로 연결합니다.', 'profile-body vision-actions', '받은 프레임', '감지 대기', '음성 수집 안 함', 'stream-foot', '추천 질문', '촬영 종료', '카메라 등록', '웹캠 끄기']) assert.ok(!liveHtml.includes(removed), `Removed live content rendered: ${removed}`)
const settingsHtml = await check('src/features/live/QuestionSettingsDialog.jsx', { request: async () => ({ questions: [] }), onClose() {} }, ['분석 설정', '분석할 질문', '직접 질문 추가', '질문 저장'])
assert.ok(!settingsHtml.includes('추천 질문') && !settingsHtml.includes('type="checkbox"'), 'Recommended question controls must be removed')
const eventsHtml = await check('src/features/events/EventsPage.jsx', {}, ['이벤트 로그', '분석 결과', 'colSpan="3"'])
for (const removed of ['최근 사건', '종료·중단된 사건 최근 20건', '10초마다 자동 갱신']) assert.ok(!eventsHtml.includes(removed), `Removed events copy rendered: ${removed}`)
assert.ok(!eventsHtml.includes('새로고침'), 'Manual refresh button must be removed')
assert.ok(!eventsHtml.includes('촬영 상태'), 'Capture status column must be removed')
assert.ok(!eventsHtml.includes('>상세</th>'), 'Detail column heading must be removed')
await check('src/features/events/EventDetailDialog.jsx', { eventId: 'test-event', onClose() {} }, ['사건 상세', '촬영 사진', 'test-event'])
for (const admin of [false, true]) {
  await check('src/features/overview/OverviewPage.jsx', { admin }, ['운영현황', '<svg', admin ? '24명' : '18건'])
  await check('src/features/events/EventsPage.jsx', { admin }, ['이벤트 로그', '분석 결과', '로그인 후'])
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
console.log('All render checks passed. Browser interaction and layout checks are separate.')
