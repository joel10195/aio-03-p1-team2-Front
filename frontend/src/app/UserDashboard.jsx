import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import FeedbackPage from '../features/feedback/FeedbackPage.jsx'
import UserProfilePanel from '../features/profile/UserProfilePanel.jsx'
import { createApiClient } from '../shared/api/client.js'
import AppLayout from './AppLayout.jsx'
import { createUserDashboardApi } from './userDashboardApi.js'
import { useUserResource } from './useUserResource.js'
import './UserDashboard.css'

const menu = [
  ['profile', '나의 프로필'],
  ['live', '실시간 보기'],
  ['status', '운영현황'],
  ['events', '이벤트 로그'],
  ['feedback', '고객 피드백'],
  ['notifications', '알림'],
]
const captureLabels = { collecting: '수집 중', closed: '수집 완료', interrupted: '수집 중단' }
const pageFromHash = () => {
  const value = globalThis.location?.hash?.slice(1)
  return menu.some(([id]) => id === value) ? value : 'live'
}
const dateLabel = (value) => {
  const date = new Date(value)
  return value && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
    : '-'
}

function ResourceContent({ resource, empty, children }) {
  if (resource.loading)
    return (
      <p className="user-empty" role="status">
        정보를 불러오고 있어요…
      </p>
    )
  if (resource.error)
    return (
      <div className="user-empty">
        <p className="user-error" role="alert">
          {resource.error}
        </p>
        <button type="button" onClick={resource.reload}>
          다시 시도
        </button>
      </div>
    )
  if (empty) return <p className="user-empty">{empty}</p>
  return children
}

function EventList({ resource, limit = 20 }) {
  const rows = resource.data || []
  return (
    <ResourceContent resource={resource} empty={!rows.length && '표시할 이벤트가 없어요.'}>
      <ul className="user-records">
        {rows.slice(0, limit).map((item) => (
          <li key={item.id}>
            <div>
              <strong>움직임 감지</strong>
              <time dateTime={item.detected_at}>{dateLabel(item.detected_at)}</time>
            </div>
            <span>{captureLabels[item.capture_state] || '상태 확인 필요'}</span>
          </li>
        ))}
      </ul>
    </ResourceContent>
  )
}

function NoticeList({ resource, limit = 20 }) {
  const items = resource.data?.items || []
  return (
    <ResourceContent resource={resource} empty={!items.length && '최근 알림이 없어요.'}>
      <ul className="user-records user-notices">
        {items.slice(0, limit).map((item) => (
          <li key={item.id}>
            <div>
              <p>{item.message || '새 알림이 도착했어요.'}</p>
              <time dateTime={item.created_at}>{dateLabel(item.created_at)}</time>
            </div>
          </li>
        ))}
      </ul>
    </ResourceContent>
  )
}

