import { useCallback, useMemo } from 'react'
import PageHeading from '../../shared/components/PageHeading.jsx'
import ResourceState from '../../shared/components/ResourceState.jsx'
import Metric from '../../shared/components/Metric.jsx'
import { useApiResource } from '../../shared/hooks/useApiResource.js'
import { createAccountsApi } from '../accounts/accountsApi.js'

function UserCount({ client, onUnauthorized }) {
  const api = useMemo(() => createAccountsApi(client), [client])
  const load = useCallback((signal) => api.list({ limit: 1 }, signal), [api])
  const resource = useApiResource(load, onUnauthorized)
  return (
    <ResourceState loading={resource.loading} error={resource.error} onRetry={resource.refresh}>
      {resource.data && (
        <div className="metric-grid">
          <Metric label="전체 사용자" value={`${resource.data.total}명`} />
        </div>
      )}
    </ResourceState>
  )
}

export default function OverviewPage({ client, user, onUnauthorized }) {
  return (
    <>
      <PageHeading title="운영현황" description="서비스 운영 정보를 확인해요." />
      {user.role === 'admin' && <UserCount client={client} onUnauthorized={onUnauthorized} />}
      <section className="dashboard-panel notice-panel">
        <h2>서비스 통계</h2>
        <p>카메라 및 AI 분석 통계는 준비 중입니다.</p>
      </section>
    </>
  )
}
