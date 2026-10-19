import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    : 'playwright'
)
const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { host: '127.0.0.1', port: 0, strictPort: true },
  define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://127.0.0.1:8000') },
})
const seed = {
  id: '10000000-0000-4000-8000-000000000001',
  display_name: '테스트 사용자',
  email: 'member@example.invalid',
  role: 'user',
  status: 'active',
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-10-01T00:00:00Z',
}
let browser, origin
let completed = 0

async function openProfile(page) {
  await page.getByRole('button', { name: '나의 프로필', exact: true }).click()
  await page.locator('#user-profile-name').waitFor()
}
async function run(name, config, check) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const calls = [],
    errors = []
  let profile = { ...seed, role: config.role || 'user', ...config.profile }
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname,
      method = request.method()
    if (!path.startsWith('/api/')) {
      if (url.origin === origin) return route.continue()
      return route.abort()
    }
    calls.push({ path, method, headers: request.headers(), body: request.postDataJSON() })
    const send = (status, body) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
        headers: { 'access-control-allow-origin': '*' },
      })
    if (path === '/api/auth/login')
      return send(200, {
        access_token: 'test-token',
        refresh_token: 'do-not-store',
        expires_in: config.expiresIn ?? 3600,
        token_type: 'bearer',
      })
    if (path === '/api/auth/me')
      return send(
        config.meStatus || 200,
        config.meStatus
          ? { detail: 'Authentication unavailable' }
          : { id: seed.id, role: config.serverRole || config.role || 'user' },
      )
    if (path === '/api/users/me' && method === 'GET')
      return send(
        config.profileStatus || 200,
        config.profileStatus ? { detail: 'Profile unavailable' } : profile,
      )
    if (path === '/api/users/me' && method === 'PATCH') {
      if (config.patchDelay) await new Promise((resolve) => setTimeout(resolve, config.patchDelay))
      if (config.patchStatus)
        return send(config.patchStatus, {
          detail: config.patchStatus === 422 ? [{ msg: 'invalid name' }] : 'Profile save failed',
        })
      profile = { ...profile, ...request.postDataJSON() }
      return send(200, profile)
    }
    if (path === '/api/motion/events') {
      if (config.eventsDelay)
        await new Promise((resolve) => setTimeout(resolve, config.eventsDelay))
      return send(200, config.events || [])
    }
    if (path === '/api/notifications')
      return send(
        config.notificationStatus || 200,
        config.notificationStatus
          ? { detail: 'Notifications unavailable' }
          : { items: [], total: 0, limit: 20, offset: 0 },
      )
    if (path === '/api/feedback') return send(200, { items: [], total: 0, limit: 20, offset: 0 })
    if (path === '/api/admin/users' || path === '/api/admin/audit-logs')
      return send(200, { items: [], total: 0, limit: 20, offset: 0 })
    return send(404, { detail: 'Unexpected test request' })
  })
  try {
    await page.goto(origin)
    await page.locator('.landing-login').click()
    await page.locator('#login-email').fill(seed.email)
    await page.locator('#login-password').fill('test-password')
    await page.locator('.login-card button[type=submit]').click()
    await page.locator('.dashboard').waitFor()
    await check({ page, config, calls })
    if (config.role !== 'admin')
      assert.equal(
        calls.some((call) => call.path.startsWith('/api/admin')),
        false,
      )
    assert.deepEqual(errors, [], 'Unhandled browser errors')
    completed++
    console.log(`PASS ${name}`)
  } finally {
    await context.close()
  }
}

