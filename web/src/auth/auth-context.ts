import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Database } from '../lib/database.types'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Access = { role: 'admin' | 'user'; status: 'active' | 'suspended'; admin_ready: boolean }
export type Account = { access: Access; profile: Profile | null; workspaceAvailable: boolean | null }
export type AuthState = {
  session: Session | null
  initializing: boolean
  account: Account | null
  error: string | null
  authorizationLoading: boolean
  signingOut: boolean
  expired: boolean
  dismissExpiry: () => void
  recovery: boolean
  reload: () => void
  setRecovery: (session: Session | null) => void
  signOut: () => Promise<boolean>
}
export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider is required')
  return auth
}
