import { FEEDBACK_KINDS, FEEDBACK_STATUSES } from './constants.js'
import { formatFullDate as dateLabel } from '../../shared/utils/formatDate.js'

export default function FeedbackList({
  page,
  loading,
  refreshing,
  listError,
  kind,
  status,
  adminView,
  busy,
  openEditor,
  remove,
  refresh,
}) {
  return (
    <section
      className="panel feedback-list"
      aria-label="피드백 목록"
      aria-busy={loading || refreshing}
    >
      {loading ? (
        <div className="empty" role="status">
          피드백을 불러오고 있어요…
        </div>
      ) : listError ? (
        <div className="empty">
          <p className="form-error" role="alert">
            {listError}
          </p>

          <button type="button" className="button" onClick={refresh}>
            다시 시도
          </button>
        </div>
      ) : page.items.length === 0 ? (
        <div className="empty">
          {kind || status ? '조건에 맞는 피드백이 없어요.' : '아직 등록된 피드백이 없어요.'}
        </div>
      ) : (
        page.items.map((item) => (
          <article className="feedback-item" key={item.id}>
            <div className="feedback-detail">
              <h2 className="feedback-title">{item.title}</h2>

              <div className="feedback-meta">
                {FEEDBACK_KINDS[item.kind] ?? item.kind}
                {' · '}
                {dateLabel(item.created_at)}
                {' · '}

                <span className={`status-tag ${item.status}`}>
                  {FEEDBACK_STATUSES[item.status] ?? item.status}
                </span>
              </div>

              {/* [UI-01] 기능·역할: 작성자 닉네임 공통 표시. 수행 이유: 일반 사용자와 관리자 내 피드백도 같은 위치·표기 방식으로 작성자를 확인합니다. */}
              <div className="feedback-meta">
                닉네임: {item.author_nickname?.trim() || '닉네임 없음'}
              </div>

              <p className="feedback-copy">{item.content}</p>

              {item.admin_note && (
                <div className="admin-reply">
                  <strong>관리자 답변</strong>
                  <p>{item.admin_note}</p>
                </div>
              )}
            </div>

            <div className="actions">
              <button
                type="button"
                className="button small"
                disabled={busy}
                onClick={() => openEditor(adminView ? 'process' : 'edit', item)}
              >
                {adminView ? '처리' : '수정'}
              </button>

              <button
                type="button"
                className="button small delete"
                disabled={busy}
                onClick={() => remove(item)}
              >
                삭제
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  )
}
