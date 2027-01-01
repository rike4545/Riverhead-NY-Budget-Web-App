// Search regression gate. Runs the ranker the search page uses against the
// index this build ships, and checks the searches that used to fail: topics
// that found nothing ("reserves", "buyout"), a plural that missed its
// singular, a misspelling, a hyphenated name, a meeting date, and a word that
// matched the start of a surname. Also checks that every page in the site menu
// can be found as a page, so a new page cannot be left out of search, and
// that every payroll and salary result opens a view of the Payroll page with
// the record in it.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { resultLine, searchEntries } from '../lib/search-rank.ts'
import { SITE_PAGES } from '../lib/site-pages.ts'
import { readPayrollLink } from '../lib/payroll-link.ts'

const root = process.cwd()
const path = (...parts) => join(root, ...parts)
const fail = (message) => { console.error(`SEARCH VERIFY FAILED: ${message}`); process.exitCode = 1 }

// Every menu page is a search result, and every listed page exists.
const nav = readFileSync(path('lib/site-menu.ts'), 'utf8')
const navRoutes = new Set([...nav.matchAll(/\$\{base\}(\/[a-z0-9-]+\/)/g)].map((m) => m[1]))
const listed = new Set(SITE_PAGES.map((p) => p.path))
for (const route of navRoutes) if (route !== '/search/' && !listed.has(route)) fail(`Menu page ${route} is missing from lib/site-pages.ts`)
for (const page of SITE_PAGES) {
  if (!existsSync(path(`out${page.path}index.html`))) fail(`lib/site-pages.ts lists ${page.path}, which the build did not export`)
  if (!page.title || !page.summary || !page.keywords) fail(`lib/site-pages.ts entry ${page.path} needs a title, summary and keywords`)
}
if (listed.size !== SITE_PAGES.length) fail('lib/site-pages.ts lists a page twice')

// The index as the page loads it.
const dir = path('out/data/search')
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
const core = SITE_PAGES.map((p) => ({ t: 'site', n: p.title, x: p.summary, k: p.keywords, u: p.path }))
let pages = []
for (const [type, shard] of Object.entries(manifest.shards)) {
  const data = JSON.parse(readFileSync(join(dir, shard.url), 'utf8'))
  if (type === 'page') {
    if (!Array.isArray(data.docs)) { fail('The page shard has no docs list'); continue }
    pages = data.entries.map((r) => ({ t: 'page', n: `${data.docs[r.d].n} — p. ${r.p}`, x: r.x, k: r.k, u: data.docs[r.d].u }))
    const withWords = pages.filter((e) => e.k).length
    if (withWords < pages.length * 0.5) fail(`Only ${withWords} of ${pages.length} document pages carry their text's words`)
  } else core.push(...data.entries)
}
const all = core.concat(pages)

const firstSite = (q) => searchEntries(core, q).sites[0]?.u
for (const [q, want] of [
  ['reserves', '/reserves/'], ['buyout', '/buyout/'], ['open meetings', '/open-meetings/'], ['tax cap', '/tax-cap/'],
  ['ICE', '/know-your-rights/'], ['Vail-Leavitt', '/supervisor-promises/'], ['early retirement', '/buyout/'],
  ['EMMA', '/capital-debt/'], ['CUSIP', '/capital-debt/'],
  ['weed', '/cannabis/'], ['420', '/cannabis/'], ['dispensary', '/cannabis/'],
  ['woodspring', '/woodspring-hotel/'], ['social security', '/social-security/'],
  ['budget officer', '/information-and-budget-officers/'], ['director of communications', '/information-and-budget-officers/'],
]) {
  const got = firstSite(q)
  if (got !== want) fail(`"${q}" should offer ${want} first, offered ${got ?? 'no page'}`)
}

const top = (q, n = 10, entries = core) => searchEntries(entries, q).results.filter((e) => e.t !== 'site').slice(0, n)

