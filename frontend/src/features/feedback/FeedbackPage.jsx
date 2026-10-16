import { useState } from 'react'
import { DataTable, Heading, Panel } from '../../shared/components/UI'
import FeedbackForm from './FeedbackForm'
import { useFeedback } from './useFeedback'

function FeedbackStatus({ item, onSave }) {
  const [status, setStatus] = useState(item.status)
  return <div className="admin-actions"><select className="camera-select" aria-label={`${item.title} 처리 상태`} value={status} onChange={event => setStatus(event.target.value)}><option>처리 대기</option><option>확인 중</option><option>처리 완료</option></select><button type="button" onClick={() => onSave(item.id, status)}>저장</button></div>
}

export default function FeedbackPage({ admin }) {
  const { items, save, remove, updateStatus } = useFeedback()
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')
  const visible = admin ? items : items.filter(item => item.user === 'user01')
  function deleteItem(id) {
    remove(id)
    if (editing?.id === id) setEditing(null)
    setMessage('피드백을 삭제했어요.')
  }

  return <section>
    <Heading title={admin ? '고객 피드백 관리' : '고객 피드백'} description={admin ? '전체 사용자의 의견을 확인하고 처리 상태를 관리해요.' : 'AI 분석 결과가 맞았는지 의견을 남기고 관리해요.'} />
    {admin ? <div className="admin-note">전체 사용자의 피드백을 확인하고 처리 상태를 관리합니다.</div> : <div className="feedback-toolbar"><span className="muted">내가 작성한 피드백</span><button type="button" className="button primary" onClick={() => { setEditing({}); setMessage('') }}>+ 피드백 작성</button></div>}
    <p role="status" className="save-message">{message}</p>
    {!admin && editing && <FeedbackForm key={editing.id || 'new'} initial={editing.id ? editing : null} onCancel={() => setEditing(null)} onSave={draft => { save(draft); setEditing(null); setMessage('피드백을 저장했어요.') }} />}
    <Panel className="feedback-panel">
      {admin ? <DataTable columns={['작성일', '사용자', '유형', '내용', '처리 상태', '관리']}>
        {visible.map(item => <tr key={item.id}><td>{item.date}</td><td>{item.user}</td><td>{item.kind}</td><td className="feedback-content-cell">{item.content}</td><td><FeedbackStatus item={item} onSave={(id, status) => { updateStatus(id, status); setMessage('처리 상태를 저장했어요.') }} /></td><td><div className="admin-actions"><button type="button" className="delete" onClick={() => deleteItem(item.id)}>삭제</button></div></td></tr>)}
        {!visible.length && <tr><td colSpan={6} className="empty-state">등록된 피드백이 없어요.</td></tr>}
      </DataTable> : <div className="feedback-list">
        {visible.map(item => <article className="feedback-item" key={item.id}><div><div className="feedback-title">{item.title}</div><div className="feedback-meta">{item.kind} · {item.date} · {item.status}</div><div className="feedback-copy">{item.content}</div></div><div className="admin-actions"><button type="button" onClick={() => { setEditing(item); setMessage('') }}>수정</button><button type="button" className="delete" onClick={() => deleteItem(item.id)}>삭제</button></div></article>)}
        {!visible.length && <p className="empty-state">작성한 피드백이 없어요. 첫 의견을 남겨 주세요.</p>}
      </div>}
    </Panel>
  </section>
}
