import { libraryFixture } from './library-mock.mjs'
const users = {
  ordinary: { id: '10000000-0000-4000-8000-000000000001', email: 'reader@example.invalid', role: 'user', status: 'active', name: 'Study Reader', enrolled: false },
  admin: { id: '10000000-0000-4000-8000-000000000002', email: 'owner@example.invalid', role: 'admin', status: 'active', name: 'Study Owner', enrolled: false },
}

export function authFixture() {
  const material = libraryFixture()
  const accounts = structuredClone(users)
  const requests = []
  const stamp = '2026-11-28T00:00:00Z'
  const settings = { id: '20000000-0000-4000-8000-000000000001', singleton: true, maintenance_mode: false, feature_flags: {}, created_at: stamp, updated_at: stamp }
  const announcements = []
  const activity = []
  const controls = { failOverview: false }
  const directory = () => [
    ...Object.values(accounts).map(a => ({ id: a.id, email: a.email, display_name: a.name, role: a.role, status: a.status, provider: 'email', created_at: stamp, last_sign_in_at: stamp })),
    ...Array.from({ length: 24 }, (_, index) => ({
      id: '10000000-0000-4000-9000-' + String(index).padStart(12, '0'), display_name: 'Fixture ' + (index + 1),
      email: null, role: 'user', status: 'active', provider: null, created_at: stamp, last_sign_in_at: null,
    })),
  ]
  const appendActivity = (event, subject_id, details) => activity.unshift({
    id: '30000000-0000-4000-8000-' + String(activity.length + 1).padStart(12, '0'),
    actor_user_id: accounts.admin.id, source: 'account', event, subject_id, details, created_at: new Date().toISOString(),
  })
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
  const decode = value => JSON.parse(Buffer.from(value, 'base64url').toString())
  const user = account => ({
    id: account.id, email: account.email, aud: 'authenticated', created_at: '2026-11-28T00:00:00Z',
    app_metadata: { provider: 'email' }, user_metadata: { role: 'admin' },
    identities: [{ provider: 'email' }],
    factors: account.enrolled ? [{ id: 'totp-factor', factor_type: 'totp', status: 'verified' }] : [],
  })
  const session = (account, aal = 'aal1') => ({
    access_token: [encode({ alg: 'HS256', typ: 'JWT' }), encode({ sub: account.id, aal, session_id: account.id, exp: Math.floor(Date.now() / 1000) + 3600 }), 'mock'].join('.'),
    refresh_token: 'mock-refresh-' + account.id, expires_in: 3600, token_type: 'bearer', user: user(account),
  })
  const profile = account => ({ id: account.id, display_name: account.name, preferences: account.preferences ?? {}, created_at: '2026-11-28T00:00:00Z', updated_at: account.updated ?? '2026-11-28T00:00:00Z' })
  const send = (res, data, status = 200) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(data))
  }
  const issue = (res, code, status = 400) => send(res, { code, error_code: code, message: code }, status)
  const list = (res, url, rows) => {
    const start = Number(url.searchParams.get('offset') ?? 0)
    const limit = Number(url.searchParams.get('limit') ?? rows.length)
    const page = rows.slice(start, start + limit)
    res.setHeader('Content-Range', page.length ? `${start}-${start + page.length - 1}/${rows.length}` : `*/${rows.length}`)
    return send(res, page)
  }

  return {
    accounts, requests, controls, settings,
    name: 'knowit-browser-local-auth-fixture',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://127.0.0.1:5174')
        const path = url.pathname
        if (!path.startsWith('/auth/v1/') && !path.startsWith('/rest/v1/')) return next()
        const method = req.method
        let raw = ''
        if (method !== 'GET') for await (const chunk of req) raw += chunk
        const data = raw ? JSON.parse(raw) : {}
        requests.push({ path, method, data, query: Object.fromEntries(url.searchParams) })
        let claims
        try { claims = decode(req.headers.authorization.split('.')[1]) } catch { claims = {} }
        const account = Object.values(accounts).find(a => a.id === claims.sub)
        if (path === '/auth/v1/authorize') {
          const dest = new URL(url.searchParams.get('redirect_to'))
          if (dest.origin !== url.origin) return issue(res, 'invalid_redirect')
          dest.searchParams.set('code', 'google-code')
          res.writeHead(302, { Location: dest.href })
          return res.end()
        }
        if (path === '/auth/v1/signup') return send(res, user({ id: '10000000-0000-4000-8000-000000000003', email: data.email }))
        if (path === '/auth/v1/resend' || path === '/auth/v1/recover') return send(res, {})
        if (path === '/auth/v1/verify') {
          if (data.token_hash === 'expired') return issue(res, 'otp_expired')
          return send(res, session(accounts.ordinary))
        }
        if (path === '/auth/v1/token') {
          const grant = url.searchParams.get('grant_type')
          if (grant === 'pkce') {
            if (data.auth_code !== 'google-code' || !data.code_verifier) return issue(res, 'flow_state_expired')
            return send(res, session(accounts.ordinary))
          }
          if (data.email === 'unconfirmed@example.invalid') return issue(res, 'email_not_confirmed')
          if (data.email === 'limit@example.invalid') return issue(res, 'over_request_rate_limit', 429)
          if (data.email === 'network@example.invalid') return issue(res, 'unexpected_failure', 503)
          const match = Object.values(accounts).find(a => a.email === data.email)
          return match && data.password === 'mock-password' ? send(res, session(match)) : issue(res, 'invalid_credentials')
        }
        if (path === '/auth/v1/logout') return send(res, {})
        if (!account) return issue(res, 'session_not_found', 401)
        if (path === '/auth/v1/user') return send(res, { user: user(account), ...user(account) })
        if (path === '/auth/v1/factors') {
          return send(res, { type: 'totp', id: 'totp-factor', totp: { qr_code: '<svg xmlns="http://www.w3.org/2000/svg"/>', secret: 'TESTKEY', uri: 'otpauth://totp/Test' } })
        }
        if (path.endsWith('/challenge')) return send(res, { id: 'fixture-challenge' })
        if (path.endsWith('/verify')) {
          if (data.code !== '123456') return issue(res, 'mfa_verification_failed')
          account.enrolled = true
          return send(res, session(account, 'aal2'))
        }
        if (path === '/rest/v1/rpc/account_access') return send(res, [{
          role: account.role, status: account.status, admin_ready: account.role === 'admin' && account.status === 'active' && claims.aal === 'aal2',
        }])
        const admin = account.role === 'admin' && account.status === 'active' && claims.aal === 'aal2'
        const available = admin || !settings.maintenance_mode
        if (material({account,available,path,method,data,url,res,send,issue,controls})) return
        if (path === '/rest/v1/rpc/workspace_available') return send(res, available)
        if (path.startsWith('/rest/v1/rpc/admin_') || path === '/rest/v1/rpc/set_account_status') {
          if (!admin) return issue(res, '42501', 403)
          if (path.endsWith('/admin_overview')) {
            if (controls.failOverview) return issue(res, 'unexpected_failure', 503)
            return send(res, {
              registered: 26, active: directory().filter(a => a.status === 'active').length,
              suspended: directory().filter(a => a.status === 'suspended').length,
              signed_in: 2, new_registrations: 2, reviewers: 7, questions: 29, completed_sessions: 5,
              trend: [{ date: '2026-11-28', registrations: 2, reviewers: 7, questions: 29, completed_sessions: 5 }],
            })
          }
          if (path.endsWith('/admin_resources')) return send(res, {
            database_bytes: 12582912, auth_accounts: 26, profiles: 26, folders: 0, reviewers: 7, reviewer_sections: 0,
            questions: 29, question_progress: 0, study_sessions: 5, study_answers: 0, announcements: announcements.length, admin_activity: activity.length,
          })
          if (path.endsWith('/admin_users')) {
            const rows = directory().filter(row =>
              (data.p_role === 'all' || row.role === data.p_role) && (data.p_status === 'all' || row.status === data.p_status) &&
              [row.display_name, row.email, row.id].some(v => v?.toLowerCase().includes(data.p_search.toLowerCase())))
            return send(res, { total: rows.length, rows: rows.slice(data.p_offset, data.p_offset + data.p_limit) })
          }
          if (path.endsWith('/admin_user_detail')) {
            const row = directory().find(a => a.id === data.p_user_id)
            return send(res, row ? { ...row, reviewers: 1, study_sessions: 1, completed_sessions: 1, activity: activity.filter(a => a.subject_id === row.id) } : null)
          }
          const target = Object.values(accounts).find(a => a.id === data.target_user_id)
          if (target?.role !== 'user') return issue(res, '22023')
          if (target.status !== data.new_status) {
            appendActivity(data.new_status === 'suspended' ? 'account_suspended' : 'account_restored', target.id, { before: target.status, after: data.new_status })
            target.status = data.new_status
          }
          return send(res, null)
        }
        if (path === '/rest/v1/system_settings') {
          if (!admin) return issue(res, '42501', 403)
          if (method === 'PATCH') {
            settings.maintenance_mode = data.maintenance_mode
            settings.updated_at = new Date().toISOString()
            appendActivity('settings_updated', settings.id, { maintenance_changed: true, feature_flags_changed: false })
            return send(res, [{ id: settings.id }])
          }
          return send(res, settings)
        }
        if (path === '/rest/v1/admin_activity_logs') {
          if (!admin || method !== 'GET') return issue(res, '42501', 403)
          const event = url.searchParams.get('event')
          const match = url.searchParams.get('or')?.match(/subject_id\.eq\.([a-f0-9-]+)/i)?.[1]
          const rows = activity.filter(row => (!event || event === 'eq.' + row.event || event.includes(row.event)) &&
            (!match || row.subject_id === match || row.actor_user_id === match))
          return list(res, url, rows)
        }
        if (path === '/rest/v1/platform_announcements') {
          if (method === 'GET') {
            const expected = url.searchParams.get('status')
            const rows = announcements.filter(a => (!expected || expected === 'eq.' + a.status) &&
              (admin || available && a.status === 'published' && a.visible_from <= new Date().toISOString() && (!a.visible_until || a.visible_until > new Date().toISOString())))
            return list(res, url, rows)
          }
          if (!admin) return issue(res, '42501', 403)
          if (method === 'POST') {
            const id = '40000000-0000-4000-8000-' + String(announcements.length + 1).padStart(12, '0')
            announcements.push({ ...data, id, created_at: stamp, updated_at: stamp })
            appendActivity('announcement_created', id, { status: data.status })
            return send(res, [{ id }])
          }
          const row = announcements.find(a => 'eq.' + a.id === url.searchParams.get('id'))
          if (!row) return send(res, [])
          appendActivity('announcement_updated', row.id, { before_status: row.status, after_status: data.status })
          Object.assign(row, data, { updated_at: new Date().toISOString() })
          return send(res, [{ id: row.id }])
        }
        if (path === '/rest/v1/profiles') {
          if (url.searchParams.get('id') !== 'eq.' + account.id || account.status !== 'active') {
            return method === 'PATCH' ? issue(res, '42501', 403) : send(res, [])
          }
          if (method === 'PATCH') {
            if (data.preferences) {
              if (url.searchParams.get('updated_at') !== 'eq.' + profile(account).updated_at) return send(res, [])
              account.preferences = data.preferences
              account.updated = new Date().toISOString()
              return send(res, [{ id: account.id }])
            }
            account.name = data.display_name
            return send(res, { id: account.id })
          }
          return send(res, [profile(account)])
        }
        return issue(res, 'unknown_fixture_route', 404)
      })
    },
  }
}
