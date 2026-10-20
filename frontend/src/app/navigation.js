const common = [
  { id: 'profile', label: '나의 프로필' },
  { id: 'live', label: '실시간 보기' },
]
const userMenu = [
  ...common,
  { id: 'status', label: '운영현황' },
  { id: 'events', label: '이벤트 로그' },
  { id: 'feedback', label: '고객 피드백' },
]
const adminMenu = [
  ...common,
  { id: 'admin-cameras', label: '카메라 기록' },
  { id: 'admin-overview', label: '운영현황' },
  { id: 'admin-events', label: '감사 로그' },
  { id: 'feedback', label: '고객 피드백 관리' },
  { id: 'accounts', label: '계정 관리' },
]

export const getNavigation = (role) => (role === 'admin' ? adminMenu : userMenu)
export const getDefaultPage = (role) => (role === 'admin' ? 'admin-overview' : 'live')
