import PageHeading from '../../shared/components/PageHeading.jsx'
import Pagination from '../../shared/components/Pagination.jsx'
import { useNavigationLock } from '../../shared/hooks/useNavigationLock.js'
import { useFeedback } from './useFeedback.js'
import FeedbackEditor from './FeedbackEditor.jsx'
import FeedbackFilters from './FeedbackFilters.jsx'
import FeedbackList from './FeedbackList.jsx'
import './feedback-page.css'

export default function FeedbackPage({ client, user, drafts, onUnauthorized, onBusyChange }) {
  // [UI-07] 기능·역할: 사용자별 피드백 초안을 복원합니다. 수행 이유: 메뉴 이동·취소·다른 항목 편집 후에도 입력을 이어갑니다.
  const feedback = useFeedback({ client, user, drafts, onUnauthorized })
  useNavigationLock(feedback.busy, onBusyChange)
  const { adminView, isAdmin, busy, editor, message, actionError, page, loading, listError } =
    feedback
  return (
    <div className="feedback-page">
      <PageHeading
        title={adminView ? '고객 피드백 관리' : '고객 피드백'}
        description={
          adminView
            ? '사용자의 의견을 확인하고 처리 상태와 관리자 메모를 관리해요.'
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
        loading={loading}
        refresh={feedback.refresh}
      />
      {/* [UI-04] 기능·역할: 로그인 사용자를 공통 표에 전달합니다. 수행 이유: 표 모양과 본인 작업·관리자 메모 권한을 분리합니다. */}
      <FeedbackList
        user={user}
        page={page}
        loading={loading}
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
