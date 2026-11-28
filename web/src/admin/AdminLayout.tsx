import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { ThemeMenu } from '../components/ThemeMenu'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Dropdown } from '../components/ui/Dropdown'
import { useAuth } from '../auth/auth-context'
import { useToast } from '../context/toast-context'

const sections = [
  ['/admin', 'Overview'],
  ['/admin/users', 'User management'],
  ['/admin/analytics', 'Platform analytics'],
  ['/admin/announcements', 'Announcements'],
  ['/admin/resources', 'Resource monitoring'],
  ['/admin/activity', 'Activity logs'],
  ['/admin/settings', 'System settings'],
]

function AdminNavigation({ onNavigate }: { onNavigate?: () => void }) {
  return <nav aria-label="Administration" className="admin-navigation">
    {sections.map(([path, label]) => <NavLink to={path} key={path} end={path === '/admin'} onClick={onNavigate}>{label}</NavLink>)}
  </nav>
}

function MobileNavigation() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const media = matchMedia('(min-width: 64rem)')
    const closeDesktop = () => { if (media.matches) setOpen(false) }
    media.addEventListener('change', closeDesktop)
    return () => media.removeEventListener('change', closeDesktop)
  }, [])
  return <div className="admin-mobile-navigation">
    <Button variant="secondary" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Menu</Button>
    <Dialog open={open} onClose={() => setOpen(false)} title="Administration" variant="navigation">
      <AdminNavigation onNavigate={() => setOpen(false)} />
    </Dialog>
  </div>
}

export function AdminLayout() {
  const auth = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  return <div className="admin-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="admin-sidebar">
      <div className="sidebar-brand"><BrandLogo size="small" /></div>
      <AdminNavigation />
    </aside>
    <div className="admin-body">
      <header className="admin-header">
        <b className="text-sm">Administration</b>
        <div className="flex flex-wrap items-center gap-2">
          <MobileNavigation key={location.pathname} />
          <ThemeMenu />
          <Dropdown label="Account" disabled={auth.signingOut} items={[
            { label: 'Personal workspace', onSelect: () => navigate('/app') },
            { label: 'Sign out', onSelect: () => { void auth.signOut().then(ok => { if (!ok) notify('Sign-out failed. Try again.', { tone: 'error' }) }) } },
          ]} />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="admin-main"><Outlet /></main>
    </div>
  </div>
}
