
import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import './index.css'
import App from './App'
import useAuthStore from './store/authStore'

// This component checks the user's existing login session.
function AuthInitializer() {
  const initializeAuth = useAuthStore(
    (state) => state.initializeAuth
  )

  useEffect(() => {
    // Check the backend for an existing authenticated session.
    initializeAuth()
  }, [initializeAuth])

  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthInitializer />
    </BrowserRouter>
  </StrictMode>,
)
