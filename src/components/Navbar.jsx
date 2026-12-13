function Navbar({ page, theme, token, user, onLogout, onNavigate, onToggleTheme }) {
  function navigate(event, nextPage) {
    event.preventDefault()
    onNavigate(nextPage)
  }

  return (
    <header className="site-header">
      <nav className="navbar page-container" aria-label="მთავარი ნავიგაცია">
        <a
          className="brand"
          href="#/home"
          aria-label="მთავარ გვერდზე"
          onClick={(event) => navigate(event, 'home')}
        >
          <span className="brand-mark">&lt;/&gt;</span>
          <span>portfolio<span className="brand-dot">.</span></span>
        </a>
        <div className="nav-links">
          <a href="#/home" aria-current={page === 'home' ? 'page' : undefined} onClick={(event) => navigate(event, 'home')}>მთავარი</a>
          <a href="#/about" aria-current={page === 'about' ? 'page' : undefined} onClick={(event) => navigate(event, 'about')}>ჩემ შესახებ</a>
          <a href="#/projects" aria-current={page === 'projects' ? 'page' : undefined} onClick={(event) => navigate(event, 'projects')}>პროექტები</a>
          <a href="#/users" aria-current={page === 'users' ? 'page' : undefined} onClick={(event) => navigate(event, 'users')}>რესურსები</a>
          {token && user?.role === 'admin' && (
            <a
              href="#/admin"
              aria-current={page === 'admin' ? 'page' : undefined}
              onClick={(event) => navigate(event, 'admin')}
            >
              ადმინი
            </a>
          )}
          <a
            href="#/auth"
            aria-current={page === 'auth' ? 'page' : undefined}
            onClick={(event) => navigate(event, 'auth')}
          >
            {token ? 'ანგარიში' : 'შესვლა'}
          </a>
        </div>
        <div className="nav-actions">
          <button
            className="theme-toggle"
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'მუქი რეჟიმის ჩართვა' : 'ღია რეჟიმის ჩართვა'}
            title={theme === 'light' ? 'მუქი რეჟიმი' : 'ღია რეჟიმი'}
          >
            <span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
          </button>
          {token && (
            <button className="nav-contact nav-logout" type="button" onClick={onLogout}>
              გასვლა
            </button>
          )}
          <a className="nav-contact" href="mailto:hello@portfolio.dev">
            კონტაქტი <span aria-hidden="true">↗</span>
          </a>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
