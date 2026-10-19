import { useEffect, useRef, useState } from 'react'

export default function UserProfilePanel({ api, resource, onUnauthorized, onBusyChange }) {
  const profile = resource.data
  const [name, setName] = useState(profile?.display_name || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const pending = useRef(null)
  const nameInput = useRef(null)

  useEffect(() => {
    setName(profile?.display_name || '')
    setError('')
  }, [profile])
  useEffect(() => () => pending.current?.abort(), [])

  async function save(event) {
    event.preventDefault()
    if (pending.current || resource.loading || !profile) return
    const displayName = name.trim()
    setMessage('')
    if (!displayName || [...displayName].length > 40) {
      setError('표시 이름은 앞뒤 공백을 제외한 1~40자로 입력해 주세요.')
      nameInput.current?.focus()
      return
    }
    const controller = new AbortController()
    pending.current = controller
    setSaving(true)
    setError('')
    onBusyChange(true)
    try {
      const updated = await api.updateProfile(displayName, controller.signal)
      if (controller.signal.aborted) return
      resource.replace(updated)
      setName(updated.display_name || '')
      setMessage('프로필을 저장했어요.')
    } catch (err) {
      if (controller.signal.aborted) return
      if (err.status === 401) onUnauthorized?.()
      else setError(err.message || '프로필을 저장하지 못했어요. 다시 시도해 주세요.')
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null
        setSaving(false)
        onBusyChange(false)
      }
    }
  }

  return (
    <section
      className="dashboard-panel profile-panel"
      aria-labelledby="user-profile-title"
      aria-busy={resource.loading || saving}
    >
      <h2 id="user-profile-title">프로필 정보</h2>
      {resource.loading ? (
        <p className="user-empty" role="status">
          프로필을 불러오고 있어요…
        </p>
      ) : resource.error ? (
        <div className="user-empty">
          <p className="user-error" role="alert">
            {resource.error}
          </p>
          <button type="button" onClick={resource.reload}>
            다시 시도
          </button>
        </div>
      ) : (
        profile && (
          <form onSubmit={save} noValidate>
            <p className="user-description">이메일을 확인하고 표시 이름을 변경할 수 있어요.</p>
            <fieldset disabled={saving}>
              <label htmlFor="user-profile-email">이메일</label>
              <input
                id="user-profile-email"
                type="email"
                value={profile.email || ''}
                placeholder="등록된 이메일이 없어요"
                readOnly
                autoComplete="email"
              />
              <label htmlFor="user-profile-name">표시 이름</label>
              <input
                id="user-profile-name"
                ref={nameInput}
                value={name}
                maxLength={40}
                required
                autoComplete="name"
                aria-invalid={!!error}
                aria-describedby="user-name-help user-profile-error"
                onChange={(event) => {
                  setName(event.target.value)
                  setError('')
                  setMessage('')
                }}
              />
              <p id="user-name-help" className="user-description">
                앞뒤 공백을 제외한 1~40자
              </p>
              <div className="user-actions">
                <button className="primary" type="submit" disabled={saving}>
                  {saving ? '저장 중…' : '저장'}
                </button>
                <button
                  type="button"
                  disabled={saving || name === (profile.display_name || '')}
                  onClick={() => {
                    setName(profile.display_name || '')
                    setError('')
                    setMessage('')
                  }}
                >
                  변경 취소
                </button>
              </div>
            </fieldset>
            <p id="user-profile-error" className="user-error" role={error ? 'alert' : undefined}>
              {error}
            </p>
            <p className="user-success" role="status">
              {message}
            </p>
          </form>
        )
      )}
    </section>
  )
}
