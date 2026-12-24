// The Automatic appearance: dark from sunset to sunrise in Riverhead (lib/sun.ts).
// - sunrise and sunset are the U.S. Naval Observatory's, to within two minutes;
// - the next change is always ahead and never more than 16 hours off, all year;
// - every built page works out light or dark in its head, before anything is drawn: from a reader's choice first, then the
//   device, then the sun, and never from the sun inside the iPhone app.
// appearance-checks.mjs tries it in a browser, which verify-browser.mjs runs.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { load } from './load-ts.mjs'

const fail = (m) => { console.error(`SUN VERIFY FAILED: ${m}`); process.exitCode = 1 }
const { isDark, nextSun, sunTimes } = load('lib/sun.ts')
const MINUTE = 60_000, HOUR = 60 * MINUTE

// Rise and set for the sun at 40°55′ N, 72°40′ W in 2026, in standard time all year, from the Observatory's table
// (https://aa.usno.navy.mil/data/RS_OneYear), read December 24, 2026.
const USNO = `
  01-01 0715 1633  01-15 0713 1648  02-01 0701 1708  02-15 0645 1725  03-01 0625 1742  03-15 0602 1757
  04-01 0534 1816  04-15 0512 1830  05-01 0449 1847  05-15 0433 1902  06-01 0421 1916  06-15 0418 1924
  07-01 0423 1926  07-15 0432 1921  08-01 0447 1906  08-15 0501 1849  09-01 0518 1823  09-15 0531 1800
  10-01 0547 1733  10-15 0602 1710  11-01 0621 1647  11-15 0638 1632  12-01 0656 1623  12-15 0708 1623`.trim().split(/\s{2,}/)
const at = (day, hhmm) => Date.parse(`2026-${day}T${hhmm.slice(0, 2)}:${hhmm.slice(2)}:00-05:00`)
for (const row of USNO) {
  const [day, rise, set] = row.split(' '), mine = sunTimes(at(day, '1200'))
  for (const [what, i, want] of [['sunrise', 0, at(day, rise)], ['sunset', 1, at(day, set)]]) {
    const off = Math.round((mine[i] - want) / MINUTE)
    if (Math.abs(off) > 2) fail(`${what} on 2026-${day} is ${off} minutes from the Observatory's`)
  }
}
if (USNO.length !== 24) fail(`${USNO.length} days are compared with the Observatory, not 24`)

for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2031, 0, 1); t += 5 * HOUR) {
  const next = nextSun(t)
  if (!(next > t && next - t < 16 * HOUR)) { fail(`the change after ${new Date(t).toISOString()} is ${new Date(next).toISOString()}`); break }
}

// ── The first script of every built page ──
const night = at('12-24', '2100'), noon = at('12-24', '1200'), summer = Date.parse('2026-06-21T20:00:00-04:00') // still light at 8 on the longest day
const BROWSER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'
const APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
const cases = [
  ['at midday', { t: noon }, 'light'], ['at night', { t: night }, 'dark'], ['at 8 on the longest day', { t: summer }, 'light'], ['at 9 on the longest day', { t: summer + HOUR }, 'dark'],
  ['by day on a dark device', { t: noon, dark: true }, 'dark'], ['at night, with Light chosen', { t: night, choice: 'light' }, 'light'], ['by day, with Dark chosen', { t: noon, choice: 'dark' }, 'dark'],
  ['by day, with Light chosen on a dark device', { t: noon, choice: 'light', dark: true }, 'light'], ['at night, with the old System choice', { t: night, choice: 'system' }, 'dark'],
  ['at night in the iPhone app', { t: night, agent: APP }, 'light'], ['at night in the iPhone app, set to dark', { t: night, agent: APP, dark: true }, 'dark'], ['at night with no storage', { t: night, blocked: true }, 'dark'],
]
/** Runs a page's first script as a browser would, and gives the attributes it sets. */
function first(script, { t, choice, dark = false, agent = BROWSER, blocked = false }) {
  const set = {}, matchMedia = (q) => ({ matches: /scheme: dark/.test(q) && dark })
  const localStorage = { getItem: (k) => { if (blocked) throw new Error('blocked'); return k === 'rbl-theme' ? choice ?? null : null } }
  const then = class extends Date { constructor(...a) { super(...(a.length ? a : [t])) } static now() { return t } }
  new Function('document', 'window', 'navigator', 'localStorage', 'Date', script)({ documentElement: { setAttribute: (k, v) => { set[k] = String(v) } } }, { matchMedia }, { userAgent: agent }, localStorage, then)
  return set
}
const out = join(process.cwd(), 'out')
let pages = 0
if (!existsSync(join(out, 'index.html'))) fail('the site was not built')
else {
  const scripts = new Set()
  const walk = (dir) => { for (const name of readdirSync(dir)) { const p = join(dir, name); if (statSync(p).isDirectory()) { if (name !== '_next') walk(p) } else if (name === 'index.html') { pages++; const head = readFileSync(p, 'utf8').split('</head>')[0], script = head.match(/<script>(try\{var d=document\.documentElement[\s\S]*?\}catch\(e\)\{\})<\/script>/)?.[1]; if (script) scripts.add(script); else fail(`${p.slice(out.length)} does not set light or dark in its head`) } } }
  walk(out)
  if (scripts.size > 1) fail(`the first script differs from page to page (${scripts.size} kinds)`)
  for (const script of scripts) for (const [when, reader, want] of cases) {
    const set = first(script, reader)
    if (set['data-theme'] !== want) fail(`${when}, a page is ${set['data-theme']}, not ${want}`)
    if (set['data-theme-preference'] !== (['light', 'dark'].includes(reader.choice) ? reader.choice : 'auto')) fail(`${when}, the choice reads as ${set['data-theme-preference']}`)
    if (!('data-photo' in set)) fail(`${when}, the rest of the first script does not run`)
  }
}
// The page's own code decides the same way as the first script.
for (const [when, { t, choice, dark = false, agent = BROWSER }, want] of cases) {
  globalThis.window = { matchMedia: () => ({ matches: dark }) }; Object.defineProperty(globalThis, 'navigator', { value: { userAgent: agent }, configurable: true })
  if ((isDark(choice ?? null, t, sunTimes) ? 'dark' : 'light') !== want) fail(`${when}, lib/sun.ts does not say ${want}`)
}
if (!process.exitCode) console.log(`Sun verified: ${USNO.length * 2} sunrises and sunsets match the Naval Observatory's, and ${pages} built pages choose light or dark correctly in ${cases.length} cases before they are drawn.`)
