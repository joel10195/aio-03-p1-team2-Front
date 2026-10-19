import { getNavigation } from './navigation.js'
import './AppLayout.css'
import '../shared/styles/controls.css'

export default function AppLayout({
  user,
  page,
  onNavigate,
  onLogout,
  busy,
  children,
  displayName,
  onNotification,
}) {
  const admin = user.role === 'admin'
  return (
    <div className={`dashboard workspace${admin ? '' : ' user-dashboard'}`}>
      <div className="dashboard-app">
        <header className="dashboard-top">
          <div className="dashboard-brand">
            <span aria-hidden="true">⌂</span>우리집 노트캠
          </div>
          <div className="dashboard-user">
            <span>{admin ? '관리자' : displayName || '일반 사용자'}</span>
            {!admin && onNotification && (
              <button type="button" disabled={busy} onClick={onNotification}>
                알림 보기
              </button>
            )}
            <button type="button" disabled={busy} onClick={onLogout}>
              로그아웃
            </button>
          </div>
        </header>
        <div className="dashboard-layout">
          <aside className="dashboard-side">
            <small>{admin ? '어드민' : '서비스'}</small>
            <nav aria-label={admin ? '페이지 메뉴' : '일반 사용자 메뉴'}>
              {getNavigation(user.role).map(({ id, label }) => (
                <button
                  type="button"
                  key={id}
                  disabled={busy}
                  aria-current={page === id ? 'page' : undefined}
                  onClick={() => onNavigate(id)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <p>{admin ? '계정과 피드백을 관리합니다.' : '내 프로필과 피드백을 관리합니다.'}</p>
          </aside>
          <main className="dashboard-main" key={page}>
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
