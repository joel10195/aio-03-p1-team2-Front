import { useEffect, useMemo, useState } from 'react'
import { createDashboardApi } from './dashboardApi.js'
import Feedback from '../features/feedback/Feedback.jsx'
import Landing from '../features/landing/Landing.jsx'
import ProfilePanel from '../features/profile/ProfilePanel.jsx'
import LivePanel from '../features/live/LivePanel.jsx'
import StatusPanel from '../features/overview/StatusPanel.jsx'
import EventPanel from '../features/events/EventPanel.jsx'
import AccountPanel from '../features/accounts/AccountPanel.jsx'
import UserDashboard from './UserDashboard.jsx'
import './Dashboard.css'


export default function Dashboard(props) {
  if (props.accessToken && props.user.role === 'user') return <UserDashboard {...props} />
  return <ExistingDashboard {...props} />
}

function ExistingDashboard({ accessToken, user, apiBaseUrl, onLogout, onLogin, onUnauthorized }) {
  const api = useMemo(() => createDashboardApi(apiBaseUrl, accessToken), [apiBaseUrl, accessToken])
  const [page, setPage] = useState(user.role === 'admin' ? 'admin-overview' : 'live')
  const [profile, setProfile] = useState(null)
  const [events, setEvents] = useState([])
  const [notifications, setNotifications] = useState([])
  const [users, setUsers] = useState([])
  const [logs, setLogs] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!accessToken) return undefined
    let cancelled = false
    Promise.all([api.profile(), api.events(), api.notifications()])
      .then(([nextProfile, nextEvents, nextNotifications]) => {
        if (!cancelled) { setProfile(nextProfile); setEvents(nextEvents); setNotifications(nextNotifications.items || []) }
      })
      .catch((err) => { if (err.status === 401) onUnauthorized?.(); else if (!cancelled) setError(err.message) })
    return () => { cancelled = true }
  }, [api, accessToken, onUnauthorized])

  useEffect(() => {
    if (!accessToken || user.role !== 'admin') return
    Promise.all([api.users(), api.auditLogs()]).then(([usersPage, auditPage]) => { setUsers(usersPage.items || []); setLogs(auditPage.items || []) }).catch(() => {})
  }, [api, accessToken, page, user.role])

  const admin = user.role === 'admin'
  const guest = !accessToken
  const nav = admin ? [['profile', '나의 프로필'], ['live', '실시간 보기'], ['admin-overview', '운영현황'], ['admin-events', '이벤트 로그'], ['feedback', '고객 피드백 관리'], ['accounts', '계정 관리']] : guest ? [['live', '실시간 보기']] : [['profile', '나의 프로필'], ['live', '실시간 보기'], ['status', '운영현황'], ['events', '이벤트 로그'], ['feedback', '고객 피드백']]

  if (guest) return <Landing onLogin={onLogin} />
  if (page === 'feedback') return <Feedback accessToken={accessToken} user={user} apiBaseUrl={apiBaseUrl} onUnauthorized={onUnauthorized} onLogout={onLogout} />

  const title = nav.find(([key]) => key === page)?.[1] || '실시간 보기'
  const description = page === 'live' ? (admin ? '전체 계정의 카메라와 최근 움직임을 확인해요.' : '내 카메라와 최근 움직임을 확인해요.') : page === 'profile' ? '내 계정 정보를 확인하고 수정해요.' : '서비스 운영 데이터를 확인해요.'

  return <div className="dashboard"><div className="dashboard-app">
    <header className="dashboard-top"><div className="dashboard-brand"><span>⌂</span>우리집 노트캠</div><div className="dashboard-user"><span>{admin ? '관리자' : guest ? '방문자' : '일반 사용자'}</span><button onClick={guest ? onLogin : onLogout}>{guest ? '로그인' : '로그아웃'}</button></div></header>
    <div className="dashboard-layout"><aside className="dashboard-side"><small>{admin ? '어드민' : '서비스'}</small><nav>{nav.map(([key, label]) => <button key={key} aria-current={page === key ? 'page' : undefined} onClick={() => setPage(key)}>{label}</button>)}</nav><p>{admin ? '전체 계정과 카메라 정보를 관리합니다.' : '내 카메라와 이벤트 기록만 표시됩니다.'}</p></aside>
      <main className="dashboard-main">{error && <div className="dashboard-error">{error}</div>}<div className="dashboard-heading"><div><h1>{title}</h1><p>{description}</p></div><span className="dashboard-status"><i />정상 작동 중</span></div>
        {page === 'profile' && <ProfilePanel api={api} profile={profile} setProfile={setProfile} />}
        {page === 'live' && <LivePanel events={events} notifications={notifications} />}
        {(page === 'status' || page === 'admin-overview') && <StatusPanel admin={admin} events={events} users={users} />}
        {(page === 'events' || page === 'admin-events') && <EventPanel events={events} logs={logs} admin={admin} />}
        {page === 'accounts' && <AccountPanel users={users} />}
      </main>
    </div>
  </div></div>
}
