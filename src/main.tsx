import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/global.css'
import App from './App'
import { PageError } from './components/PageError'
import { canonicalPublicPath, movedTo } from './lib/publicRoutes'
import { takeOver } from './lib/takeOver'

// Chrome from before late 2021 and Samsung Internet 16 don't have it.
Object.hasOwn ??= (it, key) => Object.prototype.hasOwnProperty.call(it, key)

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
else createRoot(root).render(app)
