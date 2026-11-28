import { useCallback, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Button, LinkButton } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Input, Select } from '../components/ui/Fields'
import { useAuth } from '../auth/auth-context'
import { useToast } from '../context/toast-context'
import { ActivityTable, AdminHeading, DataState, MetricList, Pagination, TableRegion } from './AdminUI'
import { adminClient, formatDate, pageSize, resultOrThrow, useAdminData, uuidPattern } from './admin-data'
import type { AccountDetail, AccountStatus, UserPage } from './admin-types'

export function AdminUsersPage() {
  const [filters, setFilters] = useState({ search: '', role: 'all', status: 'all', sort: 'newest', offset: 0 })
  const load = useCallback(async (signal: AbortSignal) => {
    const { search, role, status, sort, offset } = filters
    return resultOrThrow(await adminClient().rpc('admin_users', {
      p_search: search, p_role: role, p_status: status, p_sort: sort, p_offset: offset, p_limit: pageSize,
    }).abortSignal(signal)) as UserPage
  }, [filters])
  const { data, loading, failed, refresh } = useAdminData(load)

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setFilters({ search: String(fields.get('search')).trim(), role: String(fields.get('role')), status: String(fields.get('status')), sort: String(fields.get('sort')), offset: 0 })
  }

  return <>
    <AdminHeading title="User management" description="Find accounts, review aggregate activity, and manage account access."
      actions={<Button variant="secondary" disabled={loading} onClick={refresh}>Refresh</Button>} />
    <form className="admin-filters" onSubmit={search}>
      <Input label="Name, email, or account ID" name="search" type="search" maxLength={160} />
      <Select label="Role" name="role"><option value="all">All roles</option><option value="user">User</option><option value="admin">Admin</option></Select>
      <Select label="Status" name="status"><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></Select>
      <Select label="Sort by" name="sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="sign_in">Last sign-in</option><option value="name">Name</option></Select>
      <Button type="submit" variant="secondary">Apply filters</Button>
    </form>
    <DataState loading={loading} failed={failed} onRetry={refresh} label="accounts">
      {data && <section className="admin-section">
        {data.rows.length ? <TableRegion label="User accounts"><table className="admin-table">
          <caption className="sr-only">User accounts matching the applied filters</caption>
          <thead><tr><th scope="col">Account</th><th scope="col">Provider</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Registered</th><th scope="col">Last sign-in</th></tr></thead>
          <tbody>{data.rows.map(row => <tr key={row.id}>
            <th scope="row"><Link className="text-link" to={`/admin/users/${row.id}`}>{row.display_name || row.email || 'Unnamed account'}</Link>
              {row.display_name && row.email && <span className="mt-1 block text-sm font-normal text-muted">{row.email}</span>}</th>
            <td>{row.provider ?? 'Unavailable'}</td><td className="capitalize">{row.role}</td><td className="capitalize">{row.status}</td>
            <td>{formatDate(row.created_at)}</td><td>{formatDate(row.last_sign_in_at)}</td>
          </tr>)}</tbody>
        </table></TableRegion> : <p className="admin-empty">No accounts match this search. Change the filters to try again.</p>}
        <Pagination offset={filters.offset} total={data.total} size={pageSize} change={offset => setFilters(previous => ({ ...previous, offset }))} />
      </section>}
    </DataState>
  </>
}

export function AdminUserDetailPage() {
  const { userId } = useParams()
  const { session } = useAuth()
  const notify = useToast()
  const [confirming, confirm] = useState<AccountStatus | null>(null)
  const [saving, setSaving] = useState(false)
  const locked = useRef(false)
  const [error, setError] = useState('')
  const load = useCallback(async (signal: AbortSignal) => {
    if (!userId || !uuidPattern.test(userId)) return null
    return resultOrThrow(await adminClient().rpc('admin_user_detail', { p_user_id: userId }).abortSignal(signal)) as AccountDetail | null
  }, [userId])
  const { data, loading, failed, refresh } = useAdminData(load)

  async function changeStatus() {
    if (!data || !confirming || locked.current || data.role !== 'user' || session?.user.id === data.id) return
    locked.current = true
    setSaving(true)
    setError('')
    try {
      resultOrThrow(await adminClient().rpc('set_account_status', { target_user_id: data.id, new_status: confirming }))
      notify(confirming === 'suspended' ? 'Account suspended.' : 'Account restored.')
      confirm(null)
      refresh()
    } catch { setError('The change could not be saved. Verify your admin access and try again.') }
    finally { locked.current = false; setSaving(false) }
  }

  return <>
    <LinkButton to="/admin/users" variant="ghost" className="mb-3">Back to users</LinkButton>
    <AdminHeading title="Account details" description="Review account information and aggregate learning activity." />
    <DataState loading={loading} failed={failed} onRetry={refresh} label="account details">
      {data ? <>
        <section className="admin-section">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="break-all text-lg">{data.display_name || data.email || 'Unnamed account'}</h2>
            {data.role === 'user' && session?.user.id !== data.id && <Button variant={data.status === 'active' ? 'danger' : 'secondary'}
              onClick={() => { setError(''); confirm(data.status === 'active' ? 'suspended' : 'active') }}>
              {data.status === 'active' ? 'Suspend account' : 'Restore account'}
            </Button>}
          </div>
          <dl className="admin-record">
            <div><dt>Email</dt><dd>{data.email || 'Unavailable'}</dd></div>
            <div><dt>Account ID</dt><dd><code>{data.id}</code></dd></div>
            <div><dt>Provider</dt><dd>{data.provider ?? 'Unavailable'}</dd></div>
            <div><dt>Role</dt><dd className="capitalize">{data.role}</dd></div>
            <div><dt>Status</dt><dd className="capitalize">{data.status}</dd></div>
            <div><dt>Registered</dt><dd>{formatDate(data.created_at)}</dd></div>
            <div><dt>Last sign-in</dt><dd>{formatDate(data.last_sign_in_at)}</dd></div>
          </dl>
        </section>
        <section className="admin-section"><h2 className="text-lg">Learning activity</h2>
          <MetricList items={[{ label: 'Reviewers', value: data.reviewers }, { label: 'Study sessions', value: data.study_sessions },
            { label: 'Completed sessions', value: data.completed_sessions }]} />
        </section>
        <section className="admin-section"><h2 className="text-lg">Recent account history</h2><ActivityTable rows={data.activity} label="Recent account history" /></section>
      </> : <p className="admin-empty">This account could not be found.</p>}
    </DataState>
    <Dialog open={Boolean(confirming)} onClose={() => { if (!saving) confirm(null) }}
      title={confirming === 'suspended' ? 'Suspend account?' : 'Restore account?'}>
      {data && <p className="mb-3 break-all"><strong>{data.email || data.display_name || data.id}</strong></p>}
      <p className="mb-4 text-muted">{confirming === 'suspended'
        ? 'This account will lose access to the learning workspace, including in existing sessions. Saved study data will be preserved.'
        : 'This account will regain access to its saved study data when the workspace is available.'}</p>
      {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={saving} onClick={() => confirm(null)}>Cancel</Button>
        <Button variant={confirming === 'suspended' ? 'danger' : 'primary'} loading={saving} onClick={() => void changeStatus()}>
          {confirming === 'suspended' ? 'Suspend account' : 'Restore account'}
        </Button>
      </div>
    </Dialog>
  </>
}
