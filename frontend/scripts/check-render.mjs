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
  admin_note: null,
  created_at: '2026-10-19T00:00:00Z',
}
let calls = []
let overrides = {}
let feedback = []
let account = { ...user }
let currentRole = 'user'
const sessionStorage = new Map()
const avatarStorage = new Map()
globalThis.window = {
  confirm: () => true,
  sessionStorage: {
    getItem: (key) => sessionStorage.get(key) ?? null,
    setItem: (key, value) => sessionStorage.set(key, value),
    removeItem: (key) => sessionStorage.delete(key),
  },
  localStorage: {
    getItem: (key) => avatarStorage.get(key) ?? null,
    setItem: (key, value) => avatarStorage.set(key, value),
    removeItem: (key) => avatarStorage.delete(key),
  },
}
globalThis.document = { hidden: false }

function mockApi(role = 'user') {
  sessionStorage.clear()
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
assert.ok(screen(view).includes('회원'))
assert.equal(view.root.findAllByProps({ 'aria-label': '나의 프로필로 이동' }).length, 1)
assert.ok(screen(view).includes('녹화 버튼을 눌러 시작하세요.'))
assert.ok(screen(view).includes('최근 움직임'))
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
assert.ok(screen(view).includes(user.email), 'Profile summary shows the account email')
assert.ok(screen(view).includes('가입일'))
assert.equal(view.root.findAllByProps({ className: 'profile-avatar-option' }).length, 4)
assert.equal(
  view.root.findByProps({ 'aria-label': '부엉이 아바타 선택' }).props['aria-pressed'],
  true,
)
await act(async () => view.root.findByProps({ 'aria-label': '토끼 아바타 선택' }).props.onClick())
assert.equal(avatarStorage.get(`notecam:profile-avatar:${user.id}`), 'rabbit')
const selectedAvatarSrc = view.root
  .findByProps({ 'aria-label': '토끼 아바타 선택' })
  .findByType('img').props.src
assert.equal(
  view.root.findByProps({ className: 'profile-shortcut-avatar' }).props.src,
  selectedAvatarSrc,
)
await click(view, '고객 피드백')
await click(view, '나의 프로필')
assert.equal(
  view.root.findByProps({ 'aria-label': '토끼 아바타 선택' }).props['aria-pressed'],
  true,
)
assert.equal(view.root.findAllByProps({ id: 'profile-nickname' }).length, 0)
await act(async () => view.root.findByProps({ 'aria-label': '닉네임 수정' }).props.onClick())
await change(view, { id: 'profile-nickname' }, '취소할 이름')
await act(async () => view.root.findByProps({ className: 'profile-edit-cancel' }).props.onClick())
assert.equal(view.root.findAllByProps({ id: 'profile-nickname' }).length, 0)
assert.equal(account.display_name, '회원')
await act(async () => view.root.findByProps({ 'aria-label': '닉네임 수정' }).props.onClick())
await change(view, { id: 'profile-nickname' }, '변경 이름')
overrides['PATCH /api/users/me'] = () =>
  Response.json({ detail: [{ msg: '저장 검증 오류' }] }, { status: 422 })
await submit(view)
assert.ok(screen(view).includes('저장 검증 오류'))
delete overrides['PATCH /api/users/me']
await submit(view)
assert.equal(account.display_name, '변경 이름')
assert.ok(screen(view).includes('변경 이름'))
assert.equal(
  view.root.findByProps({ 'aria-label': '나의 프로필로 이동' }).findByType('span').props.children,
  '변경 이름',
)
assert.equal(view.root.findAllByProps({ id: 'profile-nickname' }).length, 0)
await click(view, '이벤트 로그')
assert.ok(screen(view).includes('표시할 이벤트가 없어요.'))
await act(async () => view.root.findByProps({ 'aria-label': '나의 프로필로 이동' }).props.onClick())
assert.equal(findButton(view, '나의 프로필').props['aria-current'], 'page')
await clickHome(view)
assert.equal(
  view.root.findByProps({ 'aria-label': '나의 프로필로 이동' }).findByType('span').props.children,
  '변경 이름',
)
assert.equal(
  view.root.findByProps({ className: 'profile-shortcut-avatar' }).props.src,
  selectedAvatarSrc,
)
await act(async () => view.root.findByProps({ 'aria-label': '나의 프로필로 이동' }).props.onClick())
assert.equal(findButton(view, '나의 프로필').props['aria-current'], 'page')
await click(view, '로그아웃')
assert.ok(screen(view).includes('내 카메라 확인하기'))
await unmount(view)
console.log(
  'PASS user login, feedback CRUD/filtering, shared navigation and profile errors/success',
)

view = await login('admin')
assert.ok(screen(view).includes('41명'), 'Overview uses the API total')
assert.equal(
  view.root.findByProps({ 'aria-label': '나의 프로필로 이동' }).findByType('span').props.children,
  '회원',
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
const usersRequestsBeforeFeedback = calls.filter((call) => call.path === '/api/admin/users').length
await click(view, '고객 피드백 관리')
assert.ok(calls.some((call) => call.path === '/api/admin/feedback'))
assert.ok(
  calls.filter((call) => call.path === '/api/admin/users').length > usersRequestsBeforeFeedback,
)
assert.ok(screen(view).includes('닉네임: 회원'))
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
assert.equal(
  view.root.findByProps({ 'aria-label': '나의 프로필로 이동' }).findByType('span').props.children,
  '회원',
)
await act(async () => view.root.findByProps({ 'aria-label': '나의 프로필로 이동' }).props.onClick())
assert.equal(findButton(view, '나의 프로필').props['aria-current'], 'page')
await clickHome(view)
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

mockApi()
let pendingSignal
let finishProfile
// Header profile data remains active across pages, then aborts on logout.
overrides['GET /api/users/me'] = (options) => {
  pendingSignal = options.signal
  return new Promise((resolve) => {
    finishProfile = resolve
  })
}
view = await mount()
await click(view, '로그인')
await change(view, { id: 'login-email' }, user.email)
await change(view, { id: 'login-password' }, 'password-for-test')
await submit(view)
await click(view, '고객 피드백')
assert.equal(pendingSignal.aborted, false)
await click(view, '로그아웃')
assert.equal(pendingSignal.aborted, true)
await act(async () => finishProfile(Response.json(user)))
assert.ok(screen(view).includes('내 카메라 확인하기'))
await unmount(view)
console.log('PASS shared profile request stays active across pages and cancels on logout')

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
console.log(
  'All production interaction checks passed. Live backend and browser layout are separate checks.',
)
