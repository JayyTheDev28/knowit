import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button, LinkButton } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Input, Select, Textarea } from '../components/ui/Fields'
import { useToast } from '../context/toast-context'
import { AdminHeading, DataState, Pagination, TableRegion } from './AdminUI'
import { adminClient, formatDate, pageSize, resultOrThrow, useAdminData } from './admin-data'
import type { Announcement } from './admin-types'

type AnnouncementDraft = { title: string; body: string; status: string; visible_from: string; visible_until: string | null }

function localDate(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function visibility(row: Announcement) {
  if (row.status !== 'published') return row.status
  const now = Date.now()
  if (new Date(row.visible_from).getTime() > now) return 'scheduled'
  if (row.visible_until && new Date(row.visible_until).getTime() <= now) return 'ended'
  return 'published'
}

function AnnouncementEditor({ announcement, onClose, onSaved }: {
  announcement: Announcement | null; onClose: () => void; onSaved: () => void
}) {
  const [stage, preview] = useState<AnnouncementDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const locked = useRef(false)
  const previewControl = useRef<HTMLButtonElement>(null)
  const editorControl = useRef<HTMLButtonElement>(null)
  const [error, setError] = useState('')
  const notify = useToast()
  const fromLocal = localDate(announcement?.visible_from)
  const untilLocal = localDate(announcement?.visible_until)

  useEffect(() => { if (stage) previewControl.current?.focus() }, [stage])

  async function save(draft: AnnouncementDraft) {
    if (locked.current) return
    locked.current = true
    setSaving(true)
    setError('')
    try {
      const client = adminClient()
      const result = announcement
        ? await client.from('platform_announcements').update(draft)
          .eq('id', announcement.id).eq('updated_at', announcement.updated_at).select('id').maybeSingle()
        : await client.from('platform_announcements').insert(draft).select('id').maybeSingle()
      if (!resultOrThrow(result)) {
        setError('This announcement changed. Close the editor, refresh the list, and try again.')
        return
      }
      notify(draft.status === 'published' ? 'Publication saved.' : 'Announcement saved.')
      onSaved()
    } catch { setError('The announcement could not be saved. Check your access and try again.') }
    finally { locked.current = false; setSaving(false) }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = String(fields.get('title')).trim(), body = String(fields.get('body')).trim()
    const status = String(fields.get('status'))
    const from = String(fields.get('from')), until = String(fields.get('until'))
    const start = from && from === fromLocal ? announcement?.visible_from : from
    const end = until && until === untilLocal ? announcement?.visible_until : until
    const startTime = start ? new Date(start).getTime() : Date.now()
    const endTime = end ? new Date(end).getTime() : null
    if (!title || !body) { setError('Enter a title and message.'); return }
    if (!Number.isFinite(startTime) || (endTime !== null && (!Number.isFinite(endTime) || endTime <= startTime))) {
      setError('The end time must be later than the start time.')
      return
    }
    const draft = { title, body, status, visible_from: new Date(startTime).toISOString(), visible_until: endTime === null ? null : new Date(endTime).toISOString() }
    setError('')
    if (status === 'published') preview(draft)
    else void save(draft)
  }

  return <Dialog open onClose={() => { if (!saving) onClose() }} title={stage ? 'Preview announcement' : announcement ? 'Edit announcement' : 'New announcement'}>
    {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
    <form className="grid gap-4" onSubmit={submit} hidden={Boolean(stage)} inert={Boolean(stage)}>
      <Input name="title" label="Title" maxLength={160} defaultValue={announcement?.title} required />
      <Textarea name="body" label="Message" rows={5} maxLength={5000} defaultValue={announcement?.body} required />
      <Select name="status" label="Status" defaultValue={announcement?.status ?? 'draft'}>
        <option value="draft">Draft (unpublished)</option><option value="published">Published</option><option value="archived">Archived</option>
      </Select>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="from" label="Start time" type="datetime-local" defaultValue={fromLocal} hint="Leave blank to start immediately." />
        <Input name="until" label="End time" type="datetime-local" defaultValue={untilLocal} hint="Leave blank to keep it visible." />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button ref={editorControl} type="submit" loading={saving} loadingLabel="Saving…">Review or save</Button>
        {announcement && <Link className="text-link" to={`/admin/activity?search=${announcement.id}`}>View history</Link>}
      </div>
    </form>
    {stage && <>
      <div className="admin-announcement mb-4" aria-label="Published announcement preview">
        <h3 className="font-semibold">{stage.title}</h3><p className="mt-1 whitespace-pre-wrap">{stage.body}</p>
      </div>
      <p className="mb-4 text-sm text-muted">Starts {formatDate(stage.visible_from)}{stage.visible_until ? ` and ends ${formatDate(stage.visible_until)}` : ' with no end date'}.</p>
      <div className="flex flex-wrap gap-3">
        <Button ref={previewControl} variant="secondary" disabled={saving} onClick={() => {
          preview(null)
          requestAnimationFrame(() => editorControl.current?.focus())
        }}>Back to editing</Button>
        <Button loading={saving} loadingLabel="Publishing…" onClick={() => void save(stage)}>Confirm publication</Button>
      </div>
    </>}
  </Dialog>
}

export function AdminAnnouncementsPage() {
  const [filter, setFilter] = useState('all')
  const [offset, setOffset] = useState(0)
  const [editor, edit] = useState<{ announcement: Announcement | null }>()
  const load = useCallback(async (signal: AbortSignal) => {
    let query = adminClient().from('platform_announcements').select('*', { count: 'exact' })
      .order('updated_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize - 1).abortSignal(signal)
    if (filter !== 'all') query = query.eq('status', filter)
    const result = await query
    return { rows: resultOrThrow(result) ?? [], total: result.count ?? 0 }
  }, [filter, offset])
  const { data, failed, loading, refresh } = useAdminData(load)

  return <>
    <AdminHeading title="Announcements" description="Publish updates to the study workspace and keep a record of past announcements."
      actions={<><Button variant="secondary" disabled={loading} onClick={refresh}>Refresh</Button><Button onClick={() => edit({ announcement: null })}>New announcement</Button></>} />
    <div className="admin-filters">
      <Select label="Status" value={filter} onChange={event => { setFilter(event.target.value); setOffset(0) }}>
        <option value="all">All statuses</option><option value="draft">Draft</option><option value="published">Published, scheduled, or ended</option><option value="archived">Archived</option>
      </Select>
    </div>
    <DataState loading={loading} failed={failed} onRetry={refresh} label="announcements">
      {data && <section className="admin-section">
        {data.rows.length ? <TableRegion label="Platform announcements"><table className="admin-table">
          <caption className="sr-only">Announcement list</caption>
          <thead><tr><th scope="col">Title</th><th scope="col">Status</th><th scope="col">Start</th><th scope="col">End</th><th scope="col">Updated</th><th scope="col">Actions</th></tr></thead>
          <tbody>{data.rows.map(row => <tr key={row.id}>
            <th scope="row">{row.title}</th><td className="capitalize">{visibility(row)}</td><td>{formatDate(row.visible_from)}</td><td>{row.visible_until ? formatDate(row.visible_until) : 'No end date'}</td><td>{formatDate(row.updated_at)}</td>
            <td><Button variant="ghost" onClick={() => edit({ announcement: row })} aria-label={`Edit ${row.title}`}>Edit</Button></td>
          </tr>)}</tbody>
        </table></TableRegion> : <p className="admin-empty">No announcements match this status.</p>}
        <Pagination offset={offset} total={data.total} size={pageSize} change={setOffset} />
      </section>}
    </DataState>
    <LinkButton variant="ghost" to="/admin/activity" className="mt-4">View activity logs</LinkButton>
    {editor && <AnnouncementEditor announcement={editor.announcement} onClose={() => edit(undefined)} onSaved={() => {
      edit(undefined); setOffset(0); refresh()
    }} />}
  </>
}
