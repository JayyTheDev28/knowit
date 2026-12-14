import { TutorialSurface } from '../tutorials/TutorialSurface'
import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { Navigation } from '../components/Navigation'
import { Icon } from '../components/Icon'
import { SidebarBrand } from '../components/SidebarBrand'
import { Button, LinkButton } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Dropdown } from '../components/ui/Dropdown'
import { useToast } from '../context/toast-context'
import { useAuth } from '../auth/auth-context'
import { WorkspaceAnnouncements } from '../components/WorkspaceAnnouncements'
import { AmbientStars } from '../components/AmbientStars'
import { MotionToggle } from '../components/MotionToggle'
import { usePointerDepth } from '../components/use-pointer-depth'
import { Mascot } from '../components/Mascot'

function ProfileAvatar({ name }: { name: string }) {
  const words = name.split(/\s+/)
  const initials = words.filter((_, i) => i === 0 || i === words.length - 1)
    .map(word => Array.from(word)[0]).join('').toUpperCase()
  return <span className="profile-avatar" aria-hidden="true">{initials}</span>
}

function AccountNavigation({ name, motion = false, onNavigate }: {
  name: string; motion?: boolean; onNavigate?: () => void
}) {
  const { account, signingOut, signOut } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  return <div className="account-tools">
    {motion && <MotionToggle showLabel/>}
    <LinkButton variant="secondary" to="/app/help" onClick={onNavigate}><Icon name="book" size={17}/>Help & Tutorials</LinkButton>
    {account?.access.role === 'admin' && <LinkButton variant="secondary" to="/admin" onClick={onNavigate}><Icon name="shield" size={17}/>Administration</LinkButton>}
    <Dropdown placement="top" triggerClassName="profile-control" disabled={signingOut}
      label={<><ProfileAvatar name={name}/><span className="profile-details">
        <bdi title={name}>{name}</bdi><small>{signingOut ? 'Signing out…' : 'Signed in'}</small>
      </span></>}
      items={[
        { label: 'Your profile', onSelect: () => { onNavigate?.(); navigate('/app/settings#profile') } },
        { label: 'Sign out', onSelect: async () => {
          if (!await signOut()) notify('Could not sign out. Try again.', { tone: 'error' })
        } },
      ]}/>
  </div>
}

function MobileNavigation({ name }: { name: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const media = matchMedia('(min-width: 64rem)')
    const change = () => { if (media.matches) setOpen(false) }
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return <>
    <Button variant="secondary" className="mobile-menu-button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}><ProfileAvatar name={name}/>Menu</Button>
    <Dialog open={open} onClose={() => setOpen(false)} title="Navigation" variant="navigation">
      <Navigation onNavigate={() => setOpen(false)} />
      <LinkButton className="mt-5 w-full" to="/app/reviewers/new" onClick={() => setOpen(false)}>Create reviewer</LinkButton>
      <AccountNavigation name={name} onNavigate={() => setOpen(false)} />
    </Dialog>
  </>
}

export default function AppLayout() {
  const location = useLocation()
  const { session, account } = useAuth()
  const name = account?.profile?.display_name?.trim() || session?.user.email?.split('@')[0] || 'My account'
  const [desktop,setDesktop]=useState(()=>matchMedia('(min-width:64rem)').matches)
  useEffect(()=>{
    const media=matchMedia('(min-width:64rem)')
    const change=()=>setDesktop(media.matches)
    media.addEventListener('change',change)
    return ()=>media.removeEventListener('change',change)
  },[])
  const depth=usePointerDepth<HTMLDivElement>()
  const creating=location.pathname==='/app/reviewers/new'
  const editing=location.pathname.startsWith('/app/reviewers/') && !creating
  const home=location.pathname==='/app'
  const scenery=!home && !editing && !creating && location.pathname!=='/app/settings'
  const [compact, setCompact] = useState(false)
  return <div className="workspace-shell" data-compact={compact}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <SidebarBrand compact={compact} onToggle={() => setCompact(!compact)} />
      <LinkButton className="mt-6 mb-5" to="/app/reviewers/new"><Icon name="plus" />Create reviewer</LinkButton>
      <Navigation />
      <div className="sidebar-foot mt-auto" data-mascot-host>
        <Mascot variant="tabby-sleeping" size="small" placement="shelf" motion="breathe" reaction="hover" intensity="soft" />
        <AccountNavigation name={name} motion={scenery && desktop} />
      </div>
    </aside>
    <div className="app-content" ref={depth} data-desk={editing?'write':home?'home':location.pathname.split('/').at(-1)}>
      <AmbientStars still={editing || home} />
      <header className="app-mobile-header border-b border-line bg-panel">
        <div className="container-width flex min-h-18 items-center gap-2 py-3">
          <BrandLogo size="small" />
          {scenery && !desktop && <MotionToggle/>}
          <MobileNavigation name={name} key={location.pathname} />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="container-width py-8 sm:py-10"><WorkspaceAnnouncements /><div className="workspace-page route-enter" key={location.pathname}>{!creating && <TutorialSurface />}<Outlet /></div></main>
    </div>
  </div>
}
