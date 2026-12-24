// Browser-level responsive and accessibility smoke tests for the static export.
// The W3C checker validates markup; this pass checks the rendered experience at
// phone and desktop widths and runs axe against representative resident workflows.
import { createServer } from 'node:http'
import { checkAppearance } from './appearance-checks.mjs'
import { checkCampaign } from './campaign-checks.mjs'
import { checkHolidays } from './holiday-checks.mjs'
import { checkHomePhotos } from './home-photo-checks.mjs'
import { checkMenu } from './menu-checks.mjs'
import { steady } from './steady.mjs'
import { checkWaking } from './wake-checks.mjs'
import { checkWeather } from './weather-checks.mjs'
import { createReadStream, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const axePath = require.resolve('axe-core/axe.min.js')
const out = resolve(process.cwd(), 'out')
const reportPath = join(out, 'browser-a11y-report.json')
const snapshots = join(out, 'browser-snapshots')
const basePath = '/Riverhead-NY-Budget-Web-App'
const routes = [
  '/', '/tax-bill/', '/what-changed/', '/taxpayer-impact/', '/reserves/',
  '/capital-debt/', '/town-square/', '/buyout/', '/meetings/',
  '/search/', '/budget-amendments-2027/',
]
const screenshotRoutes = new Set(['/', '/what-changed/', '/reserves/', '/budget-amendments-2027/'])
const failures = []
const layoutIssues = []
const accessibility = []
const controlIssues = []
const menuIssues = []
const holidayIssues = []
let homePhotos = { problems: [], measured: 0, photos: 0 }
let waking = { problems: [], pages: 0 }
let campaign = { problems: [], panels: 0 }
let appearance = { problems: [], cases: 0 }
let weather = { problems: [], measured: 0 }
let controlPagesChecked = 0
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
}

if (!existsSync(join(out, 'index.html'))) {
  console.error('BROWSER VERIFY FAILED: out/index.html is missing; build the static export first.')
  process.exit(1)
}
mkdirSync(snapshots, { recursive: true })

