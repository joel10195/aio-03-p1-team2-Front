import PageHeading from '../../shared/components/PageHeading.jsx'
import NotificationsPanel from '../notifications/NotificationsPanel.jsx'
import './live.css'

export default function LivePage({ client, onUnauthorized }) {
  return (
    <>
      <PageHeading title="실시간 보기" description="최근 알림을 확인해요." />
      <section className="dashboard-panel camera-placeholder">
        <h2>실시간 영상은 준비 중입니다.</h2>
        <p>현재는 프로필, 알림과 피드백을 이용할 수 있어요.</p>
      </section>
      <NotificationsPanel client={client} onUnauthorized={onUnauthorized} />
    </>
  )
}
