const userMenu = [['profile', '나의 프로필'], ['live', '실시간 보기'], ['status', '운영현황'], ['events', '이벤트 로그'], ['feedback', '고객 피드백']]
const adminMenu = [['profile', '나의 프로필'], ['live', '실시간 보기'], ['admin-overview', '운영현황'], ['admin-events', '이벤트 로그'], ['feedback', '고객 피드백 관리'], ['accounts', '계정 관리']]

export default function AppLayout({ admin, page, onNavigate, name, onNotification, children }) {
  return <div className="app">
    <header className="top">
      <div className="brand"><span className="brand-mark" aria-hidden="true">⌂</span>우리집 노트캠</div>
      <div className="top-right"><span>{admin ? '관리자' : '일반 사용자'}</span>
        {!admin && <button type="button" className="notification-button" aria-label="알림 보기" aria-haspopup="dialog" onClick={onNotification}>🔔 알림</button>}
        <span className="avatar" aria-label={name}>{name.slice(0, 1)}</span>
      </div>
    </header>
    <div className="layout">
      <aside className="sidebar"><div className="side-label">{admin ? '어드민' : '서비스'}</div>
        <nav className="side-nav" aria-label={admin ? '관리자 메뉴' : '페이지 메뉴'}>
          {(admin ? adminMenu : userMenu).map(([id, label]) => <button type="button" key={id} aria-current={page === id ? 'page' : undefined} onClick={() => onNavigate(id)}>{label}</button>)}
        </nav>
        <div className="side-bottom">실시간·이벤트는 로그인 토큰 소유자의 비전 데이터를 표시합니다. 역할 선택은 화면 미리보기입니다.</div>
      </aside>
      <main className="main">{children}</main>
    </div>
  </div>
}
