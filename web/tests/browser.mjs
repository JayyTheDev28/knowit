// Run after `npm run build`. Uses an installed Chromium browser, not a test dependency.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer, preview } from 'vite'
import { verifyStudy } from './study-workflow.mjs'
import { verifyTutorials } from './tutorial-workflow.mjs'
import { verifyLibrary } from './library-workflow.mjs'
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
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`Timeout: ${method}`)) }, method === 'Page.captureScreenshot' ? 60000 : 30000)
    pending.set(id, { resolve, reject, timeout })
    socket.send(JSON.stringify({ id, method, params }))
  })
}
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  assert.equal(result.exceptionDetails, undefined, JSON.stringify(result.exceptionDetails))
  return result.result.value
}
async function waitFor(expression, attempts=200) {
  for (let i = 0; i < attempts; i++) {
    try {
      if (await evaluate(`Boolean(${expression})`)) return
    } catch (error) {
      // Authentication can replace the document while a poll is in flight.
      if (socket.readyState !== WebSocket.OPEN ||
          !['Inspected target navigated or closed', 'Execution context was destroyed.'].includes(error.message)) throw error
    }
    await delay(50)
  }
  const detail = await evaluate("({ path:location.pathname, heading:document.querySelector('h1')?.textContent, notices:[...document.querySelectorAll('[role=alert],.field-error')].map(e=>e.textContent) })")
  throw new Error(`Condition not met: ${expression}. ${JSON.stringify(detail)}`)
}
async function goto(path, heading, origin = appOrigin, expectedPath = path.split(/[?#]/)[0]) {
  const navigation = await command('Page.navigate', { url: origin + path })
  assert.equal(navigation.errorText, undefined)
  await waitFor(`location.pathname === ${JSON.stringify(expectedPath)} && document.querySelector('h1')?.textContent === ${JSON.stringify(heading)}`, 1000)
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
async function verifyMascotSpacing() {
  const collisions = await evaluate(`(() => {
    const art = [...document.querySelectorAll('.mascot img, .brand-art')]
      .map(image => ({ name: image.closest('.mascot')?.dataset.variant || 'logo', rect: image.getBoundingClientRect() }))
      .filter(({rect}) => rect.width && rect.height)
    const collisions = []
    for (const [i, a] of art.entries()) {
      for (const b of art.slice(i + 1)) {
        if (a.name === 'logo' && b.name === 'logo') continue
        const x = Math.max(a.rect.left - b.rect.right, b.rect.left - a.rect.right)
        const y = Math.max(a.rect.top - b.rect.bottom, b.rect.top - a.rect.bottom)
        if (Math.max(x, y) < 32) collisions.push([a.name, b.name])
      }
    }
    return collisions
  })()`)
  assert.deepEqual(collisions, [], 'Leave travel space between mascots and the logo')
}
async function verifyCompactDashboard() {
  await viewport(1280)
  const dimensions = await evaluate(`(() => {
    const scene = document.querySelector('.dashboard-scene')
    const cat = scene.querySelector('.dashboard-cast')
    const sidebar = document.querySelector('.sidebar, .admin-sidebar')
    const size = scene.getBoundingClientRect().height
    const catWidth = cat.querySelector('img').offsetWidth
    cat.style.display = 'none'
    const remaining = scene.getBoundingClientRect().height
    cat.style.display = ''
    return { size, catWidth, remaining, sidebarOverflow: sidebar.scrollHeight - sidebar.clientHeight }
  })()`)
  assert.ok(dimensions.size >= 160 && dimensions.size <= 220, JSON.stringify(dimensions))
  assert.ok(dimensions.catWidth >= 80 && dimensions.catWidth <= 160, JSON.stringify(dimensions))
  assert.equal(dimensions.remaining, dimensions.size, 'Mascot stays out of layout flow')
  assert.ok(dimensions.sidebarOverflow <= 1, JSON.stringify(dimensions))
  console.log(`Desktop dashboard banner: ${Math.round(dimensions.size)}px. Mascot: ${Math.round(dimensions.catWidth)}px.`)
  await click('.sidebar-toggle')
  const compactSidebarFits = "(() => { const s = document.querySelector('.sidebar, .admin-sidebar'); return s.scrollWidth <= s.clientWidth + 1 && s.scrollHeight <= s.clientHeight + 1 })()"
  await waitFor("document.querySelector('[data-compact=true]') && " + compactSidebarFits)
  await click('.sidebar-toggle')
}
async function screenshot(name, viewportOnly = false) {
  const result = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !viewportOnly })
  await writeFile(resolve(temp, name), Buffer.from(result.data, 'base64'))
}
function pass(message) { console.log(`PASS: ${message}`) }

// Opt in to a three-width, two-theme visual review with the same isolated backend fixture.
async function reviewScreen(name) {
  const filter = process.env.KNOWIT_VISUAL_REVIEW
  if (!filter || (filter !== '1' && !filter.split(',').includes(name) && !name.startsWith(filter))) return
  const folder = resolve(temp, 'phase42-review')
  await mkdir(folder, { recursive: true })
  const previous = await evaluate('({ width:innerWidth, height:innerHeight, theme:document.documentElement.dataset.themePreference, y:scrollY })')
  const theme = value => evaluate(`window.dispatchEvent(new StorageEvent('storage',{key:'knowit-theme',newValue:${JSON.stringify(value)}}))`)
  for (const width of [375, 768, 1280]) {
    await viewport(width, width === 375 ? 812 : 900)
    for (const mode of ['light', 'dark']) {
      await theme(mode)
      await waitFor(`document.documentElement.dataset.theme === ${JSON.stringify(mode)}`)
      await evaluate('window.scrollTo(0,0)')
      await delay(260)
      assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), name + ' overflows at ' + width)
      await verifyMascotSpacing()
      if (name === 'landing' && width === 1280) {
        // Capture the footer visitor during the visible part of its occasional entrance.
        await evaluate("document.querySelector('footer').scrollIntoView({block:'end'})")
        await waitFor("document.querySelector('footer .mascot img').naturalWidth > 0")
        await evaluate("document.querySelector('footer .mascot img').getAnimations().forEach(animation => { animation.currentTime = 4000 })")
        await screenshot('phase42-review/footer-1280-' + mode + '.png', true)
        await evaluate('window.scrollTo(0,0)')
      }
      await screenshot('phase42-review/' + name + '-' + width + '-' + mode + '.png', !['landing', 'feedback'].includes(name))
    }
  }
  await theme(previous.theme)
  await viewport(previous.width, previous.height)
  await evaluate('window.scrollTo(0,' + previous.y + ')')
}

