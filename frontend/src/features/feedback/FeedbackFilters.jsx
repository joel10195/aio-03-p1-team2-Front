import { FEEDBACK_KINDS, FEEDBACK_STATUSES } from './constants.js'

export default function FeedbackFilters({
  kind,
  setKind,
  status,
  setStatus,
  setOffset,
  busy,
  loading,
  refresh,
}) {
  return (
    <div className="feedback-filters">
      <label>
        유형
        <select
          aria-label="유형 필터"
          disabled={busy}
          value={kind}
          onChange={(event) => {
            setKind(event.target.value)
            setOffset(0)
          }}
        >
          <option value="">전체 유형</option>

          {Object.entries(FEEDBACK_KINDS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label>
        상태
        <select
          aria-label="상태 필터"
          disabled={busy}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setOffset(0)
          }}
        >
          <option value="">전체 상태</option>

          {Object.entries(FEEDBACK_STATUSES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        className="button refresh-button"
        disabled={busy || loading}
        onClick={refresh}
      >
        새로고침
      </button>
    </div>
  )
}
