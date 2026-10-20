import { useCallback, useMemo } from 'react'
import PageHeading from '../../shared/components/PageHeading.jsx'
import ResourceState from '../../shared/components/ResourceState.jsx'
import Metric from '../../shared/components/Metric.jsx'
import { useApiResource } from '../../shared/hooks/useApiResource.js'
import { createAccountsApi } from '../accounts/accountsApi.js'
import { createFeedbackApi } from '../feedback/feedbackApi.js'

function UserCount({ client, onUnauthorized }) {
  const api = useMemo(() => createAccountsApi(client), [client])
  const load = useCallback((signal) => api.list({ limit: 1 }, signal), [api])
  const resource = useApiResource(load, onUnauthorized)
  return (
    <ResourceState loading={resource.loading} error={resource.error} onRetry={resource.refresh}>
      {resource.data && <Metric label="전체 사용자" value={`${resource.data.total}명`} />}
    </ResourceState>
  )
}

// [UI-01] 기능·역할: 역할별 피드백 건수를 조회합니다. 수행 이유: 공통 지표 카드에 실제 조회 범위의 수치만 표시합니다.
function FeedbackCount({ client, admin, onUnauthorized }) {
  const api = useMemo(() => createFeedbackApi(client), [client])
  const load = useCallback((signal) => api.list({ admin, limit: 1 }, signal), [api, admin])
  const resource = useApiResource(load, onUnauthorized)
  return (
    <ResourceState loading={resource.loading} error={resource.error} onRetry={resource.refresh}>
      {resource.data && (
        <Metric label={admin ? '전체 피드백' : '내 피드백'} value={`${resource.data.total}건`} />
      )}
    </ResourceState>
  )
}

export default function OverviewPage({ client, user, onUnauthorized }) {
  const admin = user.role === 'admin'
  return (
    <>
      <PageHeading
        title="운영현황"
        description={
          admin ? '전체 서비스 운영 정보를 확인해요.' : '내 서비스 이용 현황을 확인해요.'
        }
      />
      {/* [UI-01] 기능·역할: 지표 배치는 공통으로 사용하고 전체 사용자 수는 관리자에게만 제공합니다. 수행 이유: 표현과 데이터 권한을 분리합니다. */}
      <div className="metric-grid">
        {admin && <UserCount client={client} onUnauthorized={onUnauthorized} />}
        <FeedbackCount client={client} admin={admin} onUnauthorized={onUnauthorized} />
      </div>
      <section className="dashboard-panel notice-panel">
        <h2>서비스 통계</h2>
        <p>카메라 및 AI 분석 통계는 준비 중입니다.</p>
      </section>
    </>
  )
}
