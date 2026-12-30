// What the Town spent each year, for /spending-by-year/: every spending line in the Town's Budget Supplements, added up
// three ways, by service, by fund and by kind of cost.
//
// The page's layout follows the State's own budget explorer, "State Operating Funds Spending by Function" on
// openbudget.ny.gov, which is built from datamade/ny-budget (MIT licence; see .claude/references/provenance.md): one chart
// of every year, a year to pick, and rows that open into their parts. None of its code is used.
//
// WHERE THE NUMBERS COME FROM. Each year's Supplement prints what every line came to two years before, so the actual figures
// run from 2018, and the year's adopted budget (public/data/budget-supplement/line-history.json, built by
// etl/parse_supplement_history.py). The two newest years have no actual figures yet, so they are the adopted budgets.
//
// WHAT IS LEFT OUT, so that a dollar is counted once, and only if it was spent:
//   - transfers from one Town fund to another (functions 9901 and 9950), and money budgeted into savings (9990);
//   - the 2018 and 2019 bond refundings (9914), which swapped old bonds for cheaper ones;
//   - depreciation and the other entries that move no money (isNonCash in lib/fund-patterns.ts);
//   - a federal grant that only passed through the Water District's books on its way to the Suffolk County Water Authority
//     (ONE_OFF_EXPLAINED in lib/account-changes.ts).
// scripts/verify-spending-by-year.mjs adds the lines up again and compares them with each year's Summary page and the audit.
import history from '../public/data/budget-supplement/line-history.json'
import { ONE_OFF_EXPLAINED } from './account-changes'
import { FUND_NAMES, departmentName } from './account-names'
import { allOperatingFunds2026 } from './all-funds'
import { lineStageLabel } from './budget-stages'
import { isNonCash } from './fund-patterns'
import { PROGRAM_NAMES, PROGRAM_ORDER, type ProgramKey } from './program-budget'

type Line = { account: string; fund: string; name: string; actual: Record<string, number>; adopted: Record<string, number>; proposed?: number | null }
const LINES = history.accounts as unknown as Line[]

export type SpendingYear = { year: number; kind: 'spent' | 'budget' }
const lastSpent = Math.max(...(history.actualYears as number[]))
/** The years on the page: what was spent, then the adopted budgets that have no result yet. */
export const YEARS: SpendingYear[] = [
  ...(history.actualYears as number[]).map((year) => ({ year, kind: 'spent' as const })),
  ...[...(history.adoptedYears as number[]), ...(lineStageLabel(history.budgetYear) === 'Adopted' ? [history.budgetYear] : [])]
    .filter((year) => year > lastSpent).map((year) => ({ year, kind: 'budget' as const })),
]
export const LAST_SPENT = lastSpent

export type SpendingRow = {
  id: string
  name: string
  /** What it is, in a sentence. */
  about?: string
  /** A page with more on it. */
  href?: string
  /** One figure for each of YEARS, in whole dollars. */
  values: number[]
  /** What it is made of, largest first in the last year spent. */
  parts?: SpendingRow[]
}
export type SpendingView = { id: 'service' | 'fund' | 'kind'; label: string; rows: SpendingRow[] }

const part = (account: string, i: number) => account.split('-')[i] ?? ''
const LEFT_OUT = ['9901', '9914', '9950', '9990']
/** Whether a line is counted at all. */
export const isCounted = (l: Line) => !LEFT_OUT.includes(part(l.account, 2)) && !isNonCash(l)
/** A line's figure in a year, without what only passed through. */
function figure(l: Line, { year, kind }: SpendingYear): number {
  if (kind === 'spent') { const passed = ONE_OFF_EXPLAINED[l.account]; return (l.actual[year] ?? 0) - (passed?.year === year ? passed.amount : 0) }
  return year === history.budgetYear ? (l.proposed ?? 0) : (l.adopted[year] ?? 0)
}
const COUNTED = LINES.filter(isCounted).map((l) => ({ ...l, fn: part(l.account, 2), object: part(l.account, 3), values: YEARS.map((y) => figure(l, y)) }))
type Counted = (typeof COUNTED)[number]

