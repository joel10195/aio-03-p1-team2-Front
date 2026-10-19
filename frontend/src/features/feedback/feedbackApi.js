export function createFeedbackApi(request) {
  return {
    list: ({ admin = false, limit = 20, offset = 0, kind = '', status = '' }, signal) => {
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

      const path = admin ? '/api/admin/feedback' : '/api/feedback'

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
      const path = admin ? '/api/admin/feedback' : '/api/feedback'

      return request(`${path}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    },

    process: (id, { status, admin_note }) =>
      request(`/api/admin/feedback/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { status, admin_note },
      }),
  }
}
