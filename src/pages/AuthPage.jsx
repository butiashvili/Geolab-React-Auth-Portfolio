import axios from 'axios'
import { useState } from 'react'

const AUTH_API_URL = 'http://localhost:3001/api/auth'

function getAuthErrorMessage(requestError, mode) {
  if (!axios.isAxiosError(requestError)) {
    return requestError.message || 'ავტორიზაციისას შეცდომა მოხდა.'
  }

  const responseData = requestError.response?.data
  const serverMessage = typeof responseData === 'string'
    ? responseData
    : responseData?.message
      || (typeof responseData?.error === 'string'
        ? responseData.error
        : responseData?.error?.message)

  if (serverMessage) return serverMessage
  if (requestError.response?.status === 401) {
    return 'მომხმარებლის სახელი/ელფოსტა ან პაროლი არასწორია. სცადე თავიდან.'
  }
  if (requestError.response) {
    return `${mode === 'login' ? 'შესვლა' : 'რეგისტრაცია'} ვერ მოხერხდა (HTTP ${requestError.response.status}).`
  }

  return 'სერვერთან დაკავშირება ვერ მოხერხდა. შეამოწმე კავშირი და სცადე თავიდან.'
}

function AuthPage({ token, user, onAuthenticated, onLogout, onNavigate }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const trimmedIdentifier = identifier.trim()
    const trimmedName = name.trim()
    if (mode === 'register' && !trimmedName) {
      setError('გთხოვ, შეიყვანე სახელი.')
      return
    }
    if (!trimmedIdentifier || !password) {
      setError('გთხოვ, შეავსე მომხმარებლის სახელი ან ელფოსტა და პაროლი.')
      return
    }

    setIsSubmitting(true)
    try {
      const endpoint = mode === 'login' ? 'login' : 'register'
      const payload = mode === 'login'
        ? trimmedIdentifier.includes('@')
          ? { email: trimmedIdentifier, password }
          : { username: trimmedIdentifier, password }
        : { name: trimmedName, email: trimmedIdentifier, password }
      const response = await axios.post(`${AUTH_API_URL}/${endpoint}`, payload)
      const authData = response.data?.data ?? response.data
      const receivedToken = response.data?.token
        ?? response.data?.accessToken
        ?? response.data?.access_token
        ?? authData?.token
        ?? authData?.accessToken
        ?? authData?.access_token
      const receivedUser = authData?.user
        ?? response.data?.user
        ?? (typeof authData?.role === 'string' ? authData : null)

      if (typeof receivedToken !== 'string' || !receivedToken.trim()) {
        throw new Error('სერვერმა JWT token არ დააბრუნა.')
      }

      onAuthenticated(receivedToken, receivedUser)
      setSuccess(mode === 'login' ? 'შესვლა წარმატებით დასრულდა.' : 'რეგისტრაცია წარმატებით დასრულდა.')
      setPassword('')
      setShowPassword(false)
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError, mode))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-section section-wrap">
      <div className="auth-container page-container">
        <div className="auth-card">
          <p className="eyebrow">ანგარიში</p>
          {token ? (
            <>
              <h1>შესული ხარ</h1>
              <p className="section-subtitle">
                {user?.name || user?.username || user?.email
                  ? `ანგარიში: ${user.name || user.username || user.email}. `
                  : ''}
                ავტორიზაცია წარმატებულია. ახლა შეგიძლია მომხმარებლების მონაცემების ნახვა და დამატება.
              </p>
              {success && <p className="auth-success" role="status">{success}</p>}
              <div className="auth-actions">
                <a className="button button-primary" href="#/users">მომხმარებლებთან გადასვლა</a>
                <button className="button auth-secondary" type="button" onClick={onLogout}>
                  გასვლა
                </button>
              </div>
            </>
          ) : (
            <>
              <h1>{mode === 'login' ? 'კეთილი იყოს შენი დაბრუნება' : 'შექმენი ანგარიში'}</h1>
              <p className="section-subtitle">
                {mode === 'login'
                  ? 'შედი ანგარიშში, რომ გააგრძელო.'
                  : 'შეავსე მონაცემები ახალი ანგარიშის შესაქმნელად.'}
              </p>

              <div className="auth-tabs" role="group" aria-label="ავტორიზაციის რეჟიმი">
                <button
                  className={mode === 'login' ? 'auth-tab is-active' : 'auth-tab'}
                  type="button"
                  aria-pressed={mode === 'login'}
                  onClick={() => {
                    setMode('login')
                    setError('')
                    setSuccess('')
                  }}
                >
                  შესვლა
                </button>
                <button
                  className={mode === 'register' ? 'auth-tab is-active' : 'auth-tab'}
                  type="button"
                  aria-pressed={mode === 'register'}
                  onClick={() => {
                    setMode('register')
                    setError('')
                    setSuccess('')
                  }}
                >
                  რეგისტრაცია
                </button>
              </div>

              <form className="auth-form" onSubmit={handleSubmit}>
                {mode === 'register' && (
                  <label>
                    <span>სახელი</span>
                    <input
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </label>
                )}
                <label>
                  <span>{mode === 'login' ? 'მომხმარებლის სახელი ან ელფოსტა' : 'ელფოსტა'}</span>
                  <input
                    type={mode === 'login' ? 'text' : 'email'}
                    autoComplete={mode === 'login' ? 'username' : 'email'}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    required
                  />
                </label>
                <label>
                  <span>პაროლი</span>
                  <span className="auth-password-field">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                    <button
                      className="password-visibility-toggle"
                      type="button"
                      aria-label={showPassword ? 'პაროლის დამალვა' : 'პაროლის ჩვენება'}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((isVisible) => !isVisible)}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        {!showPassword && (
                          <path
                            d="m4 4 16 16"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        )}
                      </svg>
                    </button>
                  </span>
                </label>
                <button
                  className="button button-primary auth-submit"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? 'მოთხოვნა მუშავდება...'
                    : mode === 'login' ? 'შესვლა' : 'ანგარიშის შექმნა'}
                </button>
                {isSubmitting && (
                  <p className="auth-status" role="status">გთხოვ, დაელოდო...</p>
                )}
                {error && <p className="auth-error" role="alert">{error}</p>}
                {success && <p className="auth-success" role="status">{success}</p>}
              </form>
            </>
          )}
          <a
            className="auth-back-link"
            href="#/home"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('home')
            }}
          >
            ← მთავარ გვერდზე დაბრუნება
          </a>
        </div>
      </div>
    </section>
  )
}

export default AuthPage
