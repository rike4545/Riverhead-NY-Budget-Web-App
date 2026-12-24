// What /campaign-finance/ knows about money in Town campaigns: who the officials are, who gave, the 2026 General Election
// reports and the contribution limits. One person's live record is in campaign-record.ts, and the list of donors in
// campaign-donors.ts. Both read New York State's open data (data.ny.gov) from the browser, since the site has no server.

import { fetchJSON } from './fetch-errors'

/** The most rows data.ny.gov returns for one request. Without a $limit it sends 1,000 and says nothing about the rest. */
const ROW_LIMIT = 50000

/** A request to one of the State's datasets, always for every row it will send. */
export const openDataURL = (dataset: string, params: Record<string, string>) =>
  `https://data.ny.gov/resource/${dataset}.json?${new URLSearchParams({ ...params, $limit: String(ROW_LIMIT) })}`

/** The rows of one request. A result as long as the limit may have been cut short, so it is an error, never an answer. */
export async function fetchOpenData<T>(url: string): Promise<T[]> {
  const rows = await fetchJSON<T[]>(url, 'state')
  if (rows.length >= ROW_LIMIT) throw new Error(`data.ny.gov returned ${rows.length} rows, as many as one request allows, so some may be missing`)
  return rows
}

export type CampaignFilerRef = { committeeName: string; filerID: string }

/** Where a row belongs on /campaign-finance/: the Town Board, the other elected offices, a party committee, or someone who has left the Board. */
export type CampaignGroup = 'board' | 'office' | 'party' | 'former'

export type CampaignOfficial = {
  name: string
  group: CampaignGroup
  /** The office held now, "Former Supervisor (2020–2023)" for someone who has left, or "Town party committee". */
  office: string
  /** Earlier years on the Town Board, for someone who now holds another office: "council member 2008–2019". */
  earlier: string | null
  termStarts: string | null
  termEnds: string | null
  nextElection: string | null
  currentlyServing: boolean
  filerIDs: CampaignFilerRef[]
  note: string
  /** The stored figures, built by etl/build_campaign_totals.py on every data refresh; null for someone with no committee. */
  figures: CampaignFigures | null
  photoUrl?: string | null
  /** Annual base salary the official is actually drawing. */
  salary?: number | null
  /** Budgeted / position salary if different from salary (e.g. voluntary reduction). */
  salaryBudgeted?: number | null
  /** Short note explaining a salary difference, e.g. "voluntarily reduced". */
  salaryNote?: string | null
  /** Length of the current term in years. */
  termYears?: number | null
  /** The term won at the last election, when it has not started yet; "unofficial" until the County certifies the count. */
  nextTermStarts?: string | null
  nextTermEnds?: string | null
  nextTermYears?: number | null
  nextTermStatus?: 'unofficial' | 'certified' | null
}

// ── Who gave ───────────────────────────────────────────────────────────────
// Every contribution sits on a State schedule, which says who gave it. With transfers in from other committees (Schedule G),
// these groups add up to the money raised.

/** Contributions (Schedules A to C) split by who gave them. */
export type Givers = { people: number; family: number; corporations: number; groups: number }
export type GiverKey = keyof Givers | 'committees'

/** The groups in the order they are drawn, each with its own colour. Neighbours stay apart for a colour-blind reader. */
export const GIVERS: { key: GiverKey; label: string; color: string }[] = [
  { key: 'people', label: 'People', color: 'var(--rbl-series-blue)' },
  { key: 'family', label: 'The candidate and family', color: 'var(--rbl-series-violet)' },
  { key: 'corporations', label: 'Corporations', color: 'var(--rbl-series-gold)' },
  { key: 'groups', label: 'LLCs, unions, PACs and other groups', color: 'var(--rbl-series-teal)' },
  { key: 'committees', label: 'Transfers from other committees', color: 'var(--rbl-series-indigo)' },
]

/**
 * Which group a contribution belongs to, from its schedule and the type the filing gives. The same rule as giver in
 * etl/build_campaign_totals.py, where it is explained.
 */
export function giverOf(schedule: string | undefined, contributorType?: string): GiverKey {
  const kind = (contributorType ?? '').toLowerCase()
  if (schedule === 'G') return 'committees'
  if (schedule === 'B') return 'corporations'
  if (schedule === 'C' || kind.includes('partnership') || kind.includes('sole propriet')) return 'groups'
  return kind.startsWith('candidate') ? 'family' : 'people'
}

/**
 * Whether a person's name on a filing is the official's own. A few filings list the candidate's own money as an ordinary
 * "Individual" gift, and it should count as the candidate's. The same rule as is_own_name in etl/build_campaign_totals.py:
 * first names match when one starts the other (Tim, Timothy) or it is the nickname in quotation marks, and the last name must
 * be whole, with its Jr. or Sr., because Frank Beyrodt Sr. gave to Frank Beyrodt Jr.
 */