export default function UserDashboard({ accessToken, user, apiBaseUrl, onLogout, onUnauthorized }) {
  const api = useMemo(
    () => createUserDashboardApi(apiBaseUrl, accessToken),
    [apiBaseUrl, accessToken],
  )
  const client = useMemo(() => createApiClient(apiBaseUrl, accessToken), [apiBaseUrl, accessToken])
  const [page, setPage] = useState(pageFromHash)
  const [busy, setBusy] = useState(false)
  const unauthorized = useRef(false)
  const handleUnauthorized = useCallback(() => {
    if (unauthorized.current) return
    unauthorized.current = true
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    onUnauthorized?.()
  }, [onUnauthorized])
  const profile = useUserResource(api.profile, handleUnauthorized)
  const events = useUserResource(api.events, handleUnauthorized)
  const notifications = useUserResource(api.notifications, handleUnauthorized)

  useEffect(() => {
    const handleHash = () => {
      if (busy) window.history.replaceState(null, '', `#${page}`)
      else setPage(pageFromHash())
    }
    window.addEventListener('hashchange', handleHash)
    return () => window.removeEventListener('hashchange', handleHash)
  }, [busy, page])

  function navigate(nextPage) {
    if (busy || !menu.some(([id]) => id === nextPage)) return
    if (window.location.hash !== `#${nextPage}`) window.history.pushState(null, '', `#${nextPage}`)
    setPage(nextPage)
  }
  function logout() {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    onLogout?.()
  }

  const title = menu.find(([id]) => id === page)?.[1]
  const descriptions = {
    profile: '내 계정 정보를 확인하고 표시 이름을 수정해요.',
    live: '카메라 안내와 최근 이벤트, 알림을 확인해요.',
    status: '조회된 이벤트를 기준으로 현황을 확인해요.',
    events: '내 계정에서 조회된 최근 이벤트예요.',
    notifications: '내 계정으로 전달된 최근 알림을 확인해요.',
  }
  return (
    <AppLayout
      user={user}
      page={page}
      onNavigate={navigate}
      onLogout={logout}
      busy={busy}
      displayName={profile.data?.display_name}
      onNotification={() => navigate('notifications')}
    >
      {page !== 'feedback' && (
        <div className="dashboard-heading">
          <div>
            <h1>{title}</h1>
            <p>{descriptions[page]}</p>
          </div>
        </div>
      )}
      {page === 'feedback' && (
        <div className="user-feedback">
          <FeedbackPage
            client={client}
            user={user}
            onUnauthorized={handleUnauthorized}
            onBusyChange={setBusy}
          />
        </div>
      )}
      {page === 'profile' && (
        <UserProfilePanel
          api={api}
          resource={profile}
          onUnauthorized={handleUnauthorized}
          onBusyChange={setBusy}
        />
      )}
      {page === 'live' && (
        <>
          <section className="dashboard-panel user-camera-empty" aria-label="카메라 연결 안내">
            <span className="user-eyebrow">카메라 안내</span>
            <h2>아직 연결된 영상이 없어요.</h2>
            <p>
              현재 화면에서는 카메라 영상이 표시되지 않아요.
              <br />
              최근 이벤트와 알림은 아래에서 확인할 수 있어요.
            </p>
          </section>
          <div className="user-summary-grid">
            <section className="dashboard-panel">
              <div className="panel-title">
                <h2>최근 이벤트</h2>
                <button type="button" onClick={() => navigate('events')}>
                  전체 보기
                </button>
              </div>
              <EventList resource={events} limit={5} />
            </section>
            <section className="dashboard-panel">
              <div className="panel-title">
                <h2>최근 알림</h2>
                <button type="button" onClick={() => navigate('notifications')}>
                  전체 보기
                </button>
              </div>
              <NoticeList resource={notifications} limit={3} />
            </section>
          </div>
        </>
      )}
      {page === 'status' && (
        <section className="dashboard-panel user-status-panel">
          <h2>최근 이벤트 현황</h2>
          <ResourceContent resource={events}>
            <div className="user-metrics">
              <div>
                <span>조회된 이벤트</span>
                <strong>{events.data?.length || 0}건</strong>
              </div>
              <div>
                <span>카메라 영상</span>
                <strong>연결 대기</strong>
              </div>
            </div>
            <p className="user-description">
              최근 조회된 최대 20건을 표시해요. 전체 누적 건수나 AI 분석 완료 건수를 의미하지
              않아요.
            </p>
          </ResourceContent>
        </section>
      )}
      {page === 'events' && (
        <section className="dashboard-panel">
          <div className="panel-title">
            <h2>최근 이벤트 · 최대 20건</h2>
            <button type="button" disabled={events.loading} onClick={events.reload}>
              새로고침
            </button>
          </div>
          <EventList resource={events} />
        </section>
      )}
      {page === 'notifications' && (
        <section className="dashboard-panel">
          <div className="panel-title">
            <h2>최근 알림 · 최대 20건</h2>
            <button type="button" disabled={notifications.loading} onClick={notifications.reload}>
              새로고침
            </button>
          </div>
          <NoticeList resource={notifications} />
        </section>
      )}
    </AppLayout>
  )
}
