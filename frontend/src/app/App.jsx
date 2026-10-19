import { useEffect, useState } from 'react'
import AppLayout from './AppLayout'
import LivePage from '../features/live/LivePage'
import OverviewPage from '../features/overview/OverviewPage'
import EventsPage from '../features/events/EventsPage'
import FeedbackPage from '../features/feedback/FeedbackPage'
import ProfilePage from '../features/profile/ProfilePage'
import AccountsPage from '../features/accounts/AccountsPage'
import NotificationDialog from '../features/notifications/NotificationDialog'
import { useLocalStorage } from '../shared/hooks/useLocalStorage'

const userPages = ['profile', 'live', 'status', 'events', 'feedback']
const adminPages = ['profile', 'live', 'admin-overview', 'admin-events', 'feedback', 'accounts']

export default function App() {
  const [role, setRole] = useState('user')
  const [page, setPage] = useState(() => userPages.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'live')
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [profile, setProfile] = useLocalStorage('notecam:profile:v1', { name: '희래', email: 'heerae@example.com' })
  const admin = role === 'admin'

  useEffect(() => {
    const onHashChange = () => {
      const next = location.hash.slice(1)
      if ((admin ? adminPages : userPages).includes(next)) setPage(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [admin])

  function navigate(next) {
    setPage(next)
    if (location.hash !== `#${next}`) location.hash = next
  }

  function changeRole(next) {
    setRole(next)
    setNotificationOpen(false)
    navigate(next === 'admin' ? 'admin-overview' : 'live')
  }

  let content
  switch (page) {
    case 'profile': content = <ProfilePage profile={profile} onSave={setProfile} />; break
    case 'status':
    case 'admin-overview': content = <OverviewPage admin={admin} />; break
    case 'events':
    case 'admin-events': content = <EventsPage admin={admin} />; break
    case 'feedback': content = <FeedbackPage admin={admin} />; break
    case 'accounts': content = admin ? <AccountsPage /> : <LivePage />; break
    default: content = <LivePage admin={admin} />
  }

  return <div id="notecam-preview">
    <div className="preview-switch" aria-label="화면 미리보기 선택">
      <span>화면 미리보기 · 예시 데이터</span>
      <button type="button" aria-pressed={!admin} onClick={() => changeRole('user')}>일반 사용자</button>
      <button type="button" aria-pressed={admin} onClick={() => changeRole('admin')}>관리자</button>
    </div>
    <AppLayout admin={admin} page={page} onNavigate={navigate} name={profile.name} onNotification={() => setNotificationOpen(true)}>{content}</AppLayout>
    <NotificationDialog open={notificationOpen} onClose={() => setNotificationOpen(false)} />
  </div>
}
