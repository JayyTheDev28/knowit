import { useCallback, useState } from 'react'
import { Button, LinkButton } from '../components/ui/Button'
import { Select } from '../components/ui/Fields'
import { ActivityTable, AdminHeading, DataState, MetricList, TableRegion } from './AdminUI'
import { adminClient, formatCount, recentActivity, resultOrThrow, useAdminData } from './admin-data'
import type { Overview, Trend } from './admin-types'

const series = [
  { key: 'registrations', title: 'Registrations' },
  { key: 'reviewers', title: 'Reviewers created' },
  { key: 'questions', title: 'Questions created' },
  { key: 'completed_sessions', title: 'Completed study sessions' },
] as const

function TrendChart({ title, values, field, monthly }: {
  title: string; values: Trend[]; field: keyof Omit<Trend, 'date'>; monthly: boolean
}) {
  const max = values.reduce((peak, item) => Math.max(peak, item[field]), 0)
  const label = (date: string) => new Intl.DateTimeFormat(undefined, {
    month: 'short', ...(monthly ? { year: 'numeric' } : { day: 'numeric' }), timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'))
  return <figure className="admin-chart">
    <figcaption className="font-semibold">{title}</figcaption>
    {max === 0 ? <p className="py-4 text-sm text-muted">No activity in this period.</p> : <>
      <div className="admin-bars" aria-hidden="true">
        {values.map(point => <div key={point.date} title={`${label(point.date)} · ${formatCount(point[field])}`}>
          <span style={{ transform: `scaleY(${point[field] / max})` }} />
        </div>)}
      </div>
      <div className="flex justify-between gap-2 text-xs text-muted" aria-hidden="true">
        <span>{label(values[0].date)}</span>{values.length > 1 && <span>{label(values[values.length - 1].date)}</span>}
      </div>
      <details className="mt-3 text-sm">
        <summary className="min-h-11 cursor-pointer content-center text-link">View {title.toLowerCase()} data</summary>
        <TableRegion label={title + ' data'}><table className="admin-table">
          <caption className="sr-only">{title} by {monthly ? 'month' : 'day'} (UTC)</caption>
          <thead><tr><th scope="col">Date (UTC)</th><th scope="col" className="admin-number">Count</th></tr></thead>
          <tbody>{values.map(point => <tr key={point.date}><th scope="row">{label(point.date)}</th><td className="admin-number">{formatCount(point[field])}</td></tr>)}</tbody>
        </table></TableRegion>
      </details>
    </>}
  </figure>
}

export function AdminOverviewPage({ analytics = false }: { analytics?: boolean }) {
  const [days, setDays] = useState(30)
  const load = useCallback(async (signal: AbortSignal) => {
    const [metrics, activity] = await Promise.all([
      adminClient().rpc('admin_overview', { p_days: days }).abortSignal(signal),
      analytics ? Promise.resolve([]) : recentActivity(signal),
    ])
    return { metrics: resultOrThrow(metrics) as Overview, activity }
  }, [analytics, days])
  const { data, failed, loading, refresh } = useAdminData(load)
  const title = analytics ? 'Platform analytics' : 'Overview'
  const charts = analytics ? series : [series[0], series[3]]
  const metrics = data?.metrics

  return <>
    <AdminHeading title={title} accent={!analytics} description={analytics
      ? 'Explore registrations and learning activity without opening anyone’s study materials.'
      : 'Monitor account health, learning activity, and recent administrative changes.'} actions={<>
        <Select label="Reporting period" value={days} onChange={event => setDays(Number(event.target.value))}>
          <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={0}>All time</option>
        </Select>
        <Button variant="secondary" disabled={loading} onClick={refresh} className="self-end">Refresh</Button>
      </>} />
    <DataState loading={loading} failed={failed} onRetry={refresh} label="platform statistics">
      {metrics && <>
        <section className="admin-section" aria-labelledby="metrics-title">
          <h2 id="metrics-title" className="text-lg">Platform totals</h2>
          <MetricList items={[
            { label: 'Registered accounts', value: metrics.registered },
            { label: 'Active accounts', value: metrics.active, hint: 'Account status' },
            { label: 'Suspended accounts', value: metrics.suspended },
            { label: 'Reviewers', value: metrics.reviewers },
            { label: 'Questions', value: metrics.questions },
            { label: 'Completed study sessions', value: metrics.completed_sessions },
          ]} />
        </section>
        <section className="admin-section" aria-labelledby="period-title">
          <h2 id="period-title" className="text-lg">Activity in the selected period</h2>
          <MetricList items={[
            { label: days === 0 ? 'Recorded registrations' : 'New registrations', value: metrics.new_registrations },
            { label: 'Accounts with a sign-in', value: metrics.signed_in, hint: 'Based on the last recorded sign-in' },
          ]} />
          <p className="text-sm text-muted">Trends use UTC {days === 0 ? 'months' : 'days, including today'}.</p>
          <div className="admin-chart-grid">{charts.map(({ key, title }) =>
            <TrendChart key={key} field={key} title={title} values={metrics.trend ?? []} monthly={days === 0} />)}</div>
        </section>
        {!analytics && <section className="admin-section">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg">Recent administrative activity</h2><LinkButton variant="ghost" to="/admin/activity">View activity logs</LinkButton>
          </div>
          <ActivityTable rows={data.activity} />
        </section>}
      </>}
    </DataState>
  </>
}
