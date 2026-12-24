// Light and dark in a browser, as the Automatic appearance chooses them (lib/sun.ts, lib/display.ts) and as a reader does in
// Display settings: by day, by night, on a device set to dark, as the sun sets on a page that is open, and in the iPhone app.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/appearance-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { plain } from './steady.mjs'

const require = createRequire(import.meta.url)
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const PAGE = '/reserves/', NEXT = '/tax-bill/'
const NOON = '2026-12-24T12:00:00-05:00', NIGHT = '2026-12-24T22:00:00-05:00' // the sun is up from 7:13 to 4:27
const APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'

export async function checkAppearance(browser, site) {
  const problems = [], visits = []
  const run = (...visit) => visits.push(visit)
  const make = async (name, when, options, body) => {
    const { flows, blocked, saved, ...rest } = options, context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', ...rest })
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    if (flows) await context.clock.install({ time: new Date(when) }); else await context.clock.setFixedTime(new Date(when))
    if (!blocked) await plain(context); else await context.route(/api\.weather\.gov/, (route) => route.abort())
    await context.addInitScript(([blocked, saved]) => {
      // What the page is when its first words can be drawn: any later is a flash of the wrong one.
      new MutationObserver((_, seen) => { if (document.body) { window.atFirst = document.documentElement.getAttribute('data-theme'); seen.disconnect() } }).observe(document, { childList: true, subtree: true })
      if (blocked) Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } })
      else if (saved && !localStorage.getItem('rbl-theme')) localStorage.setItem('rbl-theme', saved)
    }, [blocked, saved])
    const open = async (path = PAGE) => {
      const page = await context.newPage()
      page.setDefaultTimeout(8000)
      page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
      await page.goto(`${site}${path}`, { waitUntil: 'load', timeout: 30000 })
      await page.waitForFunction(() => Object.keys(document.querySelector('.display-panel button') ?? {}).some((k) => k.startsWith('__reactProps')), null, { timeout: 30000 })
      return page
    }
    try { await body(await open(), is, open) } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }
  const theme = (p) => p.evaluate(() => document.documentElement.getAttribute('data-theme'))
  const first = (p) => p.evaluate(() => window.atFirst)
  const becomes = (p, want) => p.waitForFunction((w) => document.documentElement.getAttribute('data-theme') === w, want, { timeout: 5000, polling: 50 }).then(() => true, () => false)
  const panel = async (p) => { await p.locator('.display-settings-trigger').click(); return p.locator('.display-panel') }
  const words = async (l) => (await l.innerText()).replace(/\s+/g, ' ')
  const choice = (p) => p.locator('.display-group').first().locator('[aria-pressed=true]').innerText()

  run('by day', NOON, {}, async (p, is, open) => {
    is(await theme(p) === 'light' && await first(p) === 'light', 'the page is dark')
    const box = await panel(p), says = await words(box)
    is(/Automatic turns dark at sunset in Riverhead, 4:2[678] PM\./.test(says), `the panel does not say when it turns dark: “${says.slice(0, 160)}”`)
    is((await choice(p)).includes('Automatic'), 'Automatic is not the first choice')
    await box.getByRole('button', { name: 'Dark' }).click(); is(await theme(p) === 'dark', 'choosing Dark does nothing')
    is(await first(await open(NEXT)) === 'dark', 'the next page does not start dark, once Dark is chosen')
  })
  run('at night', NIGHT, {}, async (p, is, open) => {
    is(await first(p) === 'dark' && await theme(p) === 'dark', 'the page is not dark from the start')
    const box = await panel(p), says = await words(box)
    is(/Automatic turns light at sunrise in Riverhead, 7:1[234] AM\./.test(says), `the panel does not say when it turns light: “${says.slice(0, 160)}”`)
    await box.getByRole('button', { name: 'Light' }).click(); is(await theme(p) === 'light', 'choosing Light does nothing')
    const next = await open(NEXT); is(await first(next) === 'light' && await theme(next) === 'light', 'the next page forgets that Light was chosen, or flashes dark')
    const there = await panel(next); await there.getByRole('button', { name: 'Automatic' }).click()
    is(await theme(next) === 'dark' && await next.evaluate(() => localStorage.getItem('rbl-theme')) === null, 'going back to Automatic does not bring the night back')
  })
  run('by day, on a device set to dark', NOON, { colorScheme: 'dark' }, async (p, is) => {
    is(await first(p) === 'dark', 'the page is light'); is((await words(await panel(p))).includes('Your device is set to dark, so Automatic is too.'), 'the panel does not say why')
    await p.emulateMedia({ colorScheme: 'light' }); is(await becomes(p, 'light'), 'it stays dark when the device changes')
  })
  run('at night, for a reader who once picked System', NIGHT, { saved: 'system' }, async (p, is) => { await panel(p); is(await first(p) === 'dark' && (await choice(p)).includes('Automatic'), 'it is not treated as Automatic') })
  run('at night in the iPhone app', NIGHT, { userAgent: APP, viewport: { width: 390, height: 844 } }, async (p, is) => {
    is(await first(p) === 'light', 'a light app shows a dark page')
    const says = await words(await panel(p)); is(says.includes('Automatic matches the app.') && !says.includes('Holiday'), 'the panel talks about the sun or holidays')
    await p.emulateMedia({ colorScheme: 'dark' }); is(await becomes(p, 'dark'), 'a dark app shows a light page')
  })
  run('at night, read in Tokyo', NIGHT, { timezoneId: 'Asia/Tokyo' }, async (p, is) => { is(await first(p) === 'dark' && /7:1[234] AM/.test(await words(await panel(p))), 'it goes by the sun or the clock somewhere else') })
  run('at 8 on the longest day', '2026-06-21T20:00:00-04:00', {}, async (p, is) => { is(await first(p) === 'light' && /8:2[567] PM/.test(await words(await panel(p))), 'the page is dark before the sun sets') })
  run('at night with no storage', NIGHT, { blocked: true }, async (p, is) => {
    is(await first(p) === 'dark', 'the page is light'); await (await panel(p)).getByRole('button', { name: 'Light' }).click(); is(await theme(p) === 'light', 'choosing Light does nothing')
  })
  for (const reducedMotion of ['reduce', 'no-preference']) run(`as the sun sets on an open page (motion: ${reducedMotion})`, '2026-12-24T16:00:00-05:00', { flows: true, reducedMotion }, async (p, is) => {
    is(await theme(p) === 'light', 'it is dark at 4 in the afternoon')
    await p.clock.fastForward('20:00'); is(await theme(p) === 'light', 'it is dark before the sun has set')
    await p.clock.fastForward('20:00'); is(await becomes(p, 'dark'), 'it does not turn dark when the sun sets')
    is(/turns light at sunrise/.test(await words(await panel(p))), 'the panel still waits for sunset')
    for (let i = 0; i < 16; i++) await p.clock.fastForward('01:00:00') // to about 8:40 the next morning, an hour at a time as a clock would
    is(await becomes(p, 'light'), 'it does not turn light when the sun rises')
  })
  run('Light, as the sun sets', '2026-12-24T16:00:00-05:00', { flows: true, saved: 'light' }, async (p, is) => { await p.clock.fastForward('01:00:00'); await p.waitForTimeout(200); is(await theme(p) === 'light', 'the sun overrides a reader’s own choice') })
  for (const [width, zoom, when] of [[1280, '100', NOON], [390, '100', NIGHT], [320, '130', NOON]]) run(`the panel at ${width}px, text at ${zoom}%`, when, { viewport: { width, height: 740 }, isMobile: width < 500, hasTouch: width < 500 }, async (p, is) => {
    await p.evaluate((z) => document.documentElement.setAttribute('data-zoom', z), zoom)
    const box = await panel(p), r = await box.evaluate((e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, bottom: b.bottom, w: innerWidth, h: innerHeight } })
    is(r.left >= 0 && r.right <= r.w + 1 && r.bottom <= r.h + 1, `the panel runs off the screen: ${JSON.stringify(r)}`)
    const last = box.locator('button').last(); await last.scrollIntoViewIfNeeded(); is(await last.isVisible(), 'its last choice cannot be reached')
    await p.evaluate(axe)
    const bad = await p.evaluate(async () => (await window.axe.run('.display-panel', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
    is(bad.length === 0, `axe: ${bad.join(' | ')}`)
  })

  const cases = visits.length
  await Promise.all(Array.from({ length: 5 }, async () => { while (visits.length) await make(...visits.shift()) }))
  return { problems, cases }
}

if (process.argv[1]?.endsWith('appearance-checks.mjs')) {
  const browser = await require('playwright').chromium.launch()
  const { problems, cases } = await checkAppearance(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App')
  await browser.close()
  for (const p of problems) console.error(`APPEARANCE: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : `Appearance: ${cases} cases by day, by night and as the sun sets, every check passed.`)
  process.exitCode = problems.length ? 1 : 0
}
