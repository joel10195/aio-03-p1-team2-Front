import { useMemo } from 'react'
import ResourceState from '../../shared/components/ResourceState.jsx'
import { useApiResource } from '../../shared/hooks/useApiResource.js'
import { formatDate } from '../../shared/utils/formatDate.js'
import { createNotificationsApi } from './notificationsApi.js'

export default function NotificationsPanel({ client, onUnauthorized }) {
  const api = useMemo(() => createNotificationsApi(client), [client])
  const resource = useApiResource(api.list, onUnauthorized)
  return (
    <section className="dashboard-panel notice-panel">
      <div className="page-toolbar">
        <h2>최근 알림</h2>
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
        {!resource.data?.items.length ? (
          <p>최근 알림이 없어요.</p>
        ) : (
          resource.data.items.map((notice) => (
            <p key={notice.id}>
              {notice.message}
              <small>{formatDate(notice.created_at)}</small>
            </p>
          ))
        )}
      </ResourceState>
    </section>
  )
}
