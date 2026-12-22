// /communications-plan/ (lib/communications-plan.ts).
// - what the page says the Town's website showed matches the copy kept from that day
//   (etl/data/communications-plan/town-pages-2026-12-22.txt): the newsletter's dates and lengths, the
//   news items and how many open as a PDF, the alert lists, and the Water District's newsletters;
// - the two issues it says are missing are the ones a three-month pace would have brought by then;
// - every number, address and rule in the rewritten notice is in the Town's own press release, and both
//   word counts are right;
// - the federal deadline and the population limit are in the kept rule text;
// - the public-information lines are all of that office's lines that ever held money, and the page's
//   budget figures are rebuilt here from the Budget Supplements and the 2027 budget;
// - every source is linked, on a known domain, with no email address;
// - the built page says whose plan it is.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as plan from '../lib/communications-plan.ts'

const root = process.cwd()
const fail = (m) => { console.error(`COMMUNICATIONS PLAN VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...p) => readFileSync(join(root, ...p), 'utf8')
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const kept = (f) => read('../etl/data/communications-plan', f)

// ── What the Town's pages showed ──────────────────────────────────────────────
const pages = kept('town-pages-2026-12-22.txt')
const part = (name) => { const i = pages.indexOf(`\n${name}`); if (i < 0) { fail(`the kept copy has no ${name} part`); return '' } const rest = pages.slice(i + 1); const end = rest.slice(1).search(/\n\n[A-Z][A-Z ()]+\n/); return end < 0 ? rest : rest.slice(0, end + 1) }
const iso = (s) => new Date(`${s} 12:00 UTC`).toISOString().slice(0, 10)

const issues = [...part('RIVERHEAD IN ACTION').matchAll(/^No\.(\d+) \| ([A-Z][a-z]+ \d+, \d{4}) \| (\d+)$/gm)].map((m) => ({ date: iso(m[2]), pages: +m[3] }))
if (JSON.stringify(issues) !== JSON.stringify(plan.ISSUES)) fail(`the newsletter issues are ${JSON.stringify(issues)} in the kept copy`)
const month = (d, add) => { const t = new Date(`${d.slice(0, 7)}-15T12:00:00Z`); t.setUTCMonth(t.getUTCMonth() + add); return t.toISOString().slice(0, 7) }
for (let i = 1; i < issues.length; i++) if (month(issues[i - 1].date, 3) !== issues[i].date.slice(0, 7)) fail(`the issues of ${issues[i - 1].date} and ${issues[i].date} are not three months apart, so the page can't say the newsletter came out every three months`)
const due = []
for (let m = month(issues.at(-1).date, 3); m <= plan.CHECKED.slice(0, 7); m = month(`${m}-15`, 3)) due.push(m)
if (JSON.stringify(due) !== JSON.stringify(plan.MISSED_ISSUES)) fail(`at that pace the issues missing by ${plan.CHECKED} are ${due.join(', ')}`)

const news = part('NEWS FLASH')
const items = [...news.matchAll(/^[A-Z][a-z]+ \d\d, \d{4} \| ([^|]+) \| (PDF|page) \| .+$/gm)]
if (items.length !== plan.NEWS_ITEMS || !news.includes(`"${plan.NEWS_ITEMS} news items"`)) fail(`the kept news page has ${items.length} items`)
if (items.filter((m) => m[2] === 'PDF').length !== plan.NEWS_PDFS) fail(`${items.filter((m) => m[2] === 'PDF').length} of the kept news items open as a PDF`)
if (items.some((m) => m[1] !== plan.NEWS_CATEGORY)) fail('a kept news item is in another category')
const lists = [...part('NOTIFY ME').matchAll(/^[A-Z][A-Za-z ]+: .+$/gm)].map((m) => m[0])
if (lists.length !== plan.ALERT_LISTS) fail(`Notify Me has ${lists.length} lists in the kept copy`)
if (lists.some((l) => /newsletter|in action/i.test(l))) fail('a Notify Me list is for the newsletter')
const water = [...part('DISTRICT NEWSLETTERS').matchAll(/^(\d{4}) Water District Newsletter/gm)].map((m) => +m[1]).sort()
if (JSON.stringify(water) !== JSON.stringify(plan.WATER_YEARS)) fail(`the Water District's newsletters are ${water.join(', ')}`)
if (/^(press|media|news) (page|room|center|contacts?)$/im.test(part('SITE MAP'))) fail('the site map lists a press page')

// ── The rewritten notice ──────────────────────────────────────────────────────
const raw = kept('yard-waste-release-2026-12-18.txt')
const release = squash(raw)
for (const s of ['1295 Pulaski Street', 'beginning January 4, 2027', 'Mondays, Thursdays, and Fridays from 9:00 AM to 12:00 PM', 'Annual Permit: $60.00', 'One-Day Permit: $20.00',
  'Credit Card, Cash or Check', 'residential use only', 'Commercial companies, landscapers, dump trailers, and dual-axle trailers are prohibited', 'valid form of identification',
  'Current/valid vehicle registration', 'Proof of Town of Riverhead residency', 'front passenger-side bumper', 'Effective January 1, 2027', '532 Youngs Avenue',
  'Monday, Thursday, and Friday: 8:30 AM - 12:00 PM, 1:00 PM - 3:00 PM', 'Saturday and Sunday: 7:00 AM - 12:00 PM, 1:00 PM - 3:00 PM', 'Tuesday and Wednesday: Closed', '(631)727-3200 ext. 391'])
  if (!release.includes(s)) fail(`the press release does not say "${s}"`)
const sample = [plan.SAMPLE.title, ...plan.SAMPLE.rows.flatMap((r) => [r.label, r.text])].join(' ')
// Every number in the notice, whole: "65" must not pass because the release has an extension 655.
const numbers = (t) => t.replace(/:00\b/g, '').replace(/\.00\b/g, '').match(/\d+(?::\d+)?/g) ?? []
const known = new Set(numbers(release))
for (const n of numbers(sample)) if (!known.has(n)) fail(`the notice's "${n}" is not in the press release`)
const body = raw.slice(raw.indexOf('CHANGES ANNOUNCED FOR 2027'), raw.indexOf('###')).replace(/TOWN OF RIVERHEAD\s+Office of the Supervisor[\s\S]*?www\.townofriverheadny\.gov/g, ' ')
if (plan.wordCount(body) !== plan.RELEASE_WORDS) fail(`the press release has ${plan.wordCount(body)} words`)
if (plan.sampleWords >= plan.RELEASE_WORDS) fail('the rewritten notice is not shorter')

// ── The federal rule ──────────────────────────────────────────────────────────
const rule = squash(kept('web-access-rule-excerpts.txt'))
const deadline = new Date(`${plan.WEB_RULE.date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
if (!rule.includes(`total population of less than ${plan.WEB_RULE.under.toLocaleString('en-US')}, or any special district government, is extended from April 26, 2027, to ${deadline}`)) fail('the kept rule does not give that deadline')
if (!rule.includes('Version 2.1, Level AA is the technical standard') || !rule.includes('The documents are word processing, presentation, PDF, or spreadsheet files; AND')) fail('the kept rule text has changed')

// ── The budget lines ──────────────────────────────────────────────────────────
const history = JSON.parse(read('public/data/budget-supplement/line-history.json'))
const adopted2027 = new Map(JSON.parse(read('public/data/budget-2027-preliminary-lines.json')).lines.map((l) => [l.account, l]))
const held = history.accounts.filter((a) => a.account.startsWith('A01-1-1480-') && [...Object.values(a.actual), ...Object.values(a.adopted), a.proposed ?? 0].some((v) => v))
if (JSON.stringify(held.map((a) => a.account).sort()) !== JSON.stringify([...plan.PUBLIC_INFO_ACCOUNTS].sort())) fail(`the public information lines that have held money are ${held.map((a) => a.account).join(', ')}`)
const sum = (field, y) => held.reduce((n, a) => n + (a[field][y] ?? 0), 0)
const newBudget = held.reduce((n, a) => n + (adopted2027.get(a.account)?.preliminary ?? 0), 0)
const budgets = Object.fromEntries(['2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'].map((y) => [y, sum('adopted', y)]))
const spent = ['2018', '2019', '2020', '2021', '2022', '2023'].map((y) => sum('actual', y))
const outside = held.find((a) => a.account === plan.OUTSIDE_SERVICES_ACCOUNT)
const share = Math.round((['2018', '2019', '2020', '2021', '2022', '2023'].reduce((n, y) => n + (outside.actual[y] ?? 0), 0) / spent.reduce((a, b) => a + b, 0)) * 100)
const office = adopted2027.get(plan.OFFICE_PAY_ACCOUNT)
const vote = JSON.parse(read('public/data/meetings/2026-11-17.json')).resolutions.find((r) => r.number === '2026-995')
if (!vote?.adopted || !/2027.*budget|budget.*2027/i.test(vote.title) || !existsSync(join(root, 'public/data/meetings/2026-12-01.json'))) fail('Resolution 2026-995 did not adopt the 2027 budget on November 17, 2026, two weeks before the December 1 meeting')

// ── Links ─────────────────────────────────────────────────────────────────────
const domains = ['townofriverheadny.gov', 'govinfo.gov', 'ada.gov', 'riverheadlocal.com', '27east.com']
for (const [k, s] of Object.entries(plan.SOURCES)) {
  const host = new URL(s.url).hostname
  if (!domains.some((d) => host === d || host.endsWith(`.${d}`))) fail(`link to an unexpected domain: ${s.url}`)
  if (host.endsWith('townofriverheadny.gov') && !pages.includes(s.url) && !raw.includes(s.url)) fail(`the kept copies don't name the ${k} page's address`)
  if (/govinfo|ada\.gov/.test(host) && !kept('web-access-rule-excerpts.txt').includes(s.url)) fail(`the kept rule text doesn't name ${s.url}`)
}
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(read('lib/communications-plan.ts') + read('app/communications-plan/page.tsx'))) fail('the page contains an email address')

const topic = JSON.parse(read('../etl/data/agent-topics.json')).topics.find((t) => t.pages.includes('/communications-plan/'))
if (!topic) fail('etl/data/agent-topics.json has no topic for /communications-plan/')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/communications-plan/index.html')
if (!existsSync(out)) fail('out/communications-plan/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  const text = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'))
  for (const s of Object.values(plan.SOURCES)) if (!html.includes(`href="${s.url}"`)) fail(`the page does not link ${s.url}`)
  for (const s of ['it is a proposal by the person who runs this site. The Town did not write it or adopt it.', `hold ${usd(newBudget)} for 2027`,
    `between ${usd(Math.min(...spent))} and ${usd(Math.max(...spent))} a year on these lines from 2018 to 2023, then ${usd(sum('actual', '2024'))} in 2024 and ${usd(sum('actual', '2025'))} in 2025`,
    `Outside services were ${share}% of the 2018 to 2023 total`, `${usd(office.preliminary)} for full-time pay in his office, against ${usd(office.adopted)} in 2026`,
    `takes ${plan.RELEASE_WORDS} words over two pages. This version gives the same facts in ${plan.sampleWords}`, `by ${deadline}`]) if (!text.includes(s)) fail(`the page does not say "${s}"`)
  const label = html.match(/aria-label="(Adopted budget for public information\.[^"]*)"/)?.[1] ?? ''
  for (const [y, n] of [...Object.entries(budgets), ['2027', newBudget]]) if (!label.includes(`${y}: ${n >= 1000 ? `$${(n / 1000).toFixed(1)}K` : usd(n)}`)) fail(`the budget chart does not show ${usd(n)} for ${y}`)
  if (!process.exitCode) console.log(`Communications plan: ${issues.length} newsletters, ${items.length} news items and ${lists.length} alert lists match the kept copy; the notice matches the Town's release (${plan.sampleWords} words for ${plan.RELEASE_WORDS}); ${held.length} public information lines rebuilt for ${Object.keys(budgets).length + 1} budgets.`)
}
