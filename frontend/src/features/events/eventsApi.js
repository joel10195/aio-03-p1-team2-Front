export function createEventsApi(request) {
  return {
    auditLogs: (signal) => request('/api/admin/audit-logs?limit=20&offset=0', { signal }),
  }
}
