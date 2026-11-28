import { Link, Outlet, useLocation } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { ThemeMenu } from '../components/ThemeMenu'
import { LinkButton } from '../components/ui/Button'
import { useAuth } from '../auth/auth-context'

export default function PublicLayout() {
  const { pathname } = useLocation()
  const { session } = useAuth()
  return <div className="flex min-h-dvh flex-col">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="public-header border-b border-line bg-panel">
      <div className="container-width flex min-h-18 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <BrandLogo size="small" />
        <nav aria-label="Public" className="flex flex-wrap items-center gap-1 sm:gap-3">
          <ThemeMenu />
          {session ? <LinkButton to="/app" variant="secondary">Study space</LinkButton>
            : <><LinkButton to="/login" variant="ghost">Log in</LinkButton><LinkButton to="/register" variant="secondary" className="hidden sm:inline-flex">Create account</LinkButton></>}
        </nav>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className="flex-1"><div key={pathname} className={pathname === '/login' || pathname === '/register' ? 'route-enter' : undefined}><Outlet /></div></main>
    <footer className="border-t border-line">
      <div className="container-width flex flex-wrap items-center justify-between gap-4 py-6 text-sm text-muted">
        <p>Knowit. A personal reviewer, in development.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-6"><Link className="text-link py-2" to="/#approach">Our approach</Link></nav>
      </div>
    </footer>
  </div>
}
