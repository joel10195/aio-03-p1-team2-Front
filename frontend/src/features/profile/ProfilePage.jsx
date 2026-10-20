import PageHeading from '../../shared/components/PageHeading.jsx'
import ResourceState from '../../shared/components/ResourceState.jsx'
import { useNavigationLock } from '../../shared/hooks/useNavigationLock.js'
import { useProfile } from './useProfile.js'
import ProfileForm from './ProfileForm.jsx'
import './profile.css'

export default function ProfilePage({ client, drafts, onUnauthorized, onBusyChange }) {
  // [UI-07] 기능·역할: 본인 프로필 초안을 로그인 세션과 연결합니다. 수행 이유: 페이지 이동 후에도 입력을 이어갑니다.
  const profile = useProfile(client, onUnauthorized, drafts)
  useNavigationLock(profile.busy, onBusyChange)
  return (
    <div className="profile-content">
      <PageHeading title="나의 프로필" description="내 계정 정보를 확인하고 수정해요." />
      <ResourceState loading={profile.loading} error={profile.error} onRetry={profile.refresh}>
        {profile.data && (
          <section className="dashboard-panel profile-panel">
            <h2>프로필 정보</h2>
            {profile.saveError && (
              <p className="form-error" role="alert">
                {profile.saveError}
              </p>
            )}
            <p role="status">{profile.message}</p>
            <ProfileForm
              profile={profile.data}
              name={profile.name}
              onChange={profile.changeName}
              changed={profile.changed}
              canReset={profile.canReset}
              onReset={profile.reset}
              busy={profile.busy}
              onSave={profile.save}
            />
          </section>
        )}
      </ResourceState>
    </div>
  )
}
