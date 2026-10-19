import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './shared/styles/reference.css'
import './shared/styles/global.css'

// 선택적인 로컬 개발 진입점은 배포 번들에 포함하지 않습니다.
const localEntries = import.meta.glob('./local/LocalApp.jsx')
const localLoader = import.meta.env.DEV ? localEntries['./local/LocalApp.jsx'] : null
const Root = localLoader ? React.lazy(localLoader) : App

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <React.Suspense fallback={<p>화면을 불러오는 중…</p>}><Root /></React.Suspense>
  </React.StrictMode>,
)
