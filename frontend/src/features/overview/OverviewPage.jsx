import { ActivityList, Heading, Metrics, Panel, Status } from '../../shared/components/UI'
import TrendChart from './TrendChart'

const userMetrics = [['카메라 상태', '연결됨'], ['오늘 움직임', '18건'], ['AI 분석 완료', '17건']]
const adminMetrics = [['등록된 계정', '24명'], ['연결된 카메라', '19대'], ['오늘 분석 실패', '2건'], ['평균 처리 시간', '2.4초']]
const cameras = [
  { title: '거실', time: '마지막 연결 · 방금', status: '온라인', tone: 'ok' },
  { title: '현관', time: '마지막 연결 · 2분 전', status: '온라인', tone: 'ok' },
]
const serviceActivity = [
  { title: 'AI 분석 실패', time: '10:42 · 카메라 #CAM-018', status: '확인 필요', tone: 'alert' },
  { title: '카메라 연결 끊김', time: '10:28 · 카메라 #CAM-007', status: '오프라인' },
]

export default function OverviewPage({ admin }) {
  return <section>
    <Heading title="운영현황" description={admin ? '모든 계정의 카메라와 AI 처리 상태를 확인해요.' : '내 홈캠의 연결과 오늘 감지 상태예요.'}><Status>{admin ? '서비스 정상' : '정상 작동 중'}</Status></Heading>
    <Metrics items={admin ? adminMetrics : userMetrics} admin={admin} />
    <div className="chart-grid"><TrendChart admin={admin} /><TrendChart latency admin={admin} /></div>
    <Panel title={admin ? '최근 서비스 활동' : '내 카메라'} subtitle={admin ? '전체 사용자 기준' : '최근 연결 상태'}><ActivityList items={admin ? serviceActivity : cameras} /></Panel>
  </section>
}
