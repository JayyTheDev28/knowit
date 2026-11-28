type SupabaseEnvironment = {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

function isBrowserKey(key: string) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false

  try {
    const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))?.role === 'anon'
  } catch {
    return false
  }
}

export function readSupabaseConfig(env: SupabaseEnvironment) {
  const rawUrl = env.VITE_SUPABASE_URL?.trim() ?? ''
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''
  if (!rawUrl && !key) return { status: 'missing' } as const

  if (key && !isBrowserKey(key)) return { status: 'unsafe-key' } as const
  if (!key) return { status: 'invalid' } as const

  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return { status: 'invalid' } as const
  }

  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.href !== `${url.origin}/` || (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))) {
    return { status: 'invalid' } as const
  }
  return { status: 'configured', url: url.origin, key } as const
}
