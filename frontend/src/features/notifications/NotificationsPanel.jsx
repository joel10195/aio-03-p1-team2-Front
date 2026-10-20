import { formatDate } from '../../shared/utils/formatDate.js'

export default function NotificationsPanel({ resource, onSelect }) {
  if (!resource) return null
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
      <div className="notification-list">
        <p className="muted" role="status">
          {resource.connected ? '실시간 알림 연결됨' : '주기적으로 새 알림을 확인하고 있어요.'}
        </p>
        {resource.error && (
          <p className="api-error" role="alert">
            {resource.error}
          </p>
        )}
        {resource.loading ? (
          <p role="status">알림 조회 중…</p>
        ) : !resource.items.length ? (
          <p>최근 알림이 없어요.</p>
        ) : (
          resource.items.map((notice) => (
            <button
              className="notification-item"
              type="button"
              key={notice.id}
              data-read={notice.read}
              onClick={() => onSelect(notice)}
            >
              <span>
                {!notice.read && <span className="notification-unread">새 알림 · </span>}
                {notice.message}
              </span>
              <small>{formatDate(notice.created_at)}</small>
            </button>
          ))
        )}
      </div>
    </section>
  )
}
