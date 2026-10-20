import { FEEDBACK_KINDS, FEEDBACK_STATUSES } from './constants.js'
import { formatFullDate as dateLabel } from '../../shared/utils/formatDate.js'

export default function FeedbackList({
  user,
  page,
  loading,
  listError,
  kind,
  status,
  adminView,
  busy,
  openEditor,
  remove,
  refresh,
}) {
  // [UI-04] 기능·역할: 같은 표에서 전체 처리와 본인 편집 권한을 구분합니다. 수행 이유: 디자인 통일이 조회·작업 권한을 바꾸지 않도록 합니다.
  const isAdmin = user.role === 'admin'
  const canProcess = isAdmin && adminView
  return (
    <section
      className="dashboard-panel table-panel feedback-list"
      aria-label="피드백 목록"
      aria-busy={loading}
      tabIndex={0}
    >
      <table aria-label="고객 피드백">
        <thead>
          <tr>
            <th scope="col">작성일</th>
            <th scope="col">사용자</th>
            <th scope="col">유형</th>
            <th scope="col">내용</th>
            <th scope="col">처리 상태</th>
            <th scope="col">작업</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={6} className="empty" role="status">
                피드백을 불러오고 있어요…
              </td>
            </tr>
          ) : listError ? (
            <tr>
              <td colSpan={6} className="empty">
                <p className="form-error" role="alert">
                  {listError}
                </p>
                <button type="button" className="button" onClick={refresh}>
                  다시 시도
                </button>
              </td>
            </tr>
          ) : page.items.length === 0 ? (
            <tr>
              <td colSpan={6} className="empty">
                {kind || status ? '조건에 맞는 피드백이 없어요.' : '아직 등록된 피드백이 없어요.'}
              </td>
            </tr>
          ) : (
            page.items.map((item) => {
              const ownItem = item.user_id === user.id
              const canEdit = ownItem && !adminView
              return (
                <tr key={item.id}>
                  <td>{dateLabel(item.created_at)}</td>
                  <td className="feedback-author">{ownItem ? '나' : item.user_id}</td>
                  <td>{FEEDBACK_KINDS[item.kind] ?? item.kind}</td>
                  <td className="feedback-detail">
                    <strong className="feedback-title">{item.title}</strong>
                    <p className="feedback-copy">{item.content}</p>
                    {/* [UI-05] 기능·역할: 관리자만 내부 메모를 읽습니다. 수행 이유: 사용자 API 응답에 메모가 포함되어도 화면에 노출하지 않습니다. */}
                    {isAdmin && item.admin_note && (
                      <div className="admin-reply">
                        <strong>관리자 메모</strong>
                        <p>{item.admin_note}</p>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`status-tag ${item.status}`}>
                      {FEEDBACK_STATUSES[item.status] ?? item.status}
                    </span>
                  </td>
                  <td>
                    {canProcess || canEdit ? (
                      <div className="actions">
                        <button
                          type="button"
                          className="button small"
                          disabled={busy}
                          onClick={() => openEditor(canProcess ? 'process' : 'edit', item)}
                        >
                          {canProcess ? '처리' : '수정'}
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
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </section>
  )
}
