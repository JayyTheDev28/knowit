import { useEffect, useState } from 'react'
import { getSupabaseClient } from '../lib/supabase'
import { Button } from './ui/Button'
import { Icon } from './Icon'

type Notice = { id: string; title: string; body: string }

export function WorkspaceAnnouncements() {
  const [state, setState] = useState<{ notices: Notice[]; total: number }>()
  const [limit, show] = useState(3)

  useEffect(() => {
    const client = getSupabaseClient()
    if (!client) return
    let controller: AbortController | undefined
    async function update() {
      if (!client || document.visibilityState !== 'visible') return
      controller?.abort()
      const pending = new AbortController()
      controller = pending
      const now = new Date().toISOString()
      const result = await client.from('platform_announcements').select('id,title,body', { count: 'exact' })
        .eq('status', 'published').lte('visible_from', now).or(`visible_until.is.null,visible_until.gt.${now}`)
        .order('visible_from', { ascending: false }).order('id', { ascending: false }).limit(limit).abortSignal(pending.signal)
      if (!pending.signal.aborted) {
        setState(result.error ? undefined : { notices: result.data ?? [], total: result.count ?? 0 })
      }
    }
    void update()
    const interval = window.setInterval(() => void update(), 60_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      controller?.abort()
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [limit])

  if (!state?.notices.length) return null
  return <aside className="admin-announcement mb-5" aria-label="Platform announcements">
    {state.notices.map(notice => <details className="workspace-announcement" key={notice.id}>
      <summary className="min-h-11 cursor-pointer content-center font-semibold"><span className="inline-flex items-center gap-2 align-middle"><Icon name="announcements" size={16} />{notice.title}</span></summary>
      <p className="mb-3 whitespace-pre-wrap break-words text-sm">{notice.body}</p>
    </details>)}
    {state.total > limit && limit < 1000 && <Button variant="ghost" onClick={() => show(value => Math.min(value + 5, 1000))}>Show more announcements</Button>}
  </aside>
}
