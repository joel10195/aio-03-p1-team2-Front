import { useEffect, useMemo, useState } from 'react'
import AppLayout from './AppLayout'
import LivePage from '../features/live/LivePage'
import OverviewPage from '../features/overview/OverviewPage'
import EventsPage from '../features/events/EventsPage'
import EventDetailDialog from '../features/events/EventDetailDialog'
import FeedbackPage from '../features/feedback/FeedbackPage'
import ProfilePage from '../features/profile/ProfilePage'
import AccountsPage from '../features/accounts/AccountsPage'
import NotificationDialog from '../features/notifications/NotificationDialog'
import { useLocalStorage } from '../shared/hooks/useLocalStorage'
import { createRequest } from '../shared/api/request'

const userPages = ['profile', 'live', 'status', 'events', 'feedback']
const adminPages = ['profile', 'live', 'admin-overview', 'admin-events', 'feedback', 'accounts']

export default function App({ accessToken = '', userId = '' }) {
  const [role, setRole] = useState('user')
  const [page, setPage] = useState(() => userPages.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'live')
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState(null)
  const request = useMemo(() => accessToken ? createRequest({ token: accessToken }) : null, [accessToken])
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
    setSelectedEventId(null)
    setPage(next)
    if (location.hash !== `#${next}`) location.hash = next
  }

  function changeRole(next) {
    setRole(next)
    setNotificationOpen(false)
    navigate(next === 'admin' ? 'admin-overview' : 'live')
  }

  function selectEvent(id) {
    setSelectedEventId(id)
  }

  let content
  switch (page) {
    case 'profile': content = <ProfilePage profile={profile} onSave={setProfile} />; break
    case 'status':
    case 'admin-overview': content = <OverviewPage admin={admin} />; break
    case 'events':
    case 'admin-events': content = <EventsPage key={`events:${userId}`} request={request} onSelectEvent={selectEvent} />; break
    case 'feedback': content = <FeedbackPage admin={admin} />; break
    case 'accounts': content = admin ? <AccountsPage /> : null; break
    default: content = null
  }

  return <div id="notecam-preview">
    <div className="preview-switch" aria-label="화면 미리보기 선택">
      <span>화면 구성 미리보기 · 실시간/이벤트는 비전 API, 나머지는 예시 데이터</span>
      <button type="button" aria-pressed={!admin} onClick={() => changeRole('user')}>일반 사용자</button>
      <button type="button" aria-pressed={admin} onClick={() => changeRole('admin')}>관리자</button>
    </div>
    <AppLayout admin={admin} page={page} onNavigate={navigate} name={profile.name} onNotification={() => setNotificationOpen(true)}>
      <LivePage key={`live:${userId}`} request={request} visible={page === 'live'} onSelectEvent={selectEvent} />
      {page !== 'live' && content}
    </AppLayout>
    <NotificationDialog open={notificationOpen} onClose={() => setNotificationOpen(false)} />
    {request && selectedEventId && <EventDetailDialog key={selectedEventId} request={request} eventId={selectedEventId} onClose={() => setSelectedEventId(null)} />}
  </div>
}