const sum = (lines: Counted[]) => YEARS.map((_, i) => Math.round(lines.reduce((s, l) => s + l.values[i], 0)))
const newest = YEARS.findIndex((y) => y.year === lastSpent)
const byKey = (lines: Counted[], key: (l: Counted) => string) => {
  const groups = new Map<string, Counted[]>()
  for (const l of lines) { const k = key(l); if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(l) }
  return Array.from(groups)
}
const largest = (rows: SpendingRow[]) => rows.filter((r) => r.values.some((v) => v !== 0)).sort((a, b) => b.values[newest] - a.values[newest])

/** The departments and shared costs in a set of lines, named with their fund where the name doesn't say it. */
function departments(lines: Counted[], within: 'fund' | 'any'): SpendingRow[] {
  const rows = byKey(lines, (l) => `${l.fund}-${l.fn}`).map(([id, group]) => {
    const [fund, fn] = id.split('-')
    const name = departmentName(fund, fn) ?? `${group[0].name} (the Town’s abbreviation)`
    return { id, name, fund, href: FUND_NAMES[fund] ? `/funds/${fund}/` : undefined, values: sum(group) }
  })
  const shared = (name: string) => rows.filter((r) => r.name === name).length > 1
  return largest(rows.map(({ fund, ...r }) => (within === 'any' && shared(r.name) ? { ...r, name: `${r.name}, ${FUND_NAMES[fund] ?? fund}` } : r)))
}

// The service each fund exists for. Insurance and the like, booked under general government inside a fund that does one
// thing, goes with that service, as on /programs/ (lib/program-budget.ts).
const ONE_SERVICE: Record<string, ProgramKey> = (() => {
  const out: Record<string, ProgramKey> = {}
  for (const [fund, lines] of byKey(COUNTED.filter((l) => !['A01', 'MS1', 'MS2'].includes(l.fund)), (l) => l.fund)) {
    const services = byKey(lines.filter((l) => /^[3-8]/.test(l.fn)), (l) => l.fn[0]).map(([key, group]) => ({ key, total: sum(group).reduce((s, v) => s + v, 0) }))
    const best = services.sort((a, b) => b.total - a.total)[0]
    if (best) out[fund] = best.key as ProgramKey
  }
  return out
})()
const serviceOf = (l: Counted): ProgramKey | 'benefits' | 'debt' =>
  l.fn.startsWith('90') ? 'benefits' : l.fn.startsWith('97') ? 'debt' : l.fn[0] === '1' ? (ONE_SERVICE[l.fund] ?? '1') : (l.fn[0] as ProgramKey)

const ABOUT: Record<ProgramKey | 'benefits' | 'debt', { about: string; href: string }> = {
  '1': { about: 'Running the Town itself: the offices, the records, the lawyers, the buildings and the insurance.', href: '/programs/' },
  '3': { about: 'Police, code enforcement, the fire marshal, building inspectors and dog control.', href: '/police-crime/' },
  '4': { about: 'The ambulance district and the registrar of births and deaths.', href: '/rvac-funding/' },
  '5': { about: 'Roads, snow, streetlights and public parking.', href: '/road-spending/' },
  '6': { about: 'Meals and help at home for older residents, veterans’ services and economic development.', href: '/programs/' },
  '7': { about: 'Recreation, parks, beaches, youth and senior programs, and the marina.', href: '/programs/' },
  '8': { about: 'Water, sewers, trash collection, planning and zoning.', href: '/programs/' },
  benefits: { about: 'Pensions, health insurance, Social Security and workers’ compensation for the people who do all of the above.', href: '/outliers/#by-category' },
  debt: { about: 'Principal and interest on money the Town borrowed in earlier years.', href: '/capital-debt/' },
}
const SERVICE_NAMES: Record<string, string> = { ...PROGRAM_NAMES, benefits: 'Employee benefits', debt: 'Debt payments' }

