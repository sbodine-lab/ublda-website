import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/global.css'
import App from './App'
import { PageError } from './components/PageError'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PageError>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </PageError>
  </StrictMode>,
)
