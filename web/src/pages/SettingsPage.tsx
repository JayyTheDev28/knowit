import { useState } from 'react'
import { PageHeading } from '../components/PageHeading'
import { Checkbox, Select } from '../components/ui/Fields'
import { useTheme } from '../context/theme-context'
import { useToast } from '../context/toast-context'

export default function SettingsPage() {
  const { preference, setPreference } = useTheme()
  const notify = useToast()
  const [reduceMotion, setReduceMotion] = useState(() => document.documentElement.dataset.motion === 'reduced')
  return <>
    <PageHeading title="Settings" description="Make your study space comfortable for you." />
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
    <section className="border-t border-line py-7"><h2 className="text-xl">Account and study preferences</h2><p className="mt-3 max-w-2xl text-muted">Profile details, reminders, and other study preferences will be available when accounts and study tools are ready.</p></section>
  </>
}
