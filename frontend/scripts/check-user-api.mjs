import assert from 'node:assert/strict'
import { createApiClient, ApiError } from '../src/shared/api/client.js'
import { createProfileApi } from '../src/features/profile/profileApi.js'
import { createFeedbackApi } from '../src/features/feedback/feedbackApi.js'

// [UI-11] 기능·역할: 일반 사용자 A/B의 실제 API와 본인 권한을 검사합니다. 수행 이유: 모의 응답으로는 서버의 계정별 접근 제한을 확인할 수 없습니다.
const baseUrl = process.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const required = [
  'NOTECAM_TEST_A_EMAIL',
  'NOTECAM_TEST_A_PASSWORD',
  'NOTECAM_TEST_B_EMAIL',
  'NOTECAM_TEST_B_PASSWORD',
]
const missing = required.filter((name) => !process.env[name])
if (missing.length) {
  console.error(`실제 계정 검증 미실행: 필요한 환경 변수 ${missing.join(', ')}`)
  process.exit(1)
}

const publicRequest = createApiClient(baseUrl)
const accounts = []
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

async function denied(action, label, allowed = [403, 404]) {
  try {
    await action()
  } catch (error) {
    assert.ok(
      error instanceof ApiError && allowed.includes(error.status),
      `${label}: 거부 상태 확인 실패`,
    )
    console.log(`PASS ${label}`)
    return
  }
  throw new Error(`${label}: 다른 권한의 요청이 허용되었습니다.`)
}