try {
  await server.listen()
  origin = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = await chromium.launch({ channel: 'msedge', headless: true })
  await run(
    'profile GET/PATCH, trimmed name, server response and reload',
    {},
    async ({ page, calls }) => {
      await openProfile(page)
      assert.equal(await page.getByLabel('이메일', { exact: true }).inputValue(), seed.email)
      assert.equal(await page.locator('#user-profile-email').getAttribute('readonly'), '')
      await page.getByLabel('표시 이름', { exact: true }).fill('  저장한 이름  ')
      await page.getByRole('button', { name: '저장', exact: true }).click()
      await page.getByText('프로필을 저장했어요.', { exact: true }).waitFor()
      const patch = calls.find((call) => call.method === 'PATCH')
      assert.deepEqual(patch.body, { display_name: '저장한 이름' })
      assert.equal(patch.headers.authorization, 'Bearer test-token')
      assert.equal(await page.locator('#user-profile-name').inputValue(), '저장한 이름')
      await page.reload()
      await page.locator('#user-profile-name').waitFor()
      assert.equal(await page.locator('#user-profile-name').inputValue(), '저장한 이름')
      assert.equal(calls.filter((call) => call.path === '/api/auth/login').length, 1)
      assert.ok(calls.filter((call) => call.path === '/api/auth/me').length >= 2)
      const cache = await page.evaluate(() => Object.values(sessionStorage).join(''))
      assert.ok(!cache.includes('do-not-store') && !cache.includes('test-password'))
    },
  )
  await run(
    'notification failure and slow events do not block profile',
    { notificationStatus: 503, eventsDelay: 600 },
    async ({ page, config }) => {
      await openProfile(page)
      assert.equal(await page.locator('#user-profile-email').inputValue(), seed.email)
      assert.equal(await page.getByText('정상 작동 중', { exact: true }).count(), 0)
      await page.getByRole('button', { name: '알림', exact: true }).click()
      await page
        .getByText('서비스에 잠시 연결할 수 없어요. 잠시 후 다시 시도해 주세요.', { exact: true })
        .waitFor()
      config.notificationStatus = 0
      await page.getByRole('button', { name: '다시 시도', exact: true }).click()
      await page.getByText('최근 알림이 없어요.', { exact: true }).waitFor()
    },
  )
  await run(
    'profile GET failure blocks editing and supports retry',
    { profileStatus: 503 },
    async ({ page, config }) => {
      await page.getByRole('button', { name: '나의 프로필', exact: true }).click()
      await page.getByRole('alert').filter({ hasText: '서비스에 잠시 연결할 수 없어요.' }).waitFor()
      assert.equal(await page.getByRole('button', { name: '저장', exact: true }).count(), 0)
      config.profileStatus = 0
      await page.getByRole('button', { name: '다시 시도', exact: true }).click()
      await page.locator('#user-profile-name').waitFor()
    },
  )
  await run(
    'blank validation, 422 and server failures preserve edits',
    {},
    async ({ page, config, calls }) => {
      await openProfile(page)
      await page.locator('#user-profile-name').fill('   ')
      await page.getByRole('button', { name: '저장', exact: true }).click()
      await page.getByRole('alert').filter({ hasText: '1~40자' }).waitFor()
      assert.equal(calls.filter((call) => call.method === 'PATCH').length, 0)
      assert.equal(await page.locator('#user-profile-name').getAttribute('maxlength'), '40')
      config.patchStatus = 422
      await page.locator('#user-profile-name').fill('유지할 이름')
      await page.getByRole('button', { name: '저장', exact: true }).click()
      await page.getByRole('alert').filter({ hasText: '1~40자' }).waitFor()
      config.patchStatus = 500
      await page.getByRole('button', { name: '저장', exact: true }).click()
      await page
        .getByText('서비스에 잠시 연결할 수 없어요. 잠시 후 다시 시도해 주세요.', { exact: true })
        .waitFor()
      assert.equal(await page.locator('#user-profile-name').inputValue(), '유지할 이름')
      config.patchStatus = 0
      await page.getByRole('button', { name: '저장', exact: true }).click()
      await page.getByText('프로필을 저장했어요.', { exact: true }).waitFor()
    },
  )
  await run(
    'duplicate saves and navigation blocked while saving',
    { patchDelay: 450 },
    async ({ page, calls }) => {
      await openProfile(page)
      await page.getByRole('button', { name: '저장', exact: true }).dblclick()
      await page.getByRole('button', { name: '저장 중…', exact: true }).waitFor()
      assert.equal(
        await page.getByRole('button', { name: '실시간 보기', exact: true }).isDisabled(),
        true,
      )
      assert.equal(
        await page.getByRole('button', { name: '로그아웃', exact: true }).isDisabled(),
        true,
      )
      await page.getByText('프로필을 저장했어요.', { exact: true }).waitFor()
      assert.equal(calls.filter((call) => call.method === 'PATCH').length, 1)
    },
  )
  await run(
    'PATCH 401 clears login and cached credentials',
    { patchStatus: 401 },
    async ({ page }) => {
      await openProfile(page)
      await page.getByRole('button', { name: '저장', exact: true }).click()
      await page.locator('#login-email').waitFor()
      await page
        .getByText('로그인이 만료되었습니다. 다시 로그인해 주세요.', { exact: true })
        .waitFor()
      assert.equal(
        await page.evaluate(() =>
          Object.keys(sessionStorage).some((key) => key.startsWith('notecam:user-session')),
        ),
        false,
      )
      await page.reload()
      await page.locator('.landing-page').waitFor()
    },
  )
  await run('profile, feedback and browser back navigation', {}, async ({ page }) => {
    await openProfile(page)
    await page.getByRole('button', { name: '고객 피드백', exact: true }).click()
    await page.locator('.user-feedback').waitFor()
    assert.equal(
      await page.getByRole('navigation', { name: '일반 사용자 메뉴' }).getByRole('button').count(),
      6,
    )
    await page.getByRole('button', { name: '나의 프로필', exact: true }).click()
    await page.locator('#user-profile-name').waitFor()
    await page.goBack()
    await page.locator('.user-feedback').waitFor()
    await page.getByRole('button', { name: '나의 프로필', exact: true }).click()
    await page.locator('#user-profile-name').waitFor()
  })
  await run(
    'mobile profile and feedback do not clip',
    { profile: { display_name: '가'.repeat(40), email: `${'a'.repeat(70)}@example.invalid` } },
    async ({ page }) => {
      await openProfile(page)
      for (const width of [320, 375, 720]) {
        await page.setViewportSize({ width, height: 900 })
        const clipped = await page.evaluate(() => {
          const app = document.querySelector('.dashboard-app').getBoundingClientRect()
          return (
            ['.dashboard-main', '.profile-panel', '#user-profile-email', '#user-profile-name'].some(
              (selector) => {
                const rect = document.querySelector(selector).getBoundingClientRect()
                return rect.right > app.right + 1 || rect.left < app.left - 1
              },
            ) || document.documentElement.scrollWidth > innerWidth
          )
        })
        assert.equal(clipped, false, `Profile clipped at ${width}px`)
      }
      if (process.env.PROFILE_SCREENSHOT_DIR)
        await page.screenshot({
          path: resolve(process.env.PROFILE_SCREENSHOT_DIR, 'profile-mobile.png'),
          fullPage: true,
        })
      await page.getByRole('button', { name: '고객 피드백', exact: true }).click()
      await page.locator('.user-feedback').waitFor()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      if (process.env.PROFILE_SCREENSHOT_DIR)
        await page.screenshot({
          path: resolve(process.env.PROFILE_SCREENSHOT_DIR, 'feedback-mobile.png'),
          fullPage: true,
        })
    },
  )
  await run(
    'home shows empty camera and accurate recent event count',
    { events: [{ id: 'event-1', detected_at: seed.created_at, capture_state: 'closed' }] },
    async ({ page }) => {
      await page.getByText('아직 연결된 영상이 없어요.', { exact: true }).waitFor()
      assert.equal(await page.getByText('카메라 연결됨', { exact: true }).count(), 0)
      await page.getByRole('button', { name: '운영현황', exact: true }).click()
      await page.getByText('1건', { exact: true }).waitFor()
      assert.equal(await page.getByText('AI 분석 완료', { exact: true }).count(), 0)
    },
  )
  await run(
    'restore validates server role and rejects changed administrator role',
    {},
    async ({ page, config }) => {
      config.serverRole = 'admin'
      await page.reload()
      await page.locator('#login-email').waitFor()
      assert.equal(await page.locator('.user-dashboard').count(), 0)
      assert.equal(
        await page.evaluate(() =>
          Object.keys(sessionStorage).some((key) => key.startsWith('notecam:user-session')),
        ),
        false,
      )
    },
  )
  await run(
    'restore network failure can retry without losing valid session',
    {},
    async ({ page, config }) => {
      config.meStatus = 503
      await page.reload()
      await page.getByRole('button', { name: '다시 시도', exact: true }).waitFor()
      config.meStatus = 0
      await page.getByRole('button', { name: '다시 시도', exact: true }).click()
      await page.locator('.user-dashboard').waitFor()
    },
  )
  await run('logout removes cached login and reload stays signed out', {}, async ({ page }) => {
    await page.getByRole('button', { name: '로그아웃', exact: true }).click()
    await page.locator('.landing-page').waitFor()
    await page.reload()
    await page.locator('.landing-page').waitFor()
  })
  await run('token expiry returns to login automatically', { expiresIn: 1 }, async ({ page }) => {
    await page.locator('#login-email').waitFor()
    assert.equal(
      await page.evaluate(() =>
        Object.keys(sessionStorage).some((key) => key.startsWith('notecam:user-session')),
      ),
      false,
    )
  })
  await run(
    'administrator keeps existing screens and memory-only login',
    { role: 'admin' },
    async ({ page, calls }) => {
      await page.getByRole('heading', { name: '운영현황', exact: true }).waitFor()
      assert.equal(await page.locator('.user-dashboard').count(), 0)
      await page.getByRole('button', { name: '나의 프로필', exact: true }).click()
      await page.waitForFunction(
        () => document.querySelector('.profile-panel input')?.value === 'member@example.invalid',
      )
      assert.equal(await page.locator('#user-profile-name').count(), 0)
      assert.ok(calls.some((call) => call.path === '/api/admin/users'))
      assert.equal(
        await page.evaluate(() =>
          Object.keys(sessionStorage).some((key) => key.startsWith('notecam:user-session')),
        ),
        false,
      )
      await page.reload()
      await page.locator('.landing-page').waitFor()
    },
  )
  console.log(
    `All ${completed} browser scenarios passed. API responses were mocked; no real account or DB was accessed.`,
  )
} finally {
  await browser?.close()
  await server.close()
}
