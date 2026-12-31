// SeeThroughNY, the Empire Center's public search of government pay, set beside
// the Town's own payroll on /payroll/. By its own notes it holds part of a
// town's payroll, so the page says what it leaves out.
//
// The wording rests on etl/data/salary/seethroughny-notes.txt, and
// scripts/verify-seethroughny.mjs holds the page to it. The site links to
// SeeThroughNY and copies no figure from it: its robots file asks automated
// visitors to keep out of the address its search results come from.

export const SEETHROUGHNY = {
  search: 'https://www.seethroughny.net/payrolls/towns',
  notes: 'https://www.seethroughny.net/data-notes/municipal/',
  whoMustJoin: 'https://www.osc.ny.gov/retirement/members/mandatory-vs-optional-membership',
  read: 'December 31, 2026',
  mission: 'public policy reforms grounded in free-market principles',
  pay: 'pensionable earnings (including overtime and other extras)',
  noGuarantee: 'cannot guarantee data accuracy or completeness',
  /** The first and last fiscal years in its notes on towns; each ends on March 31. */
  years: [2009, 2026],
} as const

/** The pay classes the Town marks NON-TIME, part-time or seasonal: the test etl/parse_payroll.py uses for /workforce-by-title/. */
const PART_TIME_CLASS = /non-time|part.?time|seasonal/i

/** How much of the latest year's payroll is in those classes, whose members mostly choose whether to join the State retirement system. */
export function partTimeStaff(rows: { y: number; c: string; g: number }[]) {
  const year = Math.max(...rows.map((r) => r.y))
  const all = rows.filter((r) => r.y === year)
  const part = all.filter((r) => PART_TIME_CLASS.test(r.c))
  const pay = (list: typeof rows) => list.reduce((s, r) => s + r.g, 0)
  return {
    year,
    first: Math.min(...rows.map((r) => r.y)),
    people: all.length,
    partTime: part.length,
    shareOfPeople: Math.round((100 * part.length) / all.length),
    shareOfPay: Math.round((100 * pay(part)) / pay(all)),
  }
}
