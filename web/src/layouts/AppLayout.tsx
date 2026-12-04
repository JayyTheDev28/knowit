import { TutorialSurface } from '../tutorials/TutorialSurface'
import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { Navigation } from '../components/Navigation'
import { Icon } from '../components/Icon'
import { SidebarBrand } from '../components/SidebarBrand'
import { ThemeMenu } from '../components/ThemeMenu'
import { Button, LinkButton } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { SignOutButton } from '../auth/AuthUI'
import { useAuth } from '../auth/auth-context'
import { WorkspaceAnnouncements } from '../components/WorkspaceAnnouncements'
import { AmbientStars } from '../components/AmbientStars'
import { Mascot } from '../components/Mascot'

function AccountNavigation() {
  const { account } = useAuth()
  return <div className="flex flex-wrap gap-1">
    {account?.access.role === 'admin' && <LinkButton variant="ghost" to="/admin">Administration</LinkButton>}
    <SignOutButton />
  </div>
}

function MobileNavigation() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const media = matchMedia('(min-width: 64rem)')
    const change = () => { if (media.matches) setOpen(false) }
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return <>
    <Button variant="secondary" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Menu</Button>
    <Dialog open={open} onClose={() => setOpen(false)} title="Navigation" variant="navigation">
      <Navigation onNavigate={() => setOpen(false)} />
      <LinkButton className="mt-5 w-full" to="/app/reviewers/new" onClick={() => setOpen(false)}>Create reviewer</LinkButton>
      <div className="mt-5 border-t border-line pt-3"><ThemeMenu placement="top" /><AccountNavigation /></div>
    </Dialog>
  </>
}

export default function AppLayout() {
  const location = useLocation()
  const [compact, setCompact] = useState(false)
  return <div className="workspace-shell" data-compact={compact}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <SidebarBrand compact={compact} onToggle={() => setCompact(!compact)} />
      <LinkButton className="mt-6 mb-5" to="/app/reviewers/new"><Icon name="plus" />Create reviewer</LinkButton>
      <Navigation />
      <div className="sidebar-foot mt-auto" data-mascot-host>
        <Mascot variant="tabby-sleeping" size="small" placement="shelf" motion="breathe" reaction="hover" intensity="soft" />
        <div className="border-t border-line pt-4"><ThemeMenu placement="top" /><AccountNavigation /></div>
      </div>
    </aside>
    <div className="app-content">
      <AmbientStars still />
      <header className="app-mobile-header border-b border-line bg-panel">
        <div className="container-width flex min-h-18 items-center justify-between gap-4 py-3">
          <BrandLogo size="small" />
          <MobileNavigation key={location.pathname} />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="container-width py-8 sm:py-10"><WorkspaceAnnouncements /><div className="workspace-page route-enter" key={location.pathname}><TutorialSurface /><Outlet /></div></main>
    </div>
  </div>
}
