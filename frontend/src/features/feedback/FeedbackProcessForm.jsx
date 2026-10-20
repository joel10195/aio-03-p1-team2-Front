import { FEEDBACK_STATUSES } from './constants.js'

export default function FeedbackProcessForm({ item, form, setForm, focusRef }) {
  return (
    <>
      <div className="processing-copy">
        <strong>{item.title}</strong>
        <p>{item.content}</p>
      </div>

      <label htmlFor="process-status">처리 상태</label>

      <select
        id="process-status"
        ref={focusRef}
        value={form.status}
        onChange={(event) =>
          setForm({
            ...form,
            status: event.target.value,
          })
        }
      >
        {Object.entries(FEEDBACK_STATUSES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {/* [UI-05] 기능·역할: 관리자 처리 화면의 내부 메모입니다. 수행 이유: 일반 사용자에게 공개하는 답변과 혼동하지 않도록 구분합니다. */}
      <label htmlFor="admin-note">관리자 메모</label>

      <textarea
        id="admin-note"
        maxLength={1000}
        value={form.admin_note}
        onChange={(event) =>
          setForm({
            ...form,
            admin_note: event.target.value,
          })
        }
        placeholder="관리자만 확인할 메모를 입력해 주세요"
      />
    </>
  )
}
