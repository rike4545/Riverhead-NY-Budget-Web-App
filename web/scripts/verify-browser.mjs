// Browser-level responsive and accessibility smoke tests for the static export.
// The W3C checker validates markup; this pass checks the rendered experience:
// the main pages load at phone and desktop widths, every page meets WCAG 2.2 AA
// as far as a browser can tell (a11y-checks.mjs), and each part that moves or
// answers the reader does what it says (the other *-checks.mjs files).
import { createServer } from 'node:http'
import { allPages, checkAccessibility } from './a11y-checks.mjs'
import { checkAppearance } from './appearance-checks.mjs'
import { checkCampaign } from './campaign-checks.mjs'
import { checkHolidays } from './holiday-checks.mjs'
import { checkHomePhotos } from './home-photo-checks.mjs'
import { checkMenu } from './menu-checks.mjs'
import { checkPay } from './pay-checks.mjs'
import { checkJobHistory } from './job-history-checks.mjs'
import { checkPrivacy } from './privacy-checks.mjs'
import { checkBorrowing } from './borrowing-checks.mjs'
import { steady } from './steady.mjs'
import { checkWaking } from './wake-checks.mjs'
import { checkWeather } from './weather-checks.mjs'
import { checkWeatherPage } from './weather-page-checks.mjs'
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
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
let accessibility = { problems: [], pages: 0, popups: 0, report: [] }
const menuIssues = []
const holidayIssues = []
let homePhotos = { problems: [], measured: 0, photos: 0 }
let waking = { problems: [], pages: 0 }
let pay = { problems: [], finished: 0 }
let borrowing = { problems: [], finished: 0 }
let jobHistory = { problems: [], finished: 0 }
let privacy = { problems: [], finished: 0 }
let campaign = { problems: [], panels: 0 }
let appearance = { problems: [], cases: 0 }
let weather = { problems: [], measured: 0 }
let weatherPage = { problems: [], cases: 0 }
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

  // Every page, in light and dark, at laptop and phone width: axe, contrast, field outlines, focus, width; and the pop-ups.
  accessibility = await checkAccessibility(browser, `${origin}${basePath}`, allPages(out))

  // The site menu, driven by mouse and keyboard in each of its layouts.
  menuIssues.push(...await checkMenu(browser, `${origin}${basePath}`, `${origin}${basePath}/__audit/axe.min.js`))
  // The easter eggs: the holidays, on days that are and are not, the shows and the hats.
  holidayIssues.push(...await checkHolidays(browser, `${origin}${basePath}`, `${origin}${basePath}/__audit/axe.min.js`))
  // The photos of Riverhead behind the top of the home page: the words over each one, and the switches.
  homePhotos = await checkHomePhotos(browser, `${origin}${basePath}`)
  // Every page as a reader on a later day, in another time zone and language, sees it wake up; and the count to an election.
  waking = await checkWaking(browser, `${origin}${basePath}`)
  // Campaign finance: every person's panel, and their donors and years from the State.
  campaign = await checkCampaign(browser, `${origin}${basePath}`)
  // The salary lookup and pay scales on /pay-and-inflation/: a job, a name, all three views, pay by the hour, every kind and order.
  pay = await checkPay(browser, `${origin}${basePath}`)
  // Titles and promotions: a link that names someone, a search by job, each year's list, and the file not coming.
  jobHistory = await checkJobHistory(browser, `${origin}${basePath}`)
  // Every list of employees: names and yearly totals first, and the rest only after "See details".
  privacy = await checkPrivacy(browser, `${origin}${basePath}`)
  // The borrowing calculator on /capital-debt/: every kind of borrowing, against answers worked out by hand.
  borrowing = await checkBorrowing(browser, `${origin}${basePath}`)
  // Light and dark as the sun rises and sets, and as a reader chooses.
  appearance = await checkAppearance(browser, `${origin}${basePath}`)
  // Riverhead's weather: how little it shows, the words in front of it, the line under it, and what happens when the Weather Service is silent.
  weather = await checkWeather(browser, `${origin}${basePath}`)
  // The page that line leads to, in a storm, on a quiet day and when an answer doesn't come.
  weatherPage = await checkWeatherPage(browser, `${origin}${basePath}`)
} finally {
  await browser.close()
  await new Promise((resolveClose) => server.close(resolveClose))
}

