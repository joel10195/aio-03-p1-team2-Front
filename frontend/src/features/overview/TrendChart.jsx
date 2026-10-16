import { Panel } from '../../shared/components/UI'

export default function TrendChart({ latency = false, admin = false }) {
  const title = latency ? (admin ? 'AI 처리 지연시간' : 'AI 처리 시간') : (admin ? '시간대별 움직임과 AI 호출' : '시간대별 움직임')
  return <Panel className="chart-body">
    <h2>{title}</h2>
    <svg viewBox={latency ? '0 0 330 140' : '0 0 480 140'} role="img" aria-label={`${title} 예시 그래프`}>
      {latency ? <>
        <path d="M28 105H315M28 72H315M28 39H315" stroke="var(--p-line)" fill="none" />
        <path d="M34 48 L73 63 L112 57 L151 83 L190 67 L229 94 L268 76 L307 89" stroke={admin ? 'var(--p-green)' : 'var(--p-amber)'} strokeWidth="3" fill="none" />
        <text x="30" y="128">08:00</text><text x="121" y="128">08:20</text><text x="218" y="128">08:40</text><text x="278" y="128">현재</text>
      </> : <>
        <path d="M34 105H465M34 72H465M34 39H465" stroke="var(--p-line)" fill="none" />
        <path d="M42 98 L100 84 L158 91 L216 50 L274 72 L332 39 L390 59 L456 27" stroke="var(--p-green)" strokeWidth="3" fill="none" />
        {admin && <path d="M42 111 L100 102 L158 105 L216 77 L274 89 L332 61 L390 83 L456 52" stroke="var(--p-amber)" strokeWidth="2" fill="none" />}
        <text x="37" y="128">00시</text><text x="138" y="128">06시</text><text x="244" y="128">12시</text><text x="349" y="128">18시</text><text x="438" y="128">현재</text>
      </>}
    </svg>
    <div className="chart-legend"><span className="chart-key"><i className={latency && !admin ? 'orange' : ''} />{latency ? '응답 지연' : '움직임 감지'}</span>{admin && !latency && <span className="chart-key"><i className="orange" />AI 분석 요청</span>}</div>
  </Panel>
}
