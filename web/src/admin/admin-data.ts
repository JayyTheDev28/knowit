import { useEffect, useState } from 'react'
import { getSupabaseClient } from '../lib/supabase'
import type { Activity } from './admin-types'

export const pageSize = 25
export const formatCount = (value: number) => new Intl.NumberFormat().format(value)
export const formatDate = (value: string | null) => value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Unavailable'
export const uuidPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
export const actions = {
  role_changed: 'Role changed',
  account_suspended: 'Account suspended',
  account_restored: 'Account restored',
  settings_updated: 'Settings updated',
  announcement_created: 'Announcement created',
  announcement_updated: 'Announcement updated',
}

export function adminClient() {
  const client = getSupabaseClient()
  if (!client) throw new Error('Supabase is unavailable')
  return client
}

export function resultOrThrow<T>(result: { data: T; error: unknown }) {
  if (result.error) throw result.error
  return result.data
}

export function useAdminData<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [request, refresh] = useState(0)
  const [resolved, setResolved] = useState<{ load: typeof load; request: number; data?: T; failed?: boolean }>()
  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => load(controller.signal)).then(data => {
      if (!controller.signal.aborted) setResolved({ load, request, data })
    }).catch(() => {
      if (!controller.signal.aborted) setResolved({ load, request, failed: true })
    })
    return () => controller.abort()
  }, [load, request])
  const current = resolved?.load === load && resolved.request === request ? resolved : undefined
  return { data: current?.data, failed: Boolean(current?.failed), loading: !current, refresh: () => refresh(value => value + 1) }
}

export async function recentActivity(signal: AbortSignal, limit = 6) {
  return resultOrThrow(await adminClient().from('admin_activity_logs').select('*')
    .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit).abortSignal(signal)) ?? []
}

export function describeActivity(entry: Activity) {
  const details = entry.details
  if (!details || typeof details !== 'object' || Array.isArray(details)) return 'Recorded change'
  const text = (value: unknown) => typeof value === 'string' && ['user', 'admin', 'active', 'suspended', 'draft', 'published', 'archived'].includes(value) ? value : ''
  switch (entry.event) {
    case 'settings_updated': {
      const changes = [details.maintenance_changed && 'Maintenance mode', details.feature_flags_changed && 'Feature flags'].filter(Boolean)
      return changes.join(', ') || 'System configuration'
    }
    case 'announcement_created': return text(details.status) || 'New announcement'
    case 'announcement_updated': {
      const before = text(details.before_status), after = text(details.after_status)
      return before && after && before !== after ? before + ' to ' + after : 'Announcement details updated'
    }
    default: {
      const before = text(details.before), after = text(details.after)
      return before && after ? before + ' to ' + after : 'Account updated'
    }
  }
}
