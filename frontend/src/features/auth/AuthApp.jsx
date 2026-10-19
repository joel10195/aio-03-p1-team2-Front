import { useCallback, useEffect, useState } from 'react'
import Dashboard from '../../app/Dashboard.jsx'
import { clearUserSession, readUserSession, saveUserSession } from './userSession.js'
import './Login.css'

const API_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

async function request(path, { token, body, signal } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const detail = data?.detail
    const message =
      typeof detail === 'string'
        ? detail
        : detail?.message || data?.message

    const error = new Error(
      message ||
        (response.status === 401
          ? '이메일 또는 비밀번호를 확인해 주세요.'
          : '로그인 요청을 처리하지 못했습니다.'),
    )
    error.status = response.status
    throw error
  }

  return data
}

function App() {
  const [session, setSession] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [mode, setMode] = useState('login')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [expiresAt, setExpiresAt] = useState(null)
  const [restoring, setRestoring] = useState(() => !!readUserSession(API_URL))
  const [restoreError, setRestoreError] = useState('')
  const [restoreRevision, setRestoreRevision] = useState(0)

  const logout = useCallback(() => {
    clearUserSession(API_URL)
    setExpiresAt(null)
    setSession(null)
    setShowLogin(false)
    setPassword('')
    setError('')
    setNotice('')
  }, [])

  const handleUnauthorized = useCallback(() => {
    clearUserSession(API_URL)
    setExpiresAt(null)
    setSession(null)
    setShowLogin(true)
    setPassword('')
    setError('로그인이 만료되었습니다. 다시 로그인해 주세요.')
  }, [])

  useEffect(() => {
    const saved = readUserSession(API_URL)
    if (!saved) { setRestoring(false); return }
    const controller = new AbortController()
    setRestoring(true)
    setRestoreError('')
    request('/api/auth/me', { token: saved.accessToken, signal: controller.signal })
      .then(user => {
        if (controller.signal.aborted) return
        // Only the server decides the role. Administrator sessions keep their existing flow.
        if (!user?.id || user.role !== 'user') {
          clearUserSession(API_URL)
          setShowLogin(true)
          setError('계정 권한을 다시 확인해야 합니다. 다시 로그인해 주세요.')
          return
        }
        if (saved.expiresAt <= Date.now()) { handleUnauthorized(); return }
        setSession({ accessToken: saved.accessToken, user })
        setExpiresAt(saved.expiresAt)
        setShowLogin(true)
      })
      .catch(error => {
        if (controller.signal.aborted) return
        if (error.status === 401 || error.status === 403) {
          handleUnauthorized()
        } else {
          setRestoreError('로그인 상태를 확인하지 못했어요. 서버 연결 상태를 확인하고 다시 시도해 주세요.')
        }
      })
      .finally(() => { if (!controller.signal.aborted) setRestoring(false) })
    return () => controller.abort()
  }, [restoreRevision, handleUnauthorized])

  useEffect(() => {
    if (session?.user.role !== 'user' || !expiresAt) return
    let timer
    const check = () => {
      const remaining = expiresAt - Date.now()
      if (remaining <= 0) handleUnauthorized()
      else timer = setTimeout(check, Math.min(remaining, 2147483647))
    }
    check()
    return () => clearTimeout(timer)
  }, [session, expiresAt, handleUnauthorized])

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setNotice('')
    setPassword('')
    setPasswordConfirm('')
  }

  async function handleLogin(event) {
    event.preventDefault()
    if (busy) return

    setBusy(true)
    setError('')

    try {
      // 1. 이메일과 비밀번호로 로그인
      const tokens = await request('/api/auth/login', {
        body: {
          email: email.trim(),
          password,
        },
      })

      if (!tokens?.access_token) {
        throw new Error('로그인 토큰을 받지 못했습니다.')
      }

      // 2. 서버에서 사용자 ID와 권한 확인
      const user = await request('/api/auth/me', {
        token: tokens.access_token,
      })

      if (!user?.id || !['user', 'admin'].includes(user.role)) {
        throw new Error('계정 권한을 확인하지 못했습니다.')
      }

      setPassword('')
      if (user.role === 'user') setExpiresAt(saveUserSession(API_URL, tokens))
      else { clearUserSession(API_URL); setExpiresAt(null) }
      setSession({
        accessToken: tokens.access_token,
        user,
      })
    } catch (err) {
      const networkError =
        err instanceof TypeError ||
        err.name === 'TimeoutError' ||
        err.name === 'AbortError'

      setError(
        networkError
          ? '서버에 연결하지 못했습니다. 백엔드 실행 상태를 확인해 주세요.'
          : err.message || '로그인에 실패했습니다.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleRegister(event) {
    event.preventDefault()
    if (busy) return
    if (password !== passwordConfirm) {
      setError('비밀번호가 서로 일치하지 않습니다.')
      return
    }

    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await request('/api/auth/register', {
        body: { email: email.trim(), password },
      })
      setMode('login')
      setPassword('')
      setPasswordConfirm('')
      setNotice(
        result?.email_confirmation_required
          ? '회원가입이 완료되었습니다. 이메일 인증 후 로그인해 주세요.'
          : '회원가입이 완료되었습니다. 로그인해 주세요.',
      )
    } catch (err) {
      const networkError = err instanceof TypeError || err.name === 'TimeoutError' || err.name === 'AbortError'
      setError(networkError ? '서버에 연결하지 못했습니다. 백엔드 실행 상태를 확인해 주세요.' : err.message || '회원가입에 실패했습니다.')
    } finally {
      setBusy(false)
    }
  }

  if (restoring || restoreError) return <main className="login-page"><section className="login-card">
    <div className="login-brand">NoteCam</div><h1>로그인 확인</h1>
    {restoring ? <p role="status">로그인 상태를 확인하고 있어요…</p> : <>
      <p className="login-error" role="alert">{restoreError}</p>
      <button type="button" onClick={() => setRestoreRevision(value => value + 1)}>다시 시도</button>
      <button type="button" className="login-switch" onClick={() => { clearUserSession(API_URL); setRestoreError(''); setShowLogin(true) }}>다시 로그인</button>
    </>}
  </section></main>

  if (session || !showLogin) {
    return (
      <Dashboard
        key={session ? `${session.user.id}:${session.user.role}` : 'guest'}
        accessToken={session?.accessToken || ''}
        user={session?.user || { role: 'guest' }}
        apiBaseUrl={API_URL}
        onUnauthorized={session ? handleUnauthorized : undefined}
        onLogout={session ? logout : undefined}
        onLogin={() => setShowLogin(true)}
      />
    )
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">NoteCam</div>

        <h1 id="login-title">{mode === 'login' ? '로그인' : '회원가입'}</h1>
        <p className="login-description">
          {mode === 'login'
            ? '계정으로 로그인하고 알림과 피드백을 확인하세요.'
            : 'NoteCam에서 사용할 계정을 만들어 주세요.'}
        </p>

        <form onSubmit={mode === 'login' ? handleLogin : handleRegister} aria-busy={busy}>
          <label htmlFor="login-email">이메일</label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            placeholder="이메일을 입력하세요"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy}
            required
          />

          <label htmlFor="login-password">비밀번호</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="비밀번호를 입력하세요"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
            required
          />

          {mode === 'register' && (
            <>
              <label htmlFor="login-password-confirm">비밀번호 확인</label>
              <input
                id="login-password-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="비밀번호를 다시 입력하세요"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                disabled={busy}
                required
              />
            </>
          )}

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          {notice && <p className="login-notice success" role="status">{notice}</p>}

          <button type="submit" disabled={busy}>
            {busy ? (mode === 'login' ? '로그인 중…' : '가입 중…') : mode === 'login' ? '로그인' : '회원가입'}
          </button>
        </form>

        <button
          type="button"
          className="login-switch"
          onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
          disabled={busy}
        >
          {mode === 'login' ? '회원가입' : '로그인으로 돌아가기'}
        </button>

        <p className="login-notice">
          관리자 계정은 로그인 후 관리 화면으로 이동합니다.
        </p>
      </section>
    </main>
  )
}

export default App
