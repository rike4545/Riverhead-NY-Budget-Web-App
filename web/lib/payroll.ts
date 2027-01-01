// The Town's payroll, built by etl/parse_payroll.py from the
// Town of Riverhead Gross Earnings reports (actual paid earnings incl. overtime).
//
// Only the small summary file is imported at build time. The full per-employee
// records (~500KB) are fetched in the browser on demand — see PAYROLL_RECORDS_URL
// and mapRawRecords() — so they don't bloat the client bundle.

import summaryJson from '../public/data/payroll/summary.json'

// Matches next.config.js's basePath: the prefix only applies on the GitHub Pages
// production export, not on Netlify or local dev; a plain fetch() URL doesn't get
// it rewritten automatically the way <Link>/router navigation does, so it has to
// be included here by hand via the same NEXT_PUBLIC_BASE_PATH next.config.js sets.
export const PAYROLL_RECORDS_URL = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/data/payroll/records.json`

export type PayrollRecordRaw = {
  y: number; n: string; d: string; c: string; u: string
  t: string      // the job held that year; "Clerk; Senior Clerk" for someone who changed jobs in it
  j?: string     // the one of those held longest
  r: number; o: number; g: number
  w?: string     // the name payroll has for the same person now, on a year under an earlier one ("Weber" for a year as "Altman")
  k?: number[]   // [longevity, holiday, stipend, buyout, retro] breakdown of "other"
  h?: string     // hire date (YYYY-MM-DD) from the export, or the hire year alone (YYYY)
  i?: string     // fields not from this year's export: d/t/c/u/h carried from the person's other years, D/T/L from the Board's records of the year
  q?: string     // the resolution a title comes from ("2018-522"), when it isn't simply the January salary list
  x?: string     // the export's title, where it is a different job from the one held that year
  l?: 1          // /job-history/ has every job they held: on a January salary list since 2009, or given a job by a vote
}

export type PayComponent = { key: string; label: string; amount: number }

export type PayrollRecord = {
  year: number
  name: string
  /** The person's latest name in the payroll reports: the same for all their years, whatever a year's report calls them. */
  person: string
  department: string
  /** The job held that year, or each one in order for someone who changed jobs in it. */
  title: string
  /** The title in the Town's export, where it is a different job: the one held when the export was made. */
  reportedTitle: string
  /** /job-history/ has this person's jobs since 2009. */
  hasHistory: boolean
  payClass: string
  union: string
  regular: number
  overtime: number
  other: number   // gross - regular - overtime: longevity, stipends, retro, buy-outs, etc.
  gross: number
  // Additive breakdown that sums EXACTLY to gross (misc absorbs the remainder).
  components: PayComponent[]
  // The Town's export carries department and pay class only from 2022 on, and its
  // title is the job held when it was made. So a title comes from the Board's
  // records of the year, or else the export, or else the same person's other
  // years where the record supports it (etl/payroll_titles.py). Each is flagged
  // rather than silently merged with reported data.
  /** Not this year's export's: carried from the person's other years, or taken
   *  from the Board's records of the year. 'schedule' is the January salary list,
   *  'resolution' a vote, and 'both' a list title along with a vote's. */
  inferredDepartment: false | 'carried' | 'schedule'
  inferredTitle: false | 'carried' | 'schedule' | 'resolution' | 'both'
  /** The resolution, or resolutions, behind a 'resolution' or 'both' title: "2018-522". */
  titleResolution: string
  inferredPayClass: boolean
  inferredUnion: boolean
  /** The export's Hire Date: YYYY-MM-DD, or YYYY where only the year is on file, or ''. */
  hireDate: string
  /** The date came from the same person's other years (the 2024 and 2025 exports on file keep only the year). */
  inferredHireDate: boolean
}

/** "2015-03-04" as "March 4, 2015"; a bare year stays as it is. */
export function formatHireDate(h: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(h)) return h
  const [y, m, d] = h.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

const COMPONENT_LABELS: [string, string][] = [
  ['longevity', 'Longevity'],
  ['holiday', 'Holiday & shift differential'],
  ['stipend', 'Stipends & allowances'],
  ['buyout', 'Leave & termination buy-outs'],
  ['retro', 'Retroactive pay'],
]

export type LeaderRow = { name: string; title: string; department: string; gross: number; overtime: number }
export type UnionRollup = { union: string; headcount: number; gross: number; overtime: number }
export type DeptRollup = { department: string; headcount: number; gross: number; overtime: number }

export type Turnover = { priorHeadcount: number; separations: number; newHires: number; ratePct: number | null }

export type YearSummary = {
  year: number
  headcount: number
  totalGross: number
  totalRegular: number
  totalOvertime: number
  avgGross: number
  medianGross: number
  maxGross: number
  hasDepartments: boolean
  topEarners: LeaderRow[]
  overtimeLeaders: LeaderRow[]
  byUnion: UnionRollup[]
  byDepartment: DeptRollup[]
  turnover: Turnover | null
  avgTenureYears: number | null
  tenureKnown: number
}

const summary = summaryJson as { years: number[]; yearSummaries: YearSummary[] }

/** The Town Clerk's index of each year's resolutions, with the meeting that holds it. It names the people the January salary lists leave out. */
export const RESOLUTION_INDEXES = [
  { year: 2018, url: 'https://riverheadny.portal.civicclerk.com/event/1262/files' },
  { year: 2019, url: 'https://riverheadny.portal.civicclerk.com/event/1245/files' },
  { year: 2020, url: 'https://riverheadny.portal.civicclerk.com/event/1219/files' },
  { year: 2021, url: 'https://riverheadny.portal.civicclerk.com/event/1220/files' },
]

export const payrollSource = {
  title: 'Town of Riverhead Gross Earnings reports',
  url: 'https://www.townofriverheadny.gov/206/Financial-Reports',
}
export const payrollNote =
  'Paid earnings (including overtime) by employee and year. People the report lists with no pay that year are left out, ' +
  'so the count is of everyone the Town paid. ' +
  'A title is the job held that year, from the Town Board’s January salary list and its votes during the year where they name the person.'

// Matches UNION_LABELS in etl/parse_payroll.py.
export const unionLabels: Record<string, string> = {
  PBA: 'Police Benevolent Association',
  SOA: 'Superior Officers Association',
  CSE: 'CSEA',
  CSEA: 'CSEA',
  ELE: 'Elected / Appointed',
  MGT: 'Management / Confidential',
  MGM: 'Management / Confidential',
  HWY: 'Highway',
  TEM: 'Temporary / Seasonal',
}

export const payrollYears = summary.years
export const yearSummaries = summary.yearSummaries

const r2 = (n: number) => Math.round(n * 100) / 100

/** Who a row is about. Some people's names are written two ways, such as with a new surname or a middle initial from 2022 on. */
export const personOf = (r: { n: string; w?: string }) => r.w ?? r.n

export function mapRawRecords(raw: PayrollRecordRaw[]): PayrollRecord[] {
  return raw.map((r) => {
    // The residual after base pay and overtime — everything else in the gross.
    const other = r2(r.g - r.r - r.o)
    const k = r.k ?? []
    const named = k.reduce((s, v) => s + (v || 0), 0)
    const misc = r2(other - named)
    // Build the additive component list that sums EXACTLY to gross.
    const components: PayComponent[] = [
      { key: 'regular', label: 'Regular (base pay)', amount: r.r },
      { key: 'overtime', label: 'Overtime', amount: r.o },
    ]
    COMPONENT_LABELS.forEach(([key, label], i) => {
      if (k[i]) components.push({ key, label, amount: r2(k[i]) })
    })
    if (Math.abs(misc) >= 1) components.push({ key: 'misc', label: 'Other pay & adjustments', amount: misc })
    const inf = r.i ?? ''
    return {
      year: r.y, name: r.n, person: personOf(r), department: r.d, title: r.t, reportedTitle: r.x ?? '', hasHistory: r.l === 1, payClass: r.c, union: r.u,
      regular: r.r, overtime: r.o, gross: r.g, other, components,
      inferredDepartment: inf.indexOf('D') >= 0 ? 'schedule' : inf.indexOf('d') >= 0 ? 'carried' : false,
      inferredTitle: inf.indexOf('L') >= 0 ? 'both' : r.q ? 'resolution' : inf.indexOf('T') >= 0 ? 'schedule' : inf.indexOf('t') >= 0 ? 'carried' : false,
      titleResolution: r.q ?? '',
      inferredPayClass: inf.indexOf('c') >= 0,
      inferredUnion: inf.indexOf('u') >= 0,
      hireDate: r.h ?? '',
      inferredHireDate: inf.indexOf('h') >= 0,
    }
  })
}

export function yearSummary(year: number): YearSummary | undefined {
  return summary.yearSummaries.find((y) => y.year === year)
}

/** A payroll group code in words. The ones that aren't unions are read off the pay classes and titles that carry them. */
export function groupName(code: string): string {
  return { ...unionLabels, NON: 'Not in a union', APT: 'Appointed', CON: 'Individual contract', '': 'Not in the report' }[code] ?? code
}

// Town-wide totals across all available years.
export const payrollTotals = {
  years: summary.years,
  latestYear: summary.years[summary.years.length - 1],
}
