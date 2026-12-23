// What the 2026 Social Security Trustees Report would mean in Riverhead, for
// /social-security/. The report is a federal projection of what happens if the law
// stays as it is. The local figures are the Census Bureau's and the Town's own
// 2027 budget; the arithmetic that joins them is this site's.
//
// The passages and Census rows used are kept in etl/data/social-security/records.txt,
// and scripts/verify-social-security.mjs checks this file against them and against
// the budget's lines.
//
// No imports, so the verify script and the calculator can load this file directly.

/** The day the sources were read. */
export const CHECKED = '2026-12-23'

export const SOURCES = {
  conclusion: { short: '2026 Trustees Report, Conclusion', url: 'https://www.ssa.gov/oact/tr/2026/II_E_conclu.html' },
  highlights: { short: '2026 Trustees Report, Highlights', url: 'https://www.ssa.gov/oact/TR/2026/II_A_highlights.html' },
  message: { short: 'Trustees’ message to the public', url: 'https://home.treasury.gov/system/files/136/2026-Message-to-the-Public.pdf' },
  census: { short: 'Census Bureau, American Community Survey, 2020–2024', url: 'https://data.census.gov/table/ACSDT5Y2024.B19055?g=060XX00US3610361984' },
  budget: { short: 'Town of Riverhead 2027 budget', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/4065/2027-Preliminary-Budget-PDF' },
} as const

export type Fund = { name: string; who: string; until: string; pays: number; after: string }
export const FUNDS: Fund[] = [
  { name: 'Retirement and survivors', who: 'Retired workers, their spouses, and families of workers who died', until: 'Late 2032', pays: 78, after: '78% of each check' },
  { name: 'Medicare hospital insurance', who: 'Hospital care for people on Medicare', until: 'Spring 2033', pays: 89, after: '89% of hospital costs' },
  { name: 'Disability', who: 'Workers who can no longer work, and their families', until: 'Beyond 2100', pays: 100, after: 'No shortfall projected' },
]
/** The two Social Security funds together, which would take a change in the law. */
export const COMBINED = { until: 'summer 2034', pays: 83, by2100: 65 } as const
/** The cut to retirement and survivor benefits if nothing changes, in percent. */
export const CUT = 100 - FUNDS[0].pays

/** The payroll tax today, and what the Trustees say it would take to fix the shortfall that way. Workers and employers each pay half. */
export const TAX = { now: 12.4, ifNow: 16.65, ifLater: 17.3, later: 2034 } as const
/** Or cutting benefits instead, in percent, for everyone or only for people newly eligible. */
export const BENEFITS = { everyoneNow: 25.2, newNow: 30.3, everyoneLater: 28.5 } as const

/** Riverhead's households, from the Census Bureau (margins of error at 90 percent). */
export const LOCAL = {
  households: 14_202, with: 6_783, withMoe: 615,
  income: 181_165_300, incomeMoe: 19_039_205,
  people: 35_980, over65: 10_356,
} as const
export const share = LOCAL.with / LOCAL.households
export const average = LOCAL.income / LOCAL.with
/** What a 22 percent cut would take from local households in a year. An upper figure: disability benefits, which the Census counts too, would not be cut. */
export const lost = (LOCAL.income * CUT) / 100

/** The Town's own payroll tax bill in the 2027 budget: the employer's half, for Social Security and Medicare. */
export const TOWN = { bill: 3_149_150, townWide: 2_875_844, levy: 62_238_344, rate: 7.65 } as const
/** The employer's half of the increase, in points. */
export const employerRise = (TAX.ifNow - TAX.now) / 2
/** An upper figure: pay above the yearly limit is not taxed for Social Security. */
export const townCost = (TOWN.bill * employerRise) / TOWN.rate
export const townWideCost = (TOWN.townWide * employerRise) / TOWN.rate

/** What a monthly benefit would become if nothing changes. */
export function afterCut(monthly: number) {
  const less = (monthly * CUT) / 100
  return { less, becomes: monthly - less, year: less * 12 }
}
/** A worker's own share of the higher tax, for a year's pay. */
export const workerCost = (pay: number) => (pay * employerRise) / 100

export const QUOTES = {
  action: 'Legislative action will be needed to prevent OASI reserve depletion.',
  recommend: 'address the projected trust fund shortfalls in a timely way in order to phase in necessary changes gradually and give workers and beneficiaries time to adjust',
} as const
/** The senior property tax exemption, from the 2026 assessment roll. */
export const SENIOR_EXEMPTIONS = 1_230
