import assert from 'node:assert/strict'
import { createUserDashboardApi } from '../src/app/userDashboardApi.js'
import {
  clearUserSession,
  readUserSession,
  saveUserSession,
} from '../src/features/auth/userSession.js'

const originalFetch = globalThis.fetch
const originalWindow = globalThis.window
const calls = []
const fixture = { id: 'contract-user', display_name: '수정한 이름', email: 'member@example.com' }
try {
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return new Response(JSON.stringify(fixture), { status: 200 })
  }
  const api = createUserDashboardApi('http://api.example.invalid/', 'test-access-token')
  assert.equal((await api.profile()).email, fixture.email)
  assert.equal((await api.updateProfile('수정한 이름')).display_name, fixture.display_name)
  assert.equal(calls[0].url, 'http://api.example.invalid/api/users/me')
  assert.equal(calls[1].options.method, 'PATCH')
  assert.equal(calls[1].options.headers.Authorization, 'Bearer test-access-token')
  assert.deepEqual(JSON.parse(calls[1].options.body), { display_name: '수정한 이름' })
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ detail: [{ msg: 'invalid' }] }), { status: 422 })
  await assert.rejects(
    api.updateProfile(''),
    (error) => error.status === 422 && error.message.includes('1~40자'),
  )
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ detail: 'expired' }), { status: 401 })
  await assert.rejects(api.profile(), (error) => error.status === 401)
  globalThis.fetch = async () => {
    throw new TypeError('network failed')
  }
  await assert.rejects(api.profile(), (error) => error.message.includes('서버에 연결'))
  globalThis.fetch = async () => new Response('{}', { status: 200 })
  await assert.rejects(api.events(), /이벤트 응답/)
  await assert.rejects(api.notifications(), /알림 응답/)

  const storage = new Map()
  globalThis.window = {
    sessionStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  }
  const base = 'http://api.example.invalid'
  const expiry = saveUserSession(base, {
    access_token: 'token',
    refresh_token: 'must-not-be-saved',
    expires_in: 60,
  })
  assert.ok(expiry > Date.now())
  assert.deepEqual(Object.keys(readUserSession(base)).sort(), ['accessToken', 'expiresAt'])
  assert.ok(![...storage.values()].join('').includes('must-not-be-saved'))
  assert.equal(readUserSession('http://other-api.example.invalid'), null)
  clearUserSession(base)
  assert.equal(readUserSession(base), null)
  storage.set(
    `notecam:user-session:v1:${base}`,
    JSON.stringify({ accessToken: 'expired', expiresAt: Date.now() - 1 }),
  )
  assert.equal(readUserSession(base), null)
  assert.equal(storage.size, 0)
  storage.set(`notecam:user-session:v1:${base}`, 'invalid json')
  assert.equal(readUserSession(base), null)
  console.log('PASS regular-user API contracts and same-tab session expiry')
} finally {
  globalThis.fetch = originalFetch
  globalThis.window = originalWindow
}
