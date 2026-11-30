import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import type { Session } from '@supabase/supabase-js'
import { AuthFrame } from '../auth/AuthUI'
import { useAuth } from '../auth/auth-context'
import { authMessage, parseCallback, readLocal, safeReturn, writeLocal } from '../auth/auth-utils'
import { getSupabaseClient } from '../lib/supabase'
import { Button } from '../components/ui/Button'
import { LoadingState } from '../components/ui/States'
import { useToast } from '../context/toast-context'

type Result = { session: Session; recovery: boolean; confirmed: boolean }
type Callback = ReturnType<typeof parseCallback>
let exchange: { key: string; result: Promise<Result>; handled: boolean } | undefined

function exchangeOnce(key: string, callback: Callback): Promise<Result> {
  if (exchange?.key === key) {
    return exchange.handled ? Promise.reject({ code: 'flow_state_expired' }) : exchange.result
  }
  const client = getSupabaseClient()
  if (!client) return Promise.reject(new Error())
  const result = (async () => {
    if (callback.kind === 'code') {
      const { data, error } = await client.auth.exchangeCodeForSession(callback.code, { flowId: callback.flowId })
      if (error) throw error
      if (!data.session) throw new Error()
      return { session: data.session, recovery: 'redirectType' in data && data.redirectType === 'recovery', confirmed: false }
    }
    if (callback.kind === 'token') {
      const { data, error } = await client.auth.verifyOtp({ token_hash: callback.token, type: callback.type })
      if (error) throw error
      if (!data.session) throw new Error()
      return { session: data.session, recovery: callback.type === 'recovery', confirmed: callback.type !== 'recovery' }
    }
    throw new Error()
  })()
  exchange = { key, result, handled: false }
  return result
}

export default function AuthCallbackPage() {
  const { search, hash } = useLocation()
  const [input] = useState(() => ({ key: search + hash, callback: parseCallback(search, hash) }))
  const [started, start] = useState(input.callback.kind === 'code')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { setRecovery } = useAuth()
  const notify = useToast()
  const client = getSupabaseClient()
  useEffect(() => {
    if (input.key) history.replaceState(history.state, '', '/auth/callback')
  }, [input])
  useEffect(() => {
    if (!started || !client) return
    let active = true
    void exchangeOnce(input.key, input.callback).then(result => {
      if (!active) return
      if (exchange?.key === input.key) exchange.handled = true
      const next = safeReturn(readLocal('knowit-auth-return'))
      writeLocal('knowit-auth-return', null)
      setRecovery(result.recovery ? result.session : null)
      if (!result.recovery) notify(result.confirmed ? 'Email confirmed.' : 'Signed in.')
      navigate(result.recovery ? '/reset-password' : next, { replace: true })
    }, failure => {
      if (active) setError(authMessage(failure))
    })
    return () => { active = false }
  }, [client, input, navigate, notify, setRecovery, started])

  const rejected = !client ? 'Authentication is unavailable. Check the project configuration.'
    : input.callback.kind === 'rejected' ? 'Sign-in was cancelled, denied, or the link expired. Start again.'
    : input.callback.kind === 'invalid' ? 'This sign-in link is invalid or has already been used.' : error
  const recovery = input.callback.kind === 'token' && input.callback.type === 'recovery'
  return <AuthFrame title="Continue to Knowit" mascot="tuxedo-winking" text="Finish the requested sign-in or account action.">
    {rejected ? <div className="grid gap-4"><p role="alert">{rejected}</p><Link className="text-link" to="/login">Back to login</Link><Link className="text-link" to="/forgot-password">Request a reset link</Link><Link className="text-link" to="/auth/confirm">Request a confirmation link</Link></div>
      : started ? <LoadingState label="Verifying your link…" />
      : <Button onClick={() => start(true)}>{recovery ? 'Continue to reset password' : 'Confirm email'}</Button>}
  </AuthFrame>
}
