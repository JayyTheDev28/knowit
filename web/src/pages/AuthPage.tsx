import { useAuthAction } from '../auth/use-auth-action'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Fields'
import { AuthFrame, PasswordInput } from '../auth/AuthUI'
import { callbackUrl, normalizeName, passwordLength, safeReturn, validName, writeLocal } from '../auth/auth-utils'
import { useAuth } from '../auth/auth-context'
import { getSupabaseClient } from '../lib/supabase'

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register'
  const navigate = useNavigate()
  const { state } = useLocation()
  const auth = useAuth()
  const { dismissExpiry } = auth
  const [showExpiry] = useState(() => !registering && state?.sessionEnded === true && auth.expired)
  useEffect(() => { dismissExpiry() }, [dismissExpiry])
  const client = getSupabaseClient()
  const { pending, error, setError, run } = useAuthAction()
  const [issues, setIssues] = useState<Record<string, string>>({})
  const next = safeReturn(state?.returnTo)
  const clear = (name: string) => setIssues(current => ({ ...current, [name]: '' }))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client || pending) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const email = String(fields.get('email')).trim()
    const password = String(fields.get('password'))
    const name = normalizeName(String(fields.get('name') ?? ''))
    const errors: Record<string, string> = {}
    if (registering && !validName(name)) errors.name = 'Enter a display name of 1–80 characters.'
    if (!email || !(form.elements.namedItem('email') as HTMLInputElement).validity.valid) errors.email = 'Enter a valid email address.'
    if (registering ? password.length < passwordLength : !password) errors.password = registering ? 'Use at least 8 characters.' : 'Enter your password.'
    if (registering && password !== fields.get('confirm')) errors.confirm = 'The passwords do not match.'
    setIssues(errors)
    setError('')
    const first = Object.keys(errors)[0]
    if (first) { (form.elements.namedItem(first) as HTMLInputElement).focus(); return }

    void run('email', async () => {
      if (registering) {
        writeLocal('knowit-auth-return', next)
        const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: callbackUrl(), data: { display_name: name } } })
        if (error && error.code !== 'user_already_exists' && error.code !== 'email_exists') throw error
        if (!data.session) navigate('/auth/confirm', { replace: true, state: { email, sent: true, returnTo: next } })
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password })
        if (error?.code === 'email_not_confirmed') {
          navigate('/auth/confirm', { state: { email, returnTo: next } })
          return
        }
        if (error) throw error
      }
    })
  }

  return <AuthFrame title={registering ? 'Create your account' : 'Log in to Knowit'} mascot={registering ? 'tabby-waving' : 'tuxedo-waving'}
    motion={registering ? 'hop' : 'sway'}
    text={registering ? 'Set up a private space for your reviewers and study progress.' : 'Pick up where you left off in your personal study space.'}>
    {!registering && state?.sessionEnded === true && showExpiry && <p role="status" className="mb-4 text-muted">Your session ended. Log in to continue.</p>}
    {!client && <p role="alert" className="mb-4 text-muted">{auth.error}</p>}
    <Button variant="secondary" className="google-sign-in" disabled={!client || Boolean(pending)} loading={pending === 'google'} loadingLabel="Opening Google…" onClick={() => {
      if (!client) return
      void run('google', async () => {
        writeLocal('knowit-auth-return', next)
        const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl(), skipBrowserRedirect: true } })
        if (error) throw error
        if (!data.url) throw new Error()
        window.location.assign(data.url)
      }, true)
    }}><span className="google-mark" aria-hidden="true"><img src="/brand/google-sign-in-icon.png" alt="" width="40" height="40" /></span>Continue with Google</Button>
    <div className="auth-divider">or use email</div>
    <form noValidate onSubmit={submit}>
      <fieldset className="grid gap-4" disabled={!client || Boolean(pending)}>
        <legend className="sr-only">Use email and password</legend>
        {registering && <Input required label="Display name" name="name" autoComplete="nickname" maxLength={160} error={issues.name} onChange={() => clear('name')} />}
        <Input required label="Email address" type="email" name="email" autoComplete="email" error={issues.email} onChange={() => clear('email')} />
        <PasswordInput required label="Password" name="password" hint={registering ? 'Use at least 8 characters.' : undefined} autoComplete={registering ? 'new-password' : 'current-password'} error={issues.password} onChange={() => clear('password')} />
        {registering && <PasswordInput required label="Confirm password" name="confirm" autoComplete="new-password" error={issues.confirm} onChange={() => clear('confirm')} />}
        {error && <p role="alert" className="text-sm">{error}</p>}
        <Button type="submit" loading={pending === 'email'} loadingLabel={registering ? 'Creating account…' : 'Logging in…'}>{registering ? 'Create account' : 'Log in'}</Button>
      </fieldset>
    </form>
    <div className="mt-5 flex flex-wrap gap-4 text-sm">
      {!registering && <Link className="text-link" to="/forgot-password">Forgot password?</Link>}
      <Link className="text-link" state={{ returnTo: next }} to={registering ? '/login' : '/register'}>{registering ? 'Log in' : 'Create an account'}</Link>
    </div>
  </AuthFrame>
}
