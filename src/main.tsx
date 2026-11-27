import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { tryRecoverFromChunkError } from './lib/lazyWithRetry'
import './index.css'

// Recover cleanly when a stale deployment chunk or Vite dev preload fails
// instead of crashing navigation into a 500 RouteErrorPage.
window.addEventListener('vite:preloadError', (event) => {
  if (tryRecoverFromChunkError()) {
    event.preventDefault()
  }
})

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
