import assert from 'node:assert/strict'
import { test } from 'node:test'
import { authMessage, normalizeName, parseCallback, safeReturn, validName } from '../src/auth/auth-utils.ts'
import { readSupabaseConfig } from '../src/lib/supabase-config.ts'

test('return paths stay in the workspace or administration', () => {
  for (const valid of ['/app', '/app/study/session', '/admin', '/admin/users', '/admin/users/10000000-0000-4000-8000-000000000001']) assert.equal(safeReturn(valid), valid)
  for (const unsafe of ['//example.com', 'https://example.com', '/\\example.com', '/app/../logout', '/app/%2f%2fexample.com', '/app?returnTo=https://example.com', '/admin/roles', '/auth/callback', null]) {
    assert.equal(safeReturn(unsafe), '/app', String(unsafe))
  }
})

test('callback parsing rejects ambiguous input and URL-only recovery state', () => {
  assert.deepEqual(parseCallback('?code=one', ''), { kind: 'code', code: 'one' })
  const flowId = '0123456789abcdef'.repeat(2)
  assert.deepEqual(parseCallback('?code=one&sb_flow_id=' + flowId, ''), { kind: 'code', code: 'one', flowId })
  assert.deepEqual(parseCallback('?token_hash=one&type=recovery', ''), { kind: 'token', token: 'one', type: 'recovery' })
  assert.deepEqual(parseCallback('?token_hash=one&type=email', ''), { kind: 'token', token: 'one', type: 'email' })
  assert.deepEqual(parseCallback('', '#error=access_denied'), { kind: 'rejected' })
  for (const [query, hash] of [
    ['?type=recovery', ''], ['?code=a&code=b', ''], ['?code=a&token_hash=b&type=email', ''],
    ['?token_hash=a&type=recovery&type=email', ''], ['?token_hash=a&type=invite', ''], ['?code=a', '#access_token=unaccepted'], ['?code=a&sb_flow_id=malformed', ''],
  ]) assert.deepEqual(parseCallback(query, hash), { kind: 'invalid' })
})

test('safe name validation and actionable Auth errors', () => {
  assert.equal(normalizeName('  Study   Reader '), 'Study Reader')
  assert.ok(validName('É'.repeat(80)))
  assert.ok(!validName('É'.repeat(81)))
  assert.ok(!validName('<html>'))
  assert.ok(!validName('A\u202eB'))
  assert.match(authMessage({ status: 429 }), /Too many requests/)
  assert.match(authMessage({ name: 'AuthRetryableFetchError' }), /could not reach/)
  assert.match(authMessage({ code: 'otp_expired' }), /expired/)
  assert.match(authMessage({ code: 'refresh_token_not_found' }), /ended/)
  assert.doesNotMatch(authMessage({ message: 'private upstream details' }), /private/)
})

test('missing, malformed and privileged configurations fail safely', () => {
  assert.equal(readSupabaseConfig({}).status, 'missing')
  assert.equal(readSupabaseConfig({ VITE_SUPABASE_URL: 'https://example.invalid/path', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture' }).status, 'invalid')
  assert.equal(readSupabaseConfig({ VITE_SUPABASE_URL: 'https://example.invalid', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_fixture' }).status, 'unsafe-key')
})
