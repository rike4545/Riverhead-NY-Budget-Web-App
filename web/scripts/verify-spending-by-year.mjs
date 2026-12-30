// /spending-by-year/ (lib/spending-by-year.ts, components/SpendingByYear.tsx).
// - each year's total, added up here again from the Budget Supplements' lines, is the page's, sorted any of the three ways;
// - the same lines, with nothing left out, come to each budget's own Summary page, and the General Fund's to the audit;
// - the services match /programs/, which groups the same budgets with its own code;
// - the built page says what the figures say, before and after inflation, and names what it leaves out.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { load } from './load-ts.mjs'

const root = process.cwd()
const fail = (m) => { console.error(`SPENDING BY YEAR VERIFY FAILED: ${m}`); process.exitCode = 1 }
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const S = load('lib/spending-by-year.ts'), { AUDITED_OPERATIONS } = load('lib/audits.ts'), I = load('lib/inflation.ts')
const H = read('public/data/budget-supplement/line-history.json'), summary = read('public/data/history/fund-appropriations.json')
const programs = load('lib/programs.ts')

// Each line's figure in a year: what was spent if that is known, else the budget.
const part = (account, i) => account.split('-')[i]
const of = (l, year) => (H.actualYears.includes(year) ? l.actual[year] : year === H.budgetYear ? l.proposed : l.adopted[year]) ?? 0
const counted = (l) => !['9901', '9914', '9950', '9990', '1994', '1995'].includes(part(l.account, 2)) && !/\bNPL\b/.test(l.name)
const GRANT = { account: 'EW1-8-8320-490-000-00000', year: 2025, amount: 3_575_000 }

if (S.YEARS[0].year !== 2018 || S.YEARS.at(-1).year !== H.budgetYear) fail(`the page runs from ${S.YEARS[0].year} to ${S.YEARS.at(-1).year}`)
for (const [i, { year, kind }] of S.YEARS.entries()) {
  if ((kind === 'spent') !== H.actualYears.includes(year)) fail(`${year} is called ${kind}`)
  const total = H.accounts.filter(counted).reduce((s, l) => s + of(l, year), 0) - (year === GRANT.year ? GRANT.amount : 0)
  if (Math.abs(total - S.TOTALS[i]) > 1) fail(`${year} is ${usd(S.TOTALS[i])}; its lines come to ${usd(total)}`)
  for (const v of S.VIEWS) {
    const rows = v.rows.reduce((s, r) => s + r.values[i], 0)
    if (Math.abs(rows - total) > v.rows.length) fail(`${year}, ${v.label.toLowerCase()}: the rows come to ${usd(rows)}, not ${usd(total)}`)
    for (const r of v.rows) { const p = r.parts.reduce((s, x) => s + x.values[i], 0); if (Math.abs(p - r.values[i]) > r.parts.length) fail(`${year}: the parts of ${r.name} come to ${usd(p)}, not ${usd(r.values[i])}`) }
  }
  // The budgets against their own Summary pages. The 2020 to 2022 books' lines and Summary differ by under $30,000.
  if (summary.townTotals[year]) {
    const lines = H.accounts.reduce((s, l) => s + (year === H.budgetYear ? l.proposed ?? 0 : l.adopted[year] ?? 0), 0), page = summary.townTotals[year].appropriations
    if (Math.abs(lines - page) > (year < 2023 ? 30_000 : 1)) fail(`the ${year} budget's lines come to ${usd(lines)}, and its Summary page says ${usd(page)}`)
  }
}
const names = S.VIEWS.map((v) => v.rows.map((r) => r.id))
if (new Set(names.flat()).size < names.flat().length - 2) fail('two rows share an id') // benefits and debt are both a service and a kind of cost
for (const r of S.VIEWS.flatMap((v) => v.rows)) if (r.href && !existsSync(join(root, 'out', r.href.replace(/#.*/, ''), 'index.html'))) fail(`${r.name} links to ${r.href}, which is not a page`)

for (const year of [2024, 2025]) {
  const audit = AUDITED_OPERATIONS[year], lines = S.generalFundLines(year), says = audit.expenditures + audit.transfersOut
  if (Math.abs(lines / says - 1) > 0.002) fail(`the General Fund's ${year} lines come to ${usd(lines)}, and the audit says ${usd(says)}`)
}

// /programs/ regroups the same budgets with its own code. It counts depreciation, which this page leaves out.
const exported = programs.programSeries ?? programs.series
if (!exported) fail('lib/programs.ts no longer exports its years, so the services were not compared')
else for (const [k, y] of exported.years.entries()) {
  const i = S.YEARS.findIndex((x) => x.year === y.year)
  if (i < 0 || S.YEARS[i].kind !== 'budget') continue
  for (const p of exported.programs) {
    const mine = S.VIEWS[0].rows.find((r) => r.id === p.key).values[i]
    const service = new Set(S.VIEWS[0].rows.find((r) => r.id === p.key).parts.map((x) => part(x.id, 0)))
    const nonCash = H.accounts.filter((l) => ['1994', '1995'].includes(part(l.account, 2)) && service.has(l.fund) && p.key === '8').reduce((s, l) => s + of(l, y.year), 0)
    if (Math.abs(mine + nonCash - p.direct[k]) > 2) fail(`${y.year} ${p.name}: ${usd(mine)} here and ${usd(p.direct[k])} on /programs/, before ${usd(nonCash)} of depreciation`)
  }
}

const html = join(root, 'out/spending-by-year/index.html')
if (!existsSync(html)) fail('out/spending-by-year/index.html was not built')
else {
  const text = readFileSync(html, 'utf8').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')
  const at = (year) => S.TOTALS[S.YEARS.findIndex((y) => y.year === year)], last = S.LAST_SPENT
  const million = (n) => `$${(n / 1e6).toFixed(1)} million`, pct = (a, b) => Math.round((b / a - 1) * 100)
  const out = S.leftOut(last), real = pct(I.adjust(at(2018), 2018), I.adjust(at(last), last)), was = pct(at(2018), at(last))
  for (const want of [
    million(at(last)), million(at(2018)), `${Math.abs(was)}%`, real === 0 ? 'about the same' : `${real > 0 ? 'up' : 'down'} ${Math.abs(real)}%`,
    usd(out.transfers), usd(S.leftOut(2018).refunding), usd(out.nonCash), usd(GRANT.amount), usd(S.generalFundLines(last)),
    `in ${S.budgetRecord.under === S.budgetRecord.of ? 'every one' : S.budgetRecord.under} of the ${S.budgetRecord.of} years`, million(I.adjust(at(2018), 2018)), ...S.VIEWS[0].rows.map((r) => r.name), ...S.VIEWS.map((v) => v.label),
  ]) if (!text.includes(want)) fail(`the page does not say "${want}"`)
}
if (!process.exitCode) console.log(`spending by year: ${S.YEARS.length} years, ${S.VIEWS.map((v) => `${v.rows.length} ${v.label.toLowerCase()}`).join(', ')}; every sorting adds up, and the General Fund is within ${usd(Math.abs(S.generalFundLines(S.LAST_SPENT) - AUDITED_OPERATIONS[S.LAST_SPENT].expenditures - AUDITED_OPERATIONS[S.LAST_SPENT].transfersOut))} of the ${S.LAST_SPENT} audit.`)
