import { useMemo, useRef, useState } from 'react'
import { useApiResource } from '../../shared/hooks/useApiResource.js'
import { createProfileApi } from './profileApi.js'

const DRAFT_KEY = 'profile:name'

export function useProfile(client, onUnauthorized, drafts) {
  const api = useMemo(() => createProfileApi(client), [client])
  const resource = useApiResource(api.get, onUnauthorized)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [message, setMessage] = useState('')
  const pending = useRef(false)
  // [UI-07] 기능·역할: 본인 이름 초안을 복원합니다. 수행 이유: 조회 응답이 도착하거나 메뉴를 이동해도 작성 중인 이름을 덮어쓰지 않습니다.
  const [storedName, setName] = useState(() => drafts?.get(DRAFT_KEY))
  const name = storedName ?? resource.data?.display_name ?? ''

  function changeName(value) {
    setName(value)
    drafts?.set(DRAFT_KEY, value)
    setSaveError('')
    setMessage('')
  }

  // [UI-09] 기능·역할: 서버에 저장된 이름으로 되돌립니다. 수행 이유: 변경 여부에 따라 저장·되돌리기 버튼을 구분합니다.
  function reset() {
    drafts?.delete(DRAFT_KEY)
    setName(undefined)
    setSaveError('')
    setMessage('')
  }

  async function save() {
    if (pending.current) return
    setSaveError('')
    setMessage('')
    const value = name.trim()
    if (!value || value.length > 40) {
      setSaveError('표시 이름은 1~40자로 입력해 주세요.')
      return
    }
    if (value === (resource.data?.display_name ?? '')) return
    pending.current = true
    setBusy(true)
    try {
      const saved = await api.update(value)
      drafts?.delete(DRAFT_KEY)
      resource.setData(saved)
      setName(undefined)
      setMessage('프로필을 저장했어요.')
    } catch (err) {
      if (err.status === 401) onUnauthorized?.()
      else setSaveError(err.message)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  return {
    ...resource,
    busy,
    saveError,
    message,
    save,
    name,
    changeName,
    reset,
    changed: name.trim() !== (resource.data?.display_name ?? ''),
    canReset: name !== (resource.data?.display_name ?? ''),
  }
}
