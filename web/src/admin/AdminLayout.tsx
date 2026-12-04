import { TutorialSurface } from '../tutorials/TutorialSurface'
import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { SectionNavigation } from '../components/SectionNavigation'
import { Icon } from '../components/Icon'
import { SidebarBrand } from '../components/SidebarBrand'
import { AmbientStars } from '../components/AmbientStars'
import { Mascot } from '../components/Mascot'
import { ThemeMenu } from '../components/ThemeMenu'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Dropdown } from '../components/ui/Dropdown'
import { useAuth } from '../auth/auth-context'
import { useToast } from '../context/toast-context'

const sections = [
  ['/admin', 'Overview', 'overview'],
  ['/admin/users', 'User management', 'users'],
  ['/admin/analytics', 'Platform analytics', 'progress'],
  ['/admin/announcements', 'Announcements', 'announcements'],
  ['/admin/resources', 'Resource monitoring', 'resources'],
  ['/admin/activity', 'Activity logs', 'activity'],
  ['/admin/settings', 'System settings', 'settings'],
] as const

function AdminNavigation({ onNavigate }: { onNavigate?: () => void }) {
  return <SectionNavigation label="Administration" sections={sections} onNavigate={onNavigate} />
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
  const [compact, setCompact] = useState(false)
  return <div className="admin-shell" data-compact={compact}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="admin-sidebar">
      <SidebarBrand compact={compact} onToggle={() => setCompact(!compact)} />
      <AdminNavigation />
      <div className="admin-mascot-shelf" data-mascot-host><Mascot variant="tuxedo-sitting" size="small" placement="shelf" reaction="hover" /></div>
    </aside>
    <div className="admin-body">
      <AmbientStars still />
      <header className="admin-header">
        <b className="admin-header-label"><Icon name="shield" />Administration</b>
        <div className="flex flex-wrap items-center gap-2">
          <MobileNavigation key={location.pathname} />
          <ThemeMenu />
          <Dropdown label="Account" disabled={auth.signingOut} items={[
            { label: 'Personal workspace', onSelect: () => navigate('/app') },
            { label: 'Sign out', onSelect: () => { void auth.signOut().then(ok => { if (!ok) notify('Sign-out failed. Try again.', { tone: 'error' }) }) } },
          ]} />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="admin-main"><div key={location.pathname} className="route-enter"><TutorialSurface /><Outlet /></div></main>
    </div>
  </div>
}
