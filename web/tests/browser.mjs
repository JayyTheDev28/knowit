// Run after `npm run build`. Uses an installed Chromium browser, not a test dependency.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer, preview } from 'vite'
import { authFixture } from './fixtures/auth-mock.mjs'

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
const temp = resolve('node_modules/.tmp')
await mkdir(temp, { recursive: true })
const profile = await mkdtemp(resolve(temp, 'knowit-phase2-'))
const executable = process.env.KNOWIT_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
].find(existsSync)
assert.ok(executable, 'Set KNOWIT_BROWSER to an installed Chromium executable.')

let production, development, browser, socket
let appOrigin = 'http://127.0.0.1:4173'
const auth = authFixture()
const pending = new Map()
const exceptions = [], failed = [], external = []
let nextId = 0

function command(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`Timeout: ${method}`)) }, 20000)
    pending.set(id, { resolve, reject, timeout })
    socket.send(JSON.stringify({ id, method, params }))
  })
}
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  assert.equal(result.exceptionDetails, undefined, JSON.stringify(result.exceptionDetails))
  return result.result.value
}
async function waitFor(expression) {
  for (let i = 0; i < 200; i++) { if (await evaluate(`Boolean(${expression})`)) return; await delay(50) }
  const detail = await evaluate("({ path:location.pathname, heading:document.querySelector('h1')?.textContent, notices:[...document.querySelectorAll('[role=alert],.field-error')].map(e=>e.textContent) })")
  throw new Error(`Condition not met: ${expression}. ${JSON.stringify(detail)}`)
}
async function goto(path, heading, origin = appOrigin, expectedPath = path.split(/[?#]/)[0]) {
  const navigation = await command('Page.navigate', { url: origin + path })
  assert.equal(navigation.errorText, undefined)
  await waitFor(`location.pathname === ${JSON.stringify(expectedPath)} && document.querySelector('h1')?.textContent === ${JSON.stringify(heading)}`)
}
async function key(key, code = key, modifiers = 0) {
  const codes = { Tab: 9, Enter: 13, Escape: 27, ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35, ' ': 32 }
  const text = key === 'Enter' ? '\r' : key.length === 1 ? key : undefined
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key, code, modifiers, text, unmodifiedText: text, windowsVirtualKeyCode: codes[key] || key.toUpperCase().charCodeAt(0) })
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers, windowsVirtualKeyCode: codes[key] || key.toUpperCase().charCodeAt(0) })
}
async function click(selector) {
  const point = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return { x:r.x+r.width/2, y:r.y+r.height/2 } })()`)
  await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
  await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point })
  await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point })
}
async function focus(selector) { await evaluate(`document.querySelector(${JSON.stringify(selector)}).focus()`) }
async function hover(selector) {
  const box = await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x:r.x+r.width/2, y:r.y+r.height/2 } })()`)
  await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...box })
}
async function viewport(width, height = 900) {
  await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 })
}
async function screenshot(name) {
  const result = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  await writeFile(resolve(temp, name), Buffer.from(result.data, 'base64'))
}
function pass(message) { console.log(`PASS: ${message}`) }

async function enter(selector, value) {
  await evaluate(`(() => { const field=document.querySelector(${JSON.stringify(selector)}); field.focus(); field.select() })()`)
  await command('Input.insertText', { text: value })
}

async function login(email) {
  await enter('input[name=email]', email)
  await enter('input[name=password]', 'mock-password')
  await evaluate("document.querySelector('form').requestSubmit()")
}

async function press(text) {
  const button = `Array.from((document.querySelector('dialog[open]') || document).querySelectorAll('button')).find(e=>e.textContent.trim() === ${JSON.stringify(text)} && !e.disabled && e.getClientRects().length)`
  await waitFor(button)
  await evaluate(`(${button})?.click()`)
}

