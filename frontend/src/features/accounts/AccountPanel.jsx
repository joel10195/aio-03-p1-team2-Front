import { formatDate as date } from '../../shared/utils/formatDate.js'

export default function AccountPanel({ users }) { return <section className="dashboard-panel table-panel"><div className="panel-title"><h2>계정 관리</h2><span>{users.length}명</span></div><table><thead><tr><th>이메일</th><th>권한</th><th>상태</th><th>가입일</th></tr></thead><tbody>{users.map((item) => <tr key={item.id}><td>{item.email || '-'}</td><td>{item.role}</td><td>{item.status}</td><td>{date(item.created_at)}</td></tr>)}</tbody></table></section> }
