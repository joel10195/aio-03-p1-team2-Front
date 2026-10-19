import { useEffect, useState } from 'react'

export default function ProfileForm({ profile, busy, onSave }) {
  const [name, setName] = useState(profile.display_name || '')
  useEffect(() => setName(profile.display_name || ''), [profile])
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSave(name)
      }}
      aria-busy={busy}
    >
      <label>
        이메일
        <input value={profile.email || ''} readOnly />
      </label>
      <label>
        표시 이름
        <input
          required
          maxLength={40}
          value={name}
          disabled={busy}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <button className="primary" disabled={busy}>
        {busy ? '저장 중…' : '저장'}
      </button>
    </form>
  )
}
