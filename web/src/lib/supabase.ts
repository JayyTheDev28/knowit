import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readSupabaseConfig } from './supabase-config'
import type { Database } from './database.types'

let client: SupabaseClient<Database> | undefined

/** The public preview can run without a project or a user session. */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (client) return client

  const config = readSupabaseConfig({
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  })
  if (config.status !== 'configured') return null
  client = createClient<Database>(config.url, config.key, {
    auth: { flowType: 'pkce', detectSessionInUrl: false },
  })
  return client
}
