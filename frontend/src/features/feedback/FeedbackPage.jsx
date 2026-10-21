import PageHeading from '../../shared/components/PageHeading.jsx'
import Pagination from '../../shared/components/Pagination.jsx'
import { useNavigationLock } from '../../shared/hooks/useNavigationLock.js'
import { useFeedback } from './useFeedback.js'
import FeedbackEditor from './FeedbackEditor.jsx'
import FeedbackFilters from './FeedbackFilters.jsx'
import FeedbackList from './FeedbackList.jsx'
import './feedback-page.css'

export default function FeedbackPage({
  client,
  user,
  onUnauthorized,
  onBusyChange,
  targetFeedbackId,
  refreshKey,
}) {
  const feedback = useFeedback({ client, user, onUnauthorized, targetFeedbackId, refreshKey })
  useNavigationLock(feedback.busy, onBusyChange)
  const { adminView, isAdmin, busy, editor, message, actionError, page, loading, listError } =
    feedback
  return (
    <div className="feedback-page">
      <PageHeading
        title={adminView ? '고객 피드백 관리' : '고객 피드백'}
        description={
          adminView
            ? '사용자의 의견을 확인하고 처리 상태와 답변을 관리해요.'
            : '개선할 점이나 불편한 상황을 알려주세요.'
        }
      />
      {isAdmin && (
        <div className="feedback-views" aria-label="피드백 조회 범위">
          <button
            type="button"
            className="button"
            disabled={busy}
            aria-pressed={adminView}
            onClick={() => feedback.switchView(true)}
          >
            전체 피드백
          </button>
          <button
            type="button"
            className="button"
            disabled={busy}
            aria-pressed={!adminView}
            onClick={() => feedback.switchView(false)}
          >
            내 피드백
          </button>
        </div>
      )}
      <div className="feedback-toolbar">
        <span className="muted">
          {adminView ? '전체 피드백' : '내가 작성한 피드백'}
          {!loading && !listError ? ` · ${page.total}건` : ''}
          {feedback.refreshing && <span role="status"> · 최신 내용 확인 중…</span>}
        </span>
        {!adminView && (
          <button
            type="button"
            className="button primary"
            disabled={busy}
            onClick={() => feedback.openEditor('create')}
          >
            + 피드백 작성
          </button>
        )}
      </div>
      <p className="feedback-message" role="status">
        {message}
      </p>
      {feedback.targetLoading && <p role="status">선택한 피드백을 불러오고 있어요…</p>}
      {actionError && (
        <p className="form-error alert-box" role="alert">
          {actionError}
        </p>
      )}
      {editor && (
        <FeedbackEditor
          editor={editor}
          form={feedback.form}
          setForm={feedback.setForm}
          busy={busy}
          onSubmit={feedback.submit}
          onCancel={() => {
            feedback.setEditor(null)
            feedback.setActionError('')
          }}
        />
      )}
      <FeedbackFilters
        kind={feedback.kind}
        setKind={feedback.setKind}
        status={feedback.status}
        setStatus={feedback.setStatus}
        setOffset={feedback.setOffset}
        busy={busy}
      />
      <FeedbackList
        page={page}
        loading={loading}
        refreshing={feedback.refreshing}
        listError={listError}
        kind={feedback.kind}
        status={feedback.status}
        adminView={adminView}
        busy={busy}
        openEditor={feedback.openEditor}
        remove={feedback.remove}
        refresh={feedback.refresh}
      />
      {!loading && !listError && (
        <Pagination
          total={page.total}
          offset={feedback.offset}
          pageSize={feedback.pageSize}
          busy={busy}
          onChange={feedback.setOffset}
        />
      )}
    </div>
  )
}