const server = createServer((req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname) }
  catch { res.writeHead(400).end('Bad request'); return }
  if (pathname === basePath || pathname.startsWith(basePath + '/')) pathname = pathname.slice(basePath.length) || '/'
  if (!pathname.startsWith('/')) pathname = '/' + pathname
  // Serve axe from the same origin so the site's restrictive CSP remains on.
  if (pathname === '/__audit/axe.min.js') {
    res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' })
    createReadStream(axePath).pipe(res)
    return
  }
  let target = resolve(out, '.' + pathname)
  if (target !== out && !target.startsWith(out + sep)) { res.writeHead(403).end('Forbidden'); return }
  if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html')
  if (!existsSync(target) && !extname(target)) target = join(target, 'index.html')
  if (!existsSync(target) || !statSync(target).isFile()) { res.writeHead(404).end('Not found'); return }
  res.writeHead(200, { 'content-type': mime[extname(target)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
  createReadStream(target).pipe(res)
})

await new Promise((resolveListen, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', resolveListen)
})
const address = server.address()
const origin = `http://127.0.0.1:${address.port}`
const browser = await chromium.launch({ headless: true })

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })
  await steady(page.context())
  page.setDefaultTimeout(15000)

  for (const route of routes) {
    const url = `${origin}${basePath}${route}`
    try {
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' })
      if (!response || !response.ok()) {
        failures.push({ route, issue: `HTTP ${response?.status() ?? 'no response'}` })
        continue
      }
      const structure = await page.evaluate(() => ({
        title: document.title,
        hasMain: !!document.querySelector('main'),
        width: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth,
        viewport: window.innerWidth,
      }))
      if (!structure.title.trim()) failures.push({ route, issue: 'document title is empty' })
      if (!structure.hasMain) failures.push({ route, issue: 'main landmark is missing' })
      if (structure.width > structure.viewport + 2 || structure.bodyWidth > structure.viewport + 2) failures.push({ route, issue: `horizontal overflow at ${structure.viewport}px (document ${structure.width}px, body ${structure.bodyWidth}px)` })

      await page.addScriptTag({ url: `${origin}${basePath}/__audit/axe.min.js` })
      const result = await page.evaluate(async () => window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      }))
      accessibility.push({
        route,
        violations: result.violations.map((v) => ({
          id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl,
          nodes: v.nodes.slice(0, 12).map((n) => ({ target: n.target, html: n.html.slice(0, 240), summary: n.failureSummary })),
          totalNodes: v.nodes.length,
        })),
        passes: result.passes.length,
        incomplete: result.incomplete.length,
      })
      if (screenshotRoutes.has(route)) {
        const name = route === '/' ? 'home' : route.replaceAll('/', '')
        await page.screenshot({ path: join(snapshots, `${name}-desktop.png`), fullPage: true })
      }
    } catch (error) {
      failures.push({ route, issue: String(error).slice(0, 500) })
    }
  }

  // A 320px check is the narrowest documented layout target for this site.
  for (const route of routes) {
    try {
      await page.setViewportSize({ width: 320, height: 800 })
      const response = await page.goto(`${origin}${basePath}${route}`, { waitUntil: 'domcontentloaded' })
      if (!response?.ok()) { layoutIssues.push({ route, issue: `HTTP ${response?.status() ?? 'no response'} at 320px` }); continue }
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      }))
      if (dimensions.document > dimensions.viewport + 2 || dimensions.body > dimensions.viewport + 2) {
        layoutIssues.push({ route, ...dimensions })
      }
      if (screenshotRoutes.has(route)) {
        const name = route === '/' ? 'home' : route.replaceAll('/', '')
        await page.screenshot({ path: join(snapshots, `${name}-mobile-320.png`), fullPage: true })
      }
    } catch (error) {
      layoutIssues.push({ route, issue: String(error).slice(0, 500) })
    }
  }

  // Controls in both colour schemes, on every page. axe above runs in light
  // mode only and reports contrast as a warning, so a button whose text fades
  // into its fill in dark mode (white on a fill that turns light there) went
  // unnoticed. This measures each button, picker and button-styled link against
  // the colour behind it and fails below WCAG AA (4.5:1, or 3:1 for large text).
  // It measures headings, paragraphs, list items and table cells the same way: a
  // navy heading on a navy panel had been on /answers/ unseen. In the same visit
  // it fails a page that scrolls sideways at 1280px.
  const pages = []
  const walk = (dir, rel) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) { if (!['_next', 'data', 'downloads', 'browser-snapshots'].includes(name)) walk(full, `${rel}${name}/`) }
      else if (name === 'index.html') pages.push(`/${rel}`)
    }
  }
  walk(out, '')
  const themed = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: 'dark', reducedMotion: 'reduce' })
  await steady(themed)
  const queue = [...pages.sort()]
  const checkRoute = async (route) => {
    const tab = await themed.newPage()
    tab.setDefaultTimeout(15000)
    try {
      await tab.goto(`${origin}${basePath}${route}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => tab.waitForLoadState('load'))
      const width = await tab.evaluate(() => document.documentElement.scrollWidth)
      if (width > 1281) layoutIssues.push({ route, issue: `scrolls sideways at 1280px (${width}px wide)` })
      for (const scheme of ['dark', 'light']) {
        if (scheme === 'light') {
          await tab.emulateMedia({ colorScheme: 'light' })
          const switched = await tab.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light', null, { timeout: 3000 }).then(() => true, () => false)
          if (!switched) { controlIssues.push({ route, scheme, issue: 'the page did not switch to light mode' }); continue }
        }
        // Then the same in Riverhead's colors, the scheme a reader can pick in Display settings.
        for (const colors of [null, 'riverhead']) {
          await tab.evaluate((colors) => { if (colors) document.documentElement.setAttribute('data-colors', colors); else document.documentElement.removeAttribute('data-colors') }, colors)
          for (const c of await tab.evaluate(measureContrast)) controlIssues.push({ route, scheme: colors ? `${scheme}, Riverhead’s colors` : scheme, ...c })
        }
      }
    } catch (error) {
      controlIssues.push({ route, issue: String(error).slice(0, 300) })
    } finally {
      await tab.close()
    }
  }
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await checkRoute(queue.shift()) }))
  controlPagesChecked = pages.length
  await themed.close()

  // The site menu, driven by mouse and keyboard in each of its layouts.
  menuIssues.push(...await checkMenu(browser, `${origin}${basePath}`, `${origin}${basePath}/__audit/axe.min.js`))
  // The easter eggs: the holidays, on days that are and are not, and the Tomcat.
  holidayIssues.push(...await checkHolidays(browser, `${origin}${basePath}`, `${origin}${basePath}/__audit/axe.min.js`))
  // The photos of Riverhead behind the top of the home page: the words over each one, and the switches.
  homePhotos = await checkHomePhotos(browser, `${origin}${basePath}`)
  // Every page as a reader on a later day, in another time zone and language, sees it wake up; and the count to an election.
  waking = await checkWaking(browser, `${origin}${basePath}`)
  // Campaign finance: every person's panel, and their donors and years from the State.
  campaign = await checkCampaign(browser, `${origin}${basePath}`)
  // Light and dark as the sun rises and sets, and as a reader chooses.
  appearance = await checkAppearance(browser, `${origin}${basePath}`)
  // Riverhead's weather: the words in front of every kind, and what happens when the Weather Service is slow, silent or down.
  weather = await checkWeather(browser, `${origin}${basePath}`)
} finally {
  await browser.close()
  await new Promise((resolveClose) => server.close(resolveClose))
}

// Runs in the page. Returns the controls and the text below WCAG AA contrast.
function measureContrast() {
  document.querySelectorAll('details').forEach((d) => { d.open = true })
  const parse = (s) => {
    let m = s && s.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/)
    if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] }
    m = s && s.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/)
    if (m) return { r: m[1] * 255, g: m[2] * 255, b: m[3] * 255, a: m[4] === undefined ? 1 : +m[4] }
    return null
  }
  const over = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 })
  const luminance = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b) }
  const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  const behind = (el) => {
    const layers = []
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e)
      let c = parse(cs.backgroundColor)
      if (cs.backgroundImage.includes('gradient')) { const stop = cs.backgroundImage.match(/rgba?\([^)]*\)/); if (stop) c = parse(stop[0]) }
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break }
    }
    let base = layers.length && layers[layers.length - 1].a >= 1 ? layers.pop() : { r: 255, g: 255, b: 255, a: 1 }
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base)
    return base
  }
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
  const found = []
  const measure = (el, cs, text) => {
    const bg = behind(el)
    let fg = parse(cs.color)
    if (!fg) return
    if (fg.a < 1) fg = over(fg, bg)
    const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10)
    const need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5
    const ratio = contrast(fg, bg)
    if (ratio < need) found.push({ control: `${el.tagName.toLowerCase()} “${text.slice(0, 50)}”`, ratio: +ratio.toFixed(2), need, colors: `${hex(fg)} on ${hex(bg)}` })
  }
  for (const el of document.querySelectorAll('button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"], select, a, summary')) {
    const box = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    if (box.width < 2 || box.height < 2 || cs.visibility === 'hidden' || el.disabled || el.getAttribute('aria-disabled') === 'true') continue
    const tag = el.tagName.toLowerCase()
    const own = parse(cs.backgroundColor)
    const styled = (own && own.a > 0) || cs.backgroundImage.includes('gradient') || (parseFloat(cs.borderTopWidth) >= 1 && cs.borderTopStyle !== 'none' && parseFloat(cs.borderTopLeftRadius) > 0)
    if ((tag === 'a' || tag === 'summary') && !styled) continue
    const text = (el.innerText || el.value || '').trim().replace(/\s+/g, ' ')
    if (text) measure(el, cs, text)
  }
  // Text, once for each element that holds some itself. One faint column is one finding, not one for every row.
  const seen = new Set(found.map((f) => f.colors))
  for (const el of document.querySelectorAll('main :is(h1,h2,h3,h4,p,li,dt,dd,th,td,caption,figcaption,label,small,strong,span,a,summary), footer :is(p,a,span)')) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').trim().replace(/\s+/g, ' ')
    if (!text || el.closest('button, select, svg, .rbl-sr-only') || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue
    const before = found.length
    measure(el, getComputedStyle(el), text)
    if (found.length > before) { if (seen.has(found[before].colors)) found.pop(); else seen.add(found[before].colors) }
  }
  return found
}

const counts = { critical: 0, serious: 0, moderate: 0, minor: 0 }
for (const page of accessibility) for (const violation of page.violations) counts[violation.impact ?? 'minor']++
const report = {
  generatedAt: new Date().toISOString(),
  standard: 'axe-core WCAG 2.0/2.1/2.2 A and AA tags',
  routes,
  summary: { routesAudited: accessibility.length, violationsByImpact: counts, layoutIssues: layoutIssues.length, failures: failures.length, controlPagesChecked, controlIssues: controlIssues.length },
  failures,
  layoutIssues,
  controlIssues,
  menuIssues,
  holidayIssues,
  homePhotoIssues: homePhotos.problems,
  wakingIssues: waking.problems,
  campaignIssues: campaign.problems,
  appearanceIssues: appearance.problems,
  weatherIssues: weather.problems,
  accessibility,
}
writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n')
console.log(`Browser audit: ${accessibility.length}/${routes.length} routes; axe violations ${JSON.stringify(counts)}; layout issues at 320px and 1280px ${layoutIssues.length}; route failures ${failures.length}.`)
console.log(`Contrast: the controls and text of ${controlPagesChecked} pages in dark and light mode, each in both color schemes; ${controlIssues.length} below WCAG AA.`)
console.log(`Site menu: ${menuIssues.length} problem(s) across its bar, two-pane and phone layouts.`)
console.log(`Easter eggs: ${holidayIssues.length} problem(s) with the holidays, in season and out, and the Tomcat.`)
console.log(`Home page photos: ${homePhotos.problems.length} problem(s) with ${homePhotos.measured} lines of words over ${homePhotos.photos} photos.`)
console.log(`Waking up: ${waking.problems.length} problem(s) with ${waking.pages} pages opened on a later day, in another time zone and language.`)
console.log(`Campaign page: ${campaign.problems.length} problem(s) with ${campaign.panels} people's panels, their donors and years.`)
console.log(`Appearance: ${appearance.problems.length} problem(s) in ${appearance.cases} cases by day, by night and as the sun sets.`)
console.log(`Weather: ${weather.problems.length} problem(s) with ${weather.measured} lines of words in front of it.`)
console.log(`Visual QA screenshots and full accessibility report: ${reportPath}`)
if (failures.length || layoutIssues.length || counts.critical > 0 || controlIssues.length || controlPagesChecked === 0 || menuIssues.length || holidayIssues.length || homePhotos.problems.length || homePhotos.measured === 0 || waking.problems.length || waking.pages === 0 || campaign.problems.length || appearance.problems.length || appearance.cases === 0 || weather.problems.length || weather.measured === 0) {
  for (const issue of failures) console.error(`BROWSER VERIFY FAILED: ${issue.route}: ${issue.issue}`)
  for (const issue of layoutIssues) console.error(`LAYOUT ISSUE: ${issue.route}: ${JSON.stringify(issue)}`)
  for (const c of controlIssues) console.error(`CONTRAST: ${c.route} (${c.scheme ?? 'load'}): ${c.issue ?? `${c.control} is ${c.ratio}:1, needs ${c.need}:1 (${c.colors})`}`)
  for (const m of menuIssues) console.error(`SITE MENU: ${m}`)
  for (const h of holidayIssues) console.error(`HOLIDAYS: ${h}`)
  for (const p of homePhotos.problems) console.error(`HOME PHOTOS: ${p}`)
  if (homePhotos.measured === 0) console.error('HOME PHOTOS: no words were measured')
  for (const w of waking.problems) console.error(`WAKING UP: ${w}`)
  if (waking.pages === 0) console.error('WAKING UP: no pages were opened')
  for (const c of campaign.problems) console.error(`CAMPAIGN PAGE: ${c}`)
  for (const a of appearance.problems) console.error(`APPEARANCE: ${a}`)
  if (appearance.cases === 0) console.error('APPEARANCE: no cases were tried')
  for (const w of weather.problems) console.error(`WEATHER: ${w}`)
  if (weather.measured === 0) console.error('WEATHER: no words were measured')
  if (controlPagesChecked === 0) console.error('CONTRAST: no pages were checked')
  if (counts.critical > 0) console.error(`ACCESSIBILITY: ${counts.critical} critical axe violation group(s); see ${reportPath}`)
  process.exitCode = 1
} else if (counts.serious > 0) {
  console.warn(`Accessibility review needed: ${counts.serious} serious axe violation group(s); see the uploaded report. Critical issues and 320px overflow fail this check.`)
} else {
  console.log('Browser smoke tests passed: core routes load, expose a main landmark, and fit a 320px viewport; no critical axe violations.')
}
