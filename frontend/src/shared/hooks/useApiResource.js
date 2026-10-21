import { useCallback, useContext, useEffect, useState } from 'react'
import { PageRefreshContext } from './PageRefreshContext.js'

// The caller provides a stable loader (useCallback or a memoized API method).
export function useApiResource(load, onUnauthorized) {
  // [UI-NAV01] 기능·역할: 메뉴 새로고침에 공통 API 조회 연결. 수행 이유: 화면 상태를 초기화하지 않고 기존 요청 취소·오류 처리를 재사용합니다.
  const pageRevision = useContext(PageRefreshContext)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setData(null)
    setError('')
    load(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        if (err.status === 401) onUnauthorized?.()
        else setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [load, onUnauthorized, revision, pageRevision])

  return { data, setData, loading, error, refresh }
}