const report = {
  generatedAt: new Date().toISOString(),
  standard: 'axe-core WCAG 2.0/2.1/2.2 A and AA tags, and this site’s own measurements (scripts/a11y-checks.mjs)',
  routes,
  summary: { pagesAudited: accessibility.pages, accessibilityIssues: accessibility.problems.length, layoutIssues: layoutIssues.length, failures: failures.length },
  failures,
  layoutIssues,
  accessibilityIssues: accessibility.problems,
  menuIssues,
  holidayIssues,
  homePhotoIssues: homePhotos.problems,
  wakingIssues: waking.problems,
  campaignIssues: campaign.problems,
  payIssues: pay.problems,
  jobHistoryIssues: jobHistory.problems,
  privacyIssues: privacy.problems,
  borrowingIssues: borrowing.problems,
  appearanceIssues: appearance.problems,
  weatherIssues: weather.problems,
  weatherPageIssues: weatherPage.problems,
  accessibility: accessibility.report,
}
writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n')
console.log(`Main pages: ${routes.length} opened at 1280px and 320px; ${failures.length} failure(s), ${layoutIssues.length} layout issue(s).`)
console.log(`Accessibility: ${accessibility.problems.length} problem(s) on ${accessibility.pages} pages in light and dark, at laptop and phone width, and ${accessibility.popups} pop-ups.`)
console.log(`Site menu: ${menuIssues.length} problem(s) across its bar, two-pane and phone layouts.`)
console.log(`Easter eggs: ${holidayIssues.length} problem(s) with the holidays, in season and out, the shows and the hats.`)
console.log(`Home page photos: ${homePhotos.problems.length} problem(s) with ${homePhotos.measured} lines of words over ${homePhotos.photos} photos.`)
console.log(`Waking up: ${waking.problems.length} problem(s) with ${waking.pages} pages opened on a later day, in another time zone and language.`)
console.log(`Campaign page: ${campaign.problems.length} problem(s) with ${campaign.panels} people's panels, their donors and years.`)
console.log(`Salary lookup and pay scales: ${pay.problems.length} problem(s) on a laptop and a phone.`)
console.log(`Titles and promotions: ${jobHistory.problems.length} problem(s) on a laptop and a phone.`)
console.log(`Employee lists: ${privacy.problems.length} problem(s) with showing totals first, on a laptop and a phone.`)
console.log(`Borrowing calculator: ${borrowing.problems.length} problem(s) on a laptop and a phone.`)
console.log(`Appearance: ${appearance.problems.length} problem(s) in ${appearance.cases} cases by day, by night and as the sun sets.`)
console.log(`Weather: ${weather.problems.length} problem(s) with how much it shows, ${weather.measured} lines of words in front of it, and the line under it.`)
console.log(`Weather page: ${weatherPage.problems.length} problem(s) in ${weatherPage.cases} kinds of day and of trouble.`)
console.log(`Visual QA screenshots and full accessibility report: ${reportPath}`)
if (failures.length || layoutIssues.length || accessibility.problems.length || accessibility.pages === 0 || accessibility.popups === 0 || menuIssues.length || holidayIssues.length || homePhotos.problems.length || homePhotos.measured === 0 || waking.problems.length || waking.pages === 0 || pay.problems.length || pay.finished < 2 || jobHistory.problems.length || jobHistory.finished < 2 || privacy.problems.length || privacy.finished < 2 || borrowing.problems.length || borrowing.finished < 2 || campaign.problems.length || appearance.problems.length || appearance.cases === 0 || weather.problems.length || weather.measured === 0 || weatherPage.problems.length || weatherPage.cases === 0) {
  for (const issue of failures) console.error(`BROWSER VERIFY FAILED: ${issue.route}: ${issue.issue}`)
  for (const issue of layoutIssues) console.error(`LAYOUT ISSUE: ${issue.route}: ${JSON.stringify(issue)}`)
  for (const a of accessibility.problems) console.error(`ACCESSIBILITY: ${a}`)
  if (accessibility.pages === 0) console.error('ACCESSIBILITY: no pages were checked')
  if (accessibility.popups === 0) console.error('ACCESSIBILITY: no pop-ups were opened')
  for (const m of menuIssues) console.error(`SITE MENU: ${m}`)
  for (const h of holidayIssues) console.error(`HOLIDAYS: ${h}`)
  for (const p of homePhotos.problems) console.error(`HOME PHOTOS: ${p}`)
  if (homePhotos.measured === 0) console.error('HOME PHOTOS: no words were measured')
  for (const w of waking.problems) console.error(`WAKING UP: ${w}`)
  if (waking.pages === 0) console.error('WAKING UP: no pages were opened')
  for (const c of campaign.problems) console.error(`CAMPAIGN PAGE: ${c}`)
  for (const p of pay.problems) console.error(`SALARY LOOKUP: ${p}`)
  if (pay.finished < 2) console.error('SALARY LOOKUP: it was not tried at both widths')
  for (const p of jobHistory.problems) console.error(`TITLES AND PROMOTIONS: ${p}`)
  if (jobHistory.finished < 2) console.error('TITLES AND PROMOTIONS: it was not tried at both widths')
  for (const p of privacy.problems) console.error(`EMPLOYEE LISTS: ${p}`)
  if (privacy.finished < 2) console.error('EMPLOYEE LISTS: they were not tried at both widths')
  for (const p of borrowing.problems) console.error(`BORROWING CALCULATOR: ${p}`)
  if (borrowing.finished < 2) console.error('BORROWING CALCULATOR: it was not tried at both widths')
  for (const a of appearance.problems) console.error(`APPEARANCE: ${a}`)
  if (appearance.cases === 0) console.error('APPEARANCE: no cases were tried')
  for (const w of weather.problems) console.error(`WEATHER: ${w}`)
  if (weather.measured === 0) console.error('WEATHER: no words were measured')
  for (const w of weatherPage.problems) console.error(`WEATHER PAGE: ${w}`)
  if (weatherPage.cases === 0) console.error('WEATHER PAGE: no cases were tried')
  process.exitCode = 1
} else {
  console.log('Every browser check passed.')
}
