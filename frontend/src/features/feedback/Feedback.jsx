import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  createFeedbackApi,
  FEEDBACK_KINDS,
  FEEDBACK_STATUSES,
} from './feedbackApi.js'

import './Feedback.css'

const PAGE_SIZE = 20

function AdminUsers({ api, busy, onBusyChange, onUnauthorized, onMessage }) {
  const [page, setPage] = useState({ items: [], total: 0 })
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)

  const load = useCallback(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    api.users({ limit: PAGE_SIZE, offset }, controller.signal)
      .then(setPage)
      .catch((err) => {
        if (err.name === 'AbortError') return
        if (err.status === 401) onUnauthorized?.()
        else setError(err.message)
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [api, offset, onUnauthorized])

  useEffect(() => load(), [load])

  async function update(user, field, value) {
    if (value === user[field]) return
    setSavingId(user.id)
    onBusyChange(true)
    try {
      await api.updateUser(user.id, { [field]: value })
      onMessage('사용자 정보를 저장했어요.')
      load()
    } catch (err) {
      if (err.status === 401) onUnauthorized?.()
      else setError(err.message)
    } finally {
      setSavingId(null)
      onBusyChange(false)
    }
  }

  return (
    <>
      <div className="feedback-toolbar">
        <span className="muted">전체 사용자 · {!loading ? `${page.total}명` : ''}</span>
        <button type="button" className="button" disabled={busy || loading} onClick={load}>새로고침</button>
      </div>
      {error && <p className="form-error alert-box" role="alert">{error}</p>}
      <section className="panel user-list" aria-busy={loading}>
        {loading ? <div className="empty">사용자 목록을 불러오고 있어요…</div> : page.items.length === 0 ? <div className="empty">등록된 사용자가 없어요.</div> : (
          <div className="user-table-wrap">
            <table className="user-table">
              <thead><tr><th>이메일</th><th>표시 이름</th><th>권한</th><th>상태</th><th>가입일</th></tr></thead>
              <tbody>{page.items.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.email || '이메일 없음'}</strong><small>{item.id}</small></td>
                  <td>{item.display_name || '이름 없음'}</td>
                  <td><select value={item.role} disabled={busy || savingId === item.id} onChange={(e) => update(item, 'role', e.target.value)}><option value="user">사용자</option><option value="admin">관리자</option></select></td>
                  <td><select value={item.status} disabled={busy || savingId === item.id} onChange={(e) => update(item, 'status', e.target.value)}><option value="active">활성</option><option value="inactive">비활성</option></select></td>
                  <td>{dateLabel(item.created_at)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
      {!loading && !error && page.total > 0 && <nav className="pagination" aria-label="사용자 목록 페이지"><button type="button" className="button" disabled={busy || offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>이전</button><span>{Math.floor(offset / PAGE_SIZE) + 1} / {Math.max(1, Math.ceil(page.total / PAGE_SIZE))}</span><button type="button" className="button" disabled={busy || offset + PAGE_SIZE >= page.total} onClick={() => setOffset(offset + PAGE_SIZE)}>다음</button></nav>}
    </>
  )
}

const emptyForm = () => ({
  title: '',
  kind: 'false_positive',
  content: '',
  status: 'pending',
  admin_note: '',
})

function dateLabel(value) {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Seoul',
  }).format(new Date(value))
}

export default function Feedback({
  accessToken,
  user,
  apiBaseUrl = 'http://127.0.0.1:8000',
  onUnauthorized,
  onLogout,
  navigation,
}) {
  const api = useMemo(
    () => createFeedbackApi(apiBaseUrl, accessToken),
    [apiBaseUrl, accessToken],
  )

const [adminView, setAdminView] = useState(
  user?.role === 'admin'
)
  const [section, setSection] = useState('feedback')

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
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [busy, setBusy] = useState(false)

  const titleRef = useRef(null)
  const statusRef = useRef(null)
  const actionPending = useRef(false)

  const isAdmin = user?.role === 'admin'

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
  }, [
    api,
    adminView,
    isAdmin,
    offset,
    kind,
    status,
    revision,
    onUnauthorized,
  ])

  useEffect(() => {
    if (editor?.type === 'process') {
      statusRef.current?.focus()
    } else if (editor) {
      titleRef.current?.focus()
    }
  }, [editor])

  function switchView(value) {
    setAdminView(value)
    setOffset(0)
    setKind('')
    setStatus('')
    setEditor(null)
    setMessage('')
    setActionError('')
  }

  function showSection(value) {
    setSection(value)
    setAdminView(value === 'feedback' ? true : false)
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

    if (
      editor.type !== 'process' &&
      (!form.title.trim() || !form.content.trim())
    ) {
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

    const confirmed = window.confirm(
      `“${item.title}” 피드백을 삭제할까요?`,
    )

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

  return (
    <div className={`notecam-feedback${!isAdmin && navigation ? ' user-feedback' : ''}`}>
      <div className="app">
        <header className="top">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              ⌂
            </span>
            우리집 노트캠
          </div>

          <div className="top-right">
            <span>
              {isAdmin ? '관리자' : '일반 사용자'}
            </span>

            {onLogout && (
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={onLogout}
              >
                로그아웃
              </button>
            )}
          </div>
        </header>

        <div className="layout">
          <aside className="sidebar">
            <div className="side-label">서비스</div>

            <nav
              className="feedback-nav"
              aria-label={!isAdmin && navigation ? '일반 사용자 메뉴' : '피드백 메뉴'}
            >
              {!isAdmin && navigation ? navigation.items.map(([id, label]) => (
                <button type="button" key={id} disabled={busy} aria-current={id === 'feedback' ? 'page' : undefined} onClick={() => navigation.onNavigate(id)}>{label}</button>
              )) : (
              <button
                type="button"
                disabled={busy}
                aria-current={
                  !adminView ? 'page' : undefined
                }
                onClick={() => switchView(false)}
              >
                고객 피드백
              </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  disabled={busy}
                  aria-current={
                    adminView ? 'page' : undefined
                  }
                  onClick={() => showSection('feedback')}
                >
                  고객 피드백 관리
                </button>
              )}
              {isAdmin && <button type="button" disabled={busy} aria-current={section === 'users' ? 'page' : undefined} onClick={() => showSection('users')}>사용자 관리</button>}
            </nav>

            <div className="side-bottom">
              {adminView
                ? '사용자의 의견을 확인하고 처리합니다.'
                : '내가 작성한 피드백을 확인합니다.'}
            </div>
          </aside>

          <main className="main">
            {section === 'users' ? (
              <>
                <div className="heading"><h1>사용자 관리</h1><p>사용자 권한과 계정 상태를 관리해요.</p></div>
                <AdminUsers api={api} busy={busy} onBusyChange={setBusy} onUnauthorized={onUnauthorized} onMessage={setMessage} />
              </>
            ) : (
            <>
            <div className="heading">
              <h1>
                {adminView
                  ? '고객 피드백 관리'
                  : '고객 피드백'}
              </h1>

              <p>
                {adminView
                  ? '사용자의 의견을 확인하고 처리 상태와 답변을 관리해요.'
                  : '잘못 감지하거나 놓친 상황, 개선할 점을 알려주세요.'}
              </p>
            </div>

            <div className="feedback-toolbar">
              <span className="muted">
                {adminView
                  ? '전체 피드백'
                  : '내가 작성한 피드백'}

                {!loading && !listError
                  ? ` · ${page.total}건`
                  : ''}
              </span>

              {!adminView && (
                <button
                  type="button"
                  className="button primary"
                  disabled={busy}
                  onClick={() => openEditor('create')}
                >
                  + 피드백 작성
                </button>
              )}
            </div>

            <p
              className="feedback-message"
              role="status"
            >
              {message}
            </p>

            {actionError && (
              <p
                className="form-error alert-box"
                role="alert"
              >
                {actionError}
              </p>
            )}

            {editor && (
              <section
                className="panel form-panel"
                aria-labelledby="feedback-form-title"
              >
                <div className="panel-head">
                  <h2 id="feedback-form-title">
                    {editor.type === 'process'
                      ? '피드백 처리'
                      : editor.type === 'edit'
                        ? '피드백 수정'
                        : '피드백 작성'}
                  </h2>
                </div>

                <form
                  className="feedback-form"
                  onSubmit={submit}
                >
                  <fieldset disabled={busy}>
                    {editor.type === 'process' ? (
                      <>
                        <div className="processing-copy">
                          <strong>
                            {editor.item.title}
                          </strong>
                          <p>{editor.item.content}</p>
                        </div>

                        <label htmlFor="process-status">
                          처리 상태
                        </label>

                        <select
                          id="process-status"
                          ref={statusRef}
                          value={form.status}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              status: event.target.value,
                            })
                          }
                        >
                          {Object.entries(
                            FEEDBACK_STATUSES,
                          ).map(([value, label]) => (
                            <option
                              key={value}
                              value={value}
                            >
                              {label}
                            </option>
                          ))}
                        </select>

                        <label htmlFor="admin-note">
                          작성자에게 남길 답변
                        </label>

                        <textarea
                          id="admin-note"
                          maxLength={1000}
                          value={form.admin_note}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              admin_note:
                                event.target.value,
                            })
                          }
                          placeholder="작성자가 확인할 답변을 입력해 주세요"
                        />
                      </>
                    ) : (
                      <>
                        <label htmlFor="feedback-title">
                          제목
                        </label>

                        <input
                          id="feedback-title"
                          ref={titleRef}
                          maxLength={100}
                          required
                          value={form.title}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              title: event.target.value,
                            })
                          }
                          placeholder="제목을 입력해 주세요"
                        />

                        <label htmlFor="feedback-kind">
                          피드백 유형
                        </label>

                        <select
                          id="feedback-kind"
                          value={form.kind}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              kind: event.target.value,
                            })
                          }
                        >
                          {Object.entries(FEEDBACK_KINDS)
                            .filter(
                              ([value]) =>
                                value !== 'accurate' ||
                                form.kind === 'accurate',
                            )
                            .map(([value, label]) => (
                              <option
                                key={value}
                                value={value}
                              >
                                {label}
                              </option>
                            ))}
                        </select>

                        <label htmlFor="feedback-content">
                          내용
                        </label>

                        <textarea
                          id="feedback-content"
                          maxLength={1000}
                          required
                          value={form.content}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              content:
                                event.target.value,
                            })
                          }
                          placeholder="잘못 감지하거나 놓친 상황, 개선할 점을 적어주세요"
                        />
                      </>
                    )}

                    <div className="actions">
                      <button
                        type="button"
                        className="button"
                        onClick={() => {
                          setEditor(null)
                          setActionError('')
                        }}
                      >
                        취소
                      </button>

                      <button
                        type="submit"
                        className="button primary"
                      >
                        {busy
                          ? '저장 중…'
                          : editor.type === 'create'
                            ? '등록'
                            : '저장'}
                      </button>
                    </div>
                  </fieldset>
                </form>
              </section>
            )}

            <div className="feedback-filters">
              <label>
                유형
                <select
                  aria-label="유형 필터"
                  disabled={busy}
                  value={kind}
                  onChange={(event) => {
                    setKind(event.target.value)
                    setOffset(0)
                  }}
                >
                  <option value="">전체 유형</option>

                  {Object.entries(FEEDBACK_KINDS).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label>
                상태
                <select
                  aria-label="상태 필터"
                  disabled={busy}
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value)
                    setOffset(0)
                  }}
                >
                  <option value="">전체 상태</option>

                  {Object.entries(FEEDBACK_STATUSES).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <button
                type="button"
                className="button refresh-button"
                disabled={busy || loading}
                onClick={refresh}
              >
                새로고침
              </button>
            </div>

            <section
              className="panel feedback-list"
              aria-label="피드백 목록"
              aria-busy={loading}
            >
              {loading ? (
                <div className="empty" role="status">
                  피드백을 불러오고 있어요…
                </div>
              ) : listError ? (
                <div className="empty">
                  <p
                    className="form-error"
                    role="alert"
                  >
                    {listError}
                  </p>

                  <button
                    type="button"
                    className="button"
                    onClick={refresh}
                  >
                    다시 시도
                  </button>
                </div>
              ) : page.items.length === 0 ? (
                <div className="empty">
                  {kind || status
                    ? '조건에 맞는 피드백이 없어요.'
                    : '아직 등록된 피드백이 없어요.'}
                </div>
              ) : (
                page.items.map((item) => (
                  <article
                    className="feedback-item"
                    key={item.id}
                  >
                    <div className="feedback-detail">
                      <h2 className="feedback-title">
                        {item.title}
                      </h2>

                      <div className="feedback-meta">
                        {FEEDBACK_KINDS[item.kind] ??
                          item.kind}
                        {' · '}
                        {dateLabel(item.created_at)}
                        {' · '}

                        <span
                          className={`status-tag ${item.status}`}
                        >
                          {FEEDBACK_STATUSES[
                            item.status
                          ] ?? item.status}
                        </span>
                      </div>

                      {adminView && (
                        <div className="feedback-meta">
                          작성자: {item.user_id}
                        </div>
                      )}

                      <p className="feedback-copy">
                        {item.content}
                      </p>

                      {item.admin_note && (
                        <div className="admin-reply">
                          <strong>관리자 답변</strong>
                          <p>{item.admin_note}</p>
                        </div>
                      )}
                    </div>

                    <div className="actions">
                      <button
                        type="button"
                        className="button small"
                        disabled={busy}
                        onClick={() =>
                          openEditor(
                            adminView
                              ? 'process'
                              : 'edit',
                            item,
                          )
                        }
                      >
                        {adminView ? '처리' : '수정'}
                      </button>

                      <button
                        type="button"
                        className="button small delete"
                        disabled={busy}
                        onClick={() => remove(item)}
                      >
                        삭제
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>

            {!loading &&
              !listError &&
              page.total > 0 && (
                <nav
                  className="pagination"
                  aria-label="목록 페이지"
                >
                  <button
                    type="button"
                    className="button"
                    disabled={busy || offset === 0}
                    onClick={() =>
                      setOffset(
                        Math.max(0, offset - PAGE_SIZE),
                      )
                    }
                  >
                    이전
                  </button>

                  <span>
                    {Math.floor(offset / PAGE_SIZE) + 1}
                    {' / '}
                    {Math.max(
                      1,
                      Math.ceil(page.total / PAGE_SIZE),
                    )}
                  </span>

                  <button
                    type="button"
                    className="button"
                    disabled={
                      busy ||
                      offset + PAGE_SIZE >= page.total
                    }
                    onClick={() =>
                      setOffset(offset + PAGE_SIZE)
                    }
                  >
                    다음
                  </button>
                </nav>
              )}
            </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
