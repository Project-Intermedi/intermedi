import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// 100dvh 미지원 브라우저용 대체: 실제 보이는 높이를 --app-height로 유지 (주소창 접힘/펼침, 회전 대응)
if (!(window.CSS?.supports?.('height', '100dvh'))) {
  const setAppHeight = () => document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`)
  setAppHeight()
  window.addEventListener('resize', setAppHeight)
  window.addEventListener('orientationchange', setAppHeight)
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
