import { useCallback, useState } from 'react'
import { createAuthApi } from './authApi.js'
import { API_BASE_URL } from '../../shared/api/config.js'

const api = createAuthApi(API_BASE_URL)

export function useAuth() {
  const [session, setSession] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [mode, setMode] = useState('login')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const logout = useCallback(() => {
    setSession(null)
    setShowLogin(false)
    setPassword('')
    setError('')
    setNotice('')
  }, [])

  const handleUnauthorized = useCallback(() => {
    setSession(null)
    setShowLogin(true)
    setMode('login')
    setNotice('')
    setPassword('')
    setError('로그인이 만료되었습니다. 다시 로그인해 주세요.')
  }, [])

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
      const tokens = await api.login(email.trim(), password)

      if (!tokens?.access_token) {
        throw new Error('로그인 토큰을 받지 못했습니다.')
      }

      // 2. 서버에서 사용자 ID와 권한 확인
      const user = await api.me(tokens.access_token)

      if (!user?.id || !['user', 'admin'].includes(user.role)) {
        throw new Error('계정 권한을 확인하지 못했습니다.')
      }

      setPassword('')
      setSession({
        accessToken: tokens.access_token,
        user,
      })
    } catch (err) {
      const networkError =
        err instanceof TypeError || err.name === 'TimeoutError' || err.name === 'AbortError'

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
      const result = await api.register(email.trim(), password)
      setMode('login')
      setPassword('')
      setPasswordConfirm('')
      setNotice(
        result?.email_confirmation_required
          ? '회원가입이 완료되었습니다. 이메일 인증 후 로그인해 주세요.'
          : '회원가입이 완료되었습니다. 로그인해 주세요.',
      )
    } catch (err) {
      const networkError =
        err instanceof TypeError || err.name === 'TimeoutError' || err.name === 'AbortError'
      setError(
        networkError
          ? '서버에 연결하지 못했습니다. 백엔드 실행 상태를 확인해 주세요.'
          : err.message || '회원가입에 실패했습니다.',
      )
    } finally {
      setBusy(false)
    }
  }

  return {
    session,
    showLogin,
    setShowLogin,
    email,
    setEmail,
    password,
    setPassword,
    passwordConfirm,
    setPasswordConfirm,
    mode,
    busy,
    error,
    notice,
    logout,
    handleUnauthorized,
    switchMode,
    handleLogin,
    handleRegister,
  }
}
