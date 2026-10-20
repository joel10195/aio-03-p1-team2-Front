import { useEffect, useRef, useState } from 'react'
import './discord.css'

export default function DiscordLoginButton({ api, intent = 'login', disabled = false }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)

  useEffect(() => {
    const context = { controller: new AbortController(), pending: false }
    active.current = context
    setBusy(false)
    setError('')
    return () => context.controller.abort()
  }, [api])

  async function start() {
    const context = active.current
    if (!context || context.pending || context.controller.signal.aborted) return
    context.pending = true
    setBusy(true)
    setError('')
    try {
      await api.start(intent, context.controller.signal)
    } catch (cause) {
      if (!context.controller.signal.aborted)
        setError(cause.message || 'Discord 인증을 시작하지 못했습니다.')
    } finally {
      context.pending = false
      if (!context.controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <div className="discord-login">
      <button
        type="button"
        className="discord-login-button"
        disabled={disabled || busy}
        onClick={start}
      >
        {busy ? 'Discord로 이동 중…' : intent === 'link' ? 'Discord 연결' : 'Discord로 로그인'}
      </button>
      {error && (
        <p className="discord-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
