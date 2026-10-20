import { useEffect, useRef } from 'react'
import { FEEDBACK_KINDS } from './constants.js'
import FeedbackProcessForm from './FeedbackProcessForm.jsx'

export default function FeedbackEditor({ editor, form, setForm, busy, onSubmit, onCancel }) {
  const titleRef = useRef(null)
  const statusRef = useRef(null)
  useEffect(() => {
    if (editor.type === 'process') statusRef.current?.focus()
    else titleRef.current?.focus()
  }, [editor])
  return (
    <section className="panel form-panel" aria-labelledby="feedback-form-title">
      <div className="panel-head">
        <h2 id="feedback-form-title">
          {editor.type === 'process'
            ? '피드백 처리'
            : editor.type === 'edit'
              ? '피드백 수정'
              : '피드백 작성'}
        </h2>
      </div>
      {/* [UI-07] 기능·역할: 닫기 후 입력 유지 범위를 안내합니다. 수행 이유: 취소 버튼을 눌러도 초안이 사라지지 않는 동작을 알립니다. */}
      <p className="muted">
        입력은 이번 로그인 동안 유지됩니다. 취소 후 같은 작성·수정 버튼을 누르면 이어 쓸 수 있어요.
      </p>
      <form className="feedback-form" onSubmit={onSubmit}>
        <fieldset disabled={busy}>
          {editor.type === 'process' ? (
            <FeedbackProcessForm
              item={editor.item}
              form={form}
              setForm={setForm}
              focusRef={statusRef}
            />
          ) : (
            <>
              <label htmlFor="feedback-title">제목</label>

              <input
                id="feedback-title"
                ref={titleRef}
                maxLength={100}
                required
                value={form.title}
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
                placeholder="제목을 입력해 주세요"
              />

              <label htmlFor="feedback-kind">피드백 유형</label>

              <select
                id="feedback-kind"
                value={form.kind}
                onChange={(event) =>
                  setForm({
                    ...form,
                    kind: event.target.value,
                  })
                }
              >
                {Object.entries(FEEDBACK_KINDS)
                  .filter(([value]) => value !== 'accurate' || form.kind === 'accurate')
                  .map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
              </select>

              <label htmlFor="feedback-content">내용</label>

              <textarea
                id="feedback-content"
                maxLength={1000}
                required
                value={form.content}
                onChange={(event) =>
                  setForm({
                    ...form,
                    content: event.target.value,
                  })
                }
                placeholder="잘못 감지하거나 놓친 상황, 개선할 점을 적어주세요"
              />
            </>
          )}
          <div className="actions">
            <button type="button" className="button" onClick={onCancel}>
              취소
            </button>
            <button type="submit" className="button primary">
              {busy ? '저장 중…' : editor.type === 'create' ? '등록' : '저장'}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  )
}
