// /three-year-outlook/ (lib/three-year-outlook.ts).
// - the 2027 base is rebuilt from the adopted budget's General Fund lines, and every line lands in one group;
// - the model is recomputed here on its own, for the starting figures and for changed ones;
// - the police raises, the State's pension rates, the actuary's rates and the audited results match the
//   records they come from, and the budget has no line that moves General Fund money to capital projects;
// - the built page says it is unofficial, gives each year's gap, and links its sources.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as m from '../lib/three-year-outlook.ts'
import { STATE } from '../lib/tax-cap-letter.ts'

const root = process.cwd()
const fail = (s) => { console.error(`THREE-YEAR OUTLOOK VERIFY FAILED: ${s}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const fmt = (n) => Math.abs(Math.round(n)).toLocaleString('en-US')
const squash = (s) => s.replace(/\s+/g, ' ')

// ── The base, from the budget's own lines ─────────────────────────────────────
const { lines } = JSON.parse(read('public/data/budget-2027-preliminary-lines.json'))
const gf = lines.filter((l) => l.fund === 'A01').map((l) => { const [, , fn, obj, unit] = l.account.split('-'); return { ...l, fn, obj, unit, amount: l.preliminary ?? 0 } })
const spend = gf.filter((l) => l.kind !== 'revenue'), come = gf.filter((l) => l.kind === 'revenue')
const group = (l) => {
  const uni = l.unit === 'UNI'
  if (l.obj[0] === '1' && !l.fn.startsWith('9')) return uni ? 'uniformedPay' : 'otherPay'
  if (l.fn === '9030') return 'otherPayrollTax'
  if (l.fn === '9035') return 'uniformedPayrollTax'
  if (l.fn === '9010') return 'otherPension'
  if (l.fn === '9015') return 'uniformedPension'
  if (l.fn === '9060' || l.fn === '9065') return 'health'
  if (l.fn === '9901' && /Fund Deb/.test(l.name)) return 'debt'
  if (/^9/.test(l.fn) && !['9040', '9050', '9901'].includes(l.fn) && l.amount) fail(`no group for ${l.account} ${l.name}`)
  return 'other'
}
const base = {}
for (const l of spend) base[group(l)] = (base[group(l)] ?? 0) + l.amount
for (const [k, v] of Object.entries(m.BASE)) if (Math.round(base[k]) !== v) fail(`the budget's lines give ${fmt(base[k])} for ${k}, and the page starts from ${fmt(v)}`)
if (Object.keys(base).length !== Object.keys(m.BASE).length) fail('a group of spending is missing from the base')
const levy = come.filter((l) => l.account.startsWith('A01-1001-')).reduce((n, l) => n + l.amount, 0), savings = come.filter((l) => l.account.startsWith('A01-9999-')).reduce((n, l) => n + l.amount, 0)
const all = come.reduce((n, l) => n + l.amount, 0)
if (levy !== m.BASE_REVENUE.levy || savings !== m.BASE_REVENUE.savings || all - levy - savings !== m.BASE_REVENUE.other) fail('the budget’s revenue lines do not give the page’s starting revenue')
if (m.BASE_SPENDING !== all) fail('the 2027 budget does not balance in the base')
if (spend.some((l) => /^99/.test(l.fn) && l.amount && !/DA1|Fund Deb/.test(l.name))) fail('the 2027 budget now moves General Fund money somewhere else, so the page can’t say it has no line for capital projects')
const interest = come.find((l) => l.account.startsWith('A01-2401-'))
if (interest.adopted !== 50_000 || interest.preliminary !== 1_000_000) fail('the interest the two budgets count on has changed')
const note = lines.filter((l) => /-9730-/.test(l.account)), of = (o) => note.filter((l) => l.account.split('-')[3] === o).reduce((n, l) => n + (l.preliminary ?? 0), 0)
if (of('600') !== m.TOWN_HALL_NOTE.principal || of('700') !== m.TOWN_HALL_NOTE.interest) fail('the note’s 2027 cost is not the budget’s')

// ── The model, recomputed ─────────────────────────────────────────────────────
const run = (a) => {
  const g = { ...m.BASE }; let tax = m.BASE_REVENUE.levy, rest = m.BASE_REVENUE.other
  return [2028, 2029, 2030].map((y, i) => {
    const police = 1.0375, staff = [1.0399, 1.035, 1.035][i]
    for (const k of ['uniformedPay', 'uniformedPayrollTax', 'uniformedPension']) g[k] *= police
    for (const k of ['otherPay', 'otherPayrollTax', 'otherPension']) g[k] *= staff
    if (i === 0) { g.uniformedPension *= 37.4 / 36.5; g.otherPension *= 17.3 / 17.6 }
    g.health *= 1 + a.health / 100; g.other *= 1 + a.other / 100; tax *= 1 + a.levy / 100; rest *= 1 + a.revenue / 100
    return Object.values(g).reduce((n, v) => n + v, 0) - tax - rest - a.savings
  })
}
for (const a of [m.DEFAULTS, { ...m.DEFAULTS, levy: 4.5 }, { ...m.DEFAULTS, health: 4, savings: 0 }, { levy: 0, health: 12, other: 6, revenue: -2, savings: 3_000_000 }]) {
  const mine = run(a), page = m.project(a)
  page.forEach((p, i) => {
    if (Math.abs(p.gap - mine[i]) > 1) fail(`${p.year}: the model gives ${fmt(p.gap)} and the check ${fmt(mine[i])}`)
    if (Math.abs(p.pay + p.payrollTax + p.pensions + p.health + p.other + p.debt - p.spending) > 1 || Math.abs(p.levy + p.otherRevenue + p.savings - p.revenue) > 1) fail(`${p.year}: the lines do not add up`)
  })
  if (Math.abs(run({ ...a, levy: m.levyToBalance(a) })[2]) > 1) fail('the levy growth that is said to balance 2030 does not')
}

// ── Where the rates come from ─────────────────────────────────────────────────
const p28 = STATE.pensions2027_28
if (p28.pfrs.from !== m.PENSION.uniformed.from || p28.pfrs.to !== m.PENSION.uniformed.to || p28.ers.from !== m.PENSION.other.from || p28.ers.to !== m.PENSION.other.to || p28.url !== m.SOURCES.pensions.url) fail('the pension rates are not the State’s')
if (!/2%/.test(STATE.consecutiveYears ?? JSON.stringify(STATE)) || m.DEFAULTS.levy !== 2) fail('the starting levy growth is not the State’s basic limit')
const audit25 = JSON.parse(read('../etl/data/audits/2025-audited-financial-statements.json')).pages
const actuary = squash(audit25['168'])
for (const s of [`${m.DEFAULTS.health.toFixed(1)}% health care trend rate`, `utilized a ${m.DEFAULTS.other.toFixed(1)}% inflation rate`]) if (!actuary.includes(s)) fail(`the 2025 audit does not say "${s}"`)
const index = JSON.parse(read('public/data/financial-reports/index.json')).documents
const audit24 = JSON.parse(read('public/data/financial-reports', index.find((d) => d.url === m.SOURCES.audit2024.url).json)).pages
const page = { 2024: squash(audit24.find((p) => p.page === 88).text), 2025: squash(audit25['178'] ?? '') }
for (const r of m.RESULTS) for (const [n, want] of [[r.budgeted, `(${fmt(r.budgeted)})`], [r.actual, fmt(r.actual)]]) if (!page[r.year].includes(want)) fail(`${r.year}: ${n} is not on page ${r.page} of the audit`)
const predict = read('../etl/predict_2027.py')
for (const s of ['2028: {"pctStep": 0.030, "flatAdj": 500}', '2029: {"pctStep": 0.035, "flatAdj": 0}', 'NONLEVY_REVENUE_GROWTH = 0.02']) if (!predict.includes(s)) fail(`etl/predict_2027.py no longer has ${s}`)
const contracts = read('lib/labor-contracts-2027.ts')
if (!contracts.includes('runs from 2027 to 2030 and raises every step 3.75% a year') || !contracts.includes('3.75% a year from 2027 to 2030')) fail('the police raises are no longer 3.75% a year to 2030')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/three-year-outlook/index.html')
if (!existsSync(out)) fail('out/three-year-outlook/index.html was not built')
else {
  const html = readFileSync(out, 'utf8'), t = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
  const mil = (n) => `$${(Math.abs(n) / 1e6).toFixed(1)} million`
  const g = run(m.DEFAULTS)
  for (const s of [`${mil(g[0])} in 2028, ${mil(g[1])} in 2029 and ${mil(g[2])} in 2030`, 'our own projection, not the Town’s', 'only the Town Board can adopt a financial plan', 'not a forecast of a deficit', ...m.RESULTS.map((r) => `$${fmt(m.betterBy(r))}`), ...m.BASIS.map((b) => b.assumed)]) if (!t.includes(s)) fail(`the page does not say "${s}"`)
  for (const s of Object.values(m.SOURCES)) if (!html.includes(s.url.replace(/&/g, '&amp;'))) fail(`the page does not link ${s.title}`)
}
if (!process.exitCode) console.log('Three-year outlook verified: the 2027 base rebuilt from the budget, the model recomputed four ways, and each sourced rate checked.')
