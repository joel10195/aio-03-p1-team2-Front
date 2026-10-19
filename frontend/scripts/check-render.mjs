import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { createApiClient, ApiError } from '../src/shared/api/client.js'

const require = createRequire(import.meta.url)
const output = await build({
  entryPoints: ['src/app/App.jsx'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  loader: { '.png': 'dataurl', '.css': 'empty' },
  define: { 'import.meta.env.VITE_API_BASE_URL': '"http://127.0.0.1:8000"' },
  external: ['react', 'react/*'],
})
const module = { exports: {} }
new Function('require', 'module', 'exports', output.outputFiles[0].text)(
  require,
  module,
  module.exports,
)
const App = module.exports.default

<<<<<<< HEAD
async function component(path) {
  if (modules.has(path)) return modules.get(path)
  const output = await build({ entryPoints: [path], bundle: true, write: false, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.jpg': 'dataurl' }, define: { 'import.meta.env': '{}' }, external: ['react', 'react/*'] })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', output.outputFiles[0].text)(require, module, module.exports)
  modules.set(path, module.exports.default)
  return module.exports.default
=======
const user = {
  id: 'member-1',
  email: 'member@example.com',
  display_name: '회원',
  role: 'user',
  status: 'active',
  created_at: '2026-10-19T00:00:00Z',
}
const firstFeedback = {
  id: 1,
  user_id: user.id,
  title: '첫 의견',
  kind: 'suggestion',
  content: '개선해 주세요',
  status: 'pending',
  admin_note: null,
  created_at: '2026-10-19T00:00:00Z',
}
let calls = []
let overrides = {}
let feedback = []
let account = { ...user }
let currentRole = 'user'
globalThis.window = { confirm: () => true }

function mockApi(role = 'user') {
  calls = []
  overrides = {}
  feedback = [{ ...firstFeedback }]
  account = { ...user }
  currentRole = role
  globalThis.fetch = async (url, options = {}) => {
    const parsed = new URL(url)
    const path = parsed.pathname
    const method = options.method || 'GET'
    calls.push({ path, method, options, query: parsed.searchParams })
    assert.ok(!/motion|vision|gemini|preview-ticket|frames/.test(path), `Out-of-scope API: ${path}`)
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    const custom = overrides[`${method} ${path}`]
    if (custom) return custom(options, parsed)
    const body = options.body ? JSON.parse(options.body) : null
    if (path === '/api/auth/login')
      return Response.json({ access_token: 'test-token', expires_in: 3600 })
    if (path === '/api/auth/register')
      return Response.json({ user_id: user.id, email_confirmation_required: true }, { status: 201 })
    if (path === '/api/auth/me') return Response.json({ id: user.id, role: currentRole })
    assert.equal(options.headers.Authorization, 'Bearer test-token')
    if (path === '/api/users/me') {
      if (method === 'PATCH') account = { ...account, ...body }
      return Response.json(account)
    }
    if (path === '/api/notifications')
      return Response.json({
        items: [{ id: 1, message: '기존 알림', created_at: user.created_at }],
        total: 1,
      })
    if (path === '/api/admin/users') return Response.json({ items: [account], total: 41 })
    if (path === `/api/admin/users/${user.id}` && method === 'PATCH') {
      account = { ...account, ...body }
      return Response.json(account)
    }
    if (path === '/api/admin/audit-logs')
      return Response.json({
        items: [{ id: 10, target_type: 'feedback', action: 'update', created_at: user.created_at }],
        total: 1,
      })
    if (/^\/api\/(admin\/)?feedback(?:\/\d+)?$/.test(path)) {
      const id = Number(path.split('/').at(-1))
      if (method === 'POST') feedback.unshift({ ...firstFeedback, ...body, id: 2 })
      if (method === 'PATCH')
        feedback = feedback.map((item) => (item.id === id ? { ...item, ...body } : item))
      if (method === 'DELETE') {
        feedback = feedback.filter((item) => item.id !== id)
        return new Response(null, { status: 204 })
      }
      let items = feedback
      if (parsed.searchParams.get('kind'))
        items = items.filter((item) => item.kind === parsed.searchParams.get('kind'))
      if (parsed.searchParams.get('status'))
        items = items.filter((item) => item.status === parsed.searchParams.get('status'))
      return Response.json({ items, total: items.length, limit: 20, offset: 0 })
    }
    assert.fail(`Unexpected API: ${method} ${path}`)
  }
>>>>>>> upstream/main
}

function text(node) {
  if (node == null) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(text).join('')
  return text(node.children)
}
const screen = (view) => text(view.toJSON())
const findButton = (view, label) => {
  const node = view.root
    .findAllByType('button')
    .find((button) => text(button.props.children) === label)
  assert.ok(node, `Missing button: ${label}`)
  return node
}
async function click(view, label) {
  await act(async () => {
    findButton(view, label).props.onClick?.()
  })
}
async function change(view, props, value) {
  await act(async () => view.root.findByProps(props).props.onChange({ target: { value } }))
}
async function submit(view) {
  await act(async () => view.root.findByType('form').props.onSubmit({ preventDefault() {} }))
}
async function mount() {
  let view
  await act(async () => {
    view = create(createElement(App))
  })
  return view
}
async function unmount(view) {
  await act(async () => view.unmount())
}
async function login(role = 'user') {
  mockApi(role)
  const view = await mount()
  assert.equal(calls.length, 0, 'Landing must not request protected data')
  await click(view, '로그인')
  await change(view, { id: 'login-email' }, user.email)
  await change(view, { id: 'login-password' }, 'password-for-test')
  await submit(view)
  assert.equal(
    calls.find((call) => call.path === '/api/auth/me').options.headers.Authorization,
    'Bearer test-token',
  )
  return view
}

<<<<<<< HEAD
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
=======
let view = await login()
assert.ok(screen(view).includes('실시간 영상은 준비 중입니다'))
assert.ok(screen(view).includes('기존 알림'))
await click(view, '고객 피드백')
assert.ok(screen(view).includes('첫 의견'))
assert.equal(
  view.root.findAllByProps({ className: 'dashboard-top' }).length,
  1,
  'Feedback must use the common header',
)
assert.equal(view.root.findAllByProps({ 'aria-label': '페이지 메뉴' }).length, 1)
await click(view, '+ 피드백 작성')
await change(view, { id: 'feedback-title' }, '새 의견')
await change(view, { id: 'feedback-content' }, '새 내용')
await submit(view)
assert.ok(screen(view).includes('피드백을 등록했어요'))
assert.equal(feedback[0].title, '새 의견')
await click(view, '수정')
await change(view, { id: 'feedback-title' }, '수정된 의견')
await submit(view)
assert.equal(feedback[0].title, '수정된 의견')
await click(view, '삭제')
assert.equal(feedback.length, 1)
await change(view, { 'aria-label': '유형 필터' }, 'false_negative')
assert.ok(screen(view).includes('조건에 맞는 피드백이 없어요'))
await click(view, '나의 프로필')
assert.ok(
  view.root.findAllByType('input').some((node) => node.props.value === user.email),
  'Can navigate directly out of feedback',
)
await act(async () =>
  view.root.findAllByType('input')[1].props.onChange({ target: { value: '변경 이름' } }),
)
overrides['PATCH /api/users/me'] = () =>
  Response.json({ detail: [{ msg: '저장 검증 오류' }] }, { status: 422 })
await submit(view)
assert.ok(screen(view).includes('저장 검증 오류'))
delete overrides['PATCH /api/users/me']
await submit(view)
assert.equal(account.display_name, '변경 이름')
await click(view, '이벤트 로그')
assert.ok(screen(view).includes('준비 중'))
await click(view, '로그아웃')
assert.ok(screen(view).includes('내 카메라 확인하기'))
await unmount(view)
console.log(
  'PASS user login, feedback CRUD/filtering, shared navigation and profile errors/success',
)

view = await login('admin')
assert.ok(screen(view).includes('41명'), 'Overview uses the API total')
await click(view, '계정 관리')
assert.ok(screen(view).includes(user.email))
await change(view, { 'aria-label': `${user.email} 상태` }, 'inactive')
assert.equal(account.status, 'inactive')
assert.ok(screen(view).includes('사용자 정보를 저장했어요'))
await click(view, '다음')
assert.ok(
  calls.some((call) => call.path === '/api/admin/users' && call.query.get('offset') === '20'),
)
await click(view, '고객 피드백 관리')
assert.ok(calls.some((call) => call.path === '/api/admin/feedback'))
await click(view, '처리')
await change(view, { id: 'process-status' }, 'resolved')
await change(view, { id: 'admin-note' }, '확인했습니다')
await submit(view)
assert.equal(feedback[0].status, 'resolved')
assert.equal(feedback[0].admin_note, '확인했습니다')
await click(view, '내 피드백')
assert.ok(findButton(view, '+ 피드백 작성'))
await click(view, '전체 피드백')
await click(view, '감사 로그')
assert.ok(screen(view).includes('feedback'))
assert.ok(screen(view).includes('update'))
await unmount(view)
console.log('PASS admin user updates/pagination, feedback processing/scope and audit logs')

mockApi()
view = await mount()
await click(view, '로그인')
await click(view, '회원가입')
await change(view, { id: 'login-email' }, user.email)
await change(view, { id: 'login-password' }, 'password-for-test')
await change(view, { id: 'login-password-confirm' }, 'different-password')
await submit(view)
assert.ok(screen(view).includes('서로 일치하지 않습니다'))
assert.ok(!calls.some((call) => call.path === '/api/auth/register'))
await change(view, { id: 'login-password-confirm' }, 'password-for-test')
await submit(view)
assert.ok(screen(view).includes('이메일 인증 후 로그인'))
await unmount(view)

view = await login()
overrides['GET /api/feedback'] = () => Response.json({ detail: 'Expired' }, { status: 401 })
await click(view, '고객 피드백')
assert.ok(screen(view).includes('로그인이 만료되었습니다'))
assert.ok(view.root.findByProps({ id: 'login-email' }))
await unmount(view)
console.log('PASS registration validation/confirmation and protected API expiry')

view = await login()
let pendingSignal
let finishProfile
// A late response after navigation must not update a different page.
overrides['GET /api/users/me'] = (options) => {
  pendingSignal = options.signal
  return new Promise((resolve) => {
    finishProfile = resolve
  })
}
await click(view, '나의 프로필')
await click(view, '고객 피드백')
assert.equal(pendingSignal.aborted, true)
await act(async () => finishProfile(Response.json(user)))
assert.ok(screen(view).includes('첫 의견'))
await unmount(view)
console.log('PASS cancellation on page navigation')

const request = createApiClient('http://127.0.0.1:8000/', 'test-token')
globalThis.fetch = async () =>
  Response.json({ error: { message: '서버 처리 오류' } }, { status: 503 })
await assert.rejects(
  request('/api/users/me'),
  (error) =>
    error instanceof ApiError && error.status === 503 && error.message === '서버 처리 오류',
)
globalThis.fetch = async () => {
  throw new TypeError('Failed to fetch')
>>>>>>> upstream/main
}
await assert.rejects(request('/api/users/me'), /서버에 연결할 수 없어요/)
globalThis.fetch = async (_url, options) =>
  new Promise((_resolve, reject) => {
    options.signal.addEventListener(
      'abort',
      () => reject(new DOMException('Aborted', 'AbortError')),
      { once: true },
    )
  })
const controller = new AbortController()
const pending = request('/api/users/me', { signal: controller.signal })
controller.abort()
await assert.rejects(pending, (error) => error.name === 'AbortError')
console.log('PASS shared client error handling and cancellation')
console.log(
  'All production interaction checks passed. Live backend and browser layout are separate checks.',
)
