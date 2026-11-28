import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { Navigation } from '../components/Navigation'
import { ThemeMenu } from '../components/ThemeMenu'
import { Button, LinkButton } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'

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
      <div className="mt-5 border-t border-line pt-3"><ThemeMenu placement="top" /></div>
    </Dialog>
  </>
}

/** Future authenticated area. Intentionally unguarded until authentication exists. */
export default function AppLayout() {
  const location = useLocation()
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <div className="sidebar-brand"><BrandLogo /></div>
      <LinkButton className="mt-6 mb-5" to="/app/reviewers/new">Create reviewer</LinkButton>
      <Navigation />
      <div className="mt-auto border-t border-line pt-4"><ThemeMenu placement="top" /><p className="px-3 pt-2 text-xs text-muted">Personal reviewer preview</p></div>
    </aside>
    <div className="app-content">
      <header className="app-mobile-header border-b border-line bg-panel">
        <div className="container-width flex min-h-18 items-center justify-between gap-4 py-3">
          <BrandLogo size="small" />
          <MobileNavigation key={location.pathname} />
        </div>
      </header>
      <div className="workspace-note border-b border-line"><p className="container-width py-3 text-sm">You’re exploring Knowit. Accounts and saved study materials aren’t available yet.</p></div>
      <main id="main-content" tabIndex={-1} className="container-width py-8 sm:py-10"><Outlet /></main>
    </div>
  </>
}
