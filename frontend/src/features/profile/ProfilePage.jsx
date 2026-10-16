import { useState } from 'react'
import { Heading, Panel } from '../../shared/components/UI'

export default function ProfilePage({ profile, onSave }) {
  const [name, setName] = useState(profile.name)
  const [message, setMessage] = useState('')
  return <section>
    <Heading title="나의 프로필" description="계정 정보와 로그인 보안을 관리해요." />
    <div className="profile-grid">
      <Panel title="기본 정보"><form className="profile-body" onSubmit={event => {
        event.preventDefault()
        if (!name.trim()) { setMessage('이름을 입력해 주세요.'); return }
        onSave({ ...profile, name: name.trim() })
        setMessage('변경사항을 이 브라우저에 저장했어요.')
      }}><div className="field"><label htmlFor="display-name">이름</label><input id="display-name" value={name} onChange={event => setName(event.target.value)} maxLength={40} required autoComplete="name" /></div><div className="field"><label htmlFor="email-address">이메일</label><input id="email-address" type="email" value={profile.email} readOnly /></div><button type="submit" className="button primary">변경사항 저장</button></form></Panel>
      <Panel title="계정 보안"><div className="profile-body"><p>비밀번호를 바꾸거나 로그아웃할 수 있어요.</p><p className="security-note">현재 미리보기 모드입니다. 로그인 API를 연결하면 사용할 수 있어요.</p><div className="security-actions"><button type="button" className="button" disabled>비밀번호 변경</button><button type="button" className="button" disabled>로그아웃</button></div></div></Panel>
    </div>
    <p role="status" className="save-message">{message}</p>
  </section>
}
