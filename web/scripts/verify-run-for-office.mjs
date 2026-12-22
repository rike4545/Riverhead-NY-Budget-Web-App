// /run-for-office/ (lib/run-for-office.ts).
// - the 2027 dates fall on the weekdays the statutes name, in the right order;
// - the independent-petition count is five percent of the 2026 vote for Governor in the election data, rounded up;
// - the Council seats on the ballot are the ones the Board election page says end in 2027, and the offices
//   elected in 2025 and 2026 (from the election data) are not listed as on the 2027 ballot;
// - every step names its statute, and every source link is an official or the named news site;
// - the built page shows the seat count, the signature count, the dates caveat and the not-legal-advice line.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  CALENDAR, DATES, NOT_ON_BALLOT_2027, ON_BALLOT_2027, SOURCES, STEPS, independentSignaturesFor, seatCount, fmt,
} from '../lib/run-for-office.ts'

const root = process.cwd()
const fail = (m) => { console.error(`RUN FOR OFFICE VERIFY FAILED: ${m}`); process.exitCode = 1 }

// Dates
const wd = (d) => d.getUTCDay()
const want = { primary: 2, general: 2, fileFrom: 1, fileBy: 4, signFrom: 2, indFrom: 2, indBy: 2 }
for (const [k, w] of Object.entries(want)) if (wd(DATES[k]) !== w) fail(`${k} is ${DATES[k].toISOString().slice(0, 10)}, not the weekday the rule gives`)
if (DATES.primary.getUTCMonth() !== 5 || DATES.primary.getUTCDate() < 22 || DATES.primary.getUTCDate() > 28) fail('the primary is not the fourth Tuesday in June')
const order = ['signFrom', 'fileFrom', 'fileBy', 'acceptBy', 'indSignFrom', 'indFrom', 'indBy', 'primary', 'general']
for (let i = 1; i < order.length; i++) if (DATES[order[i - 1]] >= DATES[order[i]]) fail(`${order[i - 1]} is not before ${order[i]}`)
if ((DATES.fileBy - DATES.signFrom) / 86_400_000 !== 37) fail('party signatures do not start 37 days before the last filing day')
if (CALENDAR.length !== 7 || !CALENDAR.every((c) => /§/.test(c.rule))) fail('a calendar row has no statute')

// Signatures
const map = JSON.parse(readFileSync(join(root, 'public/data/elections/riverhead-map.json'), 'utf8'))
const e2026 = map.elections.find((e) => e.date === '2026-11-03')
const gov = e2026?.contests.find((c) => c.key === 'governor-2026')
const independentSignatures = gov ? independentSignaturesFor(gov.total) : NaN
if (!gov) fail('no 2026 Governor contest in the election data')
else {
  const sum = gov.candidates.reduce((t, c) => t + c.votes, 0)
  if (sum !== gov.total) fail(`Governor votes: data total ${gov.total}, candidates add to ${sum}`)
  if (independentSignatures !== Math.ceil(gov.total / 20) || independentSignatures * 20 < gov.total) fail('the independent count is not five percent of the Governor vote, rounded up')
  if (Object.keys(gov.districts).length !== 22) fail('the Governor contest does not cover all 22 Riverhead districts')
}

// Offices
const board = JSON.parse(readFileSync(join(root, 'public/data/board-elections.json'), 'utf8'))
const ending2027 = board.members.filter((m) => /through December 31, 2027/.test(m.result)).map((m) => m.name)
const council = ON_BALLOT_2027.find((s) => s.office === 'Town Council')
if (ending2027.length !== council?.count || !ending2027.every((name) => council.holder.includes(name.split(' ').pop()))) fail(`Council seats ending 2027 per the Board election page: ${ending2027.join(', ')}; this page: ${council?.holder}`)
if (seatCount !== ON_BALLOT_2027.reduce((t, s) => t + s.count, 0) || seatCount !== 7) fail(`seat count is ${seatCount}`)
const elected = map.elections.filter((e) => e.date >= '2025-01-01').flatMap((e) => e.contests.map((c) => c.name))
for (const s of ON_BALLOT_2027) {
  const name = { 'Town Council': 'Council member', 'Town Clerk': 'Town Clerk', 'Receiver of Taxes': 'Receiver of Taxes', Assessor: 'Assessor', 'Town Justice': 'Town Justice' }[s.office]
  const won = elected.filter((c) => c.startsWith(name) && c.includes('Town of Riverhead'))
  // Council and Assessor were on the 2025 ballot for the other seats; the rest must not have been elected since 2025.
  if (!['Town Council', 'Assessor'].includes(s.office) && won.length) fail(`${s.office} was on a ballot since 2025 (${won.join('; ')}) but is listed for 2027`)
}
for (const name of ['Superintendent of Highways', 'Supervisor']) {
  if (!elected.some((c) => c.startsWith(name))) fail(`${name} is listed as elected since 2025, but the election data has no such race`)
  if (ON_BALLOT_2027.some((s) => s.office.startsWith(name))) fail(`${name} is listed for 2027`)
}
if (!NOT_ON_BALLOT_2027.some((o) => o.office === 'Supervisor')) fail('the Supervisor is missing from the offices not on the ballot')
// Every seat's holder and end date is the one in the site's terms file.
const terms = JSON.parse(readFileSync(join(root, 'public/data/office-terms.json'), 'utf8')).terms.filter((t) => t.starts <= '2027-06-30' && t.ends >= '2027-06-30')
for (const t of terms) {
  const up = t.ends === '2027-12-31'
  const said = (up ? ON_BALLOT_2027.map((s) => s.holder) : NOT_ON_BALLOT_2027.map((s) => s.why)).filter((s) => s.includes(t.last))
  if (said.length !== 1 || (!up && !said[0].includes('December 31, 2028'))) fail(`${t.name}'s term ends ${t.ends}, but the page says ${JSON.stringify(said)}`)
}
if (terms.filter((t) => t.ends === '2027-12-31').length !== seatCount) fail('the seats on the 2027 ballot are not the terms that end in 2027')

// Steps and sources
for (const s of STEPS) if (!/§/.test(s.source)) fail(`step "${s.title}" names no statute`)
for (const s of SOURCES) {
  const host = new URL(s.url).hostname
  if (!['www.nysenate.gov', 'www.suffolkcountyny.gov', 'elections.ny.gov', 'riverheadlocal.com'].includes(host)) fail(`source ${s.url} is not on an expected site`)
}

// Built page
const out = join(root, 'out/run-for-office/index.html')
if (!existsSync(out)) fail('out/run-for-office/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&')
  for (const s of ['Seven Town seats are on the ballot', `About ${independentSignatures.toLocaleString('en-US')}`, fmt(DATES.signFrom), 'not legal advice', 'check it, and the County Board, before relying on any date here', 'Lori Hulse']) {
    if (!html.includes(s)) fail(`the built page does not show "${s}"`)
  }
  if (/@[a-z0-9-]+\.[a-z]{2,}/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) fail('the built page contains something that looks like an email address')
}
if (!process.exitCode) console.log(`run-for-office: ${seatCount} seats, ${CALENDAR.length} dates, ${STEPS.length} steps, independent petition ${independentSignatures} signatures.`)
