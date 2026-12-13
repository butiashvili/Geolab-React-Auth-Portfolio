import { useCallback, useEffect, useState } from 'react'
import AboutPage from './components/AboutPage.jsx'
import Footer from './components/Footer.jsx'
import Hero from './components/Hero.jsx'
import HomePage from './components/HomePage.jsx'
import Navbar from './components/Navbar.jsx'
import Projects from './components/Projects.jsx'
import UsersList from './components/UsersList.jsx'
import AdminPage from './pages/AdminPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import './App.css'

const AUTH_TOKEN_KEY = 'auth-token'
const AUTH_USER_KEY = 'auth-user'

function getStoredUser() {
  try {
    const storedUser = window.localStorage.getItem(AUTH_USER_KEY)
    return storedUser ? JSON.parse(storedUser) : null
  } catch {
    return null
  }
}

function getSafeUser(user) {
  const safeUser = {}
  for (const key of ['id', '_id', 'name', 'username', 'email', 'role']) {
    const value = user[key]
    if (typeof value === 'string' || typeof value === 'number') {
      safeUser[key] = value
    }
  }
  return safeUser
}

function getPage() {
  const page = window.location.hash.replace('#/', '')
  return ['about', 'projects', 'users', 'auth', 'admin'].includes(page) ? page : 'home'
}

function App() {
  const [page, setPage] = useState(getPage)
  const [user, setUser] = useState(getStoredUser)
  const [token, setToken] = useState(
    () => window.localStorage.getItem(AUTH_TOKEN_KEY) || '',
  )
  const [theme, setTheme] = useState(
    () => window.localStorage.getItem('portfolio-theme') || 'light',
  )

  useEffect(() => {
    const syncPage = () => setPage(getPage())
    window.addEventListener('hashchange', syncPage)
    return () => window.removeEventListener('hashchange', syncPage)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('portfolio-theme', theme)
  }, [theme])

  function toggleTheme() {
    setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light')
  }

  const handleAuthenticated = useCallback((newToken, newUser) => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, newToken)
    setToken(newToken)
    if (newUser && typeof newUser === 'object') {
      const safeUser = getSafeUser(newUser)
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(safeUser))
      setUser(safeUser)
    } else {
      window.localStorage.removeItem(AUTH_USER_KEY)
      setUser(null)
    }
  }, [])

  const handleLogout = useCallback(() => {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
    window.localStorage.removeItem(AUTH_USER_KEY)
    setToken('')
    setUser(null)
  }, [])

  const navigateTo = useCallback((nextPage) => {
    setPage(nextPage)
    const nextHash = `#/${nextPage}`
    if (window.location.hash !== nextHash) {
      window.location.hash = `/${nextPage}`
    }
  }, [])

  return (
    <>
      <Navbar
        page={page}
        theme={theme}
        token={token}
        user={user}
        onNavigate={navigateTo}
        onLogout={handleLogout}
        onToggleTheme={toggleTheme}
      />
      <main className="site-main" key={page}>
        {page === 'about' && <AboutPage />}
        {page === 'projects' && <Projects />}
        {page === 'users' && (
          <UsersList token={token} onUnauthorized={handleLogout} />
        )}
        {page === 'admin' && (
          <AdminPage
            token={token}
            user={user}
            onNavigate={navigateTo}
            onUnauthorized={handleLogout}
          />
        )}
        {page === 'auth' && (
          <AuthPage
            token={token}
            user={user}
            onAuthenticated={handleAuthenticated}
            onNavigate={navigateTo}
            onLogout={handleLogout}
          />
        )}
        {page === 'home' && <HomePage />}
      </main>
      <Footer />
    </>
  )
}

export default App
