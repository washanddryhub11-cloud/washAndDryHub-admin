import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AuthUser, getAuthUser, setAuthUser } from './auth'
import App from './App.tsx'
import Login from './pages/Login'

function Root() {
  const [user, setUser] = useState<AuthUser | null>(getAuthUser())

  if (!user) {
    return (
      <Login
        onLogin={(u) => {
          setAuthUser(u)
          setUser(u)
        }}
      />
    )
  }

  return (
    <App
      user={user}
      onLogout={() => {
        fetch('http://localhost:5000/api/logout', { method: 'POST' }).catch(() => {})
        setAuthUser(null)
        setUser(null)
      }}
    />
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
