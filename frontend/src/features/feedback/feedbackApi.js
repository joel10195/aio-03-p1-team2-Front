export function createFeedbackApi(request) {
  return {
    list: async ({ admin = false, limit = 20, offset = 0, kind = '', status = '' }, signal) => {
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
      const page = await request(`${path}?${params}`, { signal })
      if (!admin || page.items.length === 0) return page

      const missingAuthors = new Set(page.items.map((item) => item.user_id))
      const nicknames = new Map()
      const pageSize = 100
      let userOffset = 0

      while (missingAuthors.size > 0) {
        const users = await request(`/api/admin/users?limit=${pageSize}&offset=${userOffset}`, {
          signal,
        })
        for (const user of users.items) {
          if (missingAuthors.delete(user.id)) nicknames.set(user.id, user.display_name)
        }
        userOffset += pageSize
        if (users.items.length === 0 || userOffset >= users.total) break
      }

      return {
        ...page,
        items: page.items.map((item) => ({
          ...item,
          author_nickname: nicknames.get(item.user_id) ?? null,
        })),
      }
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
