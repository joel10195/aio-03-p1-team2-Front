import { useMemo, useState } from 'react'
import { createApiClient } from '../shared/api/client.js'
import { API_BASE_URL } from '../shared/api/config.js'
import { createRequest } from '../shared/api/request.js'
import { useAuth } from '../features/auth/useAuth.js'
import AuthPage from '../features/auth/AuthPage.jsx'
import SessionRestore from '../features/auth/SessionRestore.jsx'
import Landing from '../features/landing/Landing.jsx'
import ProfilePage from '../features/profile/ProfilePage.jsx'
import LivePage from '../features/live/LivePage.jsx'
import OverviewPage from '../features/overview/OverviewPage.jsx'
import EventsPage from '../features/events/EventsPage.jsx'
import EventDetailDialog from '../features/events/EventDetailDialog.jsx'
import FeedbackPage from '../features/feedback/FeedbackPage.jsx'
import AccountsPage from '../features/accounts/AccountsPage.jsx'
import AppLayout from './AppLayout.jsx'
import { getDefaultPage } from './navigation.js'
import { useNotifications } from '../features/notifications/useNotifications.js'
import NotificationsPanel from '../features/notifications/NotificationsPanel.jsx'
import '../features/notifications/notifications.css'

function AuthenticatedApp({ session, onLogout, onUnauthorized, onHome }) {
  const [page, setPage] = useState(() => getDefaultPage(session.user.role))
  const [busy, setBusy] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState(null)
  const client = useMemo(
    () => createApiClient(API_BASE_URL, session.accessToken),
    [session.accessToken],
  )
  // 비전 API는 사진 업로드(FormData)와 증거 사진(blob)을 다루기 때문에 전용 request를 씁니다.
  const visionRequest = useMemo(
    () => createRequest({ baseUrl: API_BASE_URL, token: session.accessToken }),
    [session.accessToken],
  )
  const props = { client, user: session.user, onUnauthorized, onBusyChange: setBusy }
  const notifications = useNotifications({
    client,
    baseUrl: API_BASE_URL,
    token: session.accessToken,
    onUnauthorized,
  })

  function selectNotification(notice) {
    setSelectedEventId(notice.event_id)
    void notifications.markRead(notice)
  }

  function navigate(next) {
    setSelectedEventId(null)
    setPage(next)
  }

  function selectEvent(id) {
    setSelectedEventId(id)
  }

  let content
  switch (page) {
    case 'profile':
      content = <ProfilePage {...props} />
      break
    case 'status':
    case 'admin-overview':
      content = <OverviewPage {...props} />
      break
    case 'events':
    case 'admin-events':
      content = <EventsPage {...props} request={visionRequest} onSelectEvent={selectEvent} />
      break
    case 'feedback':
      content = <FeedbackPage {...props} />
      break
    case 'accounts':
      content = session.user.role === 'admin' ? <AccountsPage {...props} /> : null
      break
    default:
      content = null
  }

  return (
    <AppLayout
      user={session.user}
      page={page}
      onNavigate={navigate}
      onLogout={onLogout}
      onHome={onHome}
      busy={busy}
      headerActions={<NotificationsPanel resource={notifications} onSelect={selectNotification} />}
    >
      {/* 녹화가 페이지 이동에도 유지되도록 LivePage는 언마운트하지 않고 숨김 처리합니다. */}
      <LivePage request={visionRequest} visible={page === 'live'} onSelectEvent={selectEvent} />
      {page !== 'live' && content}
      {notifications.toast && (
        <aside className="notification-toast" role="status" aria-live="polite">
          <strong>{notifications.toast.verdict === 'uncertain' ? '판단 어려움' : '확인됨'}</strong>
          <p>{notifications.toast.message}</p>
          <div>
            <button
              type="button"
              className="button"
              onClick={() => selectNotification(notifications.toast)}
            >
              사건 보기
            </button>
            <button
              type="button"
              className="button"
              aria-label="알림 팝업 닫기"
              onClick={notifications.dismiss}
            >
              닫기
            </button>
          </div>
        </aside>
      )}
      {selectedEventId && (
        <EventDetailDialog
          key={selectedEventId}
          request={visionRequest}
          eventId={selectedEventId}
          onClose={() => setSelectedEventId(null)}
        />
      )}
    </AppLayout>
  )
}

export default function App() {
  const auth = useAuth()
  const [showHome, setShowHome] = useState(false)

  function goHome() {
    if (!auth.session) {
      auth.switchMode('login')
      auth.setShowLogin(false)
    }
    setShowHome(true)
    window.scrollTo?.(0, 0)
  }

  function enterService() {
    setShowHome(false)
    if (!auth.session) auth.setShowLogin(true)
    window.scrollTo?.(0, 0)
  }

  if (auth.restoring || auth.restoreError) return <SessionRestore auth={auth} />

  if (showHome)
    return (
      <Landing
        onLogin={enterService}
        onLogout={auth.logout}
        onHome={goHome}
        isAuthenticated={Boolean(auth.session)}
      />
    )
  if (auth.session)
    return (
      <AuthenticatedApp
        key={`${auth.session.user.id}:${auth.session.user.role}`}
        session={auth.session}
        onLogout={auth.logout}
        onUnauthorized={auth.handleUnauthorized}
        onHome={goHome}
      />
    )
  if (auth.showLogin) return <AuthPage auth={auth} onHome={goHome} />
  return <Landing onLogin={enterService} onHome={goHome} />
}
