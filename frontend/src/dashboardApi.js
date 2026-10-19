export function createDashboardApi(baseUrl, token) {
  const base = baseUrl.replace(/\/+$/, '')
  async function request(path, options = {}) {
    const response = await fetch(`${base}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })
    if (response.status === 204) return null
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      const message = typeof data?.detail === 'string' ? data.detail : '요청을 처리하지 못했어요.'
      const error = new Error(message)
      error.status = response.status
      throw error
    }
    return data
  }
  return {
    profile: () => request('/api/users/me'),
    updateProfile: (display_name) => request('/api/users/me', { method: 'PATCH', body: JSON.stringify({ display_name }) }),
    notifications: () => request('/api/notifications?limit=20&offset=0'),
    readNotification: (id) => request(`/api/notifications/${id}/read`, { method: 'PATCH' }),
    events: () => request('/api/motion/events?limit=20'),
    runs: () => request('/api/motion/runs?limit=20'),
    users: () => request('/api/admin/users?limit=20&offset=0'),
    auditLogs: () => request('/api/admin/audit-logs?limit=20&offset=0'),
  }
}
