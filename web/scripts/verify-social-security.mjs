// /social-security/ (lib/social-security.ts).
// - each finding, rate and quotation is in the passages kept from the 2026 Trustees Report;
// - Riverhead's households, dollars and ages are the Census rows kept with them;
// - the Town's payroll tax bill is rebuilt from the 2027 budget's lines, and the added cost worked out again;
// - the senior exemptions are the assessment roll's;
// - the built page shows the results, says the report assumes no change in the law, and links the originals.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as s from '../lib/social-security.ts'

const root = process.cwd()
const fail = (m) => { console.error(`SOCIAL SECURITY VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const squash = (t) => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ')
const raw = read('../etl/data/social-security/records.txt'), records = squash(raw)
const needs = (...ss) => { for (const x of ss) if (!records.includes(squash(x))) fail(`the kept passages do not say "${x}"`) }

const [oasi, hi, di] = s.FUNDS
needs(`sufficient to pay ${oasi.pays} percent of OASI benefits`, 'fourth quarter of 2032', `sufficient to pay ${hi.pays} percent of total scheduled benefits`, 'second quarter of 2033', 'full benefits throughout the 75-year projection period ending in 2100',
  `equals about ${s.COMBINED.pays} percent of the program cost`, `equals about ${s.COMBINED.by2100} percent of the program cost`, 'third quarter of 2034',
  `from ${s.TAX.now.toFixed(2)} percent to ${s.TAX.ifNow} percent starting in January 2026`, `from ${s.TAX.now.toFixed(2)} percent to ${s.TAX.ifLater.toFixed(2)} percent starting in ${s.TAX.later}`,
  `by ${s.BENEFITS.everyoneNow} percent for all current and future beneficiaries`, `by ${s.BENEFITS.newNow} percent for only those who become eligible`, `by ${s.BENEFITS.everyoneLater} percent starting in ${s.TAX.later}`,
  s.QUOTES.action, s.QUOTES.recommend, 'from 1.90 children per woman to 1.75', 'immigration are lower this year', 'lower levels of revenue in the future from income taxation')
if (oasi.until !== 'Late 2032' || hi.until !== 'Spring 2033' || di.pays !== 100 || s.CUT !== 22) fail('the dates or the size of the cut do not follow from the report')

const row = (table) => { const m = raw.match(new RegExp(`GEO_ID\\|${table}_E001[^\\n]*\\n0600000US3610361984[^\\n]*`)); if (!m) { fail(`no ${table} row`); return {} } const [h, v] = m[0].split('\n').map((x) => x.split('|')); return Object.fromEntries(h.map((k, i) => [k, Number(v[i])])) }
const a = row('B19055'), b = row('B19065'), c = row('B01001'), L = s.LOCAL
if (a.B19055_E001 !== L.households || a.B19055_E002 !== L.with || a.B19055_M002 !== L.withMoe || b.B19065_E001 !== L.income || b.B19065_M001 !== L.incomeMoe || c.B01001_E001 !== L.people) fail('Riverhead’s households or dollars are not the Census row’s')
const old = Object.entries(c).filter(([k]) => /_E0(2[0-5]|4[4-9])$/.test(k)).reduce((n, [, v]) => n + v, 0)
if (old !== L.over65) fail(`the Census counts ${old} people 65 and over`)

const { lines } = JSON.parse(read('public/data/budget-2027-preliminary-lines.json'))
const fica = lines.filter((l) => l.kind !== 'revenue' && /-90(30|35)-805-/.test(l.account)), sum = (ls) => ls.reduce((n, l) => n + (l.preliminary ?? 0), 0)
if (sum(fica) !== s.TOWN.bill || sum(fica.filter((l) => ['A01', 'DA1', 'SL1'].includes(l.fund))) !== s.TOWN.townWide) fail(`the budget's payroll tax lines come to ${sum(fica)}`)
const levy = lines.filter((l) => l.kind === 'revenue' && /^(A01|DA1|SL1)-1001-/.test(l.account)).reduce((n, l) => n + (l.preliminary ?? 0), 0)
if (levy !== s.TOWN.levy) fail(`the townwide levy is ${levy}`)
const added = s.TOWN.bill * ((16.65 - 12.4) / 2) / 7.65
if (Math.abs(added - s.townCost) > 1 || Math.abs(s.workerCost(60_000) - 1_275) > 0.01) fail('the added payroll tax is worked out wrongly')
const seniors = JSON.parse(read('public/data/assessment-roll-2026.json')).final.exemptions.groups.find((g) => g.name === 'Seniors')
if (seniors.parcels !== s.SENIOR_EXEMPTIONS) fail(`the assessment roll has ${seniors.parcels} senior exemptions`)

const out = join(root, 'out/social-security/index.html')
if (!existsSync(out)) fail('out/social-security/index.html was not built')
else {
  const html = readFileSync(out, 'utf8'), t = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&'))
  const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
  for (const x of ['the report shows what happens if the law stays as it is', `${usd(L.income / L.with * 0.22)} a year`, `$${Math.round(L.income * 0.22 / 1e6)} million a year`, `${L.with.toLocaleString('en-US')} households`, usd(s.TOWN.bill), usd(Math.round(added / 1000) * 1000), 'Congress can prevent it', 'They are survey estimates', 'ssa.gov turns away automated readers']) if (!t.includes(squash(x))) fail(`the page does not say "${x}"`)
  for (const x of Object.values(s.SOURCES)) if (!html.includes(x.url.replace(/&/g, '&amp;'))) fail(`the page does not link ${x.short}`)
}
if (!process.exitCode) console.log('Social Security verified: the report’s findings and quotations, Riverhead’s Census rows, and the Town’s payroll tax from the budget.')
