import { useEffect, useMemo, useRef, useState } from 'react'
import { createFeedbackApi } from './feedbackApi.js'

const PAGE_SIZE = 20
const emptyForm = () => ({
  title: '',
  kind: 'false_positive',
  content: '',
  status: 'pending',
  admin_note: '',
})

export function useFeedback({ client, user, onUnauthorized, targetFeedbackId, refreshKey }) {
  const api = useMemo(() => createFeedbackApi(client), [client])

  const [adminView, setAdminView] = useState(user?.role === 'admin')

  const [kind, setKind] = useState('')
  const [status, setStatus] = useState('')
  const [offset, setOffset] = useState(0)

  const [page, setPage] = useState({
    items: [],
    total: 0,
  })

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [listError, setListError] = useState('')
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')

  const [revision, setRevision] = useState(0)
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [busy, setBusy] = useState(false)
  const [targetLoading, setTargetLoading] = useState(false)

  const actionPending = useRef(false)
  const loadedQuery = useRef(null)

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin || targetFeedbackId == null) return
    const controller = new AbortController()
    setTargetLoading(true)
    setActionError('')
    setAdminView(true)
    setKind('')
    setStatus('')
    setOffset(0)

    api
      .getForAdmin(targetFeedbackId, controller.signal)
      .then((item) => {
        if (controller.signal.aborted) return
        setEditor({ type: 'process', item })
        setForm({
          title: item.title,
          kind: item.kind,
          content: item.content,
          status: item.status,
          admin_note: item.admin_note ?? '',
        })
        setMessage('')
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.status === 401) onUnauthorized?.()
        else if (error.status === 404)
          setActionError('이 피드백은 삭제되었거나 더 이상 조회할 수 없어요.')
        else setActionError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setTargetLoading(false)
      })

    return () => controller.abort()
  }, [api, isAdmin, targetFeedbackId, onUnauthorized])

  useEffect(() => {
    const controller = new AbortController()
    const queryKey = JSON.stringify([adminView, isAdmin, offset, kind, status])
    const backgroundRefresh = loadedQuery.current === queryKey

    setLoading(!backgroundRefresh)
    setRefreshing(backgroundRefresh)
    setListError('')

    api
      .list(
        {
          admin: adminView && isAdmin,
          limit: PAGE_SIZE,
          offset,
          kind,
          status,
        },
        controller.signal,
      )
      .then((result) => {
        if (!controller.signal.aborted) {
          setPage(result)
          loadedQuery.current = queryKey
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return
        }

        if (error.status === 401) {
          onUnauthorized?.()
        } else {
          setListError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
          setRefreshing(false)
        }
      })

    return () => controller.abort()
  }, [api, adminView, isAdmin, offset, kind, status, revision, refreshKey, onUnauthorized])

  function switchView(value) {
    setAdminView(value)
    setOffset(0)
    setKind('')
    setStatus('')
    setEditor(null)
    setMessage('')
    setActionError('')
  }

  function openEditor(type, item = null) {
    setEditor({ type, item })

    setForm(
      item
        ? {
            title: item.title,
            kind: item.kind,
            content: item.content,
            status: item.status,
            admin_note: item.admin_note ?? '',
          }
        : emptyForm(),
    )

    setMessage('')
    setActionError('')
  }

  function refresh() {
    setRevision((value) => value + 1)
  }

  async function submit(event) {
    event.preventDefault()

    if (actionPending.current) {
      return
    }

    if (editor.type !== 'process' && (!form.title.trim() || !form.content.trim())) {
      setActionError('제목과 내용을 입력해 주세요.')
      return
    }

    actionPending.current = true
    setBusy(true)
    setActionError('')
    setMessage('')

    try {
      if (editor.type === 'process') {
        await api.process(editor.item.id, {
          status: form.status,
          admin_note: form.admin_note.trim() || null,
        })

        setMessage('처리 상태와 답변을 저장했어요.')
      } else {
        const body = {
          title: form.title.trim(),
          kind: form.kind,
          content: form.content.trim(),
        }

        if (editor.type === 'edit') {
          await api.update(editor.item.id, body)
          setMessage('피드백을 수정했어요.')
        } else {
          await api.create(body)

          setOffset(0)
          setKind('')
          setStatus('')
          setMessage('피드백을 등록했어요.')
        }
      }

      setEditor(null)
      refresh()
    } catch (error) {
      if (error.status === 401) {
        onUnauthorized?.()
      } else {
        setActionError(error.message)
      }
    } finally {
      actionPending.current = false
      setBusy(false)
    }
  }

  async function remove(item) {
    if (actionPending.current) {
      return
    }

    const confirmed = window.confirm(`“${item.title}” 피드백을 삭제할까요?`)

    if (!confirmed) {
      return
    }

    actionPending.current = true
    setBusy(true)
    setActionError('')
    setMessage('')

    try {
      await api.remove(item.id, adminView)

      if (editor?.item?.id === item.id) {
        setEditor(null)
      }

      if (page.items.length === 1 && offset > 0) {
        setOffset(Math.max(0, offset - PAGE_SIZE))
      }

      setMessage('피드백을 삭제했어요.')
      refresh()
    } catch (error) {
      if (error.status === 401) {
        onUnauthorized?.()
      } else {
        setActionError(error.message)
      }
    } finally {
      actionPending.current = false
      setBusy(false)
    }
  }

  return {
    adminView,
    isAdmin,
    switchView,
    kind,
    setKind,
    status,
    setStatus,
    offset,
    setOffset,
    page,
    loading,
    refreshing,
    listError,
    actionError,
    setActionError,
    message,
    editor,
    setEditor,
    form,
    setForm,
    busy,
    targetLoading,
    openEditor,
    refresh,
    submit,
    remove,
    pageSize: PAGE_SIZE,
  }
}
