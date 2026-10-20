import PageHeading from '../../shared/components/PageHeading.jsx'
import ResourceState from '../../shared/components/ResourceState.jsx'
import { useNavigationLock } from '../../shared/hooks/useNavigationLock.js'
import { useProfile } from './useProfile.js'
import ProfileForm from './ProfileForm.jsx'
import './profile.css'

export default function ProfilePage({ client, onUnauthorized, onBusyChange }) {
  const profile = useProfile(client, onUnauthorized)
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
            <ProfileForm profile={profile.data} busy={profile.busy} onSave={profile.save} />
          </section>
        )}
      </ResourceState>
    </div>
  )
}
