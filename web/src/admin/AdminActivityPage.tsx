import { useCallback, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../components/ui/Button'
import { Input, Select } from '../components/ui/Fields'
import { ActivityTable, AdminHeading, DataState, Pagination } from './AdminUI'
import { actions, adminClient, pageSize, resultOrThrow, useAdminData, uuidPattern } from './admin-data'

function nextDate(value: string) {
  return new Date(new Date(value + 'T00:00:00Z').getTime() + 86_400_000).toISOString()
}

export function AdminActivityPage() {
  const [params] = useSearchParams()
  const initialSearch = params.get('search')?.slice(0, 80) ?? ''
  const [filters, setFilters] = useState({ search: initialSearch, action: 'all', from: '', until: '', offset: 0 })
  const [filterError, setFilterError] = useState('')
  const load = useCallback(async (signal: AbortSignal) => {
    const { search, action, from, until, offset } = filters
    let query = adminClient().from('admin_activity_logs').select('*', { count: 'exact' })
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize - 1).abortSignal(signal)
    if (search) {
      if (uuidPattern.test(search)) query = query.or(`actor_user_id.eq.${search},subject_id.eq.${search}`)
      else {
        const match = Object.entries(actions).filter(([key, name]) => key.includes(search) || name.toLowerCase().includes(search)).map(([key]) => key)
        if (!match.length) return { rows: [], total: 0 }
        query = query.in('event', match)
      }
    }
    if (action !== 'all') query = query.eq('event', action)
    if (from) query = query.gte('created_at', from + 'T00:00:00Z')
    if (until) query = query.lt('created_at', nextDate(until))
    const result = await query
    return { rows: resultOrThrow(result) ?? [], total: result.count ?? 0 }
  }, [filters])
  const { data, failed, loading, refresh } = useAdminData(load)

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const from = String(fields.get('from')), until = String(fields.get('until'))
    if (from && until && from > until) { setFilterError('The end date must be on or after the start date.'); return }
    setFilterError('')
    setFilters({ search: String(fields.get('search')).trim().toLowerCase(), action: String(fields.get('action')), from, until, offset: 0 })
  }

  return <>
    <AdminHeading title="Activity logs" description="Review recorded administrative changes. Date filters use UTC."
      actions={<Button variant="secondary" disabled={loading} onClick={refresh}>Refresh</Button>} />
    <form className="admin-filters" onSubmit={search}>
      <Input name="search" type="search" label="Action or full record ID" defaultValue={initialSearch} maxLength={80} />
      <Select name="action" label="Action"><option value="all">All actions</option>
        {Object.entries(actions).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select>
      <Input name="from" type="date" label="From" />
      <Input name="until" type="date" label="Through" error={filterError} />
      <Button variant="secondary" type="submit">Apply filters</Button>
    </form>
    <DataState loading={loading} failed={failed} onRetry={refresh} label="activity records">
      {data && <section className="admin-section">
        <ActivityTable rows={data.rows} />
        <Pagination offset={filters.offset} total={data.total} size={pageSize} change={offset => setFilters(previous => ({ ...previous, offset }))} />
      </section>}
    </DataState>
  </>
}
