// Board-authorized salary schedules (2025 & 2026) and the raise comparison
// between them, built by etl/parse_salary_schedule.py and parse_salary_2026.py.
//
// These datasets (~380KB combined) are fetched in the browser on demand rather
// than bundled — see the URL constants below and components/useFetchJson.ts.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''

export function authorizedSalaryUrl(year: 2025 | 2026): string {
  return `${base}/data/salary/authorized-${year}.json`
}

export const SALARY_COMPARISON_URL = `${base}/data/salary/comparison-2025-2026.json`

export type SalaryRecord = {
  name: string
  grade: string
  title: string
  department: string
  group: string
  resolution: string | null
  annual: number
  hourly: number | null
  isStipend: boolean
  actualYear?: number
  actualRegular?: number
  actualOvertime?: number
  actualGross?: number
}

export type GroupRollup = { group: string; headcount: number; authorized: number }

export type AuthorizedSalary = {
  source: { title: string; url: string }
  year: number
  note: string
  count: number
  totalAuthorized: number
  byGroup: GroupRollup[]
  records: SalaryRecord[]
}

export function actualYearFor(data: AuthorizedSalary): number | null {
  return data.records.find((r) => r.actualYear)?.actualYear ?? null
}

export function matchedCountFor(data: AuthorizedSalary): number {
  return data.records.filter((r) => r.actualGross != null).length
}

// ---- 2025 -> 2026 raise comparison ----

export type RaiseRecord = {
  name: string
  title2026: string
  title2025: string | null
  department: string
  group: string
  /** The pay the Board had set as of that January's list, raises effective that January 1 included. */
  annual2026: number
  annual2025: number | null
  /** What the list itself printed, where a vote had set another figure. */
  listed2026?: number
  listed2025?: number
  raise?: number
  raisePct?: number | null
  /** Moved to a higher-paid job by a resolution that promotes or appoints. */
  promoted?: boolean
  /** The last vote on the person's job between the two lists: the resolution's verb, the day it took effect, and its number. */
  how?: 'promoted' | 'appointed' | 'reclassified' | 'transferred' | 'elected' | 'designated' | 'reinstated' | 'reassigned'
  changed?: string
  resolution?: string
  /** Has a yearly salary on both sides. */
  comparable: boolean
}

export type RaiseSummary = {
  count2026: number
  matched: number
  /** People with a yearly salary in both years, whose raise can be measured. */
  compared: number
  raised: number
  promotions: number
  /** Positions the Board reclassified to another title. */
  retitled: number
  totalRaise: number
  avgRaise: number
  medianRaisePct: number | null
  topRaises: {
    name: string; title2026: string; annual2025: number; annual2026: number
    raise: number; raisePct: number | null; promoted: boolean; how?: RaiseRecord['how']
  }[]
}

export type SalaryComparison = {
  source: { title: string; url: string }
  note: string
  summary: RaiseSummary
  records: RaiseRecord[]
}
