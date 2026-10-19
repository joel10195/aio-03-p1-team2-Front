import { useCallback, useEffect, useState } from 'react'

// The caller provides a stable loader (useCallback or a memoized API method).
export function useApiResource(load, onUnauthorized) {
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
  }, [load, onUnauthorized, revision])

  return { data, setData, loading, error, refresh }
}
