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
  // [UI-06] 기능·역할: API 응답에 내부 메모가 포함된 상황을 재현합니다. 수행 이유: 일반 사용자 화면의 메모 비노출을 검증합니다.
  admin_note: '관리자 내부 메모',
  created_at: '2026-10-19T00:00:00Z',
}
let calls = []
let overrides = {}
let feedback = []
let account = { ...user }
let currentRole = 'user'
<<<<<<< Updated upstream
const sessionStorage = new Map()
globalThis.window = {
  confirm: () => true,
  sessionStorage: {
    getItem: (key) => sessionStorage.get(key) ?? null,
    setItem: (key, value) => sessionStorage.set(key, value),
    removeItem: (key) => sessionStorage.delete(key),
  },
}
=======
let nextFeedbackId = 2
globalThis.window = { confirm: () => true }
>>>>>>> Stashed changes
globalThis.document = { hidden: false }

function mockApi(role = 'user') {
  sessionStorage.clear()
  calls = []
  overrides = {}
  feedback = [{ ...firstFeedback }]
  account = { ...user }
  currentRole = role
  nextFeedbackId = 2
  window.confirm = () => true
  globalThis.fetch = async (url, options = {}) => {
    const parsed = new URL(url)
    const path = parsed.pathname
    const method = options.method || 'GET'
    calls.push({ path, method, options, query: parsed.searchParams })
    if (options.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    const custom = overrides[`${method} ${path}`]
    if (custom) return custom(options, parsed)
    const body = options.body ? JSON.parse(options.body) : null
    if (path === '/api/auth/login')
      return Response.json({
        access_token: 'test-token',
        refresh_token: 'not-for-storage',
        expires_in: 3600,
      })
    if (path === '/api/auth/register')
      return Response.json({ user_id: user.id, email_confirmation_required: true }, { status: 201 })
    if (path === '/api/auth/me') return Response.json({ id: user.id, role: currentRole })
    assert.equal(options.headers.Authorization, 'Bearer test-token')
    if (path === '/api/users/me') {
      if (method === 'PATCH') account = { ...account, ...body }
      return Response.json(account)
    }
    if (path === '/api/motion/events') return Response.json([])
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
      if (method === 'POST') feedback.unshift({ ...firstFeedback, ...body, id: nextFeedbackId++ })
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
      // [UI-10] 기능·역할: 실제 목록처럼 필터·페이지 범위를 반영합니다. 수행 이유: 마지막 페이지의 수정·삭제 후 보정을 검증합니다.
      const limit = Number(parsed.searchParams.get('limit') || 20)
      const offset = Number(parsed.searchParams.get('offset') || 0)
      return Response.json({
        items: items.slice(offset, offset + limit),
        total: items.length,
        limit,
        offset,
      })
    }
    assert.fail(`Unexpected API: ${method} ${path}`)
  }
}

