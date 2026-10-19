export const FEEDBACK_KINDS = {
  false_positive: '오탐 신고',
  false_negative: '미탐 신고',
  suggestion: '개선 의견',
  accurate: '정확한 감지 평가 (기존 항목)',
}

export const FEEDBACK_STATUSES = {
  pending: '처리 대기',
  in_progress: '확인 중',
  resolved: '처리 완료',
}

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function createFeedbackApi(baseUrl, accessToken = '') {
  const base = baseUrl.replace(/\/+$/, '')

  async function request(
    path,
    { method = 'GET', body, signal } = {},
  ) {
    const controller = new AbortController()
    let timedOut = false

    const abort = () => controller.abort()

    signal?.addEventListener('abort', abort, { once: true })

    if (signal?.aborted) {
      abort()
    }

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
          ...(accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : {}),
          ...(body !== undefined
            ? { 'Content-Type': 'application/json' }
            : {}),
        },
        ...(body !== undefined
          ? { body: JSON.stringify(body) }
          : {}),
      })

      if (response.status === 204 && response.ok) {
        return null
      }

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        const detail = data?.detail

        const validation = Array.isArray(detail)
          ? detail.map((item) => item.msg).join(' / ')
          : ''

        const message =
          typeof detail === 'string'
            ? detail
            : validation || data?.error?.message

        throw new ApiError(
          message ||
            `요청을 처리하지 못했어요. (${response.status})`,
          response.status,
        )
      }

      if (data === null) {
        throw new ApiError('서버 응답을 확인할 수 없어요.')
      }

      return data
    } catch (error) {
      if (signal?.aborted) {
        throw error
      }

      if (error instanceof ApiError) {
        throw error
      }

      if (timedOut) {
        throw new ApiError(
          '응답이 지연되고 있어요. 잠시 후 다시 시도해 주세요.',
        )
      }

      throw new ApiError(
        '서버에 연결할 수 없어요. 연결 상태를 확인해 주세요.',
      )
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
    }
  }

  return {
    login: (email, password) =>
      request('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      }),

    me: () => request('/api/auth/me'),

    list: (
      {
        admin = false,
        limit = 20,
        offset = 0,
        kind = '',
        status = '',
      },
      signal,
    ) => {
      const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset),
      })

      if (kind) {
        params.set('kind', kind)
      }

      if (status) {
        params.set('status', status)
      }

      const path = admin
        ? '/api/admin/feedback'
        : '/api/feedback'

      return request(`${path}?${params}`, { signal })
    },

    create: ({ title, kind, content }) =>
      request('/api/feedback', {
        method: 'POST',
        body: { title, kind, content },
      }),

    update: (id, { title, kind, content }) =>
      request(`/api/feedback/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { title, kind, content },
      }),

    remove: (id, admin = false) => {
      const path = admin
        ? '/api/admin/feedback'
        : '/api/feedback'

      return request(`${path}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    },

    process: (id, { status, admin_note }) =>
      request(
        `/api/admin/feedback/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: { status, admin_note },
        },
      ),

    users: ({ limit = 20, offset = 0 } = {}, signal) =>
      request(`/api/admin/users?limit=${limit}&offset=${offset}`, { signal }),

    updateUser: (id, changes) =>
      request(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: changes,
      }),
  }
}
