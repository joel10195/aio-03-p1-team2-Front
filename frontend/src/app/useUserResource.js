import { useCallback, useEffect, useState } from 'react'

export function useUserResource(load, onUnauthorized) {
  const [state, setState] = useState({ data: null, loading: true, error: '' })
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision((value) => value + 1), [])
  const replace = useCallback((data) => setState({ data, loading: false, error: '' }), [])

  useEffect(() => {
    const controller = new AbortController()
    setState((previous) => ({ ...previous, loading: true, error: '' }))
    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: '' })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.status === 401) onUnauthorized?.()
        setState((previous) => ({
          ...previous,
          loading: false,
          error: error.message || '정보를 불러오지 못했어요.',
        }))
      })
    return () => controller.abort()
  }, [load, onUnauthorized, revision])

  return { ...state, reload, replace }
}
