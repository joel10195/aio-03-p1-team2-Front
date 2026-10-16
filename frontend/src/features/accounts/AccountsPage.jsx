import { useState } from 'react'
import { DataTable, Heading, Panel, Tag } from '../../shared/components/UI'
import Dialog from '../../shared/components/Dialog'
import { initialAccounts } from '../../shared/data/previewData'
import { useLocalStorage } from '../../shared/hooks/useLocalStorage'
import AccountForm from './AccountForm'

export default function AccountsPage() {
  const [accounts, setAccounts] = useLocalStorage('notecam:accounts:v1', initialAccounts)
  const [audit, setAudit] = useLocalStorage('notecam:account-audit:v1', [])
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')

  function record(action, original, updated) {
    setAudit(previous => [{ id: crypto.randomUUID(), action, original, updated, at: new Date().toISOString() }, ...previous])
  }
  function save(draft) {
    const original = accounts.find(item => item.id === draft.id) || null
    const updated = { ...draft, id: draft.id || crypto.randomUUID(), lastSeen: original?.lastSeen || '접속 기록 없음' }
    record(original ? '수정' : '추가', original, updated)
    setAccounts(previous => original ? previous.map(item => item.id === updated.id ? updated : item) : [...previous, updated])
    setEditing(null)
    setMessage('예시 계정 정보를 저장했어요.')
  }
  return <section>
    <Heading title="계정 관리" description="사용자 권한과 계정 상태를 관리해요."><button type="button" className="button primary" onClick={() => setEditing({})}>+ 계정 추가</button></Heading>
    <div className="admin-note">미리보기 계정만 관리합니다. 계정 삭제와 권한 변경 이력은 이 브라우저에 저장됩니다. 저장된 이력 {audit.length}건</div>
    <p role="status" className="save-message">{message}</p>
    <Panel><DataTable columns={['이름', '이메일', '권한', '상태', '최근 접속', '관리']}>
      {accounts.map(item => <tr key={item.id}><td>{item.name}</td><td>{item.email}</td><td>{item.role}</td><td><Tag tone={item.status === '활성' ? 'ok' : ''}>{item.status}</Tag></td><td>{item.lastSeen}</td><td><div className="admin-actions"><button type="button" onClick={() => setEditing(item)}>수정</button><button type="button" className="delete" onClick={() => {
        record('삭제', item, null)
        setAccounts(previous => previous.filter(account => account.id !== item.id))
        setMessage('예시 계정을 삭제했어요.')
      }}>삭제</button></div></td></tr>)}
      {!accounts.length && <tr><td colSpan={6} className="empty-state">등록된 계정이 없어요.</td></tr>}
    </DataTable></Panel>
    <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? '계정 수정' : '계정 추가'}>
      {editing && <AccountForm key={editing.id || 'new'} initial={editing.id ? editing : null} accounts={accounts} onSave={save} />}
    </Dialog>
  </section>
}
