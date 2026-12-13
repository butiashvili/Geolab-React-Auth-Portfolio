import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'

const USERS_API_URL = 'http://localhost:3001/api/users'
const EMPTY_USER_FORM = { name: '', age: '', position: '' }

function getRequestErrorMessage(requestError, operation = 'დამატება') {
  if (!axios.isAxiosError(requestError)) {
    return requestError.message || 'მონაცემების დამუშავებისას შეცდომა მოხდა.'
  }

  const responseData = requestError.response?.data
  const validationMessages = responseData?.errors
    ? Object.values(responseData.errors)
      .map((fieldError) => fieldError?.message)
      .filter((message) => typeof message === 'string' && message.trim())
      .join(' ')
    : ''
  const serverMessage = typeof responseData === 'string'
    ? responseData
    : responseData?.message
      || (typeof responseData?.error === 'string'
        ? responseData.error
        : responseData?.error?.message)
      || validationMessages

  if (serverMessage) return serverMessage
  if (requestError.response) {
    return `მომხმარებლის ${operation} ვერ მოხერხდა (HTTP ${requestError.response.status}).`
  }

  return 'სერვერთან დაკავშირება ვერ მოხერხდა. შეამოწმე კავშირი და სცადე თავიდან.'
}

function UsersList({ token, onUnauthorized }) {
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_USER_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [isAuthExpired, setIsAuthExpired] = useState(false)
  const authRequired = !token || isAuthExpired

  useEffect(() => {
    if (!token) {
      return undefined
    }

    const controller = new AbortController()

    async function loadUsers() {
      try {
        const response = await axios.get(USERS_API_URL, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })

        if (!Array.isArray(response.data)) {
          throw new Error('API-მ მოსალოდნელი ფორმატის მონაცემები არ დააბრუნა.')
        }

        setUsers(response.data)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
            setIsAuthExpired(true)
            setError('')
            onUnauthorized()
          } else {
            setError(
              axios.isAxiosError(requestError) && requestError.response
                ? `მომხმარებლების ჩატვირთვა ვერ მოხერხდა (${requestError.response.status}).`
                : requestError.message || 'მონაცემების ჩატვირთვისას შეცდომა მოხდა.',
            )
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
  }, [onUnauthorized, token])

  function getAuthRequiredMessage() {
    return (
      <>
        {isAuthExpired
          ? 'სესია აღარ არის მოქმედი. '
          : 'მომხმარებლების სანახავად საჭიროა ავტორიზაცია. '}
        <a href="#/auth">შესვლა ან რეგისტრაცია</a>
      </>
    )
  }

  function handleFormChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setSubmitError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')

    const name = form.name.trim()
    const position = form.position.trim()
    const ageValue = form.age.trim()
    const age = Number(ageValue)

    if (!name || !position || !ageValue) {
      setSubmitError('გთხოვ, შეავსე სახელი, ასაკი და პოზიცია.')
      return
    }

    if (!Number.isInteger(age) || age < 0) {
      setSubmitError('ასაკი უნდა იყოს 0 ან მეტი მთელი რიცხვი.')
      return
    }

    setIsSubmitting(true)

    try {
      try {
        const response = await axios.post(
          USERS_API_URL,
          { name, age, position },
          { headers: { Authorization: `Bearer ${token}` } },
        )

        setForm(EMPTY_USER_FORM)
        setQuery('')

        const createdUser = response.data?.user ?? response.data?.data ?? response.data
        if (createdUser && typeof createdUser === 'object' && createdUser._id) {
          setUsers((currentUsers) => [
            createdUser,
            ...currentUsers.filter((user) => user._id !== createdUser._id),
          ])
        } else {
          try {
            const refreshedUsers = await axios.get(USERS_API_URL, {
              headers: { Authorization: `Bearer ${token}` },
            })
            if (!Array.isArray(refreshedUsers.data)) {
              throw new Error('API-მ მოსალოდნელი ფორმატის მონაცემები არ დააბრუნა.')
            }
            setUsers(refreshedUsers.data)
          } catch (refreshError) {
            if (
              axios.isAxiosError(refreshError)
              && refreshError.response?.status === 401
            ) {
              setIsAuthExpired(true)
              onUnauthorized()
            }
            setSubmitError(
              `მომხმარებელი დაემატა, მაგრამ სიის განახლება ვერ მოხერხდა: ${
                getRequestErrorMessage(refreshError, 'სიის განახლება')
              }`,
            )
          }
        }
      } catch (requestError) {
        if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
          setIsAuthExpired(true)
          onUnauthorized()
          setSubmitError('სესია აღარ არის მოქმედი. შედი თავიდან.')
        } else {
          setSubmitError(getRequestErrorMessage(requestError))
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    if (!normalizedQuery) return users

    return users.filter((user) =>
      [user.name, user.position]
        .filter(Boolean)
        .some((value) => value.toLocaleLowerCase().includes(normalizedQuery)),
    )
  }, [query, users])

  return (
    <section className="users-section section-wrap">
      <div className="page-container">
        <div className="users-heading">
          <p className="eyebrow">ჩვენი გუნდი · GET /API/USERS</p>
          <h1>მომხმარებლების დირექტორია</h1>
          <p className="section-subtitle">
            გაიცანი გუნდის წევრები, მათი პოზიციები და გამოცდილება.
          </p>
        </div>

        <form className="user-form" onSubmit={handleSubmit} noValidate>
          <label>
            <span>სახელი</span>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleFormChange}
              placeholder="მაგ. ნინო ბერიძე"
              required
            />
          </label>
          <label>
            <span>ასაკი</span>
            <input
              type="number"
              name="age"
              value={form.age}
              onChange={handleFormChange}
              min="0"
              step="1"
              placeholder="მაგ. 28"
              required
            />
          </label>
          <label>
            <span>პოზიცია</span>
            <input
              type="text"
              name="position"
              value={form.position}
              onChange={handleFormChange}
              placeholder="მაგ. UI დიზაინერი"
              required
            />
          </label>
          <button
            className="button button-primary user-submit"
            type="submit"
            disabled={isSubmitting || authRequired}
          >
            {isSubmitting ? 'მომხმარებელი ემატება...' : 'მომხმარებლის დამატება'}
          </button>
          {isSubmitting && (
            <p className="user-form-status" role="status">
              მონაცემები მუშავდება, გთხოვ დაელოდო...
            </p>
          )}
          {submitError && (
            <p className="user-form-error" role="alert">{submitError}</p>
          )}
        </form>

        <label className="users-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="მოძებნე სახელით ან პოზიციით..."
            aria-label="მომხმარებლების ძებნა"
          />
        </label>

        {token && isLoading ? (
          <p className="users-message" role="status">მომხმარებლები იტვირთება...</p>
        ) : authRequired ? (
          <p className="users-message users-error" role="alert">
            {getAuthRequiredMessage()}
          </p>
        ) : error ? (
          <p className="users-message users-error" role="alert">{error}</p>
        ) : users.length === 0 ? (
          <p className="users-message">მომხმარებლების სია ცარიელია.</p>
        ) : (
          <>
            <p className="users-count" aria-live="polite">
              ნაჩვენებია {filteredUsers.length} / {users.length} მომხმარებელი
            </p>
            {filteredUsers.length > 0 ? (
              <div className="users-grid">
                {filteredUsers.map((user) => (
                  <article className="user-card" key={user._id}>
                    <div className="user-avatar" aria-hidden="true">
                      {user.name?.charAt(0) || '?'}
                    </div>
                    <div className="user-card-content">
                      <h2>{user.name}</h2>
                      <p className="user-position">{user.position}</p>
                      <p className="user-age">ასაკი: {user.age}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="users-message">შენი ძიებით მომხმარებელი ვერ მოიძებნა.</p>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default UsersList
