import { useState } from 'react'

export default function AccountForm({ initial, accounts, onSave }) {
  const [draft, setDraft] = useState(initial || { name: '', email: '', role: '일반 사용자', status: '활성' })
  const [error, setError] = useState('')
  function field(event) { setDraft({ ...draft, [event.target.name]: event.target.value }) }
  return <form className="profile-body" onSubmit={event => {
    event.preventDefault()
    const name = draft.name.trim()
    const email = draft.email.trim()
    if (!name) { setError('이름을 입력해 주세요.'); return }
    if (accounts.some(item => item.id !== draft.id && item.email.toLowerCase() === email.toLowerCase())) { setError('이미 등록된 이메일이에요.'); return }
    onSave({ ...draft, name, email })
  }}>
    <div className="field"><label htmlFor="account-name">이름</label><input id="account-name" name="name" maxLength={40} value={draft.name} onChange={field} required /></div>
    <div className="field"><label htmlFor="account-email">이메일</label><input id="account-email" name="email" type="email" maxLength={254} value={draft.email} onChange={field} required /></div>
    <div className="field"><label htmlFor="account-role">권한</label><select id="account-role" className="camera-select" name="role" value={draft.role} onChange={field}><option>일반 사용자</option><option>관리자</option></select></div>
    <div className="field"><label htmlFor="account-status">상태</label><select id="account-status" className="camera-select" name="status" value={draft.status} onChange={field}><option>활성</option><option>비활성</option></select></div>
    {error && <p role="alert">{error}</p>}
    <button type="submit" className="button primary">{draft.id ? '변경사항 저장' : '계정 추가'}</button>
  </form>
}
