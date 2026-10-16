import { useState } from 'react'
import { Panel } from '../../shared/components/UI'

export default function FeedbackForm({ initial, onSave, onCancel }) {
  const [draft, setDraft] = useState(initial || { title: '', kind: '오탐지 신고', content: '' })
  const [error, setError] = useState('')
  function field(event) { setDraft({ ...draft, [event.target.name]: event.target.value }) }

  return <Panel title={draft.id ? '피드백 수정' : '피드백 작성'}>
    <form className="feedback-form" onSubmit={event => {
      event.preventDefault()
      if (!draft.title.trim() || !draft.content.trim()) { setError('제목과 내용을 입력해 주세요.'); return }
      onSave({ ...draft, title: draft.title.trim(), content: draft.content.trim() })
    }}>
      <input name="title" aria-label="피드백 제목" placeholder="제목을 입력해 주세요" maxLength={100} value={draft.title} onChange={field} required />
      <select name="kind" aria-label="피드백 유형" value={draft.kind} onChange={field}><option>오탐지 신고</option><option>미탐 신고</option><option>개선 의견</option></select>
      <textarea name="content" aria-label="피드백 내용" placeholder="잘못 감지하거나 놓친 상황, 개선할 점을 적어주세요" maxLength={1000} value={draft.content} onChange={field} required />
      {error && <p role="alert">{error}</p>}
      <div className="admin-actions"><button type="button" onClick={onCancel}>취소</button><button type="submit" className="button primary">{draft.id ? '수정 저장' : '등록'}</button></div>
    </form>
  </Panel>
}