async function verifyAdmin() {
  const text = (selector, value) => waitFor(`[...document.querySelectorAll(${JSON.stringify(selector)})].some(e=>e.textContent.includes(${JSON.stringify(value)}))`)
  const select = (selector, option) => evaluate(`(() => {
    const select = document.querySelector(${JSON.stringify(selector)});
    select.value = ${JSON.stringify(option)};
    select.dispatchEvent(new Event('change',{ bubbles:true }));
  })()`)
  const submit = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).requestSubmit()`)

  await text('.admin-metrics dd', '26')
  for (const width of [320, 768, 1280]) {
    await viewport(width)
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'))
  }
  await screenshot('phase41-admin-overview.png')
  await viewport(375)
  await press('Menu')
  await waitFor("!!document.querySelector('dialog[open]')")
  await key('Escape')
  await waitFor("!document.querySelector('dialog[open]')")
  await viewport(1280)
  await click('.admin-header [aria-haspopup="menu"]')
  await click('[role=menuitem]:nth-child(2)')
  await waitFor("document.documentElement.dataset.theme === 'dark'")
  await click('.admin-header [aria-haspopup="menu"]')
  await click('[role=menuitem]:nth-child(1)')
  await waitFor("document.documentElement.dataset.theme === 'light'")

  auth.controls.failOverview = true
  await press('Refresh')
  await text('[role=alert]', 'could not load platform statistics')
  auth.controls.failOverview = false
  await press('Try again')
  await text('.admin-metrics dd', '26')
  await goto('/admin/analytics', 'Platform analytics')
  await text('figcaption', 'Questions created')
  await waitFor("document.querySelector('.admin-chart details summary')?.textContent.includes('View')")
  await goto('/admin/resources', 'Resource monitoring')
  await text('.admin-metrics dd', '12 MiB')
  await text('dd', 'Unavailable until Knowit adds AI')

  await goto('/admin/users', 'User management')
  await text('[role=status]', '1–25 of 26')
  await press('Next')
  await text('[role=status]', '26–26 of 26')
  await enter('input[name=search]', 'no results here')
  await submit('.admin-filters')
  await text('.admin-empty', 'No accounts match')
  await enter('input[name=search]', 'reader')
  await select('select[name=role]', 'user')
  await select('select[name=status]', 'active')
  await submit('.admin-filters')
  await text('[role=status]', '1–1 of 1')
  await click(`a[href="/admin/users/${auth.accounts.ordinary.id}"]`)
  await text('h1', 'Account details')
  await press('Suspend account')
  assert.equal(auth.accounts.ordinary.status, 'active')
  await click('dialog[open] .btn-danger')
  await text('.admin-record dd', 'suspended')
  await press('Restore account')
  await click('dialog[open] .btn-primary')
  await text('.admin-record dd', 'active')
  await text('table', 'Account restored')
  await goto('/admin/users/' + auth.accounts.admin.id, 'Account details')
  await text('.admin-record dd', 'admin')
  assert.ok(await evaluate("![...document.querySelectorAll('button')].some(b=>b.textContent==='Suspend account')"))

  await goto('/admin/announcements', 'Announcements')
  await text('.admin-empty', 'No announcements match')
  await press('New announcement')
  await enter('input[name=title]', 'Study window')
  await enter('textarea[name=body]', 'A browser test announcement.')
  await select('select[name=status]', 'published')
  await submit('dialog form')
  await text('dialog h2', 'Preview announcement')
  assert.ok(!auth.requests.some(r => r.method === 'POST' && r.path.endsWith('/platform_announcements')))
  await press('Confirm publication')
  await text('td', 'published')
  await click('button[aria-label="Edit Study window"]')
  await select('dialog select[name=status]', 'archived')
  await submit('dialog form')
  await text('td', 'archived')
  await click('button[aria-label="Edit Study window"]')
  await select('dialog select[name=status]', 'published')
  await submit('dialog form')
  await press('Confirm publication')
  await text('td', 'published')

  await goto('/admin/settings', 'System settings')
  await press('Enable maintenance mode')
  await click('dialog[open] .btn-danger')
  await text('strong', 'Enabled')
  await goto('/admin/activity?search=suspended', 'Activity logs')
  await text('tbody', 'Account suspended')
  assert.ok(await evaluate("!document.querySelector('tbody').textContent.includes('Settings updated')"))
  await goto('/admin/settings', 'System settings')
  await press('Disable maintenance mode')
  await click('dialog[open] .btn-primary')
  await text('strong', 'Disabled')
  assert.equal(auth.settings.maintenance_mode, false)
  pass('Admin workspace: statistics, loading/error retry, responsive navigation and themes, directory filters/pagination, suspension/restoration, publication preview and archive, audit filters, and maintenance settings.')
}

async function verifyAuth() {
  const formError = text => waitFor(`Array.from(document.querySelectorAll('[role=alert], .field-error')).some(e=>e.textContent.includes(${JSON.stringify(text)}))`)
  const submit = () => evaluate("document.querySelector('form').requestSubmit()")
  await goto('/app/library', 'Log in to Knowit', appOrigin, '/login')
  assert.equal(await evaluate('document.querySelector(".sidebar")'), null)
  await submit()
  await formError('Enter a valid email')
  await login('unconfirmed@example.invalid')
  await waitFor("location.pathname === '/auth/confirm'")
  await submit()
  await waitFor("document.querySelector('[role=status]')?.textContent.includes('eligible')")
  assert.equal(auth.requests.filter(r => r.path.endsWith('/resend')).length, 1)
  assert.ok(await evaluate('document.querySelector("button[type=submit]").disabled'))
  await goto('/login', 'Log in to Knowit')
  await login('limit@example.invalid')
  await formError('Too many requests')
  await login('network@example.invalid')
  await formError('could not reach')
  await login('missing@example.invalid')
  await formError('incorrect')
  await goto('/register', 'Create your account')
  await enter('input[name=name]', 'New Reader')
  await enter('input[name=email]', 'new@example.invalid')
  await enter('input[name=password]', 'mock-password')
  await enter('input[name=confirm]', 'mismatch')
  await submit()
  await formError('passwords do not match')
  await enter('input[name=confirm]', 'mock-password')
  await submit()
  await waitFor("location.pathname === '/auth/confirm'")
  const registration = auth.requests.find(r => r.path.endsWith('/signup'))
  assert.deepEqual(registration.data.data, { display_name: 'New Reader' })
  await goto('/auth/callback?token_hash=confirmation&type=email', 'Continue to Knowit')
  await press('Confirm email')
  await waitFor("location.pathname === '/app' && !!document.querySelector('.sidebar')")
  await press('Sign out')
  await waitFor("location.pathname === '/'")

  await goto('/auth/callback?error=access_denied', 'Continue to Knowit')
  await formError('cancelled')
  await goto('/auth/callback?code=one&code=two', 'Continue to Knowit')
  await formError('invalid')
  await goto('/forgot-password', 'Forgot your password?')
  await enter('input[name=email]', 'reader@example.invalid')
  await submit()
  await waitFor("document.querySelector('[role=status]')?.textContent.includes('eligible')")
  await goto('/auth/callback?token_hash=expired&type=recovery', 'Continue to Knowit')
  await press('Continue to reset password')
  await formError('expired')
  await goto('/reset-password?type=recovery', 'Reset your password')
  await formError('missing')
  await goto('/auth/callback?token_hash=recovery&type=recovery', 'Continue to Knowit')
  await press('Continue to reset password')
  await waitFor("location.pathname === '/reset-password' && !!document.querySelector('[name=password]')")
  await goto('/app', 'Reset your password', appOrigin, '/reset-password')
  await enter('input[name=password]', 'new-password')
  await enter('input[name=confirm]', 'new-password')
  await submit()
  await waitFor("location.pathname === '/app' && !!document.querySelector('.sidebar')")
  await press('Sign out')
  await waitFor("location.pathname === '/'")
  await goto('/app/library', 'Log in to Knowit', appOrigin, '/login')
  await press('Continue with Google')
  await waitFor("location.pathname === '/app/library' && !!document.querySelector('.sidebar')")
  const authorize = auth.requests.find(r => r.path.endsWith('/authorize'))
  assert.equal(authorize.query.provider, 'google')
  assert.equal(authorize.query.redirect_to, appOrigin + '/auth/callback')
  assert.equal(authorize.query.code_challenge_method, 's256')
  assert.equal(auth.requests.filter(r => r.query.grant_type === 'pkce').length, 1)
  await goto('/admin', 'Administrator access required')
  await goto('/app/settings', 'Settings')
  await enter('input[autocomplete=nickname]', 'Updated Reader')
  await press('Save profile')
  await waitFor("document.body.textContent.includes('Profile saved.')")
  assert.equal(auth.accounts.ordinary.name, 'Updated Reader')
  const deniedProfile = await evaluate(`(async () => {
    const session = JSON.parse(localStorage.getItem('sb-127-auth-token'));
    const response = await fetch('/rest/v1/profiles?id=eq.${auth.accounts.admin.id}', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ display_name: 'Unexpected change' }),
    });
    return response.status;
  })()`)
  assert.equal(deniedProfile, 403)
  assert.equal(auth.accounts.admin.name, 'Study Owner')
  auth.accounts.ordinary.status = 'suspended'
  await evaluate("window.dispatchEvent(new Event('focus'))")
  await waitFor("location.pathname === '/auth/suspended'")
  auth.accounts.ordinary.status = 'active'
  await press('Check account status')
  await waitFor("location.pathname === '/app'")
  await press('Sign out')
  await waitFor("location.pathname === '/'")
  await command('Runtime.evaluate', { expression: 'history.back()' })
  await waitFor("location.pathname === '/login' || !document.querySelector('.sidebar')")
  await goto('/admin', 'Log in to Knowit', appOrigin, '/login')
  await login('owner@example.invalid')
  await waitFor("document.querySelector('h1')?.textContent === 'Set up administrator MFA'")
  await press('Set up an authenticator')
  await waitFor("!!document.querySelector('input[name=code]')")
  await enter('input[name=code]', '123450')
  await submit()
  await formError('fresh code')
  await enter('input[name=code]', '123456')
  await submit()
  await waitFor("location.pathname === '/admin' && document.querySelector('h1')?.textContent === 'Overview'")
  await verifyAdmin()
  await evaluate("[...document.querySelectorAll('.admin-header button')].find(b=>b.textContent.includes('Account')).click()")
  await click('[role=menuitem]:last-child')
  await waitFor("location.pathname === '/'")
  await goto('/admin/settings', 'Log in to Knowit', appOrigin, '/login')
  await login('owner@example.invalid')
  await waitFor("location.pathname === '/auth/mfa' && !!document.querySelector('input[name=code]')")
  await enter('input[name=code]', '123456')
  await submit()
  await waitFor("location.pathname === '/admin/settings' && document.querySelector('h1')?.textContent === 'System settings'")
  await evaluate("[...document.querySelectorAll('.admin-header button')].find(b=>b.textContent.includes('Account')).click()")
  await click('[role=menuitem]:last-child')
  await waitFor("location.pathname === '/'")
  await goto('/app/library', 'Log in to Knowit', appOrigin, '/login')
  await login('reader@example.invalid')
  await waitFor("location.pathname === '/app/library' && !!document.querySelector('.sidebar')")
  await waitFor("document.querySelector('[aria-label=\"Platform announcements\"] summary')?.textContent === 'Study window'")
  auth.settings.maintenance_mode = true
  await evaluate("window.dispatchEvent(new Event('focus'))")
  await waitFor("document.querySelector('h1')?.textContent === 'Knowit is under maintenance'")
  auth.settings.maintenance_mode = false
  await press('Check availability')
  await waitFor("document.querySelector('h1')?.textContent === 'My library'")
  pass('Simulated Auth: validation, login, confirmation, resend, recovery, Google PKCE, account switching, profile update, suspension, and administrator MFA.')
}

async function verifyProductionAssets() {
  const origin = 'http://127.0.0.1:4173'
  const shell = await fetch(origin)
  assert.equal(shell.status, 200)
  const html = await shell.text()
  assert.match(html, /property="og:title" content="Knowit/)
  assert.match(html, /property="og:description" content="[^"]+"/)
  assert.match(html, /property="og:image" content="(?:https:\/\/[^"/]+)?\/og-image\.png"/)
  assert.match(html, /property="og:image:width" content="1200"/)
  assert.match(html, /property="og:image:height" content="630"/)
  assert.match(html, /rel="icon"[^>]+href="\/brand\/knowit-logo\.svg"/)

  const script = html.match(/src="(\/assets\/[^"/]+\.js)"/)?.[1]
  const stylesheet = html.match(/href="(\/assets\/[^"/]+\.css)"/)?.[1]
  assert.ok(script && stylesheet, 'The shell references compiled JS and CSS')
  assert.ok(html.indexOf('src="/theme.js"') >= 0 && html.indexOf('src="/theme.js"') < html.indexOf(script))
  const types = [
    [script, /javascript/], [stylesheet, /text\/css/], ['/theme.js', /javascript/],
    ['/brand/knowit-logo.svg', /image\/svg\+xml/], ['/brand/knowit-logo.png', /image\/png/], ['/og-image.png', /image\/png/],
  ]
  for (const [path, type] of types) {
    const asset = await fetch(origin + path)
    assert.equal(asset.status, 200, path)
    assert.match(asset.headers.get('content-type') ?? '', type, path)
    if (path.startsWith('/assets/')) continue
    const bytes = Buffer.from(await asset.arrayBuffer())
    assert.deepEqual(bytes, await readFile(`public${path}`), path)
    if (path === '/og-image.png') {
      assert.equal(bytes.readUInt32BE(16), 1200)
      assert.equal(bytes.readUInt32BE(20), 630)
    }
  }

  assert.equal(existsSync('dist/404.html'), false, 'A top-level 404.html disables Pages’ SPA fallback')
  const deepLink = await fetch(`${origin}/app/study/session`, { headers: { Accept: 'text/html' } })
  assert.equal(deepLink.status, 200)
  assert.equal(await deepLink.text(), html)
  pass('Local production shell, direct route response, JS/CSS, early theme script, favicon, and 1200 × 630 Open Graph image verified.')
}

try {
  production = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
  await verifyProductionAssets()
  development = await createServer({
    server: { host: '127.0.0.1', port: 5174, strictPort: true },
    plugins: [auth],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('http://127.0.0.1:5174'),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_knowit_browser_fixture'),
    },
  })
  await development.listen()
  browser = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
  let port
  for (let i = 0; i < 200; i++) {
    try { port = (await readFile(resolve(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break } catch { await delay(100) }
  }
  assert.ok(port, 'Browser debugging endpoint is available')
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id && pending.has(message.id)) {
      const task = pending.get(message.id)
      clearTimeout(task.timeout); pending.delete(message.id)
      message.error ? task.reject(message.error) : task.resolve(message.result)
    }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails)
    if (message.method === 'Network.loadingFailed' && message.params.blockedReason !== 'inspector' && !message.params.canceled) failed.push(message.params.errorText)
    if (message.method === 'Network.requestWillBeSent' && /^https?:/.test(message.params.request.url) && !/^http:\/\/127\.0\.0\.1:(4173|5174)\//.test(message.params.request.url)) external.push(message.params.request.url)
  }
  await command('Page.enable'); await command('Runtime.enable'); await command('Network.enable')
  await viewport(1280)
  await goto('/', 'A personal space to study what matters.')
  await evaluate("localStorage.setItem('knowit-theme', 'light')")
  await command('Page.reload')
  await waitFor("document.documentElement.dataset.theme === 'light' && document.querySelector('h1')")
  const logo = '.brand-hero img'
  await waitFor(`document.querySelector('${logo}')?.naturalWidth > 0`)
  const alpha = await evaluate(`(() => {
    const img = document.querySelector('${logo}'); const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64; const context = canvas.getContext('2d');
    context.drawImage(img, 0, 0, 64, 64);
    return [context.getImageData(0, 0, 1, 1).data[3], context.getImageData(32, 32, 1, 1).data[3]];
  })()`)
  assert.deepEqual(alpha, [0, 255])
  assert.deepEqual(await evaluate(`['width','height'].map(a=>document.querySelector('${logo}').getAttribute(a))`), ['224', '224'])
  assert.ok(await evaluate(`document.querySelector('${logo}').getAnimations().some(a=>a.animationName==='mascot-settle')`))
  await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('${logo}')).animationPlayState`), 'paused')
  await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
  await command('Performance.enable')
  await evaluate("document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))))")
  const layoutCount = async () => (await command('Performance.getMetrics')).metrics.find(metric => metric.name === 'LayoutCount').value
  const layoutBefore = await layoutCount()
  await delay(500)
  assert.equal(await layoutCount(), layoutBefore, 'Settling logo must not trigger layout on each frame')
  const previewGeometry = () => evaluate("['.brand-hero','.preview-sheet','#example-answer','[aria-controls=example-answer]'].map(s=>{ const r=document.querySelector(s).getBoundingClientRect(); return [r.x,r.y,r.width,r.height] })")
  for (const width of [320, 1280]) {
    await viewport(width)
    const before = await previewGeometry()
    for (let i = 0; i < 3; i++) {
      await click('[aria-controls="example-answer"]')
      await waitFor("document.querySelector('#example-answer p:not([aria-hidden=true])')?.textContent.startsWith('Earth rotates')")
      await click('[aria-controls="example-answer"]')
      assert.equal(await evaluate("document.querySelector('[aria-controls=example-answer]').getAttribute('aria-expanded')"), 'false')
    }
    // Position relative to the document may change during pointer scrolling. Layout dimensions and relative offsets must not.
    const after = await previewGeometry()
    assert.deepEqual(before.map(([x,y,w,h])=>[x,y-before[0][1],w,h]), after.map(([x,y,w,h])=>[x,y-after[0][1],w,h]))
  }
  await evaluate('window.scrollTo(0,0)')
  await screenshot('phase21-landing-light.png')
  await focus('.skip-link'); await key('Enter')
  assert.equal(await evaluate('document.activeElement.id'), 'main-content')
  pass('Logo is transparent, reserved, and pauses on tab hide. No layout recalculations during sampled logo motion or geometry shifts during repeated reveals. Skip link focuses main.')

  await goto('/app', 'Log in to Knowit', appOrigin, '/login')
  assert.equal(await evaluate('document.querySelector(".sidebar")'), null)
  appOrigin = 'http://127.0.0.1:5174'
  await verifyAuth()
  await evaluate("localStorage.setItem('knowit-theme', 'light')")

  const routes = [
    ['/app', 'Your study space'],
    ['/app/library', 'My library'], ['/app/reviewers/new', 'Create reviewer'], ['/app/study', 'Study'],
    ['/app/planner', 'Study planner'], ['/app/bookmarks', 'Bookmarks'], ['/app/progress', 'Progress'],
    ['/app/achievements', 'Achievements'], ['/app/settings', 'Settings'], ['/app/study/session', 'Room to focus'],
    ['/missing', 'Page not found'], ['/app/missing', 'Page not found'],
  ]
  for (const width of [320, 375, 768, 1280, 1600]) {
    await viewport(width)
    for (const [path, heading] of routes) {
      await goto(path, heading)
      assert.equal(await evaluate('document.querySelectorAll("main").length'), 1, path)
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `${path} overflows at ${width}px`)
      assert.ok(await evaluate('document.title.includes("Knowit")'))
    }
    await goto('/', 'A personal space to study what matters.')
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `landing overflows at ${width}px`)
  }
  pass('All requested pages, focused study shell, and both fallbacks load at 320/375/768/1280/1600px with one main landmark and no horizontal overflow.')

  await goto('/app/study/session', 'Room to focus')
  await evaluate('window.knowitBeforeRefresh = true')
  await command('Page.reload', { ignoreCache: true })
  await waitFor(`!window.knowitBeforeRefresh && location.pathname === '/app/study/session' && document.querySelector('h1')?.textContent === 'Room to focus'`)
  assert.equal(await evaluate('document.documentElement.dataset.theme'), 'light')
  assert.equal(await evaluate(`(async () => {
    const icon = new Image(); icon.src = document.querySelector('link[rel=icon]').href;
    await icon.decode(); return icon.naturalWidth > 0;
  })()`), true)
  pass('Hard refresh preserves the nested route and persisted light theme. Chromium decodes the official SVG favicon.')

  await goto('/app/reviewers/new', 'Create reviewer')
  assert.equal(await evaluate('Array.from(document.querySelectorAll("form input, form textarea, form select, form button")).every(e => e.matches(":disabled"))'), true)
  await goto('/app/study/session', 'Room to focus')
  assert.equal(await evaluate('document.querySelector(".sidebar")'), null)
  pass('The reviewer editor shell cannot submit and the focused study layout excludes the sidebar.')

  await viewport(375)
  await goto('/', 'A personal space to study what matters.')
  await screenshot('phase21-landing-mobile.png')
  await goto('/app/library', 'My library')
  await click('.app-mobile-header button')
  await waitFor('!!document.querySelector("dialog[open]")')
  await delay(250)
  await screenshot('phase21-mobile-navigation.png')
  for (let i = 0; i < 15; i++) { await key('Tab'); assert.equal(await evaluate('!!document.activeElement.closest("dialog")'), true) }
  await key('Escape')
  await waitFor('!document.querySelector("dialog[open]")')
  assert.equal(await evaluate('document.activeElement.textContent'), 'Menu')
  await click('.app-mobile-header button')
  await click('dialog a[href="/app/planner"]')
  await waitFor('document.querySelector("h1")?.textContent === "Study planner"')
  assert.equal(await evaluate('document.querySelector("dialog[open]")'), null)
  assert.equal(await evaluate('document.activeElement.id'), 'main-content')
  await click('.app-mobile-header button')
  await viewport(1280)
  await waitFor('!document.querySelector("dialog[open]")')
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".sidebar")).display'), 'none')
  assert.equal(await evaluate('document.querySelector(".sidebar a[aria-current=page]").textContent'), 'Study planner')
  pass('Mobile menu traps focus, closes with Escape/navigation/breakpoint changes, restores focus, and marks the active desktop route.')

  await focus('.sidebar [aria-haspopup="menu"]'); await key('ArrowDown')
  await waitFor('document.activeElement.getAttribute("role") === "menuitem"')
  assert.equal(await evaluate('(() => { const r=document.querySelector("[role=menu]").getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight })()'), true)
  assert.equal(await evaluate('document.activeElement.textContent'), 'Light')
  await key('ArrowDown')
  assert.equal(await evaluate('document.activeElement.textContent'), 'Dark')
  await key('Enter')
  await waitFor('document.documentElement.dataset.theme === "dark"')
  await screenshot('phase21-app-dark.png')
  assert.equal(await evaluate('localStorage.getItem("knowit-theme")'), 'dark')
  await command('Network.setBlockedURLs', { urls: ['*assets/index-*.js', '*/src/main.tsx*'] })
  await command('Page.reload')
  await waitFor('document.querySelector("#root") && document.documentElement.dataset.theme === "dark"')
  assert.equal(await evaluate('document.getElementById("root").childElementCount'), 0)
  assert.equal(await evaluate('document.documentElement.style.colorScheme'), 'dark')
  await command('Network.setBlockedURLs', { urls: [] })
  await goto('/', 'A personal space to study what matters.')
  await screenshot('phase21-landing-dark.png')
  await goto('/app/settings', 'Settings')
  await focus('input[type=checkbox]')
  await key(' ', 'Space')
  await waitFor('document.documentElement.dataset.motion === "reduced"')
  await goto('/', 'A personal space to study what matters.')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('${logo}')).animationName`), 'none')
  assert.ok(parseFloat(await evaluate('getComputedStyle(document.querySelector(".btn")).transitionDuration')) <= .001)
  await goto('/app/settings', 'Settings')
  assert.equal(await evaluate('document.querySelector("input[type=checkbox]").checked'), true)
  await focus('input[type=checkbox]')
  await key(' ', 'Space')
  await waitFor('document.documentElement.dataset.motion === "system"')
  await evaluate("(() => { const s=document.querySelector('select'); s.value='system'; s.dispatchEvent(new Event('change',{bubbles:true})) })()")
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
  await waitFor('document.documentElement.dataset.theme === "light"')
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
  await waitFor('document.documentElement.dataset.theme === "dark"')
  await evaluate("(() => { const s=document.querySelector('select'); s.value='light'; s.dispatchEvent(new Event('change',{bubbles:true})) })()")
  await waitFor('document.documentElement.dataset.theme === "light"')
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
  assert.equal(await evaluate('document.documentElement.dataset.theme'), 'light')
  const injected = await command('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new Error('Storage disabled for verification')}})" })
  await goto('/', 'A personal space to study what matters.')
  assert.equal(await evaluate('document.documentElement.dataset.theme'), 'dark')
  await click('[aria-haspopup="menu"]'); await click('[role="menuitem"]')
  await waitFor('document.documentElement.dataset.theme === "light"')
  await command('Page.removeScriptToEvaluateOnNewDocument', { identifier: injected.identifier })
  pass('Theme menu/select, persisted pre-React theme, system changes, explicit overrides, and unavailable storage all work.')

  // Contrast for semantic text, action, border, and focus pairs in both themes.
  for (const theme of ['light', 'dark']) {
    const palette = await evaluate(`(() => { document.documentElement.dataset.theme=${JSON.stringify(theme)}; const s=getComputedStyle(document.documentElement); return Object.fromEntries(['surface','panel','subtle','ink','muted','primary','primary-soft','primary-hover','on-primary','danger','danger-soft','success','control-border','warm-surface','warm-ink','focus-color'].map(k=>[k,s.getPropertyValue('--'+k).trim()])) })()`)
    const luminance = hex => {
      if (hex.length === 4) hex = '#' + [...hex.slice(1)].map(value => value + value).join('')
      const rgb = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722
    }
    const ratio = (a, b) => { const x = luminance(palette[a]), y = luminance(palette[b]); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05) }
    for (const text of ['ink', 'muted', 'primary', 'danger', 'success']) for (const bg of ['surface', 'panel', 'subtle']) assert.ok(ratio(text, bg) >= 4.5, `${theme} ${text}/${bg}: ${ratio(text,bg)}`)
    for (const bg of ['primary','primary-hover']) assert.ok(ratio('on-primary', bg) >= 4.5)
    assert.ok(ratio('primary','primary-soft') >= 4.5)
    assert.ok(ratio('danger','danger-soft') >= 4.5)
    assert.ok(ratio('control-border','panel') >= 3)
    assert.ok(ratio('warm-ink','warm-surface') >= 4.5)
    for (const bg of ['surface', 'panel', 'primary-soft']) assert.ok(ratio('focus-color',bg) >= 3)
  }
  pass('Semantic text/action contrast meets 4.5:1; control boundaries meet 3:1 in both themes.')

  await goto('/tests/fixtures/ui.html', 'UI verification fixture', 'http://127.0.0.1:5174')
  await focus('#test-input'); await key('Tab')
  await waitFor('document.getElementById("test-input").getAttribute("aria-invalid") === "true"')
  assert.ok(await evaluate('document.getElementById("test-input").getAttribute("aria-describedby").includes("test-input-error")'))
  await focus('#test-input'); await command('Input.insertText', { text: 'A test title' })
  await waitFor('!document.getElementById("test-input").hasAttribute("aria-invalid")')
  await key('Enter')
  await waitFor('document.getElementById("test-submit").disabled')
  await key('Enter')
  assert.equal(await evaluate('document.getElementById("submissions").textContent'), '1')
  assert.equal(await evaluate('document.getElementById("test-submit").textContent.trim().includes("Saving...")'), true)
  await waitFor('!document.getElementById("test-submit").disabled')
  await focus('#test-checkbox'); await key(' ', 'Space')
  await waitFor('document.getElementById("checkbox-result").textContent === "Checked"')
  const tree = await command('Accessibility.getFullAXTree')
  for (const node of tree.nodes.filter(node => !node.ignored && ['button', 'textbox', 'combobox', 'checkbox', 'link'].includes(node.role?.value))) assert.ok(node.name?.value, `Unnamed ${node.role.value}`)
  pass('Field labels/descriptions/errors, blur validation, error recovery, native Enter submission, duplicate protection, checkbox keys, and accessible control names.')

  await focus('#dialog-trigger'); await key('Enter')
  await waitFor('!!document.querySelector("dialog[open]")')
  for (let i = 0; i < 6; i++) { await key('Tab'); assert.equal(await evaluate('!!document.activeElement.closest("dialog")'), true) }
  await key('Tab', 'Tab', 8)
  assert.equal(await evaluate('!!document.activeElement.closest("dialog")'), true)
  await key('Escape')
  await waitFor('!document.querySelector("dialog[open]")')
  assert.equal(await evaluate('document.activeElement.id'), 'dialog-trigger')
  await focus('[aria-haspopup="menu"]'); await key('ArrowUp')
  await waitFor('document.activeElement.textContent === "Gamma"')
  await key('Home'); assert.equal(await evaluate('document.activeElement.textContent'), 'Alpha')
  await key('ArrowDown'); assert.equal(await evaluate('document.activeElement.textContent'), 'Gamma')
  await key('Enter'); await waitFor('document.getElementById("selected-action").textContent === "Gamma"')
  await focus('[aria-haspopup="menu"]'); await key('ArrowDown'); await key('Escape')
  assert.equal(await evaluate('document.activeElement.getAttribute("aria-haspopup")'), 'menu')
  await key('ArrowDown'); await key('Tab')
  await waitFor('!document.querySelector("[role=menu]")')
  assert.notEqual(await evaluate('document.activeElement.tagName'), 'BODY')
  for (let i = 0; i < 3; i++) {
    await focus('[aria-haspopup="menu"]'); await key('ArrowDown')
    await waitFor('!!document.querySelector("[role=menu]")')
    await key('Escape')
    await waitFor('document.querySelector(".dropdown-menu").inert')
  }
  await waitFor('getComputedStyle(document.querySelector(".dropdown-menu")).display === "none"')
  await focus('#tooltip-trigger'); await waitFor('!!document.querySelector("[role=tooltip]")')
  await key('Escape'); await waitFor('!document.querySelector("[role=tooltip]")')
  await evaluate('document.activeElement.blur()')
  await hover('#tooltip-trigger'); await waitFor('!!document.querySelector("[role=tooltip]")')
  await hover('[role="tooltip"]'); assert.equal(await evaluate('!!document.querySelector("[role=tooltip]")'), true)
  await key('Escape'); await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 })
  await viewport(320)
  await focus('#tooltip-trigger'); await waitFor('!!document.querySelector("[role=tooltip]")')
  assert.equal(await evaluate('(() => { const r=document.querySelector("[role=tooltip]").getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.top>=0 })()'), true)
  await key('Escape'); await viewport(1280)
  pass('Dialog focus containment/restoration; dropdown Up/Down/Home/Tab/Escape/disabled skipping; tooltip focus/hover/Escape and hoverable content.')

  await click('#toast-trigger'); await waitFor('!!document.querySelector(".toast")')
  await hover('.toast'); await delay(850)
  assert.equal(await evaluate('!!document.querySelector(".toast")'), true)
  await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 })
  await waitFor('!document.querySelector(".toast")')
  await click('#toast-trigger'); await waitFor('!!document.querySelector(".toast")'); await focus('.toast button')
  await delay(850); assert.equal(await evaluate('!!document.querySelector(".toast")'), true)
  await focus('#toast-trigger'); await waitFor('!document.querySelector(".toast")')
  await click('#toast-trigger'); await waitFor('!!document.querySelector(".toast")')
  await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
  await delay(850); assert.equal(await evaluate('!!document.querySelector(".toast")'), true)
  await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
  await waitFor('!document.querySelector(".toast")')
  await click('#error-toast-trigger'); await delay(850)
  assert.equal(await evaluate('document.querySelector(".toast [role=alert]")?.textContent'), 'Persistent error')
  await click('.toast button'); await waitFor('!document.querySelector(".toast")')
  await evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Try again').click()")
  assert.equal(await evaluate('document.getElementById("retries").textContent'), '1')
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  assert.ok(parseFloat(await evaluate('getComputedStyle(document.querySelector(".spinner")).animationDuration')) <= .001)
  assert.ok(parseFloat(await evaluate('getComputedStyle(document.querySelector(".btn")).transitionDuration')) <= .001)
  pass('Toasts pause on hover/focus/simulated hidden-tab events, resume remaining time, keep errors persistent, and dismiss; retry callback and reduced motion work.')

  assert.deepEqual(exceptions, [])
  assert.deepEqual(failed, [])
  assert.deepEqual(external, [])
  assert.equal((await fetch('http://127.0.0.1:4173/og-image.png')).headers.get('content-type'), 'image/png')
  pass('No runtime exceptions, unexpected failed requests, or external requests; production share image is served.')
} finally {
  if (socket?.readyState === WebSocket.OPEN) { socket.send(JSON.stringify({ id: 999999, method: 'Browser.close' })); socket.close() }
  browser?.kill()
  for (const task of pending.values()) clearTimeout(task.timeout)
  await development?.close()
  if (production) await new Promise(resolve => production.httpServer.close(resolve))
}
