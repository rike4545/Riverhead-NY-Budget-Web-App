// A three-year outlook for the General Fund, 2028 to 2030, for
// /three-year-outlook/. It is this site's own projection. The Town publishes none,
// and only the Town Board can adopt a real plan.
//
// It starts from the adopted 2027 budget and asks what the same services would
// cost with the raises already signed, the pension rates already set, and stated
// assumptions for everything else. It is a budget-to-budget comparison: the
// Town's results have come in better than its budgets (RESULTS), so a gap here is
// a question for the next budget, not a forecast of a deficit.
//
// scripts/verify-three-year-outlook.mjs rebuilds BASE from the budget's own lines,
// recomputes the model, and looks up each sourced rate.
//
// No imports, so the verify script can load this file directly.

/** The day the sources were read. */
export const CHECKED = '2026-12-23'

export type Source = { title: string; url: string }
export const SOURCES = {
  budget: { title: 'The 2027 Preliminary Budget, adopted unchanged on November 17, 2026', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/4065/2027-Preliminary-Budget-PDF' },
  pensions: { title: 'State Comptroller, September 8, 2026: pension rates for 2027–28', url: 'https://www.osc.ny.gov/press/releases/2026/09/nyslrs-announces-employer-contribution-rates-sfy-2027-28' },
  cap: { title: 'State Comptroller, July 15, 2026: the 2 percent limit for 2027', url: 'https://www.osc.ny.gov/press/releases/2026/07/dinapoli-tax-cap-remains-2-percent-2027' },
  audit2025: { title: '2025 audit (September 1, 2026 packet, pages 168 and 178)', url: 'https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=12303,plainText=false)' },
  audit2024: { title: '2024 audit, page 88', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/2858/2024-Audited-Basic-Financial-Statements-PDF' },
} satisfies Record<string, Source>

/** The adopted 2027 General Fund budget, grouped. "Uniformed" is the budget's own mark (UNI) on police lines. */
export const BASE = {
  uniformedPay: 18_759_137,
  otherPay: 17_345_340,
  uniformedPayrollTax: 1_390_419,
  otherPayrollTax: 1_241_995,
  uniformedPension: 6_994_740,
  otherPension: 2_408_846,
  health: 11_149_291,
  /** Services, supplies, equipment, insurance, workers' compensation and the transfer to the Highway Fund. */
  other: 10_594_183,
  debt: 2_048_119,
} as const
export const BASE_REVENUE = { levy: 53_784_658, savings: 880_000, other: 17_267_412 } as const
export const BASE_YEAR = 2027
export const YEARS = [2028, 2029, 2030] as const

/** Raises by year. Police: signed through 2030. Other staff: the CSEA contract's 3% plus $500 on average pay, then 3.5%, then no contract yet. */
export const RAISES = {
  uniformed: { 2028: 3.75, 2029: 3.75, 2030: 3.75 },
  other: { 2028: 3.99, 2029: 3.5, 2030: 3.5 },
} as const
/** What the Town pays the State pension system per $100 of pay. The 2028 rates are set; later ones are not, so they are held. */
export const PENSION = { uniformed: { from: 36.5, to: 37.4 }, other: { from: 17.6, to: 17.3 } } as const
/** The 2027 budget's cost of the Town Hall note, and this site's estimate of bonds in its place. */
export const TOWN_HALL_NOTE = { principal: 800_000, interest: 757_270, bondsLow: 1_300_000, bondsHigh: 1_600_000, deadline: 'February 2028' } as const

export type Assumptions = {
  /** Yearly growth of the General Fund's property tax levy, in percent. */
  levy: number
  /** Yearly growth of health insurance, in percent. */
  health: number
  /** Yearly growth of everything else the fund buys, in percent. */
  other: number
  /** Yearly growth of revenue other than property taxes, in percent. */
  revenue: number
  /** Savings used in each budget, in dollars. */
  savings: number
}
export const DEFAULTS: Assumptions = { levy: 2, health: 7, other: 3, revenue: 2, savings: BASE_REVENUE.savings }

export type Projection = {
  year: number
  pay: number
  payrollTax: number
  pensions: number
  health: number
  other: number
  debt: number
  spending: number
  levy: number
  otherRevenue: number
  savings: number
  revenue: number
  /** Spending less revenue. Positive means the budget would not balance. */
  gap: number
}

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
export const BASE_SPENDING = sum(BASE)

export function project(a: Assumptions): Projection[] {
  const now: Record<keyof typeof BASE, number> = { ...BASE }
  let levy: number = BASE_REVENUE.levy, otherRevenue: number = BASE_REVENUE.other
  return YEARS.map((year) => {
    const u = 1 + RAISES.uniformed[year] / 100, o = 1 + RAISES.other[year] / 100
    const first = year === YEARS[0]
    now.uniformedPay *= u
    now.otherPay *= o
    now.uniformedPayrollTax *= u
    now.otherPayrollTax *= o
    now.uniformedPension *= u * (first ? PENSION.uniformed.to / PENSION.uniformed.from : 1)
    now.otherPension *= o * (first ? PENSION.other.to / PENSION.other.from : 1)
    now.health *= 1 + a.health / 100
    now.other *= 1 + a.other / 100
    levy *= 1 + a.levy / 100
    otherRevenue *= 1 + a.revenue / 100
    const spending = sum(now), revenue = levy + otherRevenue + a.savings
    return {
      year,
      pay: now.uniformedPay + now.otherPay, payrollTax: now.uniformedPayrollTax + now.otherPayrollTax, pensions: now.uniformedPension + now.otherPension,
      health: now.health, other: now.other, debt: now.debt, spending,
      levy, otherRevenue, savings: a.savings, revenue, gap: spending - revenue,
    }
  })
}

/** The yearly levy growth that would balance the last year, with everything else as assumed. */
export function levyToBalance(a: Assumptions): number {
  const p = project(a)
  const last = p[p.length - 1]
  return (Math.pow((last.levy + last.gap) / BASE_REVENUE.levy, 1 / p.length) - 1) * 100
}

/** The General Fund's year, as first budgeted and as it turned out (audited). */
export const RESULTS = [
  { year: 2024, budgeted: -2_507_680, actual: 1_791_520, source: 'audit2024', page: 88 },
  { year: 2025, budgeted: -2_283_010, actual: 4_899_127, source: 'audit2025', page: 178 },
] as const
export const betterBy = (r: { budgeted: number; actual: number }) => r.actual - r.budgeted

/** Each assumption, and whether it is settled or this site's own. */
export const BASIS: { item: string; assumed: string; why: string; settled: boolean; source?: keyof typeof SOURCES }[] = [
  { item: 'Police pay', assumed: '3.75% a year', why: 'The contracts the Board approved on November 17, 2026, raise every step by this much through 2030.', settled: true },
  { item: 'Other pay', assumed: '4% in 2028, 3.5% in 2029 and 2030', why: 'The CSEA contract gives 3% plus $500 in 2028 and 3.5% in 2029. Nothing is signed for 2030, so 2029’s raise is repeated.', settled: false },
  { item: 'Pensions', assumed: 'Set for 2028, then level', why: 'The State has set the 2028 rates: $37.40 per $100 of police pay, up from $36.50, and $17.30 for other staff, down from $17.60. Later rates aren’t known.', settled: false, source: 'pensions' },
  { item: 'Health insurance', assumed: '7% a year', why: 'The trend the Town’s actuary uses for retiree health in the 2025 audit. The 2027 budget raised this cost 10%.', settled: false, source: 'audit2025' },
  { item: 'Other costs', assumed: '3% a year', why: 'The same actuary’s inflation rate. It covers services, supplies, equipment and insurance.', settled: false, source: 'audit2025' },
  { item: 'Debt', assumed: 'Level at 2027’s amount', why: 'The Town Hall note must become bonds by February 2028. The bonds would cost about $1.3 million to $1.6 million a year. The 2027 budget already pays $1,557,270 on the note.', settled: false, source: 'budget' },
  { item: 'Property tax levy', assumed: '2% a year', why: 'The State cap’s basic limit. The cap can work out higher once new construction and exclusions are counted: the Supervisor’s letter put 2027’s at 2.79%.', settled: false, source: 'cap' },
  { item: 'Other revenue', assumed: '2% a year', why: 'This site’s assumption, the same as in its 2027 forecast.', settled: false },
  { item: 'Savings', assumed: '$880,000 a year', why: 'The amount the 2027 budget uses.', settled: false, source: 'budget' },
]