async function enter(selector, value) {
  const field=`document.querySelector(${JSON.stringify(selector)})`
  await waitFor(`${field} && !${field}.disabled`)
  for(let attempt=0;attempt<3;attempt++){
    await evaluate(`(() => { const input=${field}; input.focus(); input.select() })()`)
    await command('Input.insertText', { text: value })
    if(await evaluate(`${field}?.value === ${JSON.stringify(value)}`))return
  }
  throw new Error('Browser could not enter text in '+selector)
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

async function verifyDemo() {
  for (const width of [375, 1280]) {
    await viewport(width, width === 375 ? 812 : 900)
    const touch = width === 375
    await command('Emulation.setTouchEmulationEnabled', { enabled: touch })
    const choose = async text => {
      const selector = `[...document.querySelectorAll('#approach button')].find(b=>b.textContent.trim()===${JSON.stringify(text)} && !b.disabled)`
      await waitFor(selector)
      const point = await evaluate(`(() => {
        const button=${selector}
        button.scrollIntoView({block:'center'})
        const r=button.getBoundingClientRect()
        return {x:r.left+r.width/2,y:r.top+r.height/2}
      })()`)
      if (touch) {
        await command('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[point]})
        await command('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]})
      } else {
        await command('Input.dispatchMouseEvent', {type:'mouseMoved',...point})
        for (const type of ['mousePressed','mouseReleased'])
          await command('Input.dispatchMouseEvent', {type,button:'left',clickCount:1,...point})
      }
      await delay(85)
      assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'))
    }
    await click('.sample-folders button:last-child')
    await waitFor("document.querySelector('.sample-books').textContent.includes('Inside a cell')")
    await delay(510)
    await click('.sample-books button:first-child')
    await waitFor("document.querySelector('.sample-open .sample-note')")
    await delay(380)
    await click('.sample-open summary')
    await waitFor("document.querySelector('.sample-open details[open] p').textContent.includes('Nucleus')")
    await delay(380)
    await click('.sample-open .demo-save')
    await waitFor("document.querySelector('.demo-save').ariaPressed==='true'")
    await choose('Practice this reviewer')
    await choose('Flip card')
    await choose('Again')
    await choose('Next question')
    await choose('Quiz')
    await choose('Mitochondrion')
    await waitFor("document.querySelector('.demo-feedback [data-correct=false]').textContent.includes('Nucleus')")
    await choose('Next question')
    await choose('Mitochondrion')
    await choose('Next question')
    await choose('Ribosome')
    await choose('Matching')
    for (const answer of ['Nucleus','Produces ATP','Nucleus','Stores most DNA','Mitochondrion','Produces ATP','Ribosome','Builds proteins'])
      await choose(answer)
    await waitFor("document.querySelector('.sample-task>.btn')?.textContent==='View results'")
    await click('.sample-task>.btn')
    await waitFor("document.querySelector('.demo-score meter')?.value===71")
    const filters = () => evaluate("document.querySelector('.demo-filters').innerText.replace(/\\s/g,'')")
    assert.equal(await filters(), 'History8Tryagain3Saved1')
    await click('.demo-filters button:nth-child(2)')
    await waitFor("document.querySelectorAll('.demo-results .sample-question').length===3")
    await choose('Retry')
    await choose('Nucleus')
    await click('.sample-task>.btn')
    await waitFor("document.querySelector('.demo-score meter')?.value===75")
    await click('.demo-filters button:last-child')
    await choose('Review')
    await choose('Nucleus')
    await click('.sample-task>.btn')
    await waitFor("document.querySelector('.demo-score meter')?.value===78")
    await choose('Back to practice')
    await choose('Flashcards')
    await waitFor("document.querySelector('.study-card h3').textContent.includes('ATP')")
    await choose('Reset demo')
    await choose('Revisit')
    await waitFor("!document.querySelector('.demo-score meter') && document.querySelector('.demo-results')?.textContent.includes('start your history')")
    assert.equal(await filters(), 'History0Tryagain0Saved0')
    assert.equal(await evaluate("document.querySelector('.demo-next a').pathname"), '/register')
    await choose('Collect')
    await verifyMascotSpacing()
  }
  pass('Guest journal on touch and desktop: folders, reviewer, recall, quiz, pairs, attempt accuracy, retry, bookmarks and reset.')
}

function select(selector, option) {
  return evaluate(`(() => {
    const select = document.querySelector(${JSON.stringify(selector)});
    select.value = ${JSON.stringify(option)};
    select.dispatchEvent(new Event('change',{ bubbles:true }));
  })()`)
}

async function verifySettingsOnlyTheme() {
  const expected = await evaluate("location.pathname === '/app/settings'") ? 1 : 0
  assert.equal(await evaluate(`document.querySelectorAll('select[name="theme"], .theme-control').length`), expected)
}

async function verifyAdmin() {
  const text = (selector, value) => waitFor(`[...document.querySelectorAll(${JSON.stringify(selector)})].some(e=>e.textContent.includes(${JSON.stringify(value)}))`)
  const submit = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).requestSubmit()`)

  await text('.admin-metrics dd', '26')
  await press('Show me')
  await waitFor("document.querySelector('.tutorial-copy h2')?.textContent==='Explore administration'")
  const beforeTour=auth.requests.length
  for(const path of ['users','announcements','resources','activity','settings']){
    await press('Next step')
    await click('.tutorial-controls a')
    await waitFor(`location.pathname==='/admin/${path}' && !!document.querySelector('.tutorial-target')`)
  }
  await press('Finish guide')
  await press('Done')
  const reads=['account_access','workspace_available','admin_overview','admin_users','admin_resources']
  assert.deepEqual(auth.requests.slice(beforeTour).filter(r=>r.method!=='GET' && r.path!=='/rest/v1/profiles' && !reads.some(name=>r.path==='/rest/v1/rpc/'+name)),[])
  await goto('/admin','Overview')
  await click('.scene-ledger .motion-toggle')
  await waitFor("getComputedStyle(document.querySelector('.scene-drift')).animationName === 'none'")
  await click('.scene-ledger .motion-toggle')
  await waitFor("getComputedStyle(document.querySelector('.scene-drift')).animationName === 'print-drift'")
  await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.scene-drift')).animationPlayState"), 'paused')
  await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
  await reviewScreen('admin-overview')
  assert.ok(await evaluate("!!document.querySelector('.scene-ledger .mascot[data-variant=tuxedo-laptop]') && !!document.querySelector('.admin-sidebar .mascot[data-variant=tuxedo-sitting]')"))
  await verifyCompactDashboard()
  assert.ok(await evaluate("!!document.querySelector('.admin-body > .ambient-stars[data-still]') && !!document.querySelector('.scene-ledger > .ambient-stars')"))
  for (const width of [320, 768, 1280]) {
    await viewport(width)
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'))
  }
  await screenshot('phase42-admin-overview.png')
  await viewport(375)
  await press('Menu')
  await waitFor("!!document.querySelector('dialog[open]')")
  await key('Escape')
  await waitFor("!document.querySelector('dialog[open]')")
  await viewport(1280)
  for (const theme of ['dark', 'light']) {
    await goto('/app/settings', 'Settings')
    await select('select[name=theme]', theme)
    await goto('/admin', 'Overview')
    await text('.admin-metrics dd', '26')
    await verifySettingsOnlyTheme()
    assert.equal(await evaluate('document.documentElement.dataset.theme'), theme)
  }

  auth.controls.failOverview = true
  await press('Refresh')
  await text('[role=alert]', 'could not load platform statistics')
  auth.controls.failOverview = false
  await press('Try again')
  await text('.admin-metrics dd', '26')
  await goto('/admin/analytics', 'Platform analytics')
  await text('figcaption', 'Questions created')
  await reviewScreen('admin-analytics')
  await waitFor("document.querySelector('.admin-chart details summary')?.textContent.includes('View')")
  await goto('/admin/resources', 'Resource monitoring')
  await text('.admin-metrics dd', '12 MiB')
  await text('dd', 'Unavailable until Knowit adds AI')
  await reviewScreen('admin-resources')

  await goto('/admin/users', 'User management')
  await text('[role=status]', '1–25 of 26')
  await reviewScreen('admin-users')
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
  await reviewScreen('admin-account')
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
  await reviewScreen('admin-announcements')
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
  await reviewScreen('admin-activity')
  assert.ok(await evaluate("!document.querySelector('tbody').textContent.includes('Settings updated')"))
  await goto('/admin/settings', 'System settings')
  await press('Disable maintenance mode')
  await click('dialog[open] .btn-primary')
  await text('strong', 'Disabled')
  await reviewScreen('admin-settings')
  await goto('/admin/unknown', 'Page not found')
  await reviewScreen('admin-fallback')
  await goto('/admin/settings', 'System settings')
  assert.equal(auth.settings.maintenance_mode, false)
  pass('Admin workspace: statistics, loading/error retry, responsive navigation and themes, directory filters/pagination, suspension/restoration, publication preview and archive, audit filters, and maintenance settings.')
}

async function verifyAuth() {
  async function signOutFromProfile() {
    await click('.sidebar .profile-control')
    await press('Sign out')
    await waitFor("location.pathname === '/'")
  }
  const formError = text => waitFor(`Array.from(document.querySelectorAll('[role=alert], .field-error')).some(e=>e.textContent.includes(${JSON.stringify(text)}))`)
  const submit = () => evaluate("document.querySelector('form').requestSubmit()")
  await goto('/app/library', 'Log in to Knowit', appOrigin, '/login')
  assert.equal(await evaluate("document.querySelector('.public-header .brand').pathname"), '/')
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
  await reviewScreen('login')
  await waitFor("document.querySelector('.auth-cover .mascot[data-variant=tuxedo-waving] img')?.naturalWidth > 0")
  assert.ok(await evaluate("document.querySelector('.auth-cover .ambient-stars[aria-hidden=true]') && !document.querySelector('.auth-form .ambient-stars')"))
  assert.ok(!await evaluate("document.body.innerText.includes('Your session ended')"))
  await login('limit@example.invalid')
  await formError('Too many requests')
  await login('network@example.invalid')
  await formError('could not reach')
  await login('missing@example.invalid')
  await formError('incorrect')
  await goto('/register', 'Create your account')
  await reviewScreen('register')
  await waitFor("document.querySelector('.auth-cover .mascot[data-variant=tabby-waving] img')?.naturalWidth > 0")
  assert.ok(!await evaluate("document.body.innerText.includes('Your session ended')"))
  await click('button[aria-label="Show password"]')
  assert.equal(await evaluate('document.querySelector("[name=password]").type'), 'text')
  await click('button[aria-label="Hide password"]')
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
  await reviewScreen('confirmation')
  await goto('/auth/callback?token_hash=confirmation&type=email', 'Continue to Knowit')
  await press('Confirm email')
  await waitFor("location.pathname === '/app' && !!document.querySelector('.sidebar')")
  await waitFor("document.querySelector('.tutorial-invite')?.textContent.includes('Welcome to Knowit')")
  await signOutFromProfile()

  await goto('/auth/callback?error=access_denied', 'Continue to Knowit')
  await formError('cancelled')
  await reviewScreen('callback')
  await goto('/auth/callback?code=one&code=two', 'Continue to Knowit')
  await formError('invalid')
  await goto('/forgot-password', 'Forgot your password?')
  await reviewScreen('recovery')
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
  await reviewScreen('reset')
  await enter('input[name=password]', 'new-password')
  await enter('input[name=confirm]', 'new-password')
  await submit()
  await waitFor("location.pathname === '/app' && !!document.querySelector('.sidebar')")
  await signOutFromProfile()
  await goto('/app/library', 'Log in to Knowit', appOrigin, '/login')
  await press('Continue with Google')
  await waitFor("location.pathname === '/app/library' && !!document.querySelector('.sidebar')")
  const authorize = auth.requests.find(r => r.path.endsWith('/authorize'))
  assert.equal(authorize.query.provider, 'google')
  assert.equal(authorize.query.redirect_to, appOrigin + '/auth/callback')
  assert.equal(authorize.query.code_challenge_method, 's256')
  assert.equal(auth.requests.filter(r => r.query.grant_type === 'pkce').length, 1)
  await click('.sidebar .brand')
  await waitFor("location.pathname === '/app' && document.querySelector('.desk-overview')")
  assert.equal(await evaluate("document.querySelector('.sidebar .profile-details bdi').textContent"), auth.accounts.ordinary.name)
  assert.equal(await evaluate("document.querySelector('.sidebar .profile-details small').textContent"), 'Signed in')
  assert.ok(await evaluate(`(() => {
    const controls = [...document.querySelectorAll('.sidebar .account-tools .btn')]
    const bounds = controls[0].getBoundingClientRect()
    return controls.length === 2 && controls.every(button => {
      const rect = button.getBoundingClientRect()
      return rect.left === bounds.left && rect.width === bounds.width && rect.height >= 36
        && getComputedStyle(button).borderColor !== 'rgba(0, 0, 0, 0)'
    })
  })()`), 'Aligned dashboard account controls with visible boundaries')
  await goto('/admin', 'Administrator access required')
  await reviewScreen('admin-denied')
  await goto('/app', 'Your study space')
  await focus('.sidebar .profile-control')
  await key('ArrowDown')
  await waitFor("document.activeElement.textContent === 'Your profile'")
  await key('Enter')
  await waitFor("location.hash === '#profile' && document.activeElement.id === 'profile'")
  await enter('input[autocomplete=nickname]', 'Updated Reader')
  await press('Save profile')
  await waitFor("document.body.textContent.includes('Profile saved.')")
  assert.equal(auth.accounts.ordinary.name, 'Updated Reader')
  await waitFor("document.querySelector('.sidebar .profile-details bdi')?.textContent === 'Updated Reader'")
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
  await reviewScreen('suspended')
  auth.accounts.ordinary.status = 'active'
  await press('Check account status')
  await waitFor("location.pathname === '/app'")
  await signOutFromProfile()
  await command('Runtime.evaluate', { expression: 'history.back()' })
  await waitFor("location.pathname === '/login' || !document.querySelector('.sidebar')")
  await goto('/admin', 'Log in to Knowit', appOrigin, '/login')
  await login('owner@example.invalid')
  await waitFor("document.querySelector('h1')?.textContent === 'Set up administrator MFA'")
  await reviewScreen('mfa-setup')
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
  await reviewScreen('mfa-verify')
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
  await reviewScreen('maintenance')
  auth.settings.maintenance_mode = false
  await press('Check availability')
  await waitFor("document.querySelector('h1')?.textContent === 'My library'")
  pass('Simulated Auth: validation, login, confirmation, resend, recovery, Google PKCE, account switching, profile update, suspension, and administrator MFA.')
  // An SDK sign-out outside the app's voluntary logout path simulates session termination.
  await evaluate("(async () => { const {getSupabaseClient} = await import('/src/lib/supabase.ts'); await getSupabaseClient().auth.signOut({scope:'local'}) })()")
  await waitFor("location.pathname === '/login' && document.body.innerText.includes('Your session ended')")
  await click('.auth-form a[href="/register"]')
  await waitFor("location.pathname === '/register' && document.querySelector('h1')?.textContent === 'Create your account'")
  assert.ok(!await evaluate("document.body.innerText.includes('Your session ended')"))
  await goto('/app/library', 'Log in to Knowit', appOrigin, '/login')
  assert.ok(!await evaluate("document.body.innerText.includes('Your session ended')"))
  await login('reader@example.invalid')
  await waitFor("location.pathname === '/app/library' && !!document.querySelector('.sidebar')")
}

async function verifyInsights() {
  await goto('/app/progress','Progress')
  await waitFor("document.body.innerText.includes('No practice in this selection')")
  auth.controls.practiceFixture=true
  await goto('/app/progress','Progress')
  await waitFor("document.querySelector('.plot button')")
  await click('[aria-label="Guide to Read your progress"]')
  await waitFor("document.querySelector('.tutorial-copy')?.textContent.includes('Change the date range')")
  await focus('#report-range')
  await key('Home')
  await waitFor("document.querySelectorAll('.plot button').length===7")
  await press('Next step')
  await waitFor("document.querySelector('.tutorial-copy')?.textContent.includes('Select a stage')")
  await focus('.stage-list button:nth-child(2)')
  await key('Enter')
  await waitFor("document.querySelector('.tutorial-copy')?.textContent.includes('Pick a date')")
  await click('.calendar-days button:enabled')
  await press('Done')
  await focus('.plot button:first-of-type')
  await waitFor("document.querySelector('.plot button:first-of-type').ariaPressed==='true'")
  await press('Weekly')
  await waitFor("document.querySelectorAll('.plot button').length===2")
  await focus('#report-book')
  await key('End')
  await waitFor("document.querySelector('#report-book').value==='book1' && document.querySelectorAll('.compare-rows>div').length===1")
  await press('Section')
  await waitFor("document.querySelector('.compare-rows')?.textContent.includes('Poetry')")
  await goto('/app/achievements','Achievements')
  await waitFor("document.querySelectorAll('.award-shelf button').length===13")
  await click('[aria-label="Guide to Explore achievements"]')
  await waitFor("document.querySelector('.tutorial-copy')?.textContent.includes('Choose All')")
  await press('Earned')
  await waitFor("document.querySelectorAll('.award-shelf button').length===8")
  await focus('[data-code=smart]')
  await key('Enter')
  await waitFor("document.querySelector('dialog[open] .award-detail[data-celebrate=true]')")
  await key('Escape')
  await waitFor("document.activeElement?.dataset.code==='smart'")
  await press('Done')
  await press('To discover')
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await click('[data-code=subjects]')
  await waitFor("document.querySelector('dialog[open] progress')?.value===2")
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.award-detail .collectible')).animationName"),'none')
  await key('Escape')
  await command('Emulation.setEmulatedMedia',{features:[]})
  await goto('/app','Your study space')
  await waitFor("document.querySelector('.desk-learning .collectible')")
  pass('Progress filters, keyboard charts, UTC calendar, both guides, award details, focus return, motion reduction and dashboard.')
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
  const mascotFiles = (await readdir('public/mascots/webp')).filter(file => file.endsWith('.webp'))
  assert.ok(mascotFiles.length >= 36, 'Every current mascot has three responsive files')
  for (const file of mascotFiles) types.push([`/mascots/webp/${file}`, /image\/webp/])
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
  await goto('/', 'Give your notes another life.')
  await evaluate("localStorage.setItem('knowit-theme', 'light')")
  await command('Page.reload')
  await waitFor("document.documentElement?.dataset.theme === 'light' && document.querySelector('h1')")
  const logo = '.brand-hero img'
  await waitFor(`document.querySelector('${logo}')?.naturalWidth > 0`)
  await waitFor("document.querySelector('.reading-perch img')?.naturalWidth > 0")
  const heroMotion = () => evaluate(`[...document.querySelectorAll('.paper-plane, .sky-pencil, .open-book, .lantern-dust i:first-child')].map(el=>getComputedStyle(el).animationName)`)
  assert.deepEqual(await heroMotion(), ['firefly','glide','drift-notes','book-bob'])
  for (const width of [320,390,768,1024,1280,1440,1600]) {
    await viewport(width, width < 500 ? 812 : 768)
    assert.ok(await evaluate(`(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      const cover = box('.cover'), actions = box('.cover-actions'), reader = box('.reading-perch'), art = box('.cover-mascot')
      return cover.left === 0 && cover.width === document.documentElement.clientWidth &&
        (!reader.width || reader.top - actions.bottom > 12) &&
        (art.left > actions.right || art.top > actions.bottom)
    })()`), 'Full-bleed scene with clear actions at '+width)
    await verifyMascotSpacing()
  }
  await viewport(1280)
  const perch = '.recall-perch .mascot[data-placement=perch]'
  await waitFor(`document.querySelector('${perch} img')?.naturalWidth > 0`)
  assert.deepEqual(await evaluate(`(() => {
    const mascot = document.querySelector('${perch}'), image = mascot.querySelector('img')
    return [mascot.getAttribute('aria-hidden'), image.alt, getComputedStyle(mascot).pointerEvents, image.currentSrc.includes('/mascots/webp/')]
  })()`), ['true', '', 'none', true])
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
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.paper-plane')).animationPlayState"),'paused')
  await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
  await command('Performance.enable')
  await evaluate("document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))))")
  const layoutCount = async () => (await command('Performance.getMetrics')).metrics.find(metric => metric.name === 'LayoutCount').value
  // Allow boot-time Auth and visibility recovery to settle before sampling idle motion.
  await delay(600)
  const layoutBefore = await layoutCount()
  await delay(500)
  assert.equal(await layoutCount(), layoutBefore, 'Settling logo must not trigger layout on each frame')
  await verifyDemo()
  await click('.cover-actions a[href="#approach"]')
  await waitFor("document.querySelector('.study-card')")
  await delay(450)
  const previewGeometry = () => evaluate("['.brand-hero','.preview-sheet','.study-card','[aria-controls=example-answer]'].map(s=>{ const r=document.querySelector(s).getBoundingClientRect(); return [r.x,r.y,r.width,r.height] })")
  for (const width of [320, 1280]) {
    await viewport(width)
    await delay(250)
    const before = await previewGeometry()
    for (let i = 0; i < 3; i++) {
      await click('[aria-controls="example-answer"]')
      await waitFor("document.querySelector('#example-answer p:not([aria-hidden=true])')?.textContent.startsWith('Earth rotates')")
      await click('[aria-controls="example-answer"]')
      assert.equal(await evaluate("document.querySelector('[aria-controls=example-answer]').getAttribute('aria-expanded')"), 'false')
    }
    // Position relative to the document may change during pointer scrolling. Layout dimensions and relative offsets must not.
    await delay(450)
    const after = await previewGeometry()
    assert.deepEqual(before.map(([x,y,w,h])=>[x,y-before[0][1],w,h]), after.map(([x,y,w,h])=>[x,y-after[0][1],w,h]))
  }
  await click('.demo-legend button')
  await evaluate('window.scrollTo(0,0)')
  await screenshot('phase42-landing-light.png')
  await reviewScreen('landing')
  await viewport(1280)
  await command('Emulation.setTouchEmulationEnabled', { enabled: false })
  await evaluate('window.scrollTo(0,0)')
  const scene = await evaluate("(() => { const r=document.querySelector('.cover').getBoundingClientRect(); return {x:r.left+r.width*.8, y:r.top+r.height*.5} })()")
  const point = { x: Math.round(scene.x), y: Math.round(scene.y) }
  const pointerClick = async () => {
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point })
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point })
  }
  await pointerClick()
  await pointerClick()
  assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.click-ripple'), r => [parseFloat(r.style.left), parseFloat(r.style.top), getComputedStyle(r).pointerEvents])"), [[point.x, point.y, 'none']])
  await waitFor("!document.querySelector('.click-ripple')")
  await command('Input.dispatchMouseEvent', { type:'mouseMoved', ...scene })
  await waitFor("document.querySelector('.cover').hasAttribute('data-tracking') && parseFloat(document.querySelector('.cover').style.getPropertyValue('--pointer-x')) > .4")
  await delay(250)
  assert.ok(await evaluate("parseFloat(getComputedStyle(document.querySelector('.sky-disc')).translate) < -3"))
  const starStyle = property => evaluate(`getComputedStyle(document.querySelector('.cover .ambient-stars'), '::after').${property}`)
  assert.match(await starStyle('animationName'), /star-drift, star-twinkle/)
  assert.ok(parseFloat(await starStyle('translate')) > .5)
  assert.ok(await evaluate("parseFloat(getComputedStyle(document.querySelector('.school-supplies')).translate)>2"))
  await evaluate("document.querySelector('footer').scrollIntoView({block:'end'})")
  const footerPoint = await evaluate("(() => { const r=document.querySelector('footer').getBoundingClientRect(); return {x:r.width*.85,y:r.top+r.height/2} })()")
  await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...footerPoint })
  await waitFor("parseFloat(getComputedStyle(document.querySelector('footer .mascot-art')).translate) > .5")
  await evaluate('window.scrollTo(0,0)')
  await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
  assert.match(await starStyle('animationPlayState'), /^paused(?:, paused)*$/)
  assert.equal(await evaluate("getComputedStyle(document.querySelector('footer .mascot[data-placement=corner] img')).animationPlayState"), 'paused')
  await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await waitFor("!document.querySelector('.cover').hasAttribute('data-tracking') && getComputedStyle(document.querySelector('.sky-disc')).animationName === 'none'")
  assert.ok((await heroMotion()).every(name => name === 'none'))
  assert.equal(await starStyle('animationName'), 'none')
  assert.equal(await evaluate("getComputedStyle(document.querySelector('footer .mascot[data-placement=corner]')).display"), 'none')
  await pointerClick()
  assert.ok(!await evaluate("document.querySelector('.click-ripple')"))
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await waitFor("matchMedia('(prefers-reduced-motion: no-preference)').matches")
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))')
  await command('Input.dispatchMouseEvent', { type:'mouseMoved', x:scene.x + 2, y:scene.y })
  await waitFor("document.querySelector('.cover').hasAttribute('data-tracking')")
  await command('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  await waitFor("!document.querySelector('.cover').hasAttribute('data-tracking')")
  assert.equal(await starStyle('animationName'), 'none')
  await command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await waitFor("document.querySelector('.click-ripple')")
  await waitFor("!document.querySelector('.click-ripple')")
  await command('Emulation.setTouchEmulationEnabled', { enabled: false })
  await focus('[role=tab][aria-selected=true]'); await key('ArrowRight')
  assert.equal(await evaluate('document.querySelector("[role=tab][aria-selected=true]").textContent'), 'Practice')
  await click('.motion-toggle'); await waitFor("getComputedStyle(document.querySelector('.sky-near')).animationName === 'none'")
  assert.ok((await heroMotion()).every(name => name === 'none'))
  assert.equal(await starStyle('animationName'), 'none')
  await waitFor("!document.querySelector('.click-ripple')")
  await pointerClick()
  assert.ok(!await evaluate("document.querySelector('.click-ripple')"))
  await click('.motion-toggle'); await waitFor("getComputedStyle(document.querySelector('.sky-near')).animationName === 'ridge-drift'")
  for (const width of [375, 1280]) {
    await viewport(width)
    const frames = await evaluate(`new Promise(resolve => {
    const intervals = []; let last = 0;
    function sample(t) { if (last) intervals.push(t-last); last=t;
      if (intervals.length < 90) requestAnimationFrame(sample); else resolve(intervals.sort((a,b)=>a-b)[85]); }
    requestAnimationFrame(sample);
  })`)
    console.log(`Landing animation at ${width}px, frame interval p95 (90 samples):`, frames.toFixed(1), 'ms')
  }
  await focus('.skip-link'); await key('Enter')
  assert.equal(await evaluate('document.activeElement.id'), 'main-content')
  pass('Logo is transparent, reserved, and pauses on tab hide. No layout recalculations during sampled logo motion or geometry shifts during repeated reveals. Skip link focuses main.')

  await goto('/app', 'Log in to Knowit', appOrigin, '/login')
  assert.equal(await evaluate('document.querySelector(".sidebar")'), null)
  appOrigin = 'http://127.0.0.1:5174'
  await verifyAuth()
  await verifyTutorials({goto,press,click,enter,evaluate,waitFor,reviewScreen,auth,command})
  await verifyLibrary({goto,press,click,enter,evaluate,waitFor,reviewScreen,login,auth})
  await verifyStudy({goto,press,click,enter,evaluate,waitFor,reviewScreen,command,auth})
  pass("Study selection, response retry, persisted resume, ratings, skips, results and mistake review.")
  pass("Personal library workflow, persisted editor, failed-save retry, folder and reviewer actions.")
  await evaluate("localStorage.setItem('knowit-theme', 'light')")

  await verifyInsights()
  const routes = [
    ['/app', 'Your study space'],
    ['/app/library', 'My library'], ['/app/reviewers/new', 'Create reviewer'], ['/app/study', 'Study'],
    ['/app/help', 'Help & Tutorials'], ['/app/planner', 'Study planner'], ['/app/bookmarks', 'Bookmarks'], ['/app/progress', 'Progress'],
    ['/app/achievements', 'Achievements'], ['/app/settings', 'Settings'], ['/app/study/session', 'Room to focus'],
    ['/missing', 'Page not found'], ['/app/missing', 'Page not found'],
  ]
  for (const width of [320, 375, 768, 1280, 1600]) {
    await viewport(width)
    for (const [path, heading] of routes) {
      await goto(path, heading)
      await verifySettingsOnlyTheme()
      await verifyMascotSpacing()
      if (width >= 1024 && (path === '/app/library' || path === '/app/reviewers/new')) {
        assert.ok(await evaluate(`(() => {
          const link = document.querySelector('.sidebar a[href="/app/reviewers/new"]')
          return link?.textContent.trim() === 'Create reviewer' && link.getClientRects().length > 0
        })()`), 'Sidebar creation shortcut on ' + path)
      }
      if (width === 1280) await reviewScreen(path.slice(1).replaceAll('/', '-'))
      assert.equal(await evaluate('document.querySelectorAll("main").length'), 1, path)
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `${path} overflows at ${width}px`)
      assert.ok(await evaluate('document.title.includes("Knowit")'))
    }
    await goto('/', 'Give your notes another life.')
    await verifySettingsOnlyTheme()
    await verifyMascotSpacing()
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `landing overflows at ${width}px`)
  }
  await goto('/app', 'Your study space')
  await verifyCompactDashboard()
  pass('Responsive pages fit 320/375/768/1280/1600px. Desktop dashboard banners and compact sidebars fit the content with mascots outside layout flow.')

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
  await waitFor("document.querySelector('form input[required]') && document.querySelector('form button[type=submit]').disabled")
  await goto('/app/study/session', 'Room to focus')
  assert.equal(await evaluate('document.querySelector(".sidebar")'), null)
  assert.ok(!await evaluate("document.querySelector('.ambient-stars')"))
  assert.ok(!await evaluate("document.querySelector('.mascot')"))
  pass('An empty reviewer title cannot submit and the focused study layout excludes the sidebar.')
  await click('.focus-layout h1')
  assert.ok(!await evaluate("document.querySelector('.click-ripple')"))

  await viewport(375)
  await goto('/', 'Give your notes another life.')
  await screenshot('phase42-landing-mobile.png')
  await goto('/app/library', 'My library')
  assert.equal(await evaluate("document.querySelector('.app-mobile-header .brand').pathname"), '/app')
  async function openMobileMenu() {
    await click('.mobile-menu-button')
    await waitFor('document.querySelector("dialog[open]")?.getAnimations().every(a => a.playState === "finished")')
  }
  await openMobileMenu()
  await screenshot('phase42-mobile-navigation.png')
  for (let i = 0; i < 15; i++) { await key('Tab'); assert.equal(await evaluate('!!document.activeElement.closest("dialog")'), true) }
  await key('Escape')
  await waitFor('!document.querySelector("dialog[open]")')
  assert.ok(await evaluate("document.activeElement.matches('.mobile-menu-button')"))
  await openMobileMenu()
  await click('dialog[open] .profile-control')
  await press('Your profile')
  await waitFor("location.pathname === '/app/settings' && location.hash === '#profile' && document.activeElement.id === 'profile' && !document.querySelector('dialog[open]')")
  await openMobileMenu()
  await click('dialog[open] a[href="/app/planner"]')
  await waitFor('document.querySelector("h1")?.textContent === "Study planner"')
  assert.equal(await evaluate('document.querySelector("dialog[open]")'), null)
  assert.equal(await evaluate('document.activeElement.id'), 'main-content')
  await openMobileMenu()
  await viewport(1280)
  await waitFor('!document.querySelector("dialog[open]")')
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".sidebar")).display'), 'none')
  assert.equal(await evaluate('document.querySelector(".sidebar a[aria-current=page]").textContent'), 'Study planner')
  pass('Mobile menu traps focus, closes with Escape/navigation/breakpoint changes, restores focus, and marks the active desktop route.')

  await focus('.sidebar .profile-control'); await key('ArrowDown')
  await waitFor('document.activeElement.getAttribute("role") === "menuitem"')
  assert.equal(await evaluate('(() => { const r=document.querySelector("[role=menu]").getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight })()'), true)
  assert.equal(await evaluate('document.activeElement.textContent'), 'Your profile')
  await key('Escape')
  await click('.sidebar a[href="/app/settings"]')
  await waitFor("document.querySelector('select[name=theme]')")
  await focus('select[name=theme]'); await key('End')
  await waitFor('document.documentElement.dataset.theme === "dark"')
  await screenshot('phase42-app-dark.png')
  assert.equal(await evaluate('localStorage.getItem("knowit-theme")'), 'dark')
  await command('Network.setBlockedURLs', { urls: ['*assets/index-*.js', '*/src/main.tsx*'] })
  const beforeThemeReload = await evaluate('performance.timeOrigin')
  await command('Page.reload')
  await waitFor(`performance.timeOrigin !== ${beforeThemeReload} && document.querySelector("#root") && document.documentElement.dataset.theme === "dark"`)
  assert.equal(await evaluate('document.getElementById("root").childElementCount'), 0)
  assert.equal(await evaluate('document.documentElement.style.colorScheme'), 'dark')
  await command('Network.setBlockedURLs', { urls: [] })
  await goto('/', 'Give your notes another life.')
  await screenshot('phase42-landing-dark.png')
  await goto('/app/settings', 'Settings')
  await focus('input[type=checkbox]')
  await key(' ', 'Space')
  await waitFor('document.documentElement.dataset.motion === "reduced"')
  await goto('/', 'Give your notes another life.')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('${logo}')).animationName`), 'none')
  assert.ok(parseFloat(await evaluate('getComputedStyle(document.querySelector(".btn")).transitionDuration')) <= .001)
  await goto('/app/settings', 'Settings')
  assert.equal(await evaluate('document.querySelector("input[type=checkbox]").checked'), true)
  await focus('input[type=checkbox]')
  await key(' ', 'Space')
  await waitFor('document.documentElement.dataset.motion === "system"')
  await select('select[name=theme]', 'system')
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
  await waitFor('document.documentElement.dataset.theme === "light"')
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
  await waitFor('document.documentElement.dataset.theme === "dark"')
  await select('select[name=theme]', 'light')
  await waitFor('document.documentElement.dataset.theme === "light"')
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
  assert.equal(await evaluate('document.documentElement.dataset.theme'), 'light')
  await evaluate("void Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new Error('Storage disabled for verification')}})")
  await select('select[name=theme]', 'dark')
  await waitFor('document.documentElement.dataset.theme === "dark"')
  await select('select[name=theme]', 'light')
  await waitFor('document.documentElement.dataset.theme === "light"')
  const injected = await command('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new Error('Storage disabled for verification')}})" })
  await goto('/', 'Give your notes another life.')
  assert.equal(await evaluate('document.documentElement.dataset.theme'), 'dark')
  await command('Page.removeScriptToEvaluateOnNewDocument', { identifier: injected.identifier })
  pass('Settings-only theme selection, persisted pre-React theme, system changes, explicit overrides, and unavailable storage all work.')
  const constrained = await command('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(navigator,'deviceMemory',{configurable:true,value:2})" })
  await goto('/', 'Give your notes another life.')
  assert.ok(await evaluate("document.documentElement.hasAttribute('data-simple-scenery') && getComputedStyle(document.querySelector('.sky-far')).animationName === 'none'"))
  assert.equal(await starStyle('animationName'), 'none')
  await command('Page.removeScriptToEvaluateOnNewDocument', { identifier: constrained.identifier })
  pass('Ambient stars stay behind auth and admin content, drift subtly on desktop, pause in hidden tabs, and stay still on touch, low-memory and reduced-motion devices.')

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
  assert.ok(await evaluate("!!document.querySelector('.toast .mascot[data-placement=notice]') && !!document.querySelector('.loading-state .mascot')"))
  await hover('.toast'); await delay(850)
  assert.equal(await evaluate('!!document.querySelector(".toast")'), true)
  await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 })
  await waitFor('!document.querySelector(".toast")')
  await click('#toast-trigger'); await waitFor('!!document.querySelector(".toast")'); await focus('.toast button')
  await reviewScreen('feedback')
  await delay(850); assert.equal(await evaluate('!!document.querySelector(".toast")'), true)
  await focus('#toast-trigger'); await waitFor('!document.querySelector(".toast")')
  await click('#toast-trigger'); await waitFor('!!document.querySelector(".toast")')
  await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
  await delay(850); assert.equal(await evaluate('!!document.querySelector(".toast")'), true)
  await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
  await waitFor('!document.querySelector(".toast")')
  await click('#error-toast-trigger'); await delay(850)
  assert.equal(await evaluate('document.querySelector(".toast [role=alert]")?.textContent'), 'Persistent error')
  assert.ok(!await evaluate("document.querySelector('.toast .mascot')"))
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
