import { useEffect, useRef, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { ErrorState, LoadingState } from '../components/ui/States'
import { Button, LinkButton } from '../components/ui/Button'
import { useAuth } from './auth-context'
import { safeReturn } from './auth-utils'
import { SignOutButton } from './AuthUI'

export function GuestOnly() {
  const auth = useAuth()
  const { state } = useLocation()
  if (auth.initializing || auth.signingOut) return <div className="container-width py-8"><LoadingState label="Checking your session…" /></div>
  if (auth.recovery) return <Navigate to="/reset-password" replace />
  return auth.session ? <Navigate to={safeReturn(state?.returnTo)} replace /> : <Outlet />
}

function ProtectedContent({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const wrapper = content.current
    const hide = (event: PageTransitionEvent) => {
      if (event.persisted && wrapper) wrapper.hidden = true
    }
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload()
    }
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', restore)
    return () => {
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', restore)
    }
  }, [])
  return <div ref={content} className="protected-content">{children}</div>
}

export function RequireAccount({ admin = false, mfa = false }: { admin?: boolean; mfa?: boolean }) {
  const auth = useAuth()
  const { pathname, state } = useLocation()
  if (auth.recovery) return <Navigate to="/reset-password" replace />
  if (auth.initializing || auth.authorizationLoading || auth.signingOut) return <div className="container-width py-8"><LoadingState label={auth.session ? 'Loading your account…' : 'Checking your session…'} /></div>
  if (!auth.session) return <Navigate to="/login" state={{ returnTo: safeReturn(pathname), sessionEnded: auth.expired }} replace />
  if (!auth.account) return <div className="container-width py-8">
    <ErrorState description={auth.error ?? 'Knowit could not verify your account.'} onRetry={auth.reload} />
    <SignOutButton />
  </div>
  if (auth.account.access.status === 'suspended') return <Navigate to="/auth/suspended" replace />
  if (admin || mfa) {
    if (auth.account.access.role !== 'admin') return <div className="container-width py-10">
      <h1 className="text-3xl">Administrator access required</h1>
      <LinkButton className="mt-5" to="/app">Back to your study space</LinkButton>
    </div>
    if (admin && !auth.account.access.admin_ready) return <Navigate to="/auth/mfa" state={{ returnTo: safeReturn(pathname) }} replace />
    if (mfa && auth.account.access.admin_ready) {
      const returnTo = safeReturn(state?.returnTo)
      return <Navigate to={returnTo === '/admin' || returnTo.startsWith('/admin/') ? returnTo : '/admin'} replace />
    }
  } else if (auth.account.workspaceAvailable !== true) {
    const maintenance = auth.account.workspaceAvailable === false
    return <main id="main-content" tabIndex={-1} className="container-width py-10">
      <h1 className="text-3xl">{maintenance ? 'Knowit is under maintenance' : 'Workspace availability could not be checked'}</h1>
      <p role="status" className="my-4 text-muted">{maintenance ? 'Your study data will be available again when maintenance ends.' : 'Try checking again in a moment.'}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={auth.reload}>Check availability</Button>
        {auth.account.access.role === 'admin' && <LinkButton variant="ghost" to="/admin">Administration</LinkButton>}
        <SignOutButton />
      </div>
    </main>
  }
  return <ProtectedContent key={auth.session.user.id}><Outlet /></ProtectedContent>
}
