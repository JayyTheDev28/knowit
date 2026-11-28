import { useCallback, useRef, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { useToast } from '../context/toast-context'
import { AdminHeading, DataState } from './AdminUI'
import { adminClient, formatDate, resultOrThrow, useAdminData } from './admin-data'
import type { Settings } from './admin-types'

export function AdminSettingsPage() {
  const auth = useAuth()
  const notify = useToast()
  const [target, confirm] = useState<Settings | null>(null)
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const [error, setError] = useState('')
  const load = useCallback(async (signal: AbortSignal) => {
    return resultOrThrow(await adminClient().from('system_settings').select('*').eq('singleton', true).abortSignal(signal).single())
  }, [])
  const { data, loading, failed, refresh } = useAdminData(load)

  async function save() {
    if (!target || locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    try {
      const next = !target.maintenance_mode
      const row = resultOrThrow(await adminClient().from('system_settings').update({ maintenance_mode: next })
        .eq('id', target.id).eq('updated_at', target.updated_at).select('id').maybeSingle())
      if (!row) {
        setError('Settings changed. Close this dialog, refresh, and try again.')
        return
      }
      confirm(null)
      refresh()
      auth.reload()
      notify(next ? 'Maintenance mode enabled.' : 'Maintenance mode disabled.')
    } catch { setError('Settings could not be updated. Verify your admin access and try again.') }
    finally { locked.current = false; setBusy(false) }
  }

  return <>
    <AdminHeading title="System settings" description="Control workspace availability and review recorded configuration."
      actions={<Button variant="secondary" disabled={loading} onClick={refresh}>Refresh</Button>} />
    <DataState loading={loading} failed={failed} onRetry={refresh} label="system settings">
      {data && <>
        <section className="admin-section">
          <h2 className="text-lg">Maintenance mode</h2>
          <p className="max-w-2xl text-muted">Pauses learning data access, profile changes, and announcements for ordinary accounts. Authentication and the MFA-protected admin workspace remain available.</p>
          <p>Current state <strong>{data.maintenance_mode ? 'Enabled' : 'Disabled'}</strong></p>
          <p className="text-sm text-muted">Last updated {formatDate(data.updated_at)}</p>
          <div><Button variant={data.maintenance_mode ? 'secondary' : 'danger'} onClick={() => { setError(''); confirm(data) }}>
            {data.maintenance_mode ? 'Disable maintenance mode' : 'Enable maintenance mode'}
          </Button></div>
        </section>
        <section className="admin-section">
          <h2 className="text-lg">Feature controls</h2>
          <p className="text-muted">No application features currently use stored flags. Editing becomes available when a feature is wired to a flag.</p>
          {data.feature_flags && typeof data.feature_flags === 'object' && !Array.isArray(data.feature_flags) &&
            <dl className="admin-record">{Object.entries(data.feature_flags).filter(([, value]) => typeof value === 'boolean').map(([key, value]) =>
              <div key={key}><dt>{key}</dt><dd>{value ? 'True' : 'False'}</dd></div>)}</dl>}
        </section>
      </>}
    </DataState>
    <Dialog open={Boolean(target)} onClose={() => { if (!busy) confirm(null) }} title={target?.maintenance_mode ? 'Disable maintenance mode?' : 'Enable maintenance mode?'}>
      <p className="mb-4 text-muted">{target?.maintenance_mode
        ? 'Ordinary active accounts will regain access to their saved workspace.'
        : 'Ordinary active accounts will lose access to study data immediately. Administrators can still manage Knowit after MFA.'}</p>
      {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={busy} onClick={() => confirm(null)}>Cancel</Button>
        <Button variant={target?.maintenance_mode ? 'primary' : 'danger'} loading={busy} loadingLabel="Saving…" onClick={() => void save()}>
          {target?.maintenance_mode ? 'Disable maintenance mode' : 'Enable maintenance mode'}
        </Button>
      </div>
    </Dialog>
  </>
}
