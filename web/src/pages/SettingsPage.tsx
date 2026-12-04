import { Link } from 'react-router'
import { useState } from 'react'
import { PageHeading } from '../components/PageHeading'
import { Mascot } from '../components/Mascot'
import { Checkbox, Select } from '../components/ui/Fields'
import { useTheme } from '../context/theme-context'
import { useToast } from '../context/toast-context'
import { useAuth } from '../auth/auth-context'
import { Button } from '../components/ui/Button'
import { ProfileForm } from './ProfileForm'

export default function SettingsPage() {
  const { preference, setPreference } = useTheme()
  const notify = useToast()
  const { account, reload } = useAuth()
  const [reduceMotion, setReduceMotion] = useState(() => document.documentElement.dataset.motion === 'reduced')
  return <>
    <div className="settings-heading" data-mascot-host>
      <PageHeading title="Settings" description="Make your study space comfortable for you." />
      <Mascot variant="tabby-sitting" size="small" placement="empty" motion="slide" reaction="hover" />
    </div>
    <Link className="text-link" to="/app/help">Help &amp; Tutorials</Link>
    <section className="grid gap-6 border-t border-line py-7 sm:grid-cols-2">
      <div><h2 className="text-xl">Appearance</h2><p className="mt-3 max-w-sm text-sm text-muted">Choose a theme, or let Knowit follow your device. This preference stays in this browser when browser storage is available.</p></div>
      <div className="max-w-sm"><Select label="Theme" value={preference} onChange={event => {
        const next = event.target.value
        if (next === 'system' || next === 'light' || next === 'dark') {
          setPreference(next)
          notify(`Theme changed to ${next === 'system' ? 'follow your device' : next}.`)
        }
      }}><option value="system">Use device setting</option><option value="light">Light</option><option value="dark">Dark</option></Select></div>
    </section>
    <section className="grid gap-4 border-t border-line py-7 sm:grid-cols-2">
      <div><h2 className="text-xl">Motion</h2><p className="mt-3 max-w-sm text-sm text-muted">Knowit also follows your device’s reduced-motion setting.</p></div>
      <Checkbox label="Reduce animations" hint="Keep the logo and interface still in this browser." checked={reduceMotion} onChange={event => {
        const reduced = event.target.checked
        document.documentElement.dataset.motion = reduced ? 'reduced' : 'system'
        try { localStorage.setItem('knowit-motion', reduced ? 'reduced' : 'system') } catch { /* Apply for the current page session. */ }
        setReduceMotion(reduced)
      }} />
    </section>
    <section className="grid gap-6 border-t border-line py-7 sm:grid-cols-2">
      <div><h2 className="text-xl">Your profile</h2><p className="mt-3 max-w-sm text-sm text-muted">Choose the display name for your Knowit account.</p></div>
      {account?.profile ? <ProfileForm key={account.profile.id} profile={account.profile} />
        : <div><p role="status" className="mb-3">Your account profile is unavailable. Retry or contact support if the problem continues.</p><Button variant="secondary" onClick={reload}>Retry profile</Button></div>}
    </section>
  </>
}
