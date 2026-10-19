import Dialog from '../../shared/components/Dialog'
import { Tag } from '../../shared/components/UI'
import snapshot from '../../assets/motion-snapshot.jpg'

export default function NotificationDialog({ open, onClose }) {
  return <Dialog open={open} onClose={onClose} title="움직임 알림">
    <div className="notification-dialog-body">
      <div className="notification-context"><Tag>AI 분석 중</Tag><span className="muted">거실 카메라 · 방금</span></div>
      <div className="notification-photo"><img src={snapshot} alt="거실 카메라에서 감지된 움직임의 예시 사진" /></div>
      <div className="notification-message"><strong>거실에서 움직임이 감지됐어요.</strong><p>감지 당시 사진을 확인해 주세요. AI가 상황을 분석하고 있어요.</p></div>
    </div>
    <div className="notification-dialog-foot"><button type="button" className="button primary" onClick={onClose}>확인</button></div>
  </Dialog>
}
