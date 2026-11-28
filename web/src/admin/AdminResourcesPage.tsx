import { useCallback } from 'react'
import { Button } from '../components/ui/Button'
import { AdminHeading, DataState, MetricList } from './AdminUI'
import { adminClient, resultOrThrow, useAdminData } from './admin-data'
import type { ResourceCounts } from './admin-types'

const records = [
  ['profiles', 'Profiles'], ['folders', 'Folders'], ['reviewers', 'Reviewers'], ['reviewer_sections', 'Reviewer sections'],
  ['questions', 'Questions'], ['question_progress', 'Question progress'], ['study_sessions', 'Study sessions'],
  ['study_answers', 'Study answers'], ['announcements', 'Announcements'], ['admin_activity', 'Audit records'],
] as const
const fileSize = (bytes: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(bytes / 1024 ** 2) + ' MiB'

export function AdminResourcesPage() {
  const load = useCallback(async (signal: AbortSignal) => {
    return resultOrThrow(await adminClient().rpc('admin_resources').abortSignal(signal)) as ResourceCounts
  }, [])
  const { data, failed, loading, refresh } = useAdminData(load)

  return <>
    <AdminHeading title="Resource monitoring" description="Check measured application usage and find provider billing and deployment reports."
      actions={<Button variant="secondary" disabled={loading} onClick={refresh}>Refresh</Button>} />
    <DataState loading={loading} failed={failed} onRetry={refresh} label="resource usage">
      {data && <>
        <section className="admin-section">
          <h2 className="text-lg">Measured database usage</h2>
          <MetricList items={[
            { label: 'Current PostgreSQL database', value: data.database_bytes === null ? 'Unavailable' : fileSize(data.database_bytes), hint: 'Includes database objects and indexes' },
            { label: 'Authentication accounts', value: data.auth_accounts },
          ]} />
          <h3 className="font-semibold">Application records</h3>
          <MetricList items={records.map(([key, label]) => ({ label, value: data[key] }))} />
        </section>
      </>}
    </DataState>
    <section className="admin-section">
      <h2 className="text-lg">Provider dashboards</h2>
      <dl className="admin-record">
        <div><dt>Supabase usage and billing</dt><dd>Provider disk, traffic, and plan usage are available in the <a className="text-link" href="https://supabase.com/dashboard">Supabase Dashboard</a>.</dd></div>
        <div><dt>Cloudflare Pages</dt><dd>Builds and deployments are available under Workers &amp; Pages in the <a className="text-link" href="https://dash.cloudflare.com/">Cloudflare Dashboard</a>.</dd></div>
        <div><dt>AI usage</dt><dd>Unavailable until Knowit adds AI integration.</dd></div>
      </dl>
    </section>
  </>
}
