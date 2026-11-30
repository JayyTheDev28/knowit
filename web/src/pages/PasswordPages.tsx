import { useAuthAction } from '../auth/use-auth-action'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AuthFrame, PasswordInput, SignOutButton } from '../auth/AuthUI'
import { callbackUrl, passwordLength, readLocal, writeLocal } from '../auth/auth-utils'
import { useAuth } from '../auth/auth-context'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Fields'
import { LoadingState } from '../components/ui/States'
import { useToast } from '../context/toast-context'
import { getSupabaseClient } from '../lib/supabase'

const secondsRemaining = (until: number) => Math.max(0, Math.min(60, Math.ceil((until - Date.now()) / 1000)))

export function EmailLinkPage({ confirmation = false }: { confirmation?: boolean }) {
  const { state } = useLocation()
  const auth = useAuth()
  const client = getSupabaseClient()
  const cooldownKey = confirmation ? 'knowit-confirm-cooldown' : 'knowit-recovery-cooldown'
  const [remaining, setRemaining] = useState(() => state?.sent ? 60 : secondsRemaining(Number(readLocal(cooldownKey)) || 0))
  const cooldown = useRef(0)
  const [sent, setSent] = useState(Boolean(state?.sent))
  const action = useAuthAction()

  useEffect(() => {
    if (state?.sent && !cooldown.current) {
      cooldown.current = Date.now() + 60_000
      writeLocal(cooldownKey, String(cooldown.current))
    }
    const timer = window.setInterval(() => {
      setRemaining(secondsRemaining(Math.max(cooldown.current, Number(readLocal(cooldownKey)) || 0)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldownKey, state?.sent])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client || remaining) return
    const email = String(new FormData(event.currentTarget).get('email')).trim()
    void action.run('email', async () => {
      const redirectTo = callbackUrl()
      const { error } = confirmation
        ? await client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo } })
        : await client.auth.resetPasswordForEmail(email, { redirectTo })
      if (error && error.code !== 'user_not_found' && error.code !== 'email_already_confirmed') throw error
      setSent(true)
      setRemaining(60)
      cooldown.current = Date.now() + 60_000
      writeLocal(cooldownKey, String(cooldown.current))
    })
  }

  return <AuthFrame title={confirmation ? 'Confirm your email' : 'Forgot your password?'} mascot={confirmation ? 'tabby-sitting' : 'tuxedo-thinking'} text={confirmation
    ? 'Check your inbox for a confirmation link. You can request another link below.'
    : 'Enter your email address to request a password reset link.'}>
    {sent && <p role="status" className="mb-4 text-sm">If this address is eligible, an email is on its way. Check your spam folder if it does not arrive.</p>}
    {!client && <p role="alert" className="mb-4">{auth.error}</p>}
    <form onSubmit={submit} className="grid gap-4">
      <Input label="Email address" type="email" name="email" autoComplete="email" required defaultValue={typeof state?.email === 'string' ? state.email : ''} disabled={!client || Boolean(action.pending)} />
      {action.error && <p role="alert" className="text-sm">{action.error}</p>}
      <Button type="submit" disabled={!client || remaining > 0} loading={Boolean(action.pending)} loadingLabel="Sending…">{remaining ? `Try again in ${remaining}s` : confirmation ? 'Resend confirmation' : 'Send reset link'}</Button>
    </form>
    <Link className="text-link mt-5 inline-block" to="/login" state={{ returnTo: state?.returnTo }}>Back to login</Link>
  </AuthFrame>
}

export function ResetPasswordPage() {
  const auth = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const action = useAuthAction()
  const [issues, setIssues] = useState({ password: '', confirm: '' })
  const client = getSupabaseClient()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client || !auth.recovery) return
    const fields = new FormData(event.currentTarget)
    const password = String(fields.get('password'))
    const errors = { password: password.length < passwordLength ? 'Use at least 8 characters.' : '', confirm: password !== fields.get('confirm') ? 'The passwords do not match.' : '' }
    setIssues(errors)
    if (errors.password || errors.confirm) return
    void action.run('update', async () => {
      const { error } = await client.auth.updateUser({ password })
      if (error) throw error
      auth.setRecovery(null)
      notify('Password updated.')
      navigate('/app', { replace: true })
    })
  }

  return <AuthFrame title="Reset your password" mascot="tuxedo-laptop" text="Choose a new password for your Knowit account.">
    {auth.initializing ? <LoadingState label="Checking your recovery session…" />
      : auth.recovery && client ? <>
        <form className="grid gap-4" noValidate onSubmit={submit}>
          <PasswordInput required autoComplete="new-password" label="New password" name="password" error={issues.password} hint="Use at least 8 characters." />
          <PasswordInput required autoComplete="new-password" label="Confirm new password" name="confirm" error={issues.confirm} />
          {action.error && <p role="alert">{action.error}</p>}
          <Button type="submit" loading={Boolean(action.pending)} loadingLabel="Updating…">Update password</Button>
        </form>
        <div className="mt-4"><SignOutButton /></div>
      </> : <><p role="alert">This recovery session is missing or has expired.</p><Link className="text-link mt-4 inline-block" to="/forgot-password">Request a new reset link</Link></>}
  </AuthFrame>
}
