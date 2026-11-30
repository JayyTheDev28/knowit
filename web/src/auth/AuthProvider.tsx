import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AuthContext, type Account } from './auth-context'
import { getSupabaseClient } from '../lib/supabase'
import { readLocal, writeLocal } from './auth-utils'

const recoveryKey = 'knowit-recovery-session'

function sessionId(session: Session) {
  try {
    const payload = session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const id = JSON.parse(atob(payload)).session_id
    return typeof id === 'string' ? id : null
  } catch { return null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [client] = useState(getSupabaseClient)
  const [session, setSession] = useState<Session | null>(null)
  const [initializing, setInitializing] = useState(Boolean(client))
  const [expired, setExpired] = useState(false)
  const [resolution, setResolution] = useState<{ token: string; account: Account | null; error: string | null } | null>(null)
  const [version, refresh] = useState(0)
  const [signingOut, setSigningOut] = useState(false)
  const [recoverySession, setRecoverySession] = useState(() => readLocal(recoveryKey))
  const activeUser = useRef<string | null>(null)
  const logout = useRef(false)
  const token = session?.access_token
  const accountId = session?.user.id

  const setRecovery = useCallback((value: Session | null) => {
    const id = value ? sessionId(value) : null
    setRecoverySession(id)
    writeLocal(recoveryKey, id)
  }, [])

  useEffect(() => {
    if (!client) return
    // Auth holds a lock while notifying subscribers. All API calls run in separate effects.
    const { data: { subscription } } = client.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT' && activeUser.current && !next && !logout.current) setExpired(true)
      if (next) setExpired(false)
      if (event === 'PASSWORD_RECOVERY' && next) setRecovery(next)
      if (event === 'SIGNED_OUT') setRecovery(null)
      if (!next) setResolution(null)
      activeUser.current = next?.user.id ?? null
      setSession(next)
      setInitializing(false)
    })
    return () => subscription.unsubscribe()
  }, [client, setRecovery])

  useEffect(() => {
    if (!client || !token || !accountId) return
    const abort = new AbortController()
    const finish = (account: Account | null, error: string | null = null) => {
      if (!abort.signal.aborted) setResolution({ token, account, error })
    }
    async function load() {
      if (!client || !accountId) return
      const access = await client.rpc('account_access').abortSignal(abort.signal).maybeSingle()
      if (abort.signal.aborted) return
      const row = access.data
      if (access.error || !row || (row.role !== 'user' && row.role !== 'admin') ||
          (row.status !== 'active' && row.status !== 'suspended')) {
        finish(null, 'Knowit could not verify your account access. Try again or log in again.')
        return
      }
      const { role, status, admin_ready } = row
      const account: Account = { access: { role, status, admin_ready }, profile: null, workspaceAvailable: null }
      if (status === 'suspended') { finish(account); return }
      const [profile, availability] = await Promise.all([
        client.from('profiles').select('*').eq('id', accountId).abortSignal(abort.signal).maybeSingle(),
        client.rpc('workspace_available').abortSignal(abort.signal),
      ])
      if (profile.error) {
        finish(null, 'Knowit could not load your profile. Try again.')
      } else {
        finish({
          ...account, profile: profile.data,
          workspaceAvailable: availability.error || typeof availability.data !== 'boolean' ? null : availability.data,
        })
      }
    }
    void load().catch(() => finish(null, 'Knowit could not connect. Try again.'))
    return () => abort.abort()
  }, [client, token, accountId, version])

  useEffect(() => {
    if (!accountId) return
    const onFocus = () => { if (document.visibilityState === 'visible') refresh(v => v + 1) }
    const handle = window.setInterval(onFocus, 30_000)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      window.clearInterval(handle)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [accountId])

  async function signOut() {
    if (!client || logout.current) return false
    logout.current = true
    setSigningOut(true)
    let completed = false
    try {
      const { error } = await client.auth.signOut({ scope: 'local' })
      if (error) return false
      setSession(null)
      setResolution(null)
      setExpired(false)
      setRecovery(null)
      writeLocal('knowit-auth-return', null)
      // Leave the authenticated document behind, including mounted page state.
      window.location.replace('/')
      completed = true
      return true
    } catch { return false }
    finally { if (!completed) { logout.current = false; setSigningOut(false) } }
  }

  const dismissExpiry = useCallback(() => setExpired(false), [])
  const current = resolution?.token === token && session ? resolution : null
  return <AuthContext.Provider value={{
    session, initializing, account: current?.account ?? null,
    authorizationLoading: Boolean(token && !current),
    error: current?.error ?? (client ? null : 'Authentication is unavailable. Check the project configuration.'),
    expired, dismissExpiry, signingOut, signOut, reload: () => refresh(v => v + 1),
    recovery: Boolean(session && recoverySession && recoverySession === sessionId(session)), setRecovery,
  }}>{children}</AuthContext.Provider>
}
