const workspacePaths = /^\/(?:admin(?:\/(?:users(?:\/[a-f0-9-]{36})?|analytics|announcements|resources|activity|settings))?|app(?:\/[a-z0-9-]+)*)\/?$/

export function safeReturn(value: unknown) {
  return typeof value === 'string' && workspacePaths.test(value) ? value : '/app'
}

export function readLocal(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

export function writeLocal(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch { /* Session-only behavior if storage is blocked. */ }
}

export function callbackUrl() {
  return new URL('/auth/callback', window.location.origin).href
}

export function normalizeName(value: string) {
  return value.replace(/\s+/gu, ' ').trim()
}

export function validName(name: string) {
  return [...name].length >= 1 && [...name].length <= 80 &&
    !/[<>\p{Cc}\u202A-\u202E\u2066-\u2069]/u.test(name)
}

export const passwordLength = 8

export function authMessage(error: unknown) {
  const { code, status, name } = (typeof error === 'object' && error !== null ? error : {}) as {
    code?: string; status?: number; name?: string
  }
  if (name === 'AuthPKCECodeVerifierMissingError') return 'Open the link in the browser where you made the request, or request a new link.'
  if (name === 'AuthRetryableFetchError' || name === 'TypeError' || (status && status >= 500)) return 'Knowit could not reach the authentication service. Try again shortly.'
  switch (code) {
    case 'invalid_credentials': return 'The email or password is incorrect.'
    case 'email_not_confirmed': return 'Confirm your email before signing in.'
    case 'weak_password': return 'Choose a stronger password that meets the account requirements.'
    case 'same_password': return 'Choose a password you have not just used.'
    case 'email_address_invalid': return 'Enter a valid email address.'
    case 'email_address_not_authorized': return 'Email delivery is unavailable for this address. Try Google or contact the site owner.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return 'Too many requests. Wait a minute and try again.'
    case 'otp_expired':
    case 'flow_state_not_found':
    case 'flow_state_expired': return 'This link has expired or was already used. Request a new one.'
    case 'mfa_verification_failed':
    case 'mfa_challenge_expired': return 'Enter a fresh code from your authenticator and try again.'
    case 'session_not_found':
    case 'refresh_token_not_found': return 'Your session has ended. Log in again.'
    default: return status === 429 ? 'Too many requests. Wait a minute and try again.' : 'This request could not be completed. Try again.'
  }
}

export function parseCallback(search: string, hash: string) {
  const params = new URLSearchParams(search)
  const fragment = new URLSearchParams(hash.replace(/^#/, ''))
  if (params.has('error') || params.has('error_code') || fragment.has('error') || fragment.has('error_code')) {
    return { kind: 'rejected' } as const
  }
  const code = params.getAll('code')
  const token = params.getAll('token_hash')
  const types = params.getAll('type')
  const flow = params.getAll('sb_flow_id')
  if (fragment.has('access_token') || fragment.has('refresh_token')) return { kind: 'invalid' } as const
  if (flow.length > 1 || (flow.length === 1 && !/^[a-f0-9]{32}$/.test(flow[0]))) return { kind: 'invalid' } as const
  if (code.length === 1 && code[0] && token.length === 0 && types.length <= 1) {
    return flow[0] ? { kind: 'code', code: code[0], flowId: flow[0] } as const : { kind: 'code', code: code[0] } as const
  }
  if (code.length === 0 && token.length === 1 && token[0] && types.length === 1 &&
    (types[0] === 'email' || types[0] === 'signup' || types[0] === 'recovery')) {
    return { kind: 'token', token: token[0], type: types[0] } as const
  }
  return { kind: 'invalid' } as const
}
