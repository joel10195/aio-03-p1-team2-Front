import { useMemo, useState } from 'react'
import { createApiClient } from '../shared/api/client.js'
import { API_BASE_URL } from '../shared/api/config.js'
import { useAuth } from '../features/auth/useAuth.js'
import AuthPage from '../features/auth/AuthPage.jsx'
import Landing from '../features/landing/Landing.jsx'
import ProfilePage from '../features/profile/ProfilePage.jsx'
import LivePage from '../features/live/LivePage.jsx'
import OverviewPage from '../features/overview/OverviewPage.jsx'
import EventsPage from '../features/events/EventsPage.jsx'
import FeedbackPage from '../features/feedback/FeedbackPage.jsx'
import AccountsPage from '../features/accounts/AccountsPage.jsx'
import AppLayout from './AppLayout.jsx'
import { getDefaultPage } from './navigation.js'

function AuthenticatedApp({ session, onLogout, onUnauthorized }) {
  const [page, setPage] = useState(() => getDefaultPage(session.user.role))
  const [busy, setBusy] = useState(false)
  const client = useMemo(
    () => createApiClient(API_BASE_URL, session.accessToken),
    [session.accessToken],
  )
  const props = { client, user: session.user, onUnauthorized, onBusyChange: setBusy }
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
      content = <EventsPage {...props} />
      break
    case 'feedback':
      content = <FeedbackPage {...props} />
      break
    case 'accounts':
      content =
        session.user.role === 'admin' ? <AccountsPage {...props} /> : <LivePage {...props} />
      break
    default:
      content = <LivePage {...props} />
  }
  return (
    <AppLayout user={session.user} page={page} onNavigate={setPage} onLogout={onLogout} busy={busy}>
      {content}
    </AppLayout>
  )
}

export default function App() {
  const auth = useAuth()
  if (auth.session)
    return (
      <AuthenticatedApp
        key={`${auth.session.user.id}:${auth.session.user.role}`}
        session={auth.session}
        onLogout={auth.logout}
        onUnauthorized={auth.handleUnauthorized}
      />
    )
  if (auth.showLogin) return <AuthPage auth={auth} />
  return <Landing onLogin={() => auth.setShowLogin(true)} />
}
