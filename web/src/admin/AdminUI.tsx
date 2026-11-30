import type { ReactNode } from 'react'
import { PageHeading } from '../components/PageHeading'
import { AnimatedCount } from '../components/AnimatedCount'
import { DashboardScene } from '../components/DashboardScene'
import { Button } from '../components/ui/Button'
import { ErrorState, LoadingState } from '../components/ui/States'
import { actions, describeActivity, formatCount, formatDate } from './admin-data'
import type { Activity } from './admin-types'

export function AdminHeading({ title, description, actions, accent = false }: {
  title: string; description: string; actions?: ReactNode; accent?: boolean
}) {
  const heading = <div className="admin-heading">
    <PageHeading title={title} description={description} />
    {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
  </div>
  return accent ? <DashboardScene variant="ledger">{heading}</DashboardScene> : heading
}

export function DataState({ loading, failed, onRetry, children, label }: {
  loading: boolean; failed: boolean; onRetry: () => void; children: ReactNode; label: string
}) {
  if (loading) return <LoadingState label={`Loading ${label}…`} />
  if (failed) return <ErrorState description={`Knowit could not load ${label}. Refresh or verify your admin access and try again.`} onRetry={onRetry} />
  return children
}

export function TableRegion({ label, children }: { label: string; children: ReactNode }) {
  return <div className="admin-table-region" role="region" aria-label={label} tabIndex={0}>{children}</div>
}

export function Pagination({ offset, total, size, change }: { offset: number; total: number; size: number; change: (value: number) => void }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
    <p className="text-sm text-muted" role="status">{total ? `${Math.min(offset + 1, total)}–${Math.min(offset + size, total)} of ${formatCount(total)}` : 'No results'}</p>
    <nav aria-label="Pagination" className="flex flex-wrap gap-2">
      <Button variant="secondary" disabled={offset === 0} onClick={() => change(Math.max(0, offset - size))}>Previous</Button>
      <Button variant="secondary" disabled={offset + size >= total} onClick={() => change(offset + size)}>Next</Button>
    </nav>
  </div>
}

export function MetricList({ items }: { items: { label: string; value: number | string; hint?: string }[] }) {
  return <dl className="admin-metrics">
    {items.map(({ label, value, hint }) => <div key={label}>
      <dt>{label}</dt><dd>{typeof value === 'number' ? <AnimatedCount value={value} /> : value}</dd>
      {hint && <dd className="admin-metric-hint">{hint}</dd>}
    </div>)}
  </dl>
}

export function ActivityTable({ rows, label = 'Administrative activity' }: { rows: Activity[]; label?: string }) {
  if (!rows.length) return <p className="admin-empty">There are no matching activity records.</p>
  return <TableRegion label={label}><table className="admin-table">
    <caption className="sr-only">{label}</caption>
    <thead><tr><th scope="col">Action</th><th scope="col">Actor</th><th scope="col">Affected record</th><th scope="col">Change</th><th scope="col">When</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.id}>
      <th scope="row">{actions[row.event as keyof typeof actions] ?? row.event}</th>
      <td>{row.actor_user_id ? <code className="admin-id">{row.actor_user_id}</code> : row.source === 'database' ? 'Trusted database operation' : 'Removed account'}</td>
      <td><code className="admin-id">{row.subject_id}</code></td>
      <td>{describeActivity(row)}</td>
      <td><time dateTime={row.created_at}>{formatDate(row.created_at)}</time></td>
    </tr>)}</tbody>
  </table></TableRegion>
}
