import { useState } from 'react'
import { ActivityList, Heading, Panel, Status } from '../../shared/components/UI'
import { recentMotion } from '../../shared/data/previewData'

export default function LivePage({ admin = false }) {
  const [camera, setCamera] = useState('all')
  const entrance = camera === 'entrance'
  const cameraName = entrance ? '현관' : '거실'
  const motion = entrance ? recentMotion.filter(item => item.title === '사람 형태 감지') : recentMotion
  return <section>
    <Heading title="실시간 보기" description={admin ? '전체 계정의 카메라를 선택해 실시간 화면을 확인해요.' : '내 거실 카메라 화면과 최근 움직임을 확인해요.'}><Status>카메라 연결됨</Status></Heading>
    <div className="grid-live">
      <Panel title={cameraName} subtitle="마지막 연결 확인 · 방금" action={admin ? <select className="camera-select" aria-label="카메라 선택" value={camera} onChange={event => setCamera(event.target.value)}><option value="all">전체 카메라</option><option value="living">user01 · 거실</option><option value="entrance">user02 · 현관</option></select> : <span className="muted">화질 자동</span>}>
        <div className={`scene ${entrance ? 'scene-entrance' : ''}`} role="img" aria-label={`${cameraName} 카메라 영상 미리보기 예시`}>
          <div className="window-shape" /><div className="curtain" /><div className="sofa" /><div className="table-shape" />
          <div className="scene-top"><span className="live-pill"><i className="dot" aria-hidden="true" />LIVE</span><span>{cameraName} · 08:42:16</span></div>
          <span className="scene-preview-label">영상 미리보기 예시</span>
        </div>
        <div className="stream-foot"><span>카메라 스트리밍 연결 전 · 예시 화면</span><span>소리 끔</span></div>
      </Panel>
      <Panel title="최근 움직임" subtitle={admin ? '전체 계정 · 오늘' : '내 카메라 · 오늘'} action={<span className="muted">{motion.length}건</span>}><ActivityList items={motion} /></Panel>
    </div>
  </section>
}
