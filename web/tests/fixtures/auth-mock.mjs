const users = {
  ordinary: { id: '10000000-0000-4000-8000-000000000001', email: 'reader@example.invalid', role: 'user', status: 'active', name: 'Study Reader', enrolled: false },
  admin: { id: '10000000-0000-4000-8000-000000000002', email: 'owner@example.invalid', role: 'admin', status: 'active', name: 'Study Owner', enrolled: false },
}

export function authFixture() {
  const accounts = structuredClone(users)
  const requests = []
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
  const profile = account => ({ id: account.id, display_name: account.name, preferences: {}, created_at: '2026-11-28T00:00:00Z', updated_at: '2026-11-28T00:00:00Z' })
  const send = (res, data, status = 200) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(data))
  }
  const issue = (res, code, status = 400) => send(res, { code, error_code: code, message: code }, status)

  return {
    accounts, requests,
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
        if (path === '/rest/v1/profiles') {
          if (url.searchParams.get('id') !== 'eq.' + account.id || account.status !== 'active') {
            return method === 'PATCH' ? issue(res, '42501', 403) : send(res, [])
          }
          if (method === 'PATCH') { account.name = data.display_name; return send(res, { id: account.id }) }
          return send(res, [profile(account)])
        }
        return issue(res, 'unknown_fixture_route', 404)
      })
    },
  }
}