try {
  await denied(() => publicRequest('/api/users/me'), '비로그인 프로필 접근 차단', [401])
  await denied(() => publicRequest('/api/feedback'), '비로그인 피드백 접근 차단', [401])
  for (const label of ['A', 'B']) {
    const tokens = await publicRequest('/api/auth/login', {
      method: 'POST',
      body: {
        email: process.env[`NOTECAM_TEST_${label}_EMAIL`],
        password: process.env[`NOTECAM_TEST_${label}_PASSWORD`],
      },
    })
    assert.ok(typeof tokens.access_token === 'string', `${label}: 로그인 토큰 없음`)
    const request = createApiClient(baseUrl, tokens.access_token)
    const identity = await request('/api/auth/me')
    assert.ok(identity.role === 'user', `${label}: 일반 사용자 테스트 계정이 필요합니다.`)
    const profileApi = createProfileApi(request)
    const original = await profileApi.get()
    assert.ok(original.id === identity.id, `${label}: 본인 프로필 ID 불일치`)
    // 되돌릴 수 없는 null 이름은 변경하지 않습니다. 검증 계정의 표시 이름을 먼저 설정해야 합니다.
    assert.ok(
      typeof original.display_name === 'string' &&
        original.display_name.trim().length > 0 &&
        original.display_name.length <= 40,
      `${label}: 원상복구 가능한 표시 이름이 있는 계정이 필요합니다.`,
    )
    accounts.push({
      label,
      request,
      identity,
      profileApi,
      original,
      feedbackApi: createFeedbackApi(request),
      restore: false,
    })
  }
  assert.ok(accounts[0].identity.id !== accounts[1].identity.id, '서로 다른 계정 A/B가 필요합니다.')

  for (const account of accounts) {
    const name = `검증 ${stamp} ${account.label}`.slice(0, 40)
    account.restore = true
    await account.profileApi.update(name)
    const updated = await account.profileApi.get()
    assert.ok(
      updated.id === account.identity.id && updated.display_name === name,
      `${account.label}: 본인 프로필 저장 실패`,
    )
    account.expectedName = name
    console.log(`PASS ${account.label} 본인 프로필 조회·저장`)

    const created = await account.feedbackApi.create({
      title: `연동 검증 ${stamp} ${account.label}`,
      kind: 'suggestion',
      content: '권한 확인을 위한 임시 피드백입니다.',
    })
    assert.ok(created.id != null, `${account.label}: 작성한 피드백 ID 없음`)
    account.feedbackId = created.id
    assert.ok(created.user_id === account.identity.id, `${account.label}: 피드백 작성자 불일치`)
    await account.feedbackApi.update(created.id, {
      title: created.title,
      kind: 'suggestion',
      content: '본인 피드백 수정 확인',
    })
    const detail = await account.request(`/api/feedback/${encodeURIComponent(created.id)}`)
    assert.ok(
      detail.user_id === account.identity.id && detail.content === '본인 피드백 수정 확인',
      `${account.label}: 본인 피드백 수정 실패`,
    )
    const list = await account.feedbackApi.list({ limit: 20 })
    assert.ok(
      list.items.every((item) => item.user_id === account.identity.id),
      `${account.label}: 본인 목록에 다른 사용자 피드백 포함`,
    )
    assert.ok(
      list.items.some((item) => item.id === created.id),
      `${account.label}: 작성한 피드백이 목록에 없음`,
    )
    console.log(`PASS ${account.label} 본인 피드백 작성·조회·수정`)
    await denied(
      () => account.request('/api/admin/feedback?limit=1&offset=0'),
      `${account.label} 관리자 피드백 접근 차단`,
      [403],
    )
  }

  for (let index = 0; index < accounts.length; index++) {
    const account = accounts[index]
    const other = accounts[1 - index]
    const path = `/api/feedback/${encodeURIComponent(other.feedbackId)}`
    await denied(() => account.request(path), `${account.label} → ${other.label} 피드백 조회 차단`)
    await denied(
      () => account.request(path, { method: 'PATCH', body: { content: '본인 피드백 수정 확인' } }),
      `${account.label} → ${other.label} 피드백 수정 차단`,
    )
    await denied(
      () => account.request(path, { method: 'DELETE' }),
      `${account.label} → ${other.label} 피드백 삭제 차단`,
    )
    const profile = await account.profileApi.get()
    assert.ok(
      profile.id === account.identity.id && profile.display_name === account.expectedName,
      `${account.label}: 계정별 프로필 분리 실패`,
    )
    // 읽기 전용 요청에 다른 사용자 ID를 넣어도 본인 프로필만 반환해야 합니다.
    const scoped = await account.request(
      `/api/users/me?user_id=${encodeURIComponent(other.identity.id)}`,
    )
    assert.ok(scoped.id === account.identity.id, `${account.label}: 다른 사용자 프로필 노출`)
  }

  for (const account of accounts) {
    await account.feedbackApi.remove(account.feedbackId)
    await denied(
      () => account.request(`/api/feedback/${encodeURIComponent(account.feedbackId)}`),
      `${account.label} 본인 피드백 삭제 확인`,
      [404],
    )
    account.feedbackId = null
  }
  console.log('PASS 실제 서버의 일반 사용자 프로필·피드백 검증')
} catch (error) {
  // 비밀번호·토큰·응답 본문은 로그에 남기지 않습니다.
  console.error(
    error instanceof ApiError ? `FAIL 실제 API HTTP ${error.status}` : `FAIL ${error.message}`,
  )
  process.exitCode = 1
} finally {
  // [UI-11] 기능·역할: 검증용 피드백을 정리하고 프로필을 복구합니다. 수행 이유: 기존 사용자 데이터를 변경한 상태로 남기지 않습니다.
  for (const account of accounts) {
    if (account.feedbackId != null) {
      try {
        await account.feedbackApi.remove(account.feedbackId)
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) {
          console.error(`FAIL ${account.label} 검증 피드백 정리`)
          process.exitCode = 1
        }
      }
    }
    if (account.restore) {
      try {
        await account.profileApi.update(account.original.display_name)
        const restored = await account.profileApi.get()
        assert.ok(restored.display_name === account.original.display_name)
        console.log(`PASS ${account.label} 원래 프로필 복구`)
      } catch {
        console.error(`FAIL ${account.label} 원래 프로필 복구 — 해당 테스트 계정을 확인해 주세요.`)
        process.exitCode = 1
      }
    }
  }
}
