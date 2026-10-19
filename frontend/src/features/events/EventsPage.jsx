import { useMemo } from 'react'
import PageHeading from '../../shared/components/PageHeading.jsx'
import ResourceState from '../../shared/components/ResourceState.jsx'
import { useApiResource } from '../../shared/hooks/useApiResource.js'
import { formatDate } from '../../shared/utils/formatDate.js'
import { createEventsApi } from './eventsApi.js'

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

export default function EventsPage({ client, user, onUnauthorized }) {
  if (user.role === 'admin') return <AuditLog client={client} onUnauthorized={onUnauthorized} />
  return (
    <>
      <PageHeading title="이벤트 로그" />
      <section className="dashboard-panel notice-panel">
        <p>이벤트 기록 기능은 준비 중입니다.</p>
      </section>
    </>
  )
}
