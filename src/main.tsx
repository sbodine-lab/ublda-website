import './lib/olderBrowsers'
import './lib/translated'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/global.css'
import App from './App'
import { PageError } from './components/PageError'
import { keepFiles } from './lib/keepFiles'
import { canonicalPublicPath, movedTo } from './lib/publicRoutes'
import { takeOver } from './lib/takeOver'

// Old and mistyped addresses settle before the page is drawn.
const typed = canonicalPublicPath(location.pathname)
const address = movedTo(typed) ?? typed
if (address !== location.pathname) history.replaceState(history.state, '', address + location.search + location.hash)

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <PageError>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </PageError>
  </StrictMode>
)
if (root.firstElementChild) void takeOver(root, app)
else {
  delete document.documentElement.dataset.first
  createRoot(root).render(app)
}

// Once everything on screen has had its turn, and again on the way out for what
// came later.
addEventListener('load', () => setTimeout(keepFiles, 5000))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) void keepFiles()
})