// A plural finds every pay record its singular does. Where they rank is left alone: each January the Board votes some 40 salary
// resolutions, and for a while those are the best answer. On January 5, 2027 a test that wanted one in the first ten would have stopped the
// site from publishing.
const payRecords = (q) => searchEntries(core, q).results.filter((e) => e.t === 'salary').length
if (!payRecords('salaries') || payRecords('salaries') < payRecords('salary')) fail(`"salaries" finds ${payRecords('salaries')} pay records and "salary" ${payRecords('salary')}`)

const typo = searchEntries(all, 'Hegermiler')
if (!typo.corrections.some((c) => c.to === 'hegermiller')) fail('"Hegermiler" is no longer read as "hegermiller"')
else if (!typo.results.some((e) => /Hegermiller/.test(e.n))) fail('"Hegermiler" does not find Hegermiller')

const resolution = top('2026-642', 1)[0]
if (!resolution?.x.startsWith('2026-642')) fail(`"2026-642" should find resolution 2026-642 first, found ${resolution?.n ?? 'nothing'}`)

// A number typed the way the Town prints it, or a pasted link, finds its record first.
for (const [q, want] of [
  ['Res. #2026-642', (e) => e.x.startsWith('2026-642')],
  ['resolution 2026-642', (e) => e.x.startsWith('2026-642')],
  ['3513', (e) => e.t === 'document' && /Annual Financial Report/.test(e.n) && /\/View\/3513\//.test(e.u)],
  ['file 3513', (e) => e.t === 'document' && /\/View\/3513\//.test(e.u)],
  ['Doc No. 2858', (e) => e.t === 'document' && /\/View\/2858\//.test(e.u)],
  // A payroll file number finds the resolution that cites it.
  ['GFZ 001716', (e) => e.t === 'resolution' && e.x.startsWith('2026-951')],
  ['#GFZ001716', (e) => e.t === 'resolution' && e.x.startsWith('2026-951')],
  ['https://townofriverheadny.gov/DocumentCenter/View/2858/2024-Audited-Basic-Financial-Statements-PDF', (e) => e.t === 'document' && /\/View\/2858\//.test(e.u)],
]) {
  const got = top(q, 1)[0]
  if (!got || !want(got)) fail(`"${q}" should find its record first, found ${got?.n ?? 'nothing'}`)
}
// It never finds a person: a name can't be looked up by number (lib/payroll-privacy.ts).
for (const e of core.filter((r) => r.t === 'payroll' || r.t === 'salary')) if (e.k || /\b(?:gfz\s*)?0\d{5}\b/i.test(`${e.n} ${e.x}`)) fail(`${e.t} result "${e.n}" can be found by words it doesn't show`)

// A person's result starts with the year's total. The job shows when the search was for one.
const paid = core.find((e) => e.t === 'payroll' && /^\w+, /.test(e.n) && / · 20\d\d gross pay/.test(e.x))
if (!/^20\d\d gross pay$/.test(resultLine(paid, [paid.n.split(',')[0].toLowerCase()]))) fail(`a search for "${paid.n}" shows more than the year's total: ${resultLine(paid, [paid.n.split(',')[0].toLowerCase()])}`)
const job = paid.x.split(' · ')[0]
if (!resultLine(paid, [job.split(/\W/)[0].toLowerCase()]).startsWith(job)) fail(`a search for the job "${job}" doesn't show it`)

if (!core.some((e) => e.t === 'document')) fail('The search index has no Town documents by file number')

if (top('sewer district', 1)[0]?.t !== 'fund') fail('"sewer district" should lead with the sewer district fund')

if (top('how much does the police department cost', 5).some((e) => /^Costa/.test(e.n))) fail('"cost" is matching the start of surnames again')

// The latest meeting's votes (or agenda) by date.
const meetings = JSON.parse(readFileSync(path('out/data/meetings/index.json'), 'utf8')).meetings
const latest = meetings.find((m) => (m.total ?? 0) > 0 || (m.docketCount ?? 0) > 0)
if (latest) {
  const [month, day] = latest.date.split(/[ ,]+/)
  const hit = top(`${month} ${day}`, 3)
  if (!hit.length || !hit.every((e) => e.x.includes(latest.date))) fail(`"${month} ${day}" should list the ${latest.date} meeting first`)
}

const earners = top('highest paid employees', 5).filter((e) => e.t === 'payroll')
const payYears = core.filter((e) => e.t === 'payroll').map((e) => Number((e.x.match(/\b(20\d\d) gross pay/) ?? [])[1] ?? 0))
const payYear = Math.max(...payYears)
if (earners.some((e) => !e.x.includes(`${payYear} gross pay`))) fail(`"highest paid employees" should rank ${payYear} pay, not an earlier year's`)

// Every payroll and salary result opens its own view of the Payroll page --
// the person's totals, the 2025-to-2026 comparison or the department it is about --
// and that view has rows in it. They all used to open the top of the page, on
// the latest year with an empty search box, so a resident found the record
// twice. Each filter below is the one the tab applies (PayrollExplorer,
// AuthorizedSalary and SalaryRaises in components/).
const payrollRows = JSON.parse(readFileSync(path('out/data/payroll/records.json'), 'utf8')).records
const payLatest = Math.max(...payrollRows.map((r) => r.y))
const salaryRows = { 2025: 'authorized-2025', 2026: 'authorized-2026' }
for (const [year, file] of Object.entries(salaryRows)) salaryRows[year] = JSON.parse(readFileSync(path(`out/data/salary/${file}.json`), 'utf8')).records
const raiseRows = JSON.parse(readFileSync(path('out/data/salary/comparison-2025-2026.json'), 'utf8')).records
const contains = (hay, q) => hay.toLowerCase().includes(q.toLowerCase())
let opened = 0
for (const e of core.filter((r) => r.t === 'payroll' || r.t === 'salary')) {
  const [where, query = ''] = e.u.split('?')
  const link = where === '/payroll/' ? readPayrollLink(query) : null
  if (!link) { fail(`${e.t} result "${e.n}" opens ${e.u}, not one view of the Payroll page`); continue }
  let rows = []
  if (link.tab === 'actual') {
    const year = link.year ?? payLatest
    rows = payrollRows.filter((r) => (year === 'all' || r.y === year) && (!link.dept || r.d === link.dept) && (!link.q || contains(`${r.n} ${r.w ?? r.n} ${r.t} ${r.d}`, link.q)))
    if (link.open) fail(`"${e.n}" opens someone's details; a result opens their totals`)
    const paidIn = rows.filter((r) => (r.w ?? r.n) === e.n).map((r) => r.y)
    if (link.q && !(e.y?.[0] === Math.min(...paidIn) && e.y[1] === Math.max(...paidIn))) fail(`"${e.n}" should carry the years they were paid, ${Math.min(...paidIn)} to ${Math.max(...paidIn)}`)
  } else if (link.tab === 'authorized') {
    rows = salaryRows[link.year === 2026 ? 2026 : 2025].filter((r) => !link.q || contains(`${r.name} ${r.title}`, link.q))
  } else if (link.tab === 'raises') {
    const only = link.only ?? 'raised'
    rows = raiseRows.filter((r) => (only !== 'raised' || (r.comparable && (r.raise ?? 0) > 1)) && (only !== 'promotions' || r.promoted) && (!link.q || contains(`${r.name} ${r.title2026}`, link.q)))
  }
  if (rows.length) opened++
  else fail(`${e.t} result "${e.n}" opens ${e.u}, which lists no one`)
}

if (!process.exitCode) console.log(`Search verification passed: ${SITE_PAGES.length} site pages, ${all.length.toLocaleString()} records, typo, plural, date, role and topic searches, and ${opened.toLocaleString()} payroll and salary results that each open their own record.`)
