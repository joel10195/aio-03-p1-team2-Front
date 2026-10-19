import { useEffect, useState } from 'react'

export default function ProfilePanel({ api, profile, setProfile }) { const [name, setName] = useState(''); useEffect(() => setName(profile?.display_name || ''), [profile]); return <section className="dashboard-panel profile-panel"><h2>프로필 정보</h2><label>이메일<input value={profile?.email || ''} readOnly /></label><label>표시 이름<input value={name} onChange={(e) => setName(e.target.value)} /></label><button className="primary" onClick={() => api.updateProfile(name).then(setProfile)}>저장</button></section> }
