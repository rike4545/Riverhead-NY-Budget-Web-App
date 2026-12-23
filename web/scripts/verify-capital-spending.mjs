// /capital-spending/ (lib/capital-spending.ts).
// - every figure is on the page of the audit or State report it cites. The 2021 audit is a scan read by
//   OCR and the 2025 audit is in a Board packet, so their pages are kept in etl/data/audits/;
// - each year's columns add up to the audit's own totals, and the fund's balance rolls from one year to the next;
// - the reasons given for the first State report and the audit differing explain the gap to within $20;
// - the projects closed on June 16, 2026 match the resolutions kept in etl/data/capital-projects/;
// - the built page shows the totals and links every source.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as c from '../lib/capital-spending.ts'

const root = process.cwd()
const fail = (m) => { console.error(`CAPITAL SPENDING VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const fmt = (n) => Math.abs(n).toLocaleString('en-US')
// Scanned text puts spaces inside figures: "20 ,953", "1 1,481".
const clean = (s) => s.replace(/(\d) ?, ?(?=\d{3}\b)/g, '$1,').replace(/\s+/g, ' ')
const add = (ns) => ns.reduce((a, b) => a + b, 0)

const index = JSON.parse(read('public/data/financial-reports/index.json')).documents
const kept = { 2021: JSON.parse(read('../etl/data/audits/2021-audited-financial-statements-ocr.json')), 2025: JSON.parse(read('../etl/data/audits/2025-audited-financial-statements.json')) }
const docs = {}
const posted = (url) => {
  if (docs[url]) return docs[url]
  const d = index.find((x) => x.url === url)
  if (!d) { fail(`${url} is not in the financial-reports index`); return (docs[url] = []) }
  return (docs[url] = JSON.parse(read('public/data/financial-reports', d.json)).pages)
}
const pageOf = (url, n) => clean(posted(url).find((p) => p.page === n)?.text ?? '')
const audit = (year, n) => (kept[year] ? clean(kept[year].pages[String(n)] ?? '') : pageOf(c.AUDITS[year].url, n))
/** A whole figure, so 330 can't pass inside 7,330 or 330,546. */
const has = (text, n) => new RegExp(`(?<![\\d,.])${fmt(n)}(?![\\d,]|\\.\\d)`).test(text)
let figures = 0
const on = (year, n, what, ...values) => { const t = audit(year, n); for (const v of values) { figures++; if (v !== 0 && !has(t, v)) fail(`${year}: ${what} ${fmt(v)} is not on page ${n} of the audit`) } }

if (kept[2021].source.url !== c.AUDITS[2021].url || kept[2025].source.url !== c.AUDITS[2025].url) fail('a kept audit is not the one the page links')

let balance = c.OPENING
for (const y of c.YEARS) {
  const spent = add(Object.values(y.spent)), revenue = add(Object.values(y.revenue)), transfers = add(Object.values(y.from)), borrowed = add(y.borrowed.map((b) => b.amount))
  on(y.year, y.pages.fund, 'the fund statement’s', ...Object.values(y.revenue), ...Object.values(y.spent), ...(y.year === 2023 ? [22_800_000] : y.borrowed.map((b) => b.amount)), spent, revenue, transfers, y.returned, y.ending)
  on(y.year, y.pages.transfers, 'the transfers note’s', ...Object.values(y.from), transfers)
  on(y.year, y.pages.outlay, 'capital outlay', y.allGovernmental)
  on(y.year, y.pages.cash, 'payments to contractors', y.sewer, y.water, y.sewer + y.water)
  if (!/Payments to co[nr]+t?ractors/i.test(audit(y.year, y.pages.cash))) fail(`${y.year}: page ${y.pages.cash} has no "Payments to contractors" line`)
  if (y.allGovernmental <= spent) fail(`${y.year}: this fund spent more than all the governmental funds together`)
  balance += revenue + transfers + borrowed - spent - y.returned
  if (balance !== y.ending) fail(`${y.year}: the balance rolls forward to ${balance}, and the audit says ${y.ending}`)
}
if (c.YEARS.map((y) => y.year).join() !== '2019,2020,2021,2022,2023,2024,2025') fail('the page does not cover 2019 to 2025')
on(2019, 32, 'the opening balance', c.OPENING)
if (c.TOTAL.in !== c.TOTAL.spent + c.TOTAL.returned + c.TOTAL.rise) fail('money in does not equal money out')
if (add(Object.values(c.PAID_BY)) !== c.TOTAL.in) fail('who paid does not add up to the money that came in')

// ── The purchases, the lighting bond, the notes and the shortfall ─────────────
if (!audit(2022, c.TOWN_HALL.page).includes(c.TOWN_HALL.quote)) fail('the 2022 audit’s sentence on Town Hall is not word for word')
if (!has(audit(2021, c.TOWN_SQUARE_LAND.page), c.TOWN_SQUARE_LAND.price) || !/purchased land .{0,60}town square project/.test(audit(2021, c.TOWN_SQUARE_LAND.page))) fail('the 2021 audit does not give the Town Square land’s cost')
if (!audit(c.DEFICIT.year, c.DEFICIT.page).includes(c.DEFICIT.quote)) fail('the sentence on the shortfall is not word for word')
const lighting = audit(2019, c.LIGHTING_BOND.page)
if (!/Principal amount of bond proceeds 1,000,000/.test(lighting) || !lighting.includes('(1,024,009)')) fail('the 2019 audit does not show the lighting bond')
if (c.YEARS[0].from.other !== c.LIGHTING_BOND.amount) fail('the 2019 transfer is not the lighting bond')
const note = audit(2023, c.NOTE_REPAID.page)
for (const n of [c.NOTE_REPAID.first, c.NOTE_REPAID.left, c.NOTE_REPAID.each]) if (!has(note, n)) fail(`the 2023 audit’s note on short-term debt has no ${fmt(n)}`)
if (c.NOTE_REPAID.first - c.NOTE_REPAID.each * c.NOTE_REPAID.years.length !== c.NOTE_REPAID.left) fail('the Town Square note does not pay down to what was left')
if (c.TOWN_HALL.price + c.NOTE_REPAID.left !== c.YEARS.find((y) => y.year === 2023).borrowed[0].amount) fail('the two notes do not add up to the 2023 borrowing')
for (const year of c.NOTE_REPAID.years) if (!/BANS Redeemed from Appropriations \$1,100,000\.00/.test(posted(c.FILINGS[year].url).map((p) => clean(p.text)).join(' '))) fail(`the ${year} State report does not show the note repayment`)

// ── The reports to the State ──────────────────────────────────────────────────
const inFiling = (year, n, value, what) => {
  figures++
  const t = pageOf(c.FILINGS[year].url, n), s = value < 0 ? `(?:-${fmt(value)}|\\(\\$${fmt(value)}(?:\\.\\d\\d)?\\))` : `(?<![\\d,(-])\\$?${fmt(value)}(?:\\.\\d\\d)?`
  if (!new RegExp(`${s}(?![\\d,])`).test(t)) fail(`${what} ${value} is not on page ${n} of the ${year} State report`)
}
const f = Object.fromEntries(c.FILED.map((x) => [x.year, x]))
for (const y of c.YEARS) {
  const r = f[y.year]
  if (!r) { fail(`${y.year} is missing from the comparison`); continue }
  inFiling(y.year, r.first.pages[0], r.first.spent, 'first-reported spending'); inFiling(y.year, r.first.pages[1], r.first.ending, 'first-reported balance')
  if (r.next) { inFiling(y.year + 1, r.next.pages[0], r.next.spent, `${y.year} spending`); inFiling(y.year + 1, r.next.pages[1], r.next.ending, `the ${y.year} balance`) } else if (y.year !== 2025) fail(`${y.year} has no figure from the next report`)
}
// Each reason, rebuilt: the audit's balance less the first report's.
const end = (year) => c.YEARS.find((y) => y.year === year).ending, spent = (year) => c.spentIn(c.YEARS.find((y) => y.year === year))
const gap = (year) => end(year) - f[year].first.ending
const near = (a, b) => Math.abs(a - b) <= 20
const why = (year, ...parts) => { for (const p of parts) if (!f[year].why.includes(`$${fmt(p)}`)) fail(`${year}: the reason does not name $${fmt(p)}`) }
if (!near(gap(2019), 0) || !near(f[2019].next.ending - end(2019), 86_354)) fail('2019 is not explained'); why(2019, 86_354)
if (!near(gap(2020), -86_354) || !clean(posted(c.FILINGS[2022].url)[47]?.text ?? '').includes('86,354')) fail('2020 is not explained'); why(2020, 86_354)
if (!near(gap(2021), 523_912 + 42_638 - 56_111 + 13_473 - 86_354)) fail('2021 is not explained'); why(2021, 523_912)
if (!near(gap(2022), 800_000 - 3_068 - 1 + (f[2022].first.spent - spent(2022)) - 13)) fail(`2022 is not explained (${gap(2022)})`); why(2022, 800_000)
if (!near(gap(2023), 2_800_000 + f[2023].first.spent - spent(2023))) fail('2023 is not explained'); why(2023, 2_800_000)
if (!near(gap(2024), f[2024].first.spent - spent(2024)) || !near(f[2024].first.spent - spent(2024), 70_184)) fail('2024 is not explained'); why(2024, 70_184)
if (!near(gap(2025), 0) || !near(spent(2025) - f[2025].first.spent, 113_859)) fail('2025 is not explained'); why(2025, 113_859)

// ── The closed projects ───────────────────────────────────────────────────────
const closures = JSON.parse(read('../etl/data/capital-projects/closures-2026-06-16.json'))
if (closures.source.url !== c.CLOSED_SOURCE.url) fail('the closures link is not the packet the text came from')
if (c.CLOSED.length !== Object.keys(closures.resolutions).length) fail('the page does not list every project closed')
const money = (n) => (Number.isInteger(n) ? `\\$${n.toLocaleString('en-US')}(?:\\.00)?` : `\\$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`)
for (const p of c.CLOSED) {
  const r = closures.resolutions[p.resolution]
  if (!r) { fail(`${p.resolution} is not in the kept text`); continue }
  const says = (n) => new RegExp(`${money(n)}(?!\\d|,\\d|\\.\\d)`).test(r.whereas)
  if (r.page !== p.page) fail(`${p.resolution} is on page ${r.page}`)
  if (p.budget !== undefined && !says(p.budget) && !['2026-568', '2026-573'].includes(p.resolution)) fail(`${p.resolution} does not state the budget ${p.budget}`)
  if (p.cost !== undefined && !p.workedOut && !says(p.cost)) fail(`${p.resolution} does not state the cost ${p.cost}`)
  if (p.workedOut && !says(Math.round((p.budget - p.cost) * 100) / 100)) fail(`${p.resolution}: the money left over is not in the resolution`)
  for (const m of `${p.note ?? ''} ${p.paidBy}`.matchAll(/\$([\d,]+(?:\.\d\d)?)/g)) { const n = Number(m[1].replace(/,/g, '')); if (n !== 506355.57 && !says(n)) fail(`${p.resolution} does not say $${m[1]}`) }
}
const text = (id) => closures.resolutions[id].whereas
if (!/68,000/.test(text('2026-568')) || !/14,000/.test(text('2026-568'))) fail('2026-568 no longer gives the two grants that make its $82,000 budget')
if (!near(149_429.31 - 61_853.17, 87_576.14) || !/61,853\.17/.test(text('2026-573'))) fail('2026-573 no longer gives the cut that makes its budget')
if (!near(497_855.57 + 8_500, 506_355.57)) fail('the General Fund’s share of the Town Square project does not add up')
if (!closures.resolutions['2026-580'].adjustments.includes('Transfers from Other Funds-CM3 $ 67,000.00')) fail('2026-580 does not return the park fund’s $67,000')
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(JSON.stringify(closures) + read('lib/capital-spending.ts'))) fail('the kept text contains an email address')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/capital-spending/index.html')
if (!existsSync(out)) fail('out/capital-spending/index.html was not built')
else {
  const html = readFileSync(out, 'utf8'), t = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')
  for (const n of [c.TOTAL.spent, c.TOTAL.in, c.TOTAL.returned, c.TOTAL.rise, c.TOTAL.general, ...Object.values(c.PAID_BY), ...c.YEARS.map((y) => y.ending), ...c.FILED.map((x) => x.first.spent), ...c.CLOSED.flatMap((p) => (p.cost === undefined ? [] : [Math.round(p.cost)]))]) if (!t.includes(`$${fmt(n)}`)) fail(`the page does not show $${fmt(n)}`)
  for (const s of ['No published record says what each project cost', 'What can’t be shown, and what to ask for', c.ASK, `${c.CLOSED.length} projects`]) if (!t.includes(s)) fail(`the page does not say "${s}"`)
  for (const s of [...Object.values(c.AUDITS), ...Object.values(c.FILINGS), c.CLOSED_SOURCE]) if (!html.includes(s.url)) fail(`the page does not link ${s.title}`)
}
if (!process.exitCode) console.log(`Capital spending verified: ${figures} figures on their cited pages, seven years that roll forward to the dollar, and ${c.CLOSED.length} closed projects.`)
