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

// [UI-07] 기능·역할: 작성·항목별 수정·관리자 처리 초안을 구분합니다. 수행 이유: 다른 항목을 열어도 서로의 입력을 덮어쓰지 않습니다.
const draftKey = (editor) => `feedback:${editor.type}:${editor.item?.id ?? 'new'}`
const itemForm = (item, isAdmin) =>
  item
    ? {
        title: item.title,
        kind: item.kind,
        content: item.content,
        status: item.status,
        admin_note: isAdmin ? (item.admin_note ?? '') : '',
      }
    : emptyForm()

export function useFeedback({ client, user, drafts, onUnauthorized }) {
  const api = useMemo(() => createFeedbackApi(client), [client])
  const isAdmin = user?.role === 'admin'

  const [adminView, setAdminView] = useState(
    () => isAdmin && (drafts?.get('feedback:adminView') ?? true),
  )

  const [kind, setKind] = useState('')
  const [status, setStatus] = useState('')
  const [offset, setOffset] = useState(0)

  const [page, setPage] = useState({
    items: [],
    total: 0,
  })

  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')

  const [revision, setRevision] = useState(0)
  const [editor, setEditorState] = useState(() => drafts?.get('feedback:editor') ?? null)
  const [form, setFormState] = useState(() => {
    const savedEditor = drafts?.get('feedback:editor')
    return savedEditor
      ? (drafts?.get(draftKey(savedEditor)) ?? itemForm(savedEditor.item, isAdmin))
      : emptyForm()
  })
  const [busy, setBusy] = useState(false)

  const actionPending = useRef(false)

  function setEditor(next) {
    setEditorState(next)
    if (next) drafts?.set('feedback:editor', next)
    else drafts?.delete('feedback:editor')
  }

  function setForm(next) {
    setFormState(next)
    if (editor) drafts?.set(draftKey(editor), next)
  }

  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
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
          // [UI-08] 기능·역할: 조회 결과에 맞춰 마지막 유효 페이지로 보정합니다. 수행 이유: 수정·삭제·외부 변경으로 현재 페이지가 비어도 범위를 벗어나지 않도록 합니다.
          const lastOffset = Math.max(0, Math.ceil(result.total / PAGE_SIZE) - 1) * PAGE_SIZE
          if (offset > lastOffset) {
            setOffset(lastOffset)
            return
          }
          setPage(result)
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
        }
      })

    return () => controller.abort()
  }, [api, adminView, isAdmin, offset, kind, status, revision, onUnauthorized])

  function switchView(value) {
    // [UI-05] 기능·역할: 전체 조회·처리는 관리자에게만 허용합니다. 수행 이유: 공통 화면이 관리자 작업 권한을 부여하지 않도록 합니다.
    if (value && !isAdmin) return
    setAdminView(value)
    drafts?.set('feedback:adminView', value)
    setOffset(0)
    setKind('')
    setStatus('')
    setEditor(null)
    setMessage('')
    setActionError('')
  }

  function openEditor(type, item = null) {
    // [UI-05] 기능·역할: 사용자는 본인 피드백만 편집합니다. 수행 이유: 공통 표에서도 관리자 처리와 본인 편집의 경계를 유지합니다.
    if (type === 'process' && !(isAdmin && adminView)) return
    if (type === 'edit' && (adminView || item?.user_id !== user.id)) return
    if (type === 'create' && adminView) return
    const nextEditor = { type, item }
    setEditor(nextEditor)
    setFormState(drafts?.get(draftKey(nextEditor)) ?? itemForm(item, isAdmin))

    setMessage('')
    setActionError('')
  }

  function refresh() {
    setRevision((value) => value + 1)
  }

  async function submit(event) {
    event.preventDefault()

    if (!editor || actionPending.current) {
      return
    }

    // [UI-05] 기능·역할: 관리자 상태·메모 저장과 본인 수정을 검증합니다. 수행 이유: 표시 조건 외에도 잘못된 역할의 요청을 막습니다.
    if (editor.type === 'process' && !(isAdmin && adminView)) return
    if (editor.type === 'edit' && (adminView || editor.item?.user_id !== user.id)) return

    if (editor.type !== 'process' && (!form.title.trim() || !form.content.trim())) {
      setActionError('제목과 내용을 입력해 주세요.')
      return
    }
    // [UI-10] 기능·역할: 사용자 입력의 길이를 요청 전에 검증합니다. 수행 이유: HTML 입력 제한과 저장 로직의 경계값을 동일하게 유지합니다.
    if (
      editor.type !== 'process' &&
      (form.title.trim().length > 100 || form.content.trim().length > 1000)
    ) {
      setActionError('제목은 100자, 내용은 1000자 이내로 입력해 주세요.')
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

        setMessage('처리 상태와 관리자 메모를 저장했어요.')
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

      drafts?.delete(draftKey(editor))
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
    // [UI-05] 기능·역할: 관리자는 전체 조회에서, 사용자는 본인 항목만 삭제합니다. 수행 이유: 공통 삭제 버튼이 조회 범위를 확대하지 않도록 합니다.
    const manageAll = adminView && isAdmin
    if (!manageAll && item.user_id !== user.id) return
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
      await api.remove(item.id, manageAll)
      drafts?.delete(draftKey({ type: 'edit', item }))
      drafts?.delete(draftKey({ type: 'process', item }))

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
    listError,
    actionError,
    setActionError,
    message,
    editor,
    setEditor,
    form,
    setForm,
    busy,
    openEditor,
    refresh,
    submit,
    remove,
    pageSize: PAGE_SIZE,
  }
}
