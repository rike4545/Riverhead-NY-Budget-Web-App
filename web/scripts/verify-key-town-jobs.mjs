// /information-and-budget-officers/ (lib/key-town-jobs.ts).
// - every quotation on the page is in the kept source text (etl/data/key-town-jobs/records.txt) or, for Brookhaven's
//   descriptions, in the scan's OCR text;
// - East Hampton's salaries are the ones its minutes print, and the administrator's two halves add up;
// - Brookhaven's division total is rebuilt from its lines, its jobs are counted, and its two salaries are in the kept
//   January 2026 schedule;
// - the Comptroller's reviews cover every year the page says, and each found the estimates reasonable;
// - Riverhead's 2026 schedule has the Budget Officer and Budget Assistant and no information job, the December 1 packet
//   accepts the resignation on the date given, and no later record on file names a new Budget Officer;
// - the cost to a typical home is worked out here from the adopted 2027 levy;
// - every source is linked, on a known domain, with no email address;
// - the built page says whose case it is.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import * as jobs from '../lib/key-town-jobs.ts'

const root = process.cwd()
const fail = (m) => { console.error(`KEY TOWN JOBS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...p) => readFileSync(join(root, ...p), 'utf8')
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/-\s+/g, '-').replace(/\s+/g, ' ')
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`

const raw = read('../etl/data/key-town-jobs/records.txt')
const part = (key) => { const i = raw.indexOf(`=== ${key}\n`); if (i < 0) { fail(`records.txt has no ${key} part`); return '' } const next = raw.indexOf('\n=== ', i + 4); return raw.slice(i, next < 0 ? undefined : next) }
const pages = JSON.parse(read('../etl/data/brookhaven/2027/ocr-pages.json'))
const ocr = squash(JSON.stringify(pages).replace(/\\n/g, ' ').replace(/\\"/g, '"')).replace(/,,/g, ',')

// ── The words ─────────────────────────────────────────────────────────────────
const kept = squash(raw)
for (const [k, q] of Object.entries(jobs.QUOTES)) if (!kept.includes(squash(q)) && !ocr.includes(squash(q))) fail(`the quotation "${k}" is not in the kept records: ${q}`)
for (const y of ['September 1 ', 'September 20 ', 'September 30 ']) if (!part('town-officials').includes(y)) fail(`the Comptroller's calendar no longer says ${y}`)
if (!part('town-officials').includes('must be an elector of the town') || !part('town-law-103').includes('to serve at his pleasure')) fail('the law no longer says who may be budget officer')
if (!part('ap-2009').includes('fiscal mismanagement') || !part('ap-2009').includes('former budget director')) fail('the 2009 report does not support the page')
if (!part('east-hampton-statement').includes("Aaa’ with a stable outlook") && !squash(part('east-hampton-statement')).includes("'Aaa' with a stable outlook")) fail('the bond statement does not give the Aaa rating')
if (!part('east-hampton-statement').includes('July 29, 2025')) fail('the bond statement does not date the rating')

// ── East Hampton ──────────────────────────────────────────────────────────────
const eh = part('east-hampton-minutes'), E = jobs.EAST_HAMPTON
const cents = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
if (!eh.includes(`Public Information Officer A1220.51100 ${cents(E.informationOfficer)}`)) fail('the minutes print another salary for the Public Information Officer')
if (!eh.includes('Secretary to the Town Supervisor A1220.51100')) fail('the minutes no longer show A1220 as the Supervisor’s budget line')
if (!eh.includes(`Deputy Town Budget Officer A1315.51100 ${cents(E.deputyBudgetOfficer)}`)) fail('the minutes print another salary for the Deputy Budget Officer')
if ((eh.match(new RegExp(cents(E.administratorHalf).replace(/[$.]/g, '\\$&'), 'g')) ?? []).length !== 2 || E.administratorHalf * 2 !== E.administrator) fail('the administrator’s two halves do not add up')
if (!eh.includes('appointed Town Administrator and Budget Officer')) fail('the minutes do not appoint a Budget Officer')

const D = jobs.DEFICIT
if (!part('budget-reviews').includes('$30 million') || D.authorized !== 30e6) fail('the amount State law let East Hampton borrow is not $30 million')
if (!part('star-2021').includes(`$${D.repaid.toLocaleString('en-US')}`) || !part('star-2021').includes('$45 million surplus') || D.surplus2021 !== 45e6) fail('the 2021 report gives other figures')
const reviews = [...part('budget-reviews').matchAll(/^(\d{4})-\d\d-\d\d \| (B\S+) \| (https:\S+)\n(.+)$/gm)]
if (JSON.stringify(reviews.map((r) => +r[1])) !== JSON.stringify(jobs.REVIEW_YEARS)) fail(`the kept reviews are for ${reviews.map((r) => r[1]).join(', ')}`)
if (jobs.REVIEW_YEARS.some((y, i) => i && y !== jobs.REVIEW_YEARS[i - 1] + 1)) fail('the reviews skip a year')
for (const r of reviews) if (!/projections in the (tentative|proposed) budget are reasonable\.$/.test(r[4])) fail(`review ${r[2]} does not find the estimates reasonable`)

// ── Brookhaven ────────────────────────────────────────────────────────────────
const bh = part('brookhaven-budget'), B = jobs.BROOKHAVEN
const lines = [...bh.matchAll(/^(\d{4}) .+ \| (\d+)$/gm)].map((m) => ({ code: +m[1], n: +m[2] }))
const totalOf = (name) => +(bh.match(new RegExp(`^${name} \\| (\\d+)$`, 'm'))?.[1] ?? NaN)
const sum = (from, to) => lines.filter((l) => l.code >= from && l.code < to).reduce((s, l) => s + l.n, 0)
const [wages, benefits, contracts] = [sum(1000, 2000), sum(8000, 9000), sum(4000, 5000)]
if (wages !== totalOf('Total Employee Compensation') || benefits !== totalOf('Total Employee Benefits') || contracts !== totalOf('Total Contractual and Equipment')) fail('Brookhaven’s lines do not add up to its printed subtotals')
if (wages + benefits + contracts !== B.divisionTotal || totalOf('Total Expenditures') !== B.divisionTotal) fail(`Brookhaven’s division comes to ${wages + benefits + contracts}`)
const staff = bh.slice(bh.indexOf('PDF page 34'), bh.indexOf('PDF page 59'))
const counted = [...staff.matchAll(/^(?!Total).+ \| (\d+)$/gm)].reduce((s, m) => s + +m[1], 0)
if (counted !== B.divisionJobs || totalOf('Total Staff Count - Full Time') !== B.divisionJobs || !/^Communications Director \| 1$/m.test(staff)) fail(`Brookhaven’s division has ${counted} jobs in the kept table`)
const budgetStaff = [...bh.slice(bh.indexOf('PDF page 59')).matchAll(/^(.+) \| 1$/gm)].map((m) => m[1])
if (JSON.stringify(budgetStaff.sort()) !== JSON.stringify([...B.budgetJobs].sort())) fail(`Brookhaven’s full-time budget jobs are ${budgetStaff.join(', ')}`)
const pay = squash(read('../etl/data/salary/peers/brookhaven-2026-01-05-organizational-meeting-salary-schedule.txt'))
if (!new RegExp(`Executive Assistant ORG A1230 [\\d/]+ \\${cents(B.communicationsDirector)} \\$0\\.00 \\(Director of Communications\\)`).test(pay)) fail('Brookhaven’s schedule prints another salary for its Director of Communications')
if (!new RegExp(`Director of Finance [\\d/]+ \\${cents(B.financeDirector)} \\$0\\.00 \\(Chief of Operations\\)`).test(pay)) fail('Brookhaven’s schedule prints another salary for its Director of Finance')

// ── Riverhead ─────────────────────────────────────────────────────────────────
const R = jobs.RIVERHEAD
const schedule = JSON.parse(read('public/data/salary/authorized-2026.json')).records
const officer = schedule.filter((r) => r.title === R.budgetTitle), assistant = schedule.filter((r) => r.title === R.assistantTitle)
if (officer.length !== 1 || assistant.length !== 1 || assistant[0].department !== 'Finance') fail('Riverhead’s 2026 schedule no longer has one Town Budget Officer and one Budget Assistant in Finance')
const informs = schedule.filter((r) => /public information|communications|public relations/i.test(r.title))
if (informs.length) fail(`Riverhead’s schedule now lists ${informs[0].title}`)
const meetings = join(root, '../etl/data/meetings')
const packet = squash(readFileSync(join(meetings, `${R.accepted}-vote-packet.txt`), 'utf8'))
const left = new Date(`${R.left}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
if (!packet.includes(`Resolution ${R.resolution} RATIFIES THE RESIGNATION OF A TOWN BUDGET OFFICER`) || !packet.includes(`resign effective ${left}`)) fail(`the ${R.accepted} packet does not accept a Budget Officer’s resignation effective ${left}`)
const findVote = (o) => { if (!o || typeof o !== 'object') return null; if (o.number === R.resolution && 'adopted' in o) return o; for (const v of Object.values(o)) { const hit = findVote(v); if (hit) return hit } return null }
const vote = findVote(JSON.parse(read(`public/data/meetings/${R.accepted}.json`)))
if (!vote?.adopted || !/resignation of a town budget officer/i.test(vote.title)) fail(`the ${R.accepted} record does not show Resolution ${R.resolution} adopted`)
// A later resolution that appoints someone, or creates the information job, makes the page wrong.
for (const f of readdirSync(meetings).filter((f) => /^\d{4}-\d\d-\d\d-(minutes|vote-packet)\.txt$/.test(f) && f.slice(0, 10) > R.accepted)) {
  const text = squash(readFileSync(join(meetings, f), 'utf8'))
  const hit = text.match(/\b\d{4}-\d+ [^.]{0,80}\b(?:appoint|hire|creat)[^.]{0,80}\b(?:budget officer|public information officer|director of communications|communications director|chief of staff)/i)
  if (hit) fail(`${f} may fill one of the two jobs ("${hit[0].slice(0, 120)}"): update lib/key-town-jobs.ts`)
}

const doc = JSON.parse(read('public/data/history/budget-stages.json')).years['2027'].adopted
const assessed = 46_300
const homeCost = (E.informationOfficer / doc.funds.A01.levy) * (assessed / 1000) * doc.townWide.fundRates.A01.rate

// ── Links ─────────────────────────────────────────────────────────────────────
const hosts = ['legislation.nysenate.gov', 'www.osc.ny.gov', 'easthamptontown.iqm2.com', 'arizent.brightspotcdn.com', 'github.com', 'brookhavenny.portal.civicclerk.com', 'riverheadny.api.civicclerk.com', 'www.easthamptonstar.com', 'hartfordbusiness.com', 'riverheadlocal.com', 'www.gfoa.org']
for (const [k, s] of Object.entries(jobs.SOURCES)) if (!s.title || !hosts.includes(new URL(s.url).host)) fail(`source ${k} is untitled or on another site: ${s.url}`)
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(read('lib/key-town-jobs.ts') + read('app/information-and-budget-officers/page.tsx') + raw)) fail('the page or its records contain an email address')
const topic = JSON.parse(read('../etl/data/agent-topics.json')).topics.find((t) => t.pages.includes('/information-and-budget-officers/'))
if (!topic || !topic.phrases.includes('budget officer')) fail('etl/data/agent-topics.json does not watch for a new budget officer')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/information-and-budget-officers/index.html')
if (!existsSync(out)) fail('out/information-and-budget-officers/index.html was not built')
else {
  const html = readFileSync(out, 'utf8')
  const text = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')).replace(/ ([.,;)])/g, '$1')
  const says = (s) => { if (!text.includes(squash(s))) fail(`the page does not say "${s}"`) }
  for (const q of Object.values(jobs.QUOTES)) says(q)
  for (const n of [E.informationOfficer, E.administrator, E.deputyBudgetOfficer, B.divisionTotal, B.communicationsDirector, B.financeDirector, officer[0].annual, D.repaid]) says(usd(n))
  says(`about ${usd(homeCost)} a year`)
  says(`assessed at ${usd(assessed)}`)
  says('the person who runs this site')
  says('The Town has not adopted that plan')
  for (const c of jobs.CAUTIONS) says(c.title)
  for (const s of Object.values(jobs.SOURCES)) if (!html.includes(s.url.replace(/&/g, '&amp;'))) fail(`the page does not link ${s.url}`)
  // Titles, not names: the page never names a staff member.
  for (const who of [officer[0].name, 'Derenze', 'Hansen', 'Valeira', 'DeLuca', 'Drew Scott', 'Bernard']) if (text.replace(/bernard-to-retire/g, '').includes(who.split(',')[0])) fail(`the page names a staff member: ${who}`)
}
if (!process.exitCode) console.log(`key town jobs: ${Object.keys(jobs.QUOTES).length} quotations, ${reviews.length} State reviews and both towns' pay match their records`)
