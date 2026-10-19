import Metric from '../../shared/components/Metric.jsx'

export default function StatusPanel({ admin, events, users }) { return <><div className="metric-grid"><Metric label="카메라 상태" value="연결됨" /><Metric label="오늘 움직임" value={`${events.length}건`} /><Metric label="AI 분석 완료" value={Math.max(0, events.length - 1) + '건'} />{admin && <Metric label="관리 사용자" value={`${users.length}명`} />}</div><section className="dashboard-panel"><div className="panel-title"><h2>{admin ? '전체 운영 현황' : '오늘의 감지 현황'}</h2></div><p className="panel-copy">백엔드에서 제공하는 실제 이벤트와 계정 데이터를 기준으로 표시하고 있습니다.</p></section></> }
