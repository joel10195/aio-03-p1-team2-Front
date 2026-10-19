import { useEffect, useMemo, useState } from 'react'
import PageHeading from '../../shared/components/PageHeading.jsx'
import ResourceState from '../../shared/components/ResourceState.jsx'
import { useApiResource } from '../../shared/hooks/useApiResource.js'
import { formatDate } from '../../shared/utils/formatDate.js'
import { createEventsApi } from './eventsApi.js'
import AnalysisResults from '../../shared/components/AnalysisResults.jsx'
import './events.css'

function AuditLog({ client, onUnauthorized }) {
  const api = useMemo(() => createEventsApi(client), [client])
  const resource = useApiResource(api.auditLogs, onUnauthorized)
  return (
    <>
      <PageHeading
        title="관리자 감사 로그"
        description="계정과 피드백의 최근 변경 내역을 확인해요."
      />
      <div className="page-toolbar">
        <span className="muted">최근 최대 20건</span>
        <button
          type="button"
          className="button"
          disabled={resource.loading}
          onClick={resource.refresh}
        >
          새로고침
        </button>
      </div>
      <ResourceState loading={resource.loading} error={resource.error} onRetry={resource.refresh}>
        <section className="dashboard-panel table-panel">
          {!resource.data?.items.length ? (
            <p className="empty">표시할 기록이 없어요.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>대상</th>
                  <th>동작</th>
                  <th>시간</th>
                </tr>
              </thead>
              <tbody>
                {resource.data.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.target_type}</td>
                    <td>{item.action}</td>
                    <td>{formatDate(item.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </ResourceState>
    </>
  )
}

function EventsLog({ request, onSelectEvent }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!request) {
      setEvents([])
      setError('')
      return
    }
    const controller = new AbortController()
    let timer
    async function load() {
      if (!document.hidden) {
        setLoading(true)
        try {
          const data = await request('/api/motion/events?limit=20&finished_only=true', {
            signal: controller.signal,
          })
          if (!controller.signal.aborted) {
            setEvents(data)
            setError('')
          }
        } catch (cause) {
          if (!controller.signal.aborted) setError(cause.message)
        } finally {
          if (!controller.signal.aborted) setLoading(false)
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(load, 10000)
    }
    void load()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [request])

  return (
    <section aria-busy={loading}>
      <PageHeading
        title="이벤트 로그"
        description="촬영이 끝난 사건의 사진과 AI 분석 기록이에요."
      />
      {!request && <p className="admin-note">로그인 후 사건 기록을 확인할 수 있습니다.</p>}
      {error && (
        <p className="api-error" role="alert">
          {error}
        </p>
      )}
      <section className="dashboard-panel table-panel events-panel">
        <table>
          <thead>
            <tr>
              <th>감지 시각</th>
              <th>분석 결과</th>
              <th aria-label="사건 상세 보기" />
            </tr>
          </thead>
          <tbody>
            {events.map((item) => {
              const time = new Date(item.detected_at).toLocaleString('ko-KR')
              return (
                <tr key={item.id}>
                  <td className="event-date">
                    <time dateTime={item.detected_at}>{time}</time>
                  </td>
                  <td className="event-summary">
                    <AnalysisResults
                      questions={item.questions}
                      result={item.result}
                      status={item.analysis_status}
                      compact
                    />
                  </td>
                  <td className="event-open-cell">
                    <button
                      className="event-open"
                      type="button"
                      onClick={() => onSelectEvent?.(item.id)}
                      aria-label={`${time} 사건 상세 보기`}
                      aria-haspopup="dialog"
                      title="사건 상세 팝업 열기"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m9 5 7 7-7 7" />
                      </svg>
                    </button>
                  </td>
                </tr>
              )
            })}
            {!events.length && (
              <tr>
                <td colSpan={3} className="empty-state">
                  {loading ? '사건 조회 중…' : '표시할 이벤트가 없어요.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </section>
  )
}

export default function EventsPage({
  client,
  user,
  onUnauthorized,
  request = null,
  onSelectEvent,
}) {
  if (user?.role === 'admin') return <AuditLog client={client} onUnauthorized={onUnauthorized} />
  return <EventsLog request={request} onSelectEvent={onSelectEvent} />
}
