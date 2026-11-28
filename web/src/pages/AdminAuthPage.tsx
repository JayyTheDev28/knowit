import { useAuthAction } from '../auth/use-auth-action'
import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { AuthFrame, SignOutButton } from '../auth/AuthUI'
import { useAuth } from '../auth/auth-context'
import { Button, LinkButton } from '../components/ui/Button'
import { Input } from '../components/ui/Fields'
import { LoadingState } from '../components/ui/States'
import { getSupabaseClient } from '../lib/supabase'

type Factor = { id: string; label: string }
type Enrollment = { id: string; code: string; secret: string }

export function MfaPage() {
  const auth = useAuth()
  const client = getSupabaseClient()
  const action = useAuthAction()
  const [factors, setFactors] = useState<Factor[] | null>(null)
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
  const [selected, setSelected] = useState('')
  const [attempt, retry] = useState(0)
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null)

  useEffect(() => {
    if (!client) return
    let active = true
    void Promise.all([client.auth.mfa.listFactors(), client.auth.mfa.getAuthenticatorAssuranceLevel()])
      .then(([list, assurance]) => {
        if (!active) return
        if (list.error || assurance.error) throw list.error || assurance.error
        setFactors(list.data.totp.map(f => ({ id: f.id, label: f.friendly_name ?? 'Authenticator app' })))
      }).catch(() => { if (active) setFailedAttempt(attempt) })
    return () => { active = false }
  }, [attempt, client])

  const needsEnrollment = factors?.length === 0
  const factorId = enrollment?.id ?? (selected || factors?.[0]?.id)
  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!client || !factorId) return
    const code = String(new FormData(event.currentTarget).get('code')).trim()
    if (!/^\d{6}$/.test(code)) { action.setError('Enter the six-digit code from your authenticator.'); return }
    void action.run('verify', async () => {
      const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code })
      if (error) throw error
      setEnrollment(null)
      auth.reload()
    })
  }

  return <AuthFrame title={needsEnrollment ? 'Set up administrator MFA' : 'Verify administrator sign-in'} text={needsEnrollment
    ? 'Use a TOTP authenticator app to protect your administrator account.'
    : 'Use a current code from your authenticator to open the administrator area.'}>
    {failedAttempt === attempt ? <div className="grid gap-4"><p role="alert">Knowit could not load your enrolled factors.</p><Button variant="secondary" onClick={() => retry(v => v + 1)}>Try again</Button></div>
      : !factors ? <LoadingState label="Checking your authenticator…" />
      : needsEnrollment && !enrollment ? <Button loading={Boolean(action.pending)} loadingLabel="Preparing setup…" onClick={() => {
        if (!client) return
        void action.run('enroll', async () => {
          const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', issuer: 'Knowit' })
          if (error) throw error
          if (!data.totp.qr_code.startsWith('data:image/svg+xml;utf-8,')) throw new Error()
          setEnrollment({ id: data.id, code: data.totp.qr_code, secret: data.totp.secret })
        })
      }}>Set up an authenticator</Button>
      : <form className="grid gap-4" onSubmit={verify}>
        {enrollment && <div className="grid gap-3">
          <p>Scan this code in your authenticator app, then enter the six digits it displays.</p>
          <img src={enrollment.code} className="bg-white p-2" alt="Scan this setup QR code with your authenticator app" width="184" height="184" />
          <details><summary className="cursor-pointer">Enter a setup key manually</summary><code className="mt-2 block break-all">{enrollment.secret}</code></details>
        </div>}
        {factors.length > 1 && <label className="field-label">Authenticator
          <select className="control" value={factorId} onChange={event => setSelected(event.target.value)}>
            {factors.map((factor, i) => <option key={factor.id} value={factor.id}>{factor.label} {i + 1}</option>)}
          </select>
        </label>}
        <Input required label="Authenticator code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} />
        <Button type="submit" loading={action.pending === 'verify'} loadingLabel="Verifying…">Verify code</Button>
      </form>}
    {action.error && <p role="alert" className="mt-4">{action.error}</p>}
    <div className="mt-5 flex flex-wrap gap-3"><LinkButton variant="ghost" to="/app">Back to study space</LinkButton><SignOutButton /></div>
  </AuthFrame>
}

export function SuspendedPage() {
  const auth = useAuth()
  if (auth.initializing || auth.signingOut || auth.authorizationLoading) return <LoadingState label="Checking account status…" />
  if (!auth.session) return <Navigate to="/login" replace />
  if (auth.account?.access.status === 'active') return <Navigate to="/app" replace />
  return <AuthFrame title={auth.account ? 'Account suspended' : 'Account status unavailable'} text={auth.account
    ? 'This account cannot access the study space while suspended. If your access has been restored, check your status again.'
    : 'Knowit could not verify your account status. You can retry or sign out.'}>
    <div className="flex flex-wrap gap-3"><Button variant="secondary" onClick={auth.reload}>Check account status</Button><SignOutButton /></div>
  </AuthFrame>
}

export function AdminPage() {
  return <AuthFrame title="Knowit administration" text="Your administrator access and multi-factor verification are confirmed.">
    <p>The full administration workspace is planned for Phase 4.1.</p>
    <div className="mt-5 flex flex-wrap gap-3"><LinkButton variant="secondary" to="/app">Back to study space</LinkButton><SignOutButton /></div>
  </AuthFrame>
}
