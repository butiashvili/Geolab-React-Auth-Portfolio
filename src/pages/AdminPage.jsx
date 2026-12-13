import axios from 'axios'
import { useEffect, useState } from 'react'

const ADMIN_USERS_API_URL = 'http://localhost:3001/api/admin/users'

function getUserList(responseData) {
  const users = responseData?.users
    ?? responseData?.data?.users
    ?? responseData?.data
    ?? responseData

  if (!Array.isArray(users)) {
    throw new Error('API-მ მოსალოდნელი ფორმატის მომხმარებლების სია არ დააბრუნა.')
  }

  return users
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('ka-GE')
}

function getErrorMessage(requestError) {
  if (axios.isAxiosError(requestError)) {
    const responseData = requestError.response?.data
    const message = typeof responseData === 'string'
      ? responseData
      : responseData?.message
        || (typeof responseData?.error === 'string' ? responseData.error : '')

    if (message) return message
    if (requestError.response?.status === 403) {
      return 'ამ მომხმარებლისთვის ადმინის გვერდზე წვდომა შეზღუდულია.'
    }
    if (requestError.response) {
      return `მომხმარებლების ჩატვირთვა ვერ მოხერხდა (HTTP ${requestError.response.status}).`
    }
    return 'სერვერთან დაკავშირება ვერ მოხერხდა. სცადე თავიდან.'
  }

  return requestError.message || 'მომხმარებლების ჩატვირთვისას შეცდომა მოხდა.'
}

function AdminPage({ token, user, onNavigate, onUnauthorized }) {
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [sessionExpired, setSessionExpired] = useState(false)
  const isAdmin = Boolean(token && user?.role === 'admin')

  useEffect(() => {
    if (!isAdmin) return undefined

    const controller = new AbortController()

    async function loadUsers() {
      try {
        const response = await axios.get(ADMIN_USERS_API_URL, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        setUsers(getUserList(response.data))
      } catch (requestError) {
        if (!controller.signal.aborted) {
          if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
            setSessionExpired(true)
            onUnauthorized()
          } else {
            setError(getErrorMessage(requestError))
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadUsers()
    return () => controller.abort()
  }, [isAdmin, onUnauthorized, token])

  function navigateToLogin(event) {
    event.preventDefault()
    onNavigate('auth')
  }

  if (sessionExpired || !token || user?.role !== 'admin') {
    const message = sessionExpired
      ? 'სესია აღარ არის მოქმედი. ადმინის გვერდზე შესასვლელად ხელახლა გაიარე ავტორიზაცია.'
      : !token
        ? 'ადმინის გვერდის სანახავად საჭიროა ადმინის ანგარიშით შესვლა.'
        : 'ამ გვერდზე წვდომა მხოლოდ ადმინის როლის მქონე მომხმარებელს აქვს.'

    return (
      <section className="admin-section section-wrap">
        <div className="page-container">
          <div className="admin-heading">
            <p className="eyebrow">ადმინისტრირება</p>
            <h1>წვდომა შეზღუდულია</h1>
            <p className="admin-message" role="alert">{message}</p>
            <a className="button button-primary" href="#/auth" onClick={navigateToLogin}>
              შესვლის გვერდზე გადასვლა
            </a>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="admin-section section-wrap">
      <div className="page-container">
        <div className="admin-heading">
          <p className="eyebrow">ადმინისტრირება · GET /API/ADMIN/USERS</p>
          <h1>რეგისტრირებული მომხმარებლები</h1>
          <p className="section-subtitle">
            მომხმარებლების ანგარიშები და ბოლო აქტივობის დრო.
          </p>
        </div>

        {isLoading ? (
          <p className="users-message" role="status">მომხმარებლები იტვირთება...</p>
        ) : error ? (
          <div className="admin-error" role="alert">
            <p>{error}</p>
            <a href="#/auth" onClick={navigateToLogin}>შესვლის გვერდზე გადასვლა</a>
          </div>
        ) : users.length === 0 ? (
          <p className="users-message">რეგისტრირებული მომხმარებლები ჯერ არ არიან.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">სახელი</th>
                  <th scope="col">Login / Email</th>
                  <th scope="col">როლი</th>
                  <th scope="col">რეგისტრაციის თარიღი</th>
                  <th scope="col">ბოლო ლოგინი</th>
                </tr>
              </thead>
              <tbody>
                {users.map((listedUser, index) => (
                  <tr key={listedUser.id ?? listedUser._id ?? listedUser.email ?? index}>
                    <td>{listedUser.name ?? listedUser.fullName ?? listedUser.username ?? '—'}</td>
                    <td>{listedUser.username ?? listedUser.login ?? listedUser.email ?? '—'}</td>
                    <td>{listedUser.role ?? '—'}</td>
                    <td>{formatDate(listedUser.createdAt ?? listedUser.created_at ?? listedUser.registeredAt ?? listedUser.registrationDate)}</td>
                    <td>{formatDate(listedUser.lastLoginAt ?? listedUser.last_login_at ?? listedUser.lastLogin ?? listedUser.last_login)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}

export default AdminPage
