import { useEffect, useMemo, useState } from 'react'
import { createDashboardApi } from './dashboardApi.js'
import { createRequest } from './shared/api/request.js'
import LivePage from './features/live/LivePage'
import OverviewPage from './features/overview/OverviewPage'
import EventsPage from './features/events/EventsPage'
import EventDetailDialog from './features/events/EventDetailDialog'
import Feedback from './Feedback.jsx'
import Landing from './Landing.jsx'
import './shared/styles/reference.css'
import './shared/styles/global.css'
import './Dashboard.css'

const date = (value) => value ? new Intl.DateTimeFormat('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : '-'

export default function Dashboard({ accessToken, user, apiBaseUrl, onLogout, onLogin, onUnauthorized }) {
  const api = useMemo(() => createDashboardApi(apiBaseUrl, accessToken), [apiBaseUrl, accessToken])
  const visionRequest = useMemo(() => createRequest({ baseUrl: apiBaseUrl, token: accessToken }), [apiBaseUrl, accessToken])
  const [selectedEventId, setSelectedEventId] = useState(null)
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
  const overviewPage = page === 'status' || page === 'admin-overview'
  const eventsPage = page === 'events' || page === 'admin-events'
  const visionPage = page === 'live' || overviewPage || eventsPage

  return <div className="dashboard"><div className="dashboard-app">
    <header className="dashboard-top"><div className="dashboard-brand"><span>⌂</span>우리집 노트캠</div><div className="dashboard-user"><span>{admin ? '관리자' : guest ? '방문자' : '일반 사용자'}</span><button onClick={guest ? onLogin : onLogout}>{guest ? '로그인' : '로그아웃'}</button></div></header>
    <div className="dashboard-layout"><aside className="dashboard-side"><small>{admin ? '어드민' : '서비스'}</small><nav>{nav.map(([key, label]) => <button key={key} aria-current={page === key ? 'page' : undefined} onClick={() => { setSelectedEventId(null); setPage(key) }}>{label}</button>)}</nav><p>{admin ? '전체 계정과 카메라 정보를 관리합니다.' : '내 카메라와 이벤트 기록만 표시됩니다.'}</p></aside>
      <main className="dashboard-main">{error && <div className="dashboard-error">{error}</div>}{!visionPage && <div className="dashboard-heading"><div><h1>{title}</h1><p>{description}</p></div><span className="dashboard-status"><i />정상 작동 중</span></div>}
        {page === 'profile' && <ProfilePanel api={api} profile={profile} setProfile={setProfile} />}
        <div id="notecam-preview" className="dashboard-vision" hidden={!visionPage}>
          <LivePage request={visionRequest} visible={page === 'live'} onSelectEvent={setSelectedEventId} />
          {overviewPage && <OverviewPage admin={admin} />}
          {eventsPage && <EventsPage request={visionRequest} onSelectEvent={setSelectedEventId} />}
          {selectedEventId && <EventDetailDialog key={selectedEventId} request={visionRequest} eventId={selectedEventId} onClose={() => setSelectedEventId(null)} />}
        </div>
        {page === 'accounts' && <AccountPanel users={users} />}
      </main>
    </div>
  </div></div>
}

function ProfilePanel({ api, profile, setProfile }) { const [name, setName] = useState(''); useEffect(() => setName(profile?.display_name || ''), [profile]); return <section className="dashboard-panel profile-panel"><h2>프로필 정보</h2><label>이메일<input value={profile?.email || ''} readOnly /></label><label>표시 이름<input value={name} onChange={(e) => setName(e.target.value)} /></label><button className="primary" onClick={() => api.updateProfile(name).then(setProfile)}>저장</button></section> }
function LivePanel({ events, notifications }) { return <><div className="live-grid"><section className="dashboard-panel"><div className="panel-title"><h2>거실</h2><span>카메라 연결됨</span></div><div className="camera-scene"><b>● LIVE</b><span>거실 · 실시간 영상</span></div><div className="panel-foot">영상 실시간 전송 중 <span>소리 끔</span></div></section><section className="dashboard-panel"><div className="panel-title"><h2>최근 움직임</h2><span>{events.length}건</span></div><div className="event-list">{events.slice(0, 5).map((event) => <div className="event-row" key={event.id}><i /> <div><strong>움직임 감지</strong><small>{date(event.detected_at)}</small></div><em>{event.capture_state}</em></div>)}</div></section></div><section className="dashboard-panel notice-panel"><h2>최근 알림</h2>{notifications.slice(0, 3).map((notice) => <p key={notice.id}>{notice.message}<small>{date(notice.created_at)}</small></p>)}</section></> }
function StatusPanel({ admin, events, users }) { return <><div className="metric-grid"><Metric label="카메라 상태" value="연결됨" /><Metric label="오늘 움직임" value={`${events.length}건`} /><Metric label="AI 분석 완료" value={Math.max(0, events.length - 1) + '건'} />{admin && <Metric label="관리 사용자" value={`${users.length}명`} />}</div><section className="dashboard-panel"><div className="panel-title"><h2>{admin ? '전체 운영 현황' : '오늘의 감지 현황'}</h2></div><p className="panel-copy">백엔드에서 제공하는 실제 이벤트와 계정 데이터를 기준으로 표시하고 있습니다.</p></section></> }
function EventPanel({ events, logs, admin }) { const rows = admin ? logs : events; return <section className="dashboard-panel table-panel"><div className="panel-title"><h2>{admin ? '관리자 감사 로그' : '이벤트 로그'}</h2><span>{rows.length}건</span></div><table><thead><tr><th>대상</th><th>상태</th><th>시간</th></tr></thead><tbody>{rows.map((item, index) => <tr key={item.id || index}><td>{admin ? item.target_type : '움직임 감지'}</td><td>{admin ? item.action : item.capture_state}</td><td>{date(item.created_at || item.detected_at)}</td></tr>)}</tbody></table></section> }
function AccountPanel({ users }) { return <section className="dashboard-panel table-panel"><div className="panel-title"><h2>계정 관리</h2><span>{users.length}명</span></div><table><thead><tr><th>이메일</th><th>권한</th><th>상태</th><th>가입일</th></tr></thead><tbody>{users.map((item) => <tr key={item.id}><td>{item.email || '-'}</td><td>{item.role}</td><td>{item.status}</td><td>{date(item.created_at)}</td></tr>)}</tbody></table></section> }
function Metric({ label, value }) { return <div className="metric"><small>{label}</small><strong>{value}</strong></div> }