function text(node) {
  if (node == null) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(text).join('')
  return text(node.children)
}
const screen = (view) => text(view.toJSON())
// [UI-06] 기능·역할: 기존 화면 검사로 역할 공통 표를 확인합니다. 수행 이유: 새 검사 도구 없이 컬럼 순서와 권한 분리를 검증합니다.
const feedbackColumns = ['작성일', '사용자', '유형', '내용', '처리 상태', '작업']
const logColumns = ['대상', '내용', '시간', '작업']
function tableColumns(view, label) {
  const table = view.root.findAllByType('table').find((node) => node.props['aria-label'] === label)
  assert.ok(table, `Missing table: ${label}`)
  return table.findAllByType('th').map((node) => text(node.props.children))
}
const findButton = (view, label) => {
  // [UI-10] 기능·역할: 현재 보이는 화면의 버튼만 선택합니다. 수행 이유: 숨겨진 실시간 화면의 같은 이름 버튼을 누르는 잘못된 검사를 방지합니다.
  const visible = (node) => {
    for (let current = node; current; current = current.parent) {
      if (current.props?.hidden) return false
    }
    return true
  }
  const node = view.root
    .findAllByType('button')
    .find((button) => visible(button) && text(button.props.children) === label)
  assert.ok(node, `Missing button: ${label}`)
  return node
}
async function click(view, label) {
  await act(async () => {
    findButton(view, label).props.onClick?.()
  })
}
async function clickHome(view) {
  await act(async () => {
    view.root.findByProps({ 'aria-label': '홈으로 이동' }).props.onClick?.()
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

let view = await login()
assert.ok(screen(view).includes('실시간 보기'))
assert.ok(screen(view).includes('녹화 버튼을 눌러 시작하세요.'))
assert.ok(screen(view).includes('최근 움직임'))
assert.ok(screen(view).includes('기존 알림'))
assert.ok(screen(view).includes('카메라 영상'))
assert.ok(!screen(view).includes('계정 관리'))
await click(view, '운영현황')
assert.ok(screen(view).includes('내 피드백1건'))
assert.ok(!screen(view).includes('전체 사용자'))
assert.ok(!calls.some((call) => call.path.startsWith('/api/admin/')))
await click(view, '고객 피드백')
assert.ok(screen(view).includes('첫 의견'))
assert.deepEqual(tableColumns(view, '고객 피드백'), feedbackColumns)
assert.ok(!screen(view).includes('관리자 내부 메모'))
assert.ok(!view.root.findAllByType('button').some((node) => text(node.props.children) === '처리'))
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
assert.equal(view.root.findAllByProps({ id: 'admin-note' }).length, 0)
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
assert.ok(screen(view).includes('표시할 이벤트가 없어요.'))
assert.deepEqual(tableColumns(view, '내 이벤트 기록'), logColumns)
assert.ok(
  calls.some(
    (call) => call.path === '/api/motion/events' && call.query.get('finished_only') === 'true',
  ),
)
assert.ok(!calls.some((call) => call.path.startsWith('/api/admin/')))
await click(view, '로그아웃')
assert.ok(screen(view).includes('내 카메라 확인하기'))
await unmount(view)
console.log(
  'PASS user login, feedback CRUD/filtering, shared navigation and profile errors/success',
)

view = await login('admin')
assert.ok(screen(view).includes('41명'), 'Overview uses the API total')
assert.ok(screen(view).includes('전체 피드백1건'))
assert.ok(
  calls.some((call) => call.path === '/api/admin/feedback' && call.query.get('limit') === '1'),
)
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
assert.deepEqual(tableColumns(view, '고객 피드백'), feedbackColumns)
assert.ok(screen(view).includes('관리자 내부 메모'))
await click(view, '처리')
await change(view, { id: 'process-status' }, 'resolved')
await change(view, { id: 'admin-note' }, '확인했습니다')
await submit(view)
assert.equal(feedback[0].status, 'resolved')
assert.equal(feedback[0].admin_note, '확인했습니다')
await click(view, '내 피드백')
assert.ok(findButton(view, '+ 피드백 작성'))
assert.deepEqual(tableColumns(view, '고객 피드백'), feedbackColumns)
assert.ok(!view.root.findAllByType('button').some((node) => text(node.props.children) === '처리'))
await click(view, '전체 피드백')
await click(view, '감사 로그')
assert.ok(screen(view).includes('feedback'))
assert.ok(screen(view).includes('update'))
assert.deepEqual(tableColumns(view, '관리자 감사 기록'), logColumns)
assert.ok(
  !view.root
    .findAllByType('button')
    .some((node) => ['수정', '삭제'].includes(text(node.props.children))),
)
await click(view, '나의 프로필')
assert.ok(view.root.findAllByType('input').some((node) => node.props.value === user.email))
assert.ok(calls.some((call) => call.path === '/api/users/me'))
await click(view, '실시간 보기')
assert.ok(screen(view).includes('카메라 영상'))
assert.equal(view.root.findByProps({ 'aria-label': '실시간 카메라' }).props.hidden, false)
await unmount(view)
console.log('PASS admin user updates/pagination, feedback processing/scope and audit logs')

// [UI-06] 기능·역할: 지표 조회 실패를 확인합니다. 수행 이유: 실제 수치를 받지 못했을 때 0건으로 대체하지 않도록 합니다.
view = await login()
overrides['GET /api/feedback'] = () =>
  Response.json({ detail: '피드백 통계 조회 실패' }, { status: 503 })
await click(view, '운영현황')
assert.ok(screen(view).includes('피드백 통계 조회 실패'))
assert.equal(
  view.root.findByProps({ className: 'metric-grid' }).findAllByProps({ className: 'metric' })
    .length,
  0,
  'Failed statistics must not display a fabricated zero',
)
assert.ok(!calls.some((call) => call.path.startsWith('/api/admin/')))
// [UI-06] 기능·역할: 본인 사건의 실제 행과 상세 보기 작업을 확인합니다. 수행 이유: 공통 컬럼으로 옮긴 뒤에도 분석 결과와 상세 진입을 보존합니다.
overrides['GET /api/motion/events'] = () =>
  Response.json([
    {
      id: 'own-event',
      detected_at: user.created_at,
      questions: [{ id: 'question-1', question: '움직임이 있나요?' }],
      analysis_status: 'succeeded',
      result: {
        items: [
          {
            question_id: 'question-1',
            verdict: 'confirmed',
            summary: '사람의 움직임이 확인됩니다.',
          },
        ],
      },
    },
  ])
await click(view, '이벤트 로그')
const eventTable = view.root
  .findAllByType('table')
  .find((node) => node.props['aria-label'] === '내 이벤트 기록')
const eventCells = eventTable.findAllByType('td')
assert.equal(text(eventCells[0].props.children), 'own-event')
assert.ok(text(eventCells[1]).includes('움직임이 있나요?'))
assert.equal(eventCells[2].findByType('time').props.dateTime, user.created_at)
assert.equal(eventCells[3].findByType('button').props['aria-haspopup'], 'dialog')
assert.ok(
  !eventTable
    .findAllByType('button')
    .some((node) => ['수정', '삭제'].includes(text(node.props.children))),
)
await unmount(view)
console.log(
  'PASS common table columns, private admin notes, scoped metrics and unavailable statistics',
)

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
assert.equal(sessionStorage.size, 0)
assert.ok(view.root.findByProps({ id: 'login-email' }))
await unmount(view)
console.log('PASS registration validation/confirmation and protected API expiry')

mockApi()
view = await mount()
await click(view, '로그인')
await click(view, '회원가입')
await change(view, { id: 'login-password' }, 'private-password')
assert.equal(view.root.findAllByProps({ className: 'login-home' }).length, 0)
await act(async () => view.root.findByProps({ className: 'login-brand' }).props.onClick())
assert.ok(screen(view).includes('내 카메라 확인하기'))
await click(view, '로그인')
assert.equal(view.root.findByProps({ id: 'login-password' }).props.value, '')
assert.ok(screen(view).includes('계정으로 로그인하고'))
await unmount(view)

view = await login()
await click(view, '고객 피드백')
const loginCount = calls.filter((call) => call.path === '/api/auth/login').length
await clickHome(view)
assert.ok(screen(view).includes('서비스 화면으로 돌아가기'))
assert.ok(findButton(view, '로그아웃'))
await act(async () => view.root.findByProps({ className: 'landing-cta' }).props.onClick())
assert.equal(view.root.findByProps({ 'aria-label': '실시간 카메라' }).props.hidden, false)
assert.equal(findButton(view, '실시간 보기').props['aria-current'], 'page')
assert.equal(calls.filter((call) => call.path === '/api/auth/login').length, loginCount)
await clickHome(view)
await click(view, '로그아웃')
assert.ok(findButton(view, '로그인'))
assert.ok(screen(view).includes('내 카메라 확인하기'))
await unmount(view)
console.log('PASS NoteCam home button, authenticated home round trip and landing logout')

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

const sessionKey = 'notecam:session:v1:http://127.0.0.1:8000'
const seedSession = () =>
  sessionStorage.set(
    sessionKey,
    JSON.stringify({
      accessToken: 'test-token',
      expiresAt: Date.now() + 3600000,
    }),
  )

for (const role of ['user', 'admin']) {
  view = await login(role)
  const saved = JSON.parse(sessionStorage.get(sessionKey))
  assert.deepEqual(Object.keys(saved).sort(), ['accessToken', 'expiresAt'])
  assert.ok(saved.expiresAt > Date.now())
  assert.ok(!sessionStorage.get(sessionKey).includes('not-for-storage'))
  assert.ok(!sessionStorage.get(sessionKey).includes('password-for-test'))
  await unmount(view)
  calls = []
  view = await mount()
  assert.equal(calls.filter((call) => call.path === '/api/auth/login').length, 0)
  assert.equal(
    calls.find((call) => call.path === '/api/auth/me').options.headers.Authorization,
    'Bearer test-token',
  )
  assert.equal(view.root.findAllByProps({ className: 'dashboard-top' }).length, 1)
  assert.equal(
    view.root.findAllByType('button').some((node) => text(node.props.children) === '계정 관리'),
    role === 'admin',
  )
  await click(view, '로그아웃')
  assert.equal(sessionStorage.size, 0)
  await unmount(view)
}
console.log('PASS user/admin reload restoration, token-only storage and logout cleanup')

mockApi()
seedSession()
// Even an old or tampered role in storage must not grant administrator UI access.
sessionStorage.set(
  sessionKey,
  JSON.stringify({ ...JSON.parse(sessionStorage.get(sessionKey)), role: 'admin' }),
)
let finishRestore
overrides['GET /api/auth/me'] = () =>
  new Promise((resolve) => {
    finishRestore = resolve
  })
view = await mount()
assert.ok(screen(view).includes('로그인 상태를 확인하고 있어요'))
assert.deepEqual(
  calls.map((call) => call.path),
  ['/api/auth/me'],
)
await act(async () => finishRestore(Response.json({ id: user.id, role: 'user' })))
assert.equal(
  view.root.findAllByType('button').some((node) => text(node.props.children) === '계정 관리'),
  false,
)
await unmount(view)
console.log('PASS server role verification before rendering protected pages')

mockApi()
seedSession()
let restoreSignal
overrides['GET /api/auth/me'] = (options) => {
  restoreSignal = options.signal
  return new Promise((resolve) => {
    finishRestore = resolve
  })
}
view = await mount()
await unmount(view)
assert.equal(restoreSignal.aborted, true)
await act(async () => finishRestore(Response.json({ detail: 'Late rejection' }, { status: 401 })))
assert.ok(sessionStorage.has(sessionKey), 'A cancelled restore must not clear a subsequent session')
console.log('PASS cancelled restoration ignores late authentication responses')

for (const status of [401, 403]) {
  mockApi()
  seedSession()
  overrides['GET /api/auth/me'] = () => Response.json({ detail: 'Rejected' }, { status })
  view = await mount()
  assert.equal(sessionStorage.size, 0)
  assert.ok(view.root.findByProps({ id: 'login-email' }))
  assert.ok(screen(view).includes('로그인이 만료되었습니다'))
  assert.deepEqual(
    calls.map((call) => call.path),
    ['/api/auth/me'],
  )
  await unmount(view)
}

for (const value of [
  'broken-json',
  JSON.stringify({ accessToken: 'test-token', expiresAt: Date.now() - 1 }),
]) {
  mockApi()
  sessionStorage.set(sessionKey, value)
  view = await mount()
  assert.equal(sessionStorage.size, 0)
  assert.equal(calls.length, 0)
  assert.ok(screen(view).includes('내 카메라 확인하기'))
  await unmount(view)
}
console.log('PASS unauthorized, expired and malformed saved-session cleanup')

mockApi()
seedSession()
overrides['GET /api/auth/me'] = () => Response.json({ detail: 'Unavailable' }, { status: 503 })
view = await mount()
assert.ok(screen(view).includes('로그인 상태를 확인하지 못했어요'))
assert.ok(sessionStorage.has(sessionKey))
assert.deepEqual(
  calls.map((call) => call.path),
  ['/api/auth/me'],
)
delete overrides['GET /api/auth/me']
await click(view, '다시 시도')
assert.equal(view.root.findAllByProps({ className: 'dashboard-top' }).length, 1)
await unmount(view)

mockApi()
seedSession()
overrides['GET /api/auth/me'] = () => Response.json({ detail: 'Unavailable' }, { status: 503 })
view = await mount()
await click(view, '다시 로그인')
assert.equal(sessionStorage.size, 0)
assert.ok(view.root.findByProps({ id: 'login-email' }))
await unmount(view)
console.log('PASS temporary restoration failure retry and explicit sign-in fallback')

const originalNow = Date.now
const originalAddEventListener = window.addEventListener
const originalRemoveEventListener = window.removeEventListener
let focusHandler
let clock = originalNow()
try {
  Date.now = () => clock
  window.addEventListener = (event, handler) => {
    if (event === 'focus') focusHandler = handler
  }
  window.removeEventListener = (event, handler) => {
    if (event === 'focus' && focusHandler === handler) focusHandler = null
  }
  view = await login()
  clock += 3600001
  await act(async () => focusHandler())
  assert.equal(sessionStorage.size, 0)
  assert.ok(screen(view).includes('로그인이 만료되었습니다'))
  await unmount(view)
} finally {
  Date.now = originalNow
  window.addEventListener = originalAddEventListener
  window.removeEventListener = originalRemoveEventListener
}

const originalStorage = window.sessionStorage
try {
  window.sessionStorage = {
    getItem() {
      throw new Error('Storage blocked')
    },
    setItem() {
      throw new Error('Storage blocked')
    },
    removeItem() {
      throw new Error('Storage blocked')
    },
  }
  view = await login()
  assert.equal(view.root.findAllByProps({ className: 'dashboard-top' }).length, 1)
  await unmount(view)
} finally {
  window.sessionStorage = originalStorage
}
console.log('PASS active-session expiry and memory-only login when storage is blocked')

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

// [UI-10] 기능·역할: 기존 화면 검사에서 초안·프로필 변경·입력 경계·실패·페이지 보정을 확인합니다. 수행 이유: 일반 사용자 작업의 예외 상황을 재현합니다.
const profileInput = (current) =>
  current.root.findAllByType('input').find((node) => node.props.maxLength === 40)
async function changeName(current, value) {
  await act(async () => profileInput(current).props.onChange({ target: { value } }))
}
async function fillFeedback(current, title, content) {
  await change(current, { id: 'feedback-title' }, title)
  await change(current, { id: 'feedback-content' }, content)
}
async function rowAction(current, title, label) {
  const row = current.root.findAllByType('tr').find((node) => text(node).includes(title))
  assert.ok(row, `Missing feedback row: ${title}`)
  const button = row.findAllByType('button').find((node) => text(node.props.children) === label)
  assert.ok(button, `Missing row action: ${label}`)
  await act(async () => button.props.onClick())
}
const writes = () => calls.filter((call) => call.method !== 'GET').length
const pageLabel = (current) => text(current.root.findByProps({ 'aria-label': '목록 페이지' }))
const pageItems = (count) =>
  Array.from({ length: count }, (_, index) => ({
    ...firstFeedback,
    id: index + 1,
    title: `페이지 항목 ${index + 1}`,
    kind: 'false_positive',
  }))

view = await login()
await click(view, '나의 프로필')
await changeName(view, '미저장 이름')
await click(view, '고객 피드백')
feedback.push({ ...firstFeedback, id: 20, title: '두 번째 의견' })
await click(view, '새로고침')
const beforeDrafts = writes()
await click(view, '+ 피드백 작성')
await fillFeedback(view, '작성 중 제목', '작성 중 내용')
await click(view, '취소')
await click(view, '+ 피드백 작성')
assert.equal(view.root.findByProps({ id: 'feedback-title' }).props.value, '작성 중 제목')
await rowAction(view, '첫 의견', '수정')
await change(view, { id: 'feedback-content' }, '첫 항목 수정 초안')
await rowAction(view, '두 번째 의견', '수정')
await change(view, { id: 'feedback-content' }, '둘째 항목 수정 초안')
await rowAction(view, '첫 의견', '수정')
assert.equal(view.root.findByProps({ id: 'feedback-content' }).props.value, '첫 항목 수정 초안')
await click(view, '취소')
await rowAction(view, '두 번째 의견', '수정')
assert.equal(view.root.findByProps({ id: 'feedback-content' }).props.value, '둘째 항목 수정 초안')
await click(view, '+ 피드백 작성')
assert.equal(view.root.findByProps({ id: 'feedback-content' }).props.value, '작성 중 내용')
await click(view, '나의 프로필')
assert.equal(profileInput(view).props.value, '미저장 이름')
await clickHome(view)
await act(async () => view.root.findByProps({ className: 'landing-cta' }).props.onClick())
await click(view, '고객 피드백')
assert.equal(view.root.findByProps({ id: 'feedback-title' }).props.value, '작성 중 제목')
assert.equal(writes(), beforeDrafts, 'Draft restoration must not save automatically')
await click(view, '로그아웃')
await click(view, '로그인')
await change(view, { id: 'login-email' }, user.email)
await change(view, { id: 'login-password' }, 'password-for-test')
await submit(view)
await click(view, '나의 프로필')
assert.equal(profileInput(view).props.value, user.display_name)
await click(view, '고객 피드백')
assert.equal(view.root.findAllByProps({ id: 'feedback-title' }).length, 0)
await click(view, '+ 피드백 작성')
assert.equal(view.root.findByProps({ id: 'feedback-title' }).props.value, '')
await unmount(view)
console.log('PASS drafts survive navigation/home/cancel/item switching and clear on logout')

view = await login()
await click(view, '나의 프로필')
assert.equal(findButton(view, '저장').props.disabled, true)
assert.equal(findButton(view, '원래 값으로 되돌리기').props.disabled, true)
await changeName(view, ` ${user.display_name} `)
assert.equal(findButton(view, '저장').props.disabled, true)
await click(view, '원래 값으로 되돌리기')
assert.equal(profileInput(view).props.value, user.display_name)
for (const invalid of ['', '   ', '가'.repeat(41)]) {
  await changeName(view, invalid)
  const before = writes()
  await submit(view)
  assert.equal(writes(), before)
  assert.ok(screen(view).includes('표시 이름은 1~40자'))
}
for (const valid of ['가', '가'.repeat(40)]) {
  await changeName(view, valid)
  await submit(view)
  assert.equal(account.display_name, valid)
  assert.equal(findButton(view, '저장').props.disabled, true)
}
await changeName(view, '저장 실패 초안')
overrides['PATCH /api/users/me'] = () =>
  Response.json({ detail: '프로필 저장 실패' }, { status: 503 })
await submit(view)
assert.equal(profileInput(view).props.value, '저장 실패 초안')
await click(view, '고객 피드백')
await click(view, '나의 프로필')
assert.equal(profileInput(view).props.value, '저장 실패 초안')
await click(view, '원래 값으로 되돌리기')
assert.equal(profileInput(view).props.value, '가'.repeat(40))
let finishSave
overrides['PATCH /api/users/me'] = () =>
  new Promise((resolve) => {
    finishSave = resolve
  })
await changeName(view, '새 저장 이름')
const beforeSave = writes()
await submit(view)
await submit(view)
assert.equal(writes(), beforeSave + 1, 'Duplicate profile saves must be blocked')
assert.equal(profileInput(view).props.disabled, true)
await act(async () => {
  account = { ...account, display_name: '새 저장 이름' }
  finishSave(Response.json(account))
})
assert.equal(findButton(view, '저장').props.disabled, true)
await click(view, '고객 피드백')
await click(view, '나의 프로필')
assert.equal(profileInput(view).props.value, '새 저장 이름')
await unmount(view)
console.log('PASS profile boundaries, unchanged save, reset, failed drafts and duplicate saves')

view = await login()
await click(view, '고객 피드백')
await click(view, '+ 피드백 작성')
for (const [title, content] of [
  ['', '내용'],
  ['제목', '   '],
  ['가'.repeat(101), '내용'],
  ['제목', '가'.repeat(1001)],
]) {
  await fillFeedback(view, title, content)
  const before = writes()
  await submit(view)
  assert.equal(writes(), before, 'Invalid feedback must not be sent')
  assert.ok(view.root.findAllByProps({ role: 'alert' }).length > 0)
}
await fillFeedback(view, '작성 실패 초안', '보존할 내용')
overrides['POST /api/feedback'] = () => Response.json({ detail: '작성 실패' }, { status: 503 })
await submit(view)
assert.ok(screen(view).includes('작성 실패'))
assert.equal(view.root.findByProps({ id: 'feedback-content' }).props.value, '보존할 내용')
delete overrides['POST /api/feedback']
await click(view, '취소')
await click(view, '+ 피드백 작성')
assert.equal(view.root.findByProps({ id: 'feedback-title' }).props.value, '작성 실패 초안')
await fillFeedback(view, '가'.repeat(100), '나'.repeat(1000))
await submit(view)
assert.equal(feedback[0].title.length, 100)
assert.equal(feedback[0].content.length, 1000)
await click(view, '+ 피드백 작성')
assert.equal(view.root.findByProps({ id: 'feedback-title' }).props.value, '')
await rowAction(view, '첫 의견', '수정')
await change(view, { id: 'feedback-content' }, '수정 실패 초안')
overrides['PATCH /api/feedback/1'] = () =>
  Response.json({ detail: '수정 권한 없음' }, { status: 403 })
await submit(view)
assert.ok(screen(view).includes('수정 권한 없음'))
assert.equal(view.root.findByProps({ id: 'feedback-content' }).props.value, '수정 실패 초안')
assert.equal(feedback.find((item) => item.id === 1).content, firstFeedback.content)
delete overrides['PATCH /api/feedback/1']
await submit(view)
assert.equal(feedback.find((item) => item.id === 1).content, '수정 실패 초안')
window.confirm = () => false
const beforeCancel = writes()
await rowAction(view, '첫 의견', '삭제')
assert.equal(writes(), beforeCancel)
window.confirm = () => true
overrides['DELETE /api/feedback/1'] = () => Response.json({ detail: '삭제 실패' }, { status: 503 })
await rowAction(view, '첫 의견', '삭제')
assert.ok(screen(view).includes('삭제 실패'))
assert.ok(feedback.some((item) => item.id === 1))
delete overrides['DELETE /api/feedback/1']
await rowAction(view, '첫 의견', '삭제')
assert.ok(!feedback.some((item) => item.id === 1))
await unmount(view)
console.log(
  'PASS feedback boundaries, create/update/delete failures, draft cleanup and delete cancellation',
)

view = await login()
feedback = pageItems(21)
await click(view, '고객 피드백')
await change(view, { 'aria-label': '유형 필터' }, 'false_positive')
await click(view, '다음')
assert.ok(pageLabel(view).includes('2 / 2'))
await rowAction(view, '페이지 항목 21', '수정')
await change(view, { id: 'feedback-kind' }, 'suggestion')
await submit(view)
assert.ok(pageLabel(view).includes('1 / 1'))
assert.ok(!screen(view).includes('페이지 항목 21'))
feedback = pageItems(41)
await click(view, '새로고침')
await click(view, '다음')
await click(view, '다음')
assert.ok(pageLabel(view).includes('3 / 3'))
feedback = feedback.slice(0, 5)
await click(view, '새로고침')
assert.ok(pageLabel(view).includes('1 / 1'))
feedback = pageItems(21)
await click(view, '새로고침')
await click(view, '다음')
await rowAction(view, '페이지 항목 21', '삭제')
assert.ok(pageLabel(view).includes('1 / 1'))
await change(view, { 'aria-label': '상태 필터' }, 'resolved')
assert.ok(screen(view).includes('조건에 맞는 피드백이 없어요'))
assert.equal(view.root.findAllByProps({ 'aria-label': '목록 페이지' }).length, 0)
await unmount(view)
console.log('PASS paginated feedback, filtered edits, last-row deletion and external page shrink')
console.log(
  'All production interaction checks passed. Live backend and browser layout are separate checks.',
)
