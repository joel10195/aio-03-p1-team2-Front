export function createNotificationsApi(request) {
  return {
    list: (signal) => request('/api/notifications?limit=20&offset=0', { signal }),
  }
}
