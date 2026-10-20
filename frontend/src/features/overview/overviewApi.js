const STATUS_KEYS = ['pending', 'in_progress', 'resolved']
const KIND_KEYS = ['false_positive', 'false_negative', 'accurate', 'suggestion']

export function createAdminOverviewApi(request) {
  const feedback = (filters, signal) => {
    const params = new URLSearchParams({ limit: String(filters.limit ?? 1), offset: '0' })
    if (filters.status) params.set('status', filters.status)
    if (filters.kind) params.set('kind', filters.kind)
    return request(`/api/admin/feedback?${params}`, { signal })
  }

  return {
    async load(signal) {
      const [users, latestFeedback, audit, ...counts] = await Promise.all([
        request('/api/admin/users?limit=1&offset=0', { signal }),
        feedback({ limit: 5 }, signal),
        request('/api/admin/audit-logs?limit=5&offset=0', { signal }),
        ...STATUS_KEYS.map((status) => feedback({ status }, signal)),
        ...KIND_KEYS.map((kind) => feedback({ kind }, signal)),
      ])

      return {
        userTotal: users.total,
        feedbackTotal: latestFeedback.total,
        feedbackItems: latestFeedback.items,
        auditItems: audit.items,
        statusTotals: Object.fromEntries(
          STATUS_KEYS.map((status, index) => [status, counts[index].total]),
        ),
        kindTotals: Object.fromEntries(
          KIND_KEYS.map((kind, index) => [kind, counts[STATUS_KEYS.length + index].total]),
        ),
      }
    },
  }
}
