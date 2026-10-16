import { useState } from 'react'
import { DataTable, Heading, Panel, Tag } from '../../shared/components/UI'
import Dialog from '../../shared/components/Dialog'
import { useLocalStorage } from '../../shared/hooks/useLocalStorage'
import { initialEvents } from '../../shared/data/previewData'

export default function EventsPage({ admin }) {
  const [events, setEvents] = useLocalStorage('notecam:events:v1', initialEvents)
  const [audit, setAudit] = useLocalStorage('notecam:event-audit:v1', [])
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')
  const visible = admin ? events : events.filter(item => item.user === 'user01')

  function record(action, item, updated = null) {
    setAudit(previous => [{ id: crypto.randomUUID(), action, original: item, updated, at: new Date().toISOString() }, ...previous])
    setMessage(`${action === '수정' ? '이벤트를 수정' : '이벤트를 삭제'}했어요. 변경 이력이 브라우저에 저장됩니다.`)
  }

  return <section>
    <Heading title="이벤트 로그" description={admin ? '모든 계정의 분석 결과와 시스템 처리 기록이에요.' : '내 카메라에서 감지된 움직임과 AI 분석 기록이에요.'}>{!admin && <span className="muted">오늘 · {visible.length}건</span>}</Heading>
    {admin && <div className="admin-note">로그 수정·삭제 시 원본을 포함한 변경 이력을 이 브라우저에 남깁니다. 저장된 이력 {audit.length}건</div>}
    <p role="status" className="save-message">{message}</p>
    <Panel><DataTable columns={admin ? ['시각', '계정', '카메라', 'AI 요약', '상태', '관리'] : ['시각', '카메라', 'AI 요약', '판정', '피드백']}>
      {visible.map(item => <tr key={item.id}><td>{item.time}</td>{admin && <td>{item.user}</td>}<td>{item.camera}</td><td>{item.summary}</td><td><Tag tone={item.tone}>{item.status}</Tag></td><td>{admin ? <div className="admin-actions"><button type="button" onClick={() => setEditing({ ...item })}>수정</button><button type="button" className="delete" onClick={() => { record('삭제', item); setEvents(previous => previous.filter(row => row.id !== item.id)) }}>삭제</button></div> : item.feedback}</td></tr>)}
      {!visible.length && <tr><td colSpan={admin ? 6 : 5} className="empty-state">표시할 이벤트가 없어요.</td></tr>}
    </DataTable></Panel>
    <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title="이벤트 수정">
      {editing && <form className="profile-body" onSubmit={event => {
        event.preventDefault()
        const original = events.find(item => item.id === editing.id)
        const updated = { ...editing, summary: editing.summary.trim() }
        if (!updated.summary) return
        record('수정', original, updated)
        setEvents(previous => previous.map(item => item.id === updated.id ? updated : item))
        setEditing(null)
      }}><div className="field"><label htmlFor="event-summary">AI 요약</label><input id="event-summary" value={editing.summary} maxLength={500} onChange={event => setEditing({ ...editing, summary: event.target.value })} required /></div><button className="button primary" type="submit">변경사항 저장</button></form>}
    </Dialog>
  </section>
}
