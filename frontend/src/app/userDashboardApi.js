export class UserApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'UserApiError'
    this.status = status
  }
}

// Existing backend contracts only. Kept separate from the administrator client.
export function createUserDashboardApi(baseUrl, token) {
  const base = baseUrl.replace(/\/+$/, '')

  async function request(path, { method = 'GET', body, signal } = {}) {
    const controller = new AbortController()
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    if (signal?.aborted) abort()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 20000)

    try {
      const response = await fetch(base + path, {
        method,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const detail = data?.detail
        const message =
          response.status >= 500
            ? '서비스에 잠시 연결할 수 없어요. 잠시 후 다시 시도해 주세요.'
            : response.status === 422
              ? '입력 내용을 확인해 주세요. 표시 이름은 앞뒤 공백을 제외한 1~40자로 입력해 주세요.'
              : typeof detail === 'string'
                ? detail
                : data?.error?.message
        throw new UserApiError(
          message || `요청을 처리하지 못했어요. (${response.status})`,
          response.status,
        )
      }
      if (data === null) throw new UserApiError('서버 응답을 확인할 수 없어요. 다시 시도해 주세요.')
      return data
    } catch (error) {
      if (signal?.aborted || error instanceof UserApiError) throw error
      throw new UserApiError(
        timedOut
          ? '응답이 지연되고 있어요. 다시 시도해 주세요.'
          : '서버에 연결할 수 없어요. 연결 상태를 확인해 주세요.',
      )
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
    }
  }

  function profileResult(data) {
    if (!data?.id || !('display_name' in data))
      throw new UserApiError('프로필 응답을 확인할 수 없어요.')
    return data
  }

  return {
    profile: (signal) => request('/api/users/me', { signal }).then(profileResult),
    updateProfile: (display_name, signal) =>
      request('/api/users/me', {
        method: 'PATCH',
        body: { display_name },
        signal,
      }).then(profileResult),
    events: async (signal) => {
      const data = await request('/api/motion/events?limit=20', { signal })
      if (!Array.isArray(data)) throw new UserApiError('이벤트 응답을 확인할 수 없어요.')
      return data
    },
    notifications: async (signal) => {
      const data = await request('/api/notifications?limit=20&offset=0', { signal })
      if (!Array.isArray(data?.items)) throw new UserApiError('알림 응답을 확인할 수 없어요.')
      return data
    },
  }
}
