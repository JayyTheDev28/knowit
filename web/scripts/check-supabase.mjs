import { loadEnv } from 'vite'
import { readSupabaseConfig } from '../src/lib/supabase-config.ts'

const mode = process.argv[2] ?? 'development'
const config = readSupabaseConfig(loadEnv(mode, process.cwd(), 'VITE_SUPABASE_'))

if (config.status === 'missing') {
  console.error('Supabase is unconfigured. Add the project URL and publishable key to .env.local and rerun the check.')
  process.exitCode = 1
} else if (config.status !== 'configured') {
  console.error('Invalid Supabase configuration. Use a project origin and a publishable or legacy anon key.')
  process.exitCode = 1
} else {
  try {
    const response = await fetch(`${config.url}/auth/v1/settings`, {
      headers: { apikey: config.key },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    const settings = response.ok ? await response.json() : null
    if (settings && typeof settings.external === 'object' && settings.external !== null) {
      console.log('Supabase Auth settings endpoint responded to the public-key request. No user data was read or changed.')
    } else {
      console.error(`Supabase connectivity check failed (HTTP ${response.status}). Verify that the URL and key belong to the same project.`)
      process.exitCode = 1
    }
  } catch {
    console.error('Supabase connectivity check failed. Check the project status, URL and network connection.')
    process.exitCode = 1
  }
}