export function isOwnName(official: string, first = '', last = ''): boolean {
  const words = official.replace(/^Honorable |"[^"]*"/g, ' ').trim().split(/\s+/), filed = plainName(first.trim().split(/\s+/)[0])
  const names = [words[0], ...Array.from(official.matchAll(/"([^"]+)"/g), (m) => m[1])].map(plainName)
  return plainName(last) === plainName(words.slice(1).join('')) && names.some((n) => Math.min(n.length, filed.length) > 2 && (n.startsWith(filed) || filed.startsWith(n)))
}

/** One set of campaign figures: the stored ones (lib/campaign-officials.ts) or the same ones fetched live (lib/campaign-record.ts). */
export type CampaignFigures = {
  /** Contributions plus transfers from other committees. */
  raised: number
  givers: Givers
  transfersIn: number
  /** Transfers from the official's own other or earlier committee: money moved, not newly raised. */
  internalTransfers: number
  /** Schedule D: goods and services given instead of money. */
  inKind: number
  /** Schedule M: contributions the committee gave back. */
  refunds: number
  lastContribution: string | null
  /** Schedule I: each row is new money. */
  loansReceived: number
  /** Schedule N in the latest report: the loans and bills still owed, a balance. */
  owed: number
  /** The report that balance is read from, such as "2026 11-Day Pre-General". */
  owedReport: string | null
  /** Contributions in the last election year of the window, and how many itemized ones there are. */
  cycleRaised: number
  cycleItems: number
}

// NY State Board of Elections 2026 filing calendar (State/Local candidates), source:
// https://elections.ny.gov/system/files/documents/2025/12/2026-filing-calendar-12112025-approved.secure.accessible.pdf
export type FilingDeadline = { label: string; date: string; periodNote: string }

export const nyFilingDeadlines2026: FilingDeadline[] = [
  { label: 'July Periodic Report', date: '2026-07-15', periodNote: 'activity Jan 12 – Jul 11' },
  { label: '32-Day Pre-General Report', date: '2026-10-02', periodNote: 'period ends Sep 28' },
  { label: '11-Day Pre-General Report', date: '2026-10-23', periodNote: 'period ends Oct 19' },
  { label: 'General Election Day', date: '2026-11-03', periodNote: 'Election Day, not a filing deadline' },
  { label: '27-Day Post-General Report', date: '2026-11-30', periodNote: 'period ends Nov 26' },
]

// ── The 2026 General Election reports ──────────────────────────────────────
// The 32-Day and 11-Day Pre-General and the 27-Day Post-General reports for the
// November 3, 2026 election, by committee and schedule, from the copy
// etl/build_campaign_reports.py stores on every data refresh.

export const GENERAL_2026 = { name: '2026 General', date: '2026-11-03', electionYear: '2026' } as const

export type ElectionReport = {
  /** The State's label for the report in the open data (filing_desc). */
  name: '32-Day Pre-General' | '11-Day Pre-General' | '27-Day Post-General'
  due: string
  periodEnds: string
  /** Another name the report may be listed under on the Board of Elections' filing site. */
  alsoListedAs?: string
}

export const GENERAL_2026_REPORTS: ElectionReport[] = [
  { name: '32-Day Pre-General', due: '2026-10-02', periodEnds: '2026-09-28' },
  { name: '11-Day Pre-General', due: '2026-10-23', periodEnds: '2026-10-19', alsoListedAs: '2026 General 11/03/2026 11-Day' },
  { name: '27-Day Post-General', due: '2026-11-30', periodEnds: '2026-11-26' },
]

/** One committee's itemized transactions in one report and schedule, as data.ny.gov groups them. */
export type ElectionReportRow = {
  filerID: string
  report: string
  amended: boolean
  schedule: string
  amount: number
  rows: number
  firstDate: string | null
  lastDate: string | null
}

export type ElectionReportSummary = {
  filerID: string
  committeeName: string
  candidate: string
  report: string
  amended: boolean
  /** Schedules A, B and C: monetary contributions. */
  contributions: number
  /** Schedule G. */
  transfersIn: number
  /** Schedules D, E, I and L: in-kind contributions, other receipts, loans received and expenditure refunds. */
  otherIn: number
  /** Schedule F. */
  spent: number
  /** Schedule H. */
  transfersOut: number
  /** Schedule N: the outstanding balance re-reported each period, not money moved in it. */
  owed: number
  /** Itemized transactions, leaving out N (a balance) and O (attributions of contributions already counted). */
  transactions: number
  /** The latest transaction date in the report, leaving out N, whose dates are the loans' own. */
  through: string | null
}

const SUM = { contributions: ['A', 'B', 'C'], transfersIn: ['G'], otherIn: ['D', 'E', 'I', 'L'], spent: ['F'], transfersOut: ['H'], owed: ['N'] } as const
const NOT_TRANSACTIONS = new Set(['N', 'O'])

export function summarizeElectionReports(rows: ElectionReportRow[], officials: CampaignOfficial[]): ElectionReportSummary[] {
  const who: Record<string, { committeeName: string; candidate: string }> = {}
  for (const o of officials) for (const ref of o.filerIDs) who[ref.filerID] = { committeeName: ref.committeeName, candidate: o.name }
  const byKey = new Map<string, ElectionReportRow[]>()
  for (const r of rows) {
    const key = `${r.filerID}|${r.report}`
    byKey.set(key, [...(byKey.get(key) ?? []), r])
  }
  const order = GENERAL_2026_REPORTS.map((r) => r.name as string)
  return Array.from(byKey.values()).map((group) => {
    const { filerID, report } = group[0]
    const total = (schedules: readonly string[]) => Math.round(group.filter((r) => schedules.includes(r.schedule)).reduce((s, r) => s + r.amount, 0) * 100) / 100
    const counted = group.filter((r) => !NOT_TRANSACTIONS.has(r.schedule))
    const through = counted.map((r) => r.lastDate).filter((d): d is string => !!d).sort().at(-1) ?? null
    return {
      filerID,
      committeeName: who[filerID]?.committeeName ?? filerID,
      candidate: who[filerID]?.candidate ?? '',
      report,
      amended: group.some((r) => r.amended),
      contributions: total(SUM.contributions),
      transfersIn: total(SUM.transfersIn),
      otherIn: total(SUM.otherIn),
      spent: total(SUM.spent),
      transfersOut: total(SUM.transfersOut),
      owed: total(SUM.owed),
      transactions: counted.reduce((s, r) => s + r.rows, 0),
      through,
    }
  }).sort((a, b) => order.indexOf(a.report) - order.indexOf(b.report) || a.candidate.localeCompare(b.candidate) || a.committeeName.localeCompare(b.committeeName))
}

export function nextFilingDeadline(from: Date = new Date()): FilingDeadline | null {
  const upcoming = nyFilingDeadlines2026
    .filter((d) => new Date(`${d.date}T23:59:59`) >= from)
    .sort((a, b) => a.date.localeCompare(b.date))
  return upcoming[0] ?? null
}

/** A name with nothing but its letters and digits, for telling whether two spellings are the same. */
export const plainName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

// The reports of one election year in the order they are filed; one not named here (Off Cycle,
// a special election's) sorts after the July Periodic. The same order as etl/build_campaign_totals.py.
const REPORT_ORDER = ['January Periodic', '32-Day Pre-Primary', '11-Day Pre-Primary', '10-Day Post-Primary', 'July Periodic', '32-Day Pre-General', '11-Day Pre-General', '27-Day Post-General']
/** Sorts reports by when they were filed. */
export const reportRank = (year: string | undefined, name: string | undefined) => {
  const i = REPORT_ORDER.indexOf(name ?? '')
  return Number(year ?? 0) * 100 + (i >= 0 ? i : REPORT_ORDER.indexOf('July Periodic') + 0.5)
}

// The Town of Riverhead line of the Suffolk County Board of Elections' "Campaign Contribution
// Limit Index for 2026" (dated April 23, 2026). The County sets the limits each year from voter
// counts. (The file's name on the County's site spells "Limts".)
export type RiverheadLimits = {
  asOfYear: number
  source: string
  sourceUrl: string
  general: { individual: number; family: number }
  democraticPrimary: { individual: number; family: number }
  republicanPrimary: { individual: number; family: number }
}

export const riverheadContributionLimits: RiverheadLimits = {
  asOfYear: 2026,
  source: 'Suffolk County Board of Elections, "Campaign Contribution Limit Index for 2026" (April 23, 2026)',
  sourceUrl: 'https://www.suffolkcountyny.gov/Portals/0/formsdocs/boe/2026/2026%20Comprehensive%20Limts%20Report.pdf',
  general: { individual: 1219.3, family: 6096.5 },
  democraticPrimary: { individual: 1000, family: 1685.75 },
  republicanPrimary: { individual: 1000, family: 2148.5 },
}

// The same row of the County's 2025 index (April 14, 2025), for contributions to the 2025 races.
const riverheadContributionLimits2025: RiverheadLimits = {
  asOfYear: 2025,
  source: 'Suffolk County Board of Elections, "Campaign Contribution Limit Index for 2025" (April 14, 2025)',
  sourceUrl: 'https://www.suffolkcountyny.gov/Portals/0/formsdocs/boe/2025/2025_Comprehensive_Limits_Report.pdf',
  general: { individual: 1219.3, family: 6096.5 },
  democraticPrimary: { individual: 1000, family: 1688.75 },
  republicanPrimary: { individual: 1000, family: 2148.5 },
}

/** The County's Riverhead limits for an election year, or null for a year whose index the site does not hold. */
export function riverheadLimitsFor(year: string | number | null | undefined): RiverheadLimits | null {
  const y = Number(year)
  return y === 2026 ? riverheadContributionLimits : y === 2025 ? riverheadContributionLimits2025 : null
}
