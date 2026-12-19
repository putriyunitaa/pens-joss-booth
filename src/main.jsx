import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import poppins500Url from '@fontsource/poppins/files/poppins-latin-500-normal.woff2?url'
import poppins800Url from '@fontsource/poppins/files/poppins-latin-800-normal.woff2?url'
import './index.css'
import App from './App.jsx'

for (const href of [poppins500Url, poppins800Url]) {
  const preload = document.createElement('link')
  preload.rel = 'preload'
  preload.as = 'font'
  preload.type = 'font/woff2'
  preload.crossOrigin = 'anonymous'
  preload.href = href
  document.head.append(preload)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