const KINDS: { id: string; name: string; about: string; href?: string; test: (l: Counted) => boolean }[] = [
  { id: 'pay', name: 'Pay', about: 'Salaries, wages, overtime and the other payments in employees’ paychecks.', href: '/payroll/', test: (l) => l.object[0] === '1' },
  { id: 'benefits', name: 'Employee benefits', about: 'Pensions, health insurance, Social Security and workers’ compensation.', test: (l) => l.object[0] === '8' },
  { id: 'running', name: 'Supplies, services and other running costs', about: 'What the Town buys from others: electricity, fuel, repairs, supplies, trash hauling, lawyers, engineers and insurance.', href: '/contracts/', test: (l) => l.object[0] === '4' },
  { id: 'equipment', name: 'Equipment and vehicles', about: 'Police cars, trucks, computers, water meters and other things that last. Big projects are paid for from the Capital Projects Fund, which isn’t counted here.', href: '/capital-spending/', test: (l) => l.object[0] === '2' },
  { id: 'debt', name: 'Debt payments', about: 'Principal and interest on money the Town borrowed in earlier years.', href: '/capital-debt/', test: (l) => l.object[0] === '6' || l.object[0] === '7' },
]

const fundAbout = (code: string) => allOperatingFunds2026.find((f) => f.code === code)?.description

export const VIEWS: SpendingView[] = [
  {
    id: 'service', label: 'By service',
    rows: largest([...PROGRAM_ORDER, 'benefits' as const, 'debt' as const].map((key) => {
      const lines = COUNTED.filter((l) => serviceOf(l) === key)
      return { id: key, name: SERVICE_NAMES[key], ...ABOUT[key], values: sum(lines), parts: departments(lines, 'any') }
    })),
  },
  {
    id: 'fund', label: 'By fund',
    rows: largest(byKey(COUNTED, (l) => l.fund).map(([fund, lines]) => ({
      id: fund, name: FUND_NAMES[fund] ?? fund, about: fundAbout(fund), href: FUND_NAMES[fund] ? `/funds/${fund}/` : undefined, values: sum(lines), parts: departments(lines, 'fund'),
    }))),
  },
  {
    id: 'kind', label: 'By kind of cost',
    rows: largest(KINDS.map(({ test, ...k }) => ({ ...k, values: sum(COUNTED.filter(test)), parts: departments(COUNTED.filter(test), 'any') }))),
  },
]

export const TOTALS = sum(COUNTED)
/** What was left out of a year, for the page to say. */
export const leftOut = (year: number) => {
  const y = YEARS.find((x) => x.year === year)!
  const of = (test: (l: Line) => boolean) => Math.round(LINES.filter(test).reduce((s, l) => s + (y.kind === 'spent' ? (l.actual[year] ?? 0) : figure(l, y)), 0))
  return {
    transfers: of((l) => ['9901', '9950'].includes(part(l.account, 2))),
    refunding: of((l) => part(l.account, 2) === '9914'),
    nonCash: of(isNonCash),
    savings: of((l) => part(l.account, 2) === '9990'),
    passedThrough: Object.values(ONE_OFF_EXPLAINED).filter((o) => o.year === year).reduce((s, o) => s + o.amount, 0),
  }
}

/** How often a year's spending came in under its adopted budget, counting the same lines in both. */
export const budgetRecord = (() => {
  const years = YEARS.filter((y) => y.kind === 'spent' && (history.adoptedYears as number[]).includes(y.year)).map((y) => y.year)
  const budget = (year: number) => LINES.filter(isCounted).reduce((s, l) => s + (l.adopted[year] ?? 0), 0)
  return { from: years[0], of: years.length, under: years.filter((year) => TOTALS[YEARS.findIndex((y) => y.year === year)] < budget(year)).length }
})()

/** Everything the General Fund's lines came to in a year, transfers included, which is how the audit adds them up. */
export const generalFundLines = (year: number) =>
  Math.round(LINES.filter((l) => ['A01', 'A04', 'A06'].includes(l.fund)).reduce((s, l) => s + (l.actual[year] ?? 0), 0))
