// Live campaign-finance fetch from NY State's open data (data.ny.gov), mirroring
// the same Socrata queries used by the iOS app's Council Scorecard. Runs client-side
// since this is a statically-exported site with no server at runtime.

import { riverheadPopulation } from './population'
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
  seedRaised: number | null
  seedDirectContributions: number | null
  seedTransfersIn: number | null
  seedLastReported: string | null
  /** Built by etl/build_campaign_totals.py, like the fields below: Schedule G between the official's own committees. */
  seedInternalTransfers?: number | null
  /** Schedule D, in-kind gifts, and Schedule M, contributions refunded. */
  seedInKind?: number | null
  seedRefunds?: number | null
  /** Built by etl/build_campaign_totals.py from data.ny.gov: Schedule I, summed over the window. */
  seedLoansReceived?: number | null
  /** Schedule N in the latest report: loans and bills still owed, a balance. */
  seedOwed?: number | null
  /** The report seedOwed is read from, e.g. "2026 11-Day Pre-General". */
  seedOwedReport?: string | null
  /** Schedules A to C in the last election year of the window, and how many itemized contributions they are. */
  seedCycleRaised?: number | null
  seedCycleItems?: number | null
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

export type LatestYearSnapshot = {
  direct: number
  transfers: number
  filingAmount: number
  rowCount: number
  schedules: string
  lastReported: string | null
}

export type ContributorTypeAmount = { type: string; amount: number; donorCount: number }

export type YearBreakdown = {
  year: string
  raised: number
  donorCount: number
  avgDonationPerDonor: number | null
  typeBreakdown: ContributorTypeAmount[]
}

export type WatchContribution = {
  donorName: string
  amount: number
  date: string | null
  schedule: string | null
  contributorType: string | null
  electionYear: string | null
}

/** @deprecated Use WatchContribution — kept for back-compat with callers that imported the old name. */
export type PetroCelliContribution = WatchContribution

export type CampaignSnapshot = {
  /** Contributions plus transfers from outside committees. */
  raised: number
  directContributions: number
  /** Schedule G from committees that are not this official's own. */
  transfersIn: number
  /** Schedule G from this official's own other or earlier committee: money moved, not newly raised. */
  internalTransfers: number
  /** Schedule D: goods and services given instead of money. */
  inKind: number
  /** Schedule M: contributions the committee gave back. */
  refunds: number
  lastReported: string | null
  latestYear: LatestYearSnapshot | null
  /** Scoped to the current cycle (endYear) only — not the full multi-year window. */
  donorCount: number
  avgDonationPerDonor: number | null
  contributorTypeBreakdown: ContributorTypeAmount[]
  /** Loans received (schedule I), summed across the full window — safe to sum since each row is new money. */
  loanAmount: number | null
  /** Schedule N in the committee's latest report: the loans and bills still owed. A balance, so only the latest report's counts. */
  outstandingLoanAmount: number | null
  /** The report that balance is read from, e.g. "2026 11-Day Pre-General". */
  outstandingLoanYear: string | null
  /** Direct contributions by election year, most recent first, excluding the current cycle. */
  historicalByYear: YearBreakdown[]
  /** Petrocelli project-interest donor rows matched across the full filing window. null = not yet fetched. */
  petrocelliContributions: WatchContribution[] | null
  /** Scott's Pointe / Island Water Park project-interest donor rows. null = not yet fetched. */
  scottPointeContributions: WatchContribution[] | null
  /** Sandy Pond Links, LLC project-interest donor rows. null = not yet fetched. */
  sandyPondContributions: WatchContribution[] | null
  /** Candidate self-funding and known family-name contributions. null = not yet fetched. */
  candidateFamilyContributions: WatchContribution[] | null
}

// Riverhead's residents in the Census Bureau's latest estimate (lib/population.ts). Used only to
// contextualize a committee's raised total as a "per resident" figure.
export const RIVERHEAD_POPULATION = riverheadPopulation.estimate

// ---------------------------------------------------------------------------
// Project-interest and candidate-family watch logic
// Mirrors isPetrocelliContribution(), isScottPointeRelatedContribution(),
// and isCandidateOrFamilyFinancing() from CouncilScorecardView.swift.
// All matches are transparency context, not proof of coordination or quid pro quo.
// ---------------------------------------------------------------------------

const PETROCELLI_WATCHLIST = [
  'petrocelli',
  'petrocelli development',
  'hp east end riverhead',
  'jacqueline phillips',
  'alexandra bussi',
  'preston house',
  'atlantis banquets',
  'sea star ballroom',
  'taste the east end',
  'raphael vineyard',
  'long island aquarium',
  'hyatt place east end',
  // "Hyatt Place Long Island / East End" (the hotel's public name) does not
  // contain "hyatt place east end" as a substring — the two terms cover both forms.
  'hyatt place long island',
]

const SCOTT_POINTE_ENTITY_WATCHLIST = [
  "scott's pointe",
  'scotts pointe',
  'island water park',
  'island waterpark',
  'island water park corp',
  'island water sports',
  'lake view grill',
]

// Sandy Pond Links, LLC, the golf course at 1495 and 1521 Roanoke Avenue: the
// Board granted it a special permit (Resolutions 2025-189 and 2025-392) and a
// Chapter 229 permit (2025-893), and put Water District money into its hydrant
// and water service (2025-898, 2026-155). Matched on the LLC's name and on a
// contributor address at either Roanoke Avenue number, since an LLC can give
// under its address. A search of the whole State dataset on October 21, 2026
// found no contribution from either.
const SANDY_POND_ENTITY_WATCHLIST = ['sandy pond links', 'sandy pond golf']
const SANDY_POND_ADDRESSES = ['1495 roanoke', '1521 roanoke']

// Individual name matches for Scott's Pointe — [first, last] pairs
const SCOTT_POINTE_PEOPLE: [string, string][] = [
  ['eric', 'scott'],
  ['claudia', 'scott'],
  ['cody', 'scott'],
  ['jake', 'scott'],
  ['ken', 'myers'],
  ['grant', 'anderson'],
]

// Each official's own name as filings spell it, to recognize a candidate's own money. There is no
// list of relatives: family are only the donors a filing itself marks "Candidate Family Member".
// Mirrors candidateSelfNames() in the iOS app.
export const CANDIDATE_SELF_NAMES: Record<string, string[]> = {
  'Honorable Jerome Halpin': ['jerome halpin', 'jerry halpin'],
  'Kenneth Rothwell': ['kenneth rothwell', 'kenneth t rothwell', 'ken rothwell'],
  'Joann Waski': ['joann waski', 'joann spanburgh-waski', 'joann spanburgh waski', 'joann spanburgh'],
  'Robert "Bob" Kern': ['robert kern', 'bob kern'],
  'Denise Merrifield': ['denise merrifield', 'denise m merrifield', 'denise m. merrifield'],
  // The other elected offices
  'James Wooten': ['james wooten', 'james m wooten', 'james m. wooten'],
  'Laurie Zaneski': ['laurie zaneski', 'laurie a zaneski'],
  'Michael Zaleski': ['michael zaleski', 'mike zaleski', 'michael t zaleski'],
  'Laverne Tennenberg': ['laverne tennenberg'],
  'Meredith Lipinsky': ['meredith lipinsky', 'meredith b lipinsky'],
  'Lori Hulse': ['lori hulse', 'lori m hulse', 'lori m. hulse'],
  'Sean Walter': ['sean walter', 'sean m walter', 'sean m. walter'],
  // Former Board members
  'Tim Hubbard': ['tim hubbard', 'timothy hubbard'],
  'Yvette Aguiar': ['yvette aguiar'],
  // Not "Frank Beyrodt" alone: Frank Beyrodt Sr. is a donor too.
  'Frank Beyrodt Jr.': ['frank beyrodt jr', 'frank beyrodt jr.'],
  'Catherine Kent': ['catherine kent'],
  'Jodi Giglio': ['jodi giglio', 'jodi a giglio'],
  'Laura Jens-Smith': ['laura jens-smith', 'laura jens smith'],
}

type ItemizedRow = {
  filer_id: string
  flng_ent_name?: string
  flng_ent_first_name?: string
  flng_ent_last_name?: string
  org_amt?: string
  sched_date?: string
  filing_sched_abbrev?: string
  cntrbr_type_desc?: string
  election_year?: string
  flng_ent_add1?: string
}

function nameFields(row: ItemizedRow) {
  return [
    row.flng_ent_name ?? '',
    row.flng_ent_first_name ?? '',
    row.flng_ent_last_name ?? '',
    `${row.flng_ent_first_name ?? ''} ${row.flng_ent_last_name ?? ''}`,
  ].map((s) => s.toLowerCase().trim())
}

// Strip periods so "H.P. East End Riverhead" normalizes to the same string as
// "HP East End Riverhead" — NY Open Data filing clerks use both forms.
function stripPeriods(s: string): string {
  return s.replace(/\./g, '').replace(/\s+/g, ' ').trim()
}

function isPetroCelliRow(row: ItemizedRow): boolean {
  const fields = nameFields(row).map(stripPeriods)
  return PETROCELLI_WATCHLIST.map(stripPeriods).some((term) => fields.some((f) => f.includes(term)))
}

function isScottPointeRow(row: ItemizedRow): boolean {
  const entity = (row.flng_ent_name ?? '').toLowerCase()
  if (SCOTT_POINTE_ENTITY_WATCHLIST.some((term) => entity.includes(term))) return true
  const first = (row.flng_ent_first_name ?? '').trim().toLowerCase()
  const last = (row.flng_ent_last_name ?? '').trim().toLowerCase()
  return SCOTT_POINTE_PEOPLE.some(([pf, pl]) => first === pf && last === pl)
}

function isSandyPondRow(row: ItemizedRow): boolean {
  const entity = stripPeriods((row.flng_ent_name ?? '').toLowerCase())
  if (SANDY_POND_ENTITY_WATCHLIST.some((term) => entity.includes(term))) return true
  const address = stripPeriods((row.flng_ent_add1 ?? '').toLowerCase())
  return SANDY_POND_ADDRESSES.some((a) => address.startsWith(a))
}

function isCandidateFamilyRow(row: ItemizedRow, officialName: string): boolean {
  const type = (row.cntrbr_type_desc ?? '').toLowerCase()
  if (type === 'candidate/candidate spouse' || type === 'candidate family member') return true
  // Cross-campaign committee donations: another candidate's committee (e.g. "Friends of
  // Kathleen Rice") donating to a Riverhead official's campaign. Catches committee-type
  // contributors while excluding routine party/county committee donations.
  const isCommittee = type.includes('committee') && !type.includes('party') && !type.includes('county')
  if (isCommittee && (row.flng_ent_name ?? '').trim() !== '') return true
  // Business entities (LLC/PLLC, partnership, sole proprietorship, association, other)
  // that contribute to candidate committees — subject to same per-candidate limit as
  // individuals plus a $5,000 statewide corporate aggregate cap under § 14-116.
  const isBusiness = (
    type.includes('llc') || type.includes('pllc') || type.includes('partnership') ||
    type.includes('sole') || type === 'association' || type === 'other'
  ) && !type.includes('unitem')
  if (isBusiness && (row.flng_ent_name ?? '').trim() !== '') return true
  // The candidate's own money, when the filing lists it as an individual's. Family members are
  // only those the filing itself marks "Candidate Family Member": a shared surname is not evidence.
  const fullName = nameFields(row).at(-1) ?? '' // "first last"
  const self = CANDIDATE_SELF_NAMES[officialName] ?? []
  return self.some((n) => fullName === n || nameFields(row).includes(n))
}

function donorDisplayName(row: ItemizedRow): string {
  const entity = (row.flng_ent_name ?? '').trim()
  if (entity) return entity
  const first = (row.flng_ent_first_name ?? '').trim()
  const last = (row.flng_ent_last_name ?? '').trim()
  if (first || last) return `${first} ${last}`.trim()
  return 'Unknown'
}

function toWatchContribution(row: ItemizedRow): WatchContribution {
  return {
    donorName: donorDisplayName(row),
    amount: parseFloat(row.org_amt ?? '0') || 0,
    date: row.sched_date ? row.sched_date.slice(0, 10) : null,
    schedule: row.filing_sched_abbrev ?? null,
    contributorType: row.cntrbr_type_desc ?? null,
    electionYear: row.election_year ?? null,
  }
}

export type AllWatchResults = {
  petrocelli: Record<string, WatchContribution[]>
  scottPointe: Record<string, WatchContribution[]>
  sandyPond: Record<string, WatchContribution[]>
  candidateFamily: Record<string, WatchContribution[]>
}

/**
 * Fetches all itemized contribution rows for the given officials in a single
 * Socrata query, then runs each row through all four watch checks:
 *   - Petrocelli project-interest
 *   - Scott's Pointe / Island Water Park project-interest
 *   - Sandy Pond Links, LLC project-interest
 *   - Candidate self-funding, and family members the filing names as such
 *
 * Returns results bucketed by official name for each watch type.
 */
export async function fetchAllWatchContributions(
  officials: CampaignOfficial[],
  startYear: number,
  endYear: number
): Promise<AllWatchResults> {
  const allFilerIDs = Array.from(new Set(officials.flatMap((o) => o.filerIDs.map((f) => f.filerID))))
  if (allFilerIDs.length === 0) {
    const empty = Object.fromEntries(officials.map((o) => [o.name, []]))
    return { petrocelli: empty, scottPointe: empty, sandyPond: empty, candidateFamily: empty }
  }

  const inClause = allFilerIDs.map((id) => `'${id}'`).join(',')
  const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => `'${startYear + i}'`).join(',')

  const url = openDataURL('4j2b-6a2j', {
    '$select': 'filer_id,flng_ent_name,flng_ent_first_name,flng_ent_last_name,flng_ent_add1,org_amt,sched_date,filing_sched_abbrev,cntrbr_type_desc,election_year',
    '$where': `filer_id in (${inClause}) and election_year in(${years}) and filing_sched_abbrev in('A','B','C')`,
    '$order': 'sched_date DESC',
  })

  const rows = await fetchOpenData<ItemizedRow>(url)

  const filerToOfficial: Record<string, string> = {}
  for (const official of officials) for (const ref of official.filerIDs) filerToOfficial[ref.filerID] = official.name

  const petrocelli: Record<string, WatchContribution[]> = {}
  const scottPointe: Record<string, WatchContribution[]> = {}
  const sandyPond: Record<string, WatchContribution[]> = {}
  const candidateFamily: Record<string, WatchContribution[]> = {}
  for (const o of officials) {
    petrocelli[o.name] = []
    scottPointe[o.name] = []
    sandyPond[o.name] = []
    candidateFamily[o.name] = []
  }

  for (const row of rows) {
    const name = filerToOfficial[row.filer_id]
    if (!name) continue
    if (isPetroCelliRow(row)) petrocelli[name].push(toWatchContribution(row))
    if (isScottPointeRow(row)) scottPointe[name].push(toWatchContribution(row))
    if (isSandyPondRow(row)) sandyPond[name].push(toWatchContribution(row))
    if (isCandidateFamilyRow(row, name)) candidateFamily[name].push(toWatchContribution(row))
  }

  return { petrocelli, scottPointe, sandyPond, candidateFamily }
}

/** @deprecated Use fetchAllWatchContributions — kept for callers that imported the old name. */
export async function fetchPetroCelliContributions(
  officials: CampaignOfficial[],
  startYear: number,
  endYear: number
): Promise<Record<string, WatchContribution[]>> {
  const result = await fetchAllWatchContributions(officials, startYear, endYear)
  return result.petrocelli
}

function contributorTypeBucket(desc: string | null | undefined): string {
  const lower = (desc ?? '').toLowerCase()
  if (lower.includes('individual')) return 'Individual'
  if (lower.includes('committee') || lower.includes('party') || lower.includes('pac')) return 'PAC / Committee'
  return 'Business / Other'
}

type SocrataAggRow = {
  filer_id: string
  election_year?: string
  filing_sched_abbrev?: string
  amount?: string
  last_reported?: string
  row_count?: string
}

// A single filing SUBMISSION (e.g. "January Periodic, Original, Itemized, State/Local") as
// opposed to an individual itemized transaction within it. The bulk Socrata data has no
// "date filed" timestamp — only sched_date per transaction, which for recurring liabilities
// (an outstanding loan re-reported every period) can carry a stale original date. We use
// max(sched_date) as "latest reported activity," not a claimed filing date.
export type FilingEvent = {
  filerID: string
  committeeName: string
  electionYear: string
  filingDesc: string
  isAmendment: boolean
  category: string
  electionType: string
  amount: number
  transactionCount: number
  lastActivity: string | null
}

type SocrataFilingRow = {
  filer_id: string
  election_year: string
  filing_desc?: string
  r_amend?: string
  filing_cat_desc?: string
  election_type?: string
  amount?: string
  row_count?: string
  last_activity?: string
}

export async function fetchFilingHistory(
  officials: CampaignOfficial[],
  startYear: number,
  endYear: number
): Promise<Record<string, FilingEvent[]>> {
  const allFilerIDs = Array.from(new Set(officials.flatMap((o) => o.filerIDs.map((f) => f.filerID))))
  if (allFilerIDs.length === 0) return {}
  const inClause = allFilerIDs.map((id) => `'${id}'`).join(',')
  const years = yearsClause(startYear, endYear)

  const url = openDataURL('e9ss-239a', {
    '$select':
      'filer_id,election_year,filing_desc,r_amend,filing_cat_desc,election_type,sum(org_amt) as amount,count(*) as row_count,max(sched_date) as last_activity',
    '$where': `filer_id in (${inClause}) and election_year in(${years})`,
    '$group': 'filer_id,election_year,filing_desc,r_amend,filing_cat_desc,election_type',
    '$order': 'election_year DESC, last_activity DESC',
  })

  const rows = await fetchOpenData<SocrataFilingRow>(url)

  const committeeNameByFiler: Record<string, string> = {}
  for (const official of officials) {
    for (const ref of official.filerIDs) committeeNameByFiler[ref.filerID] = ref.committeeName
  }

  const result: Record<string, FilingEvent[]> = {}
  for (const official of officials) {
    const ids = new Set(official.filerIDs.map((f) => f.filerID))
    result[official.name] = rows
      .filter((r) => ids.has(r.filer_id))
      .map((r) => ({
        filerID: r.filer_id,
        committeeName: committeeNameByFiler[r.filer_id] ?? r.filer_id,
        electionYear: r.election_year,
        filingDesc: r.filing_desc ?? 'Unlabeled filing',
        isAmendment: (r.r_amend ?? '').toUpperCase() === 'Y',
        category: r.filing_cat_desc ?? '—',
        electionType: r.election_type ?? '—',
        amount: parseFloat(r.amount ?? '0') || 0,
        transactionCount: parseInt(r.row_count ?? '0', 10) || 0,
        lastActivity: r.last_activity ?? null,
      }))
  }
  return result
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
// November 3, 2026 election, by committee and schedule. A stored copy is built
// twice a day by etl/build_campaign_reports.py; Refresh fetches the same rows
// live. Both go through summarizeElectionReports, so they cannot disagree.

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

/** The same rows etl/build_campaign_reports.py stores, fetched live from data.ny.gov. */
export async function fetchElectionReportRows(officials: CampaignOfficial[]): Promise<ElectionReportRow[]> {
  const ids = Array.from(new Set(officials.flatMap((o) => o.filerIDs.map((f) => f.filerID))))
  if (ids.length === 0) return []
  const quoted = (values: string[]) => values.map((v) => `'${v}'`).join(',')
  const url = openDataURL('e9ss-239a', {
    '$select': 'filer_id,filing_desc,r_amend,filing_sched_abbrev,sum(org_amt) as amount,sum(owed_amt) as still_owed,count(*) as row_count,min(sched_date) as first_date,max(sched_date) as last_date',
    '$where': `filer_id in(${quoted(ids)}) and election_year='${GENERAL_2026.electionYear}' and filing_desc in(${quoted(GENERAL_2026_REPORTS.map((r) => r.name))})`,
    '$group': 'filer_id,filing_desc,r_amend,filing_sched_abbrev',
  })
  const raw = await fetchOpenData<{
    filer_id: string; filing_desc?: string; r_amend?: string; filing_sched_abbrev?: string; amount?: string; still_owed?: string; row_count?: string; first_date?: string; last_date?: string
  }>(url)
  return raw
    .filter((r) => r.filing_desc && r.filing_sched_abbrev)
    .map((r) => ({
      filerID: r.filer_id,
      report: r.filing_desc as string,
      amended: (r.r_amend ?? '').toUpperCase() === 'Y',
      schedule: r.filing_sched_abbrev as string,
      // Schedule N's amount is what is still owed, not what each loan or bill first came to.
      amount: Math.round((parseFloat((r.filing_sched_abbrev === 'N' ? r.still_owed : r.amount) ?? '0') || 0) * 100) / 100,
      rows: parseInt(r.row_count ?? '0', 10) || 0,
      firstDate: r.first_date?.slice(0, 10) ?? null,
      lastDate: r.last_date?.slice(0, 10) ?? null,
    }))
}

/** "2026 General, Nov 3, 2026" for a filing that belongs to that election, else null. */
export function generalElectionOf(electionYear: string, filingDesc: string): string | null {
  return electionYear === GENERAL_2026.electionYear && GENERAL_2026_REPORTS.some((r) => r.name === filingDesc)
    ? `${GENERAL_2026.name}, Nov 3, 2026`
    : null
}

export function nextFilingDeadline(from: Date = new Date()): FilingDeadline | null {
  const upcoming = nyFilingDeadlines2026
    .filter((d) => new Date(`${d.date}T23:59:59`) >= from)
    .sort((a, b) => a.date.localeCompare(b.date))
  return upcoming[0] ?? null
}

const summaryUsd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

/**
 * A deterministic, template-based summary of a candidate's fundraising -- not an
 * LLM-generated take. Every clause restates a number already shown elsewhere on the
 * card, so nothing here can say something the underlying data doesn't support.
 */
export function buildCandidateSummary(official: CampaignOfficial, snapshot: CampaignSnapshot, endYear: number): string {
  const shortName = official.name.replace('Honorable ', '')
  const cycleRaised = snapshot.contributorTypeBreakdown.reduce((sum, t) => sum + t.amount, 0)
  const donorCount = snapshot.donorCount

  let electionClause = ''
  const days = daysToElectionFor(official.nextElection)
  if (days != null) {
    if (days > 0) electionClause = `, with ${days} day${days === 1 ? '' : 's'} until the election`
    else if (days === 0) electionClause = ', with the election today'
  }

  const sentences: string[] = []
  if (donorCount > 0) {
    // donorCount counts itemized contributions, not people: one donor who gives twice is two.
    sentences.push(`${shortName} has raised ${summaryUsd(cycleRaised)} in ${donorCount} itemized contribution${donorCount === 1 ? '' : 's'} this cycle${electionClause}.`)
  } else {
    sentences.push(`${shortName} has no reported contributions for the ${endYear} cycle yet${electionClause}.`)
  }

  const dominant = snapshot.contributorTypeBreakdown.reduce(
    (max, t) => (!max || t.amount > max.amount ? t : max),
    null as ContributorTypeAmount | null
  )
  if (dominant && cycleRaised > 0) {
    const share = Math.floor((dominant.amount / cycleRaised) * 100)
    if (share >= 50) sentences.push(`${dominant.type} donors account for ${share}% of this cycle's fundraising.`)
  }

  if (snapshot.outstandingLoanAmount && snapshot.outstandingLoanAmount > 0) {
    const reportClause = snapshot.outstandingLoanYear ? ` in its ${snapshot.outstandingLoanYear} report.` : '.'
    sentences.push(`The committee listed ${summaryUsd(snapshot.outstandingLoanAmount)} in loans and bills still owed${reportClause}`)
  } else if (snapshot.loanAmount && snapshot.loanAmount > 0) {
    sentences.push(`The committee has taken loans totaling ${summaryUsd(snapshot.loanAmount)} over time, and its latest report lists nothing still owed.`)
  } else {
    sentences.push('No campaign loans on file.')
  }

  return sentences.join(' ')
}

/** Schedule G rows grouped by the committee that sent them. */
export type TransferSenderRow = { filer_id: string; flng_ent_name?: string; flng_ent_first_name?: string; flng_ent_last_name?: string; amount?: string }

const normalizeName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * Transfers into these committees from one with the same official's, or the same, committee name: money
 * moved, not newly raised. The same rule as etl/build_campaign_totals.py, internal_transfers.
 */
export function internalTransfers(rows: TransferSenderRow[], ownCommitteeNames: string[]): number {
  const own = new Set(ownCommitteeNames.map(normalizeName))
  const sender = (r: TransferSenderRow) => r.flng_ent_name || `${r.flng_ent_first_name ?? ''} ${r.flng_ent_last_name ?? ''}`
  return Math.round(rows.filter((r) => own.has(normalizeName(sender(r)))).reduce((t, r) => t + (parseFloat(r.amount ?? '0') || 0), 0) * 100) / 100
}

/** One committee's rows from data.ny.gov grouped by report and schedule. */
export type ReportScheduleRow = { filer_id: string; election_year?: string; filing_desc?: string; filing_sched_abbrev?: string; amount?: string; still_owed?: string }

// The reports of one election year in the order they are filed; one not named here (Off Cycle,
// a special election's) sorts after the July Periodic. The same order as etl/build_campaign_totals.py.
const REPORT_ORDER = ['January Periodic', '32-Day Pre-Primary', '11-Day Pre-Primary', '10-Day Post-Primary', 'July Periodic', '32-Day Pre-General', '11-Day Pre-General', '27-Day Post-General']
const reportRank = (r: ReportScheduleRow) => {
  const i = REPORT_ORDER.indexOf(r.filing_desc ?? '')
  return Number(r.election_year ?? 0) * 100 + (i >= 0 ? i : REPORT_ORDER.indexOf('July Periodic') + 0.5)
}

/** What a committee (or one official's committees) still owed in its latest report: Schedule N's owed amounts there, summed. */
export function owedFromReports(rows: ReportScheduleRow[]): { amount: number; report: string } | null {
  const reported = rows.filter((r) => r.election_year && r.filing_desc && r.filing_sched_abbrev)
  if (reported.length === 0) return null
  const latest = Math.max(...reported.map(reportRank))
  const inLatest = reported.filter((r) => reportRank(r) === latest)
  const amount = Math.round(inLatest.filter((r) => r.filing_sched_abbrev === 'N').reduce((s, r) => s + (parseFloat(r.still_owed ?? '0') || 0), 0) * 100) / 100
  return { amount, report: `${inLatest[0].election_year} ${inLatest[0].filing_desc}` }
}

function daysToElectionFor(nextElection: string | null): number | null {
  if (!nextElection) return null
  const ms = new Date(`${nextElection}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()
  return Math.round(ms / (1000 * 60 * 60 * 24))
}

function yearsClause(startYear: number, endYear: number): string {
  const years: string[] = []
  for (let y = startYear; y <= endYear; y++) years.push(`'${y}'`)
  return years.join(',')
}


export async function fetchCampaignSnapshots(
  officials: CampaignOfficial[],
  startYear: number,
  endYear: number
): Promise<Record<string, CampaignSnapshot>> {
  const allFilerIDs = Array.from(new Set(officials.flatMap((o) => o.filerIDs.map((f) => f.filerID))))
  if (allFilerIDs.length === 0) return {}
  const inClause = allFilerIDs.map((id) => `'${id}'`).join(',')
  const years = yearsClause(startYear, endYear)

  const raisedURL = openDataURL('4j2b-6a2j', {
    '$select': 'filer_id,filing_sched_abbrev,sum(org_amt) as amount,max(sched_date) as last_reported',
    '$where': `filer_id in (${inClause}) and election_year in(${years}) and filing_sched_abbrev in('A','B','C','G')`,
    '$group': 'filer_id,filing_sched_abbrev',
  })

  const latestYearURL = openDataURL('e9ss-239a', {
    '$select':
      'filer_id,election_year,filing_sched_abbrev,sum(org_amt) as amount,max(sched_date) as last_reported,count(*) as row_count',
    '$where': `filer_id in (${inClause}) and election_year in(${years})`,
    '$group': 'filer_id,election_year,filing_sched_abbrev',
  })

  // Full window here (not scoped to endYear) — grouped by election_year too, so both the
  // current-cycle breakdown AND the by-year historical breakdown can come from one query.
  const typeBreakdownURL = openDataURL('4j2b-6a2j', {
    '$select': 'filer_id,election_year,cntrbr_type_desc,sum(org_amt) as amount,count(*) as row_count',
    '$where': `filer_id in (${inClause}) and election_year in(${years}) and filing_sched_abbrev in('A','B','C')`,
    '$group': 'filer_id,election_year,cntrbr_type_desc',
  })

  // Schedule I = Loans Received (new money that period, safe to sum across years). Neither this
  // nor schedule N below exist in the itemized-contributions dataset (4j2b-6a2j) for these
  // filers — both must hit e9ss-239a, the per-filing aggregate dataset.
  const loanReceivedURL = openDataURL('e9ss-239a', {
    '$select': 'filer_id,sum(org_amt) as amount',
    '$where': `filer_id in (${inClause}) and election_year in(${years}) and filing_sched_abbrev='I'`,
    '$group': 'filer_id',
  })

  // Schedule N = Outstanding Liabilities/Loans. Every report repeats the loans and bills still
  // open, one row each, so the balance is the sum of N in the committee's latest report: not a
  // sum across reports, and not the largest single row. Every report is listed, N or not, so a
  // latest report with nothing owed reads as zero. owedFromReports does the arithmetic, the same
  // as etl/build_campaign_totals.py.
  const outstandingLoanURL = openDataURL('e9ss-239a', {
    '$select': 'filer_id,election_year,filing_desc,filing_sched_abbrev,sum(org_amt) as amount,sum(owed_amt) as still_owed',
    '$where': `filer_id in (${inClause}) and election_year in(${years})`,
    '$group': 'filer_id,election_year,filing_desc,filing_sched_abbrev',
  })

  // Schedule G by who sent it, so money moved between one official's own committees (an old one
  // and a new one the card combines) is not counted a second time. The same rule as
  // etl/build_campaign_totals.py, internal_transfers.
  const transfersBySenderURL = openDataURL('e9ss-239a', {
    '$select': 'filer_id,flng_ent_name,flng_ent_first_name,flng_ent_last_name,sum(org_amt) as amount',
    '$where': `filer_id in (${inClause}) and election_year in(${years}) and filing_sched_abbrev='G'`,
    '$group': 'filer_id,flng_ent_name,flng_ent_first_name,flng_ent_last_name',
  })

  const [raisedRows, latestYearRows, typeBreakdownRows, loanReceivedRows, outstandingLoanRows, transferSenderRows] = await Promise.all([
    fetchOpenData<SocrataAggRow>(raisedURL),
    fetchOpenData<SocrataAggRow>(latestYearURL),
    fetchOpenData<{ filer_id: string; election_year?: string; cntrbr_type_desc?: string; amount?: string; row_count?: string }>(typeBreakdownURL),
    fetchOpenData<{ filer_id: string; amount?: string }>(loanReceivedURL),
    fetchOpenData<ReportScheduleRow>(outstandingLoanURL),
    fetchOpenData<TransferSenderRow>(transfersBySenderURL),
  ])

  const directByFiler: Record<string, number> = {}
  const transfersByFiler: Record<string, number> = {}
  const lastReportedByFiler: Record<string, string> = {}

  for (const row of raisedRows) {
    const amount = parseFloat(row.amount ?? '0') || 0
    const schedule = (row.filing_sched_abbrev ?? '').toUpperCase()
    if (['A', 'B', 'C'].includes(schedule)) {
      directByFiler[row.filer_id] = (directByFiler[row.filer_id] ?? 0) + amount
    } else if (schedule === 'G') {
      transfersByFiler[row.filer_id] = (transfersByFiler[row.filer_id] ?? 0) + amount
    }
    if (row.last_reported && (!lastReportedByFiler[row.filer_id] || row.last_reported > lastReportedByFiler[row.filer_id])) {
      lastReportedByFiler[row.filer_id] = row.last_reported
    }
  }

  const latestYearRowsByFiler: Record<string, SocrataAggRow[]> = {}
  for (const row of latestYearRows) {
    if (row.election_year !== `${endYear}`) continue
    latestYearRowsByFiler[row.filer_id] = [...(latestYearRowsByFiler[row.filer_id] ?? []), row]
  }

  const typeRowsByFiler: Record<string, { election_year?: string; cntrbr_type_desc?: string; amount?: string; row_count?: string }[]> = {}
  for (const row of typeBreakdownRows) {
    typeRowsByFiler[row.filer_id] = [...(typeRowsByFiler[row.filer_id] ?? []), row]
  }

  function buildTypeBreakdown(
    rows: { cntrbr_type_desc?: string; amount?: string; row_count?: string }[]
  ): ContributorTypeAmount[] {
    const typeTotals = new Map<string, { amount: number; donorCount: number }>()
    for (const row of rows) {
      const bucket = contributorTypeBucket(row.cntrbr_type_desc)
      const existing = typeTotals.get(bucket) ?? { amount: 0, donorCount: 0 }
      existing.amount += parseFloat(row.amount ?? '0') || 0
      existing.donorCount += parseInt(row.row_count ?? '0', 10) || 0
      typeTotals.set(bucket, existing)
    }
    return Array.from(typeTotals.entries())
      .map(([type, { amount, donorCount }]) => ({ type, amount, donorCount }))
      .sort((a, b) => b.amount - a.amount)
  }

  const loanReceivedByFiler: Record<string, number> = {}
  for (const row of loanReceivedRows) {
    loanReceivedByFiler[row.filer_id] = parseFloat(row.amount ?? '0') || 0
  }


  const result: Record<string, CampaignSnapshot> = {}
  for (const official of officials) {
    const ids = official.filerIDs.map((f) => f.filerID)
    const direct = ids.reduce((sum, id) => sum + (directByFiler[id] ?? 0), 0)
    const transfers = ids.reduce((sum, id) => sum + (transfersByFiler[id] ?? 0), 0)
    const lastReported = ids.map((id) => lastReportedByFiler[id]).filter(Boolean).sort().at(-1) ?? null

    const latestRows = ids.flatMap((id) => latestYearRowsByFiler[id] ?? [])
    let latestYear: LatestYearSnapshot | null = null
    if (latestRows.length > 0) {
      const direct2 = latestRows.reduce(
        (sum, r) => (['A', 'B', 'C'].includes((r.filing_sched_abbrev ?? '').toUpperCase()) ? sum + (parseFloat(r.amount ?? '0') || 0) : sum),
        0
      )
      const transfers2 = latestRows.reduce(
        (sum, r) => ((r.filing_sched_abbrev ?? '').toUpperCase() === 'G' ? sum + (parseFloat(r.amount ?? '0') || 0) : sum),
        0
      )
      const filingAmount = latestRows.reduce((sum, r) => sum + (parseFloat(r.amount ?? '0') || 0), 0)
      const rowCount = latestRows.reduce((sum, r) => sum + (parseInt(r.row_count ?? '0', 10) || 0), 0)
      const schedules = Array.from(new Set(latestRows.map((r) => (r.filing_sched_abbrev ?? '').toUpperCase()).filter(Boolean))).sort().join(', ')
      const latestReportedDate = latestRows.map((r) => r.last_reported).filter(Boolean).sort().at(-1) ?? null
      latestYear = { direct: direct2, transfers: transfers2, filingAmount, rowCount, schedules, lastReported: latestReportedDate }
    }

    const allTypeRows = ids.flatMap((id) => typeRowsByFiler[id] ?? [])
    const currentCycleRows = allTypeRows.filter((r) => r.election_year === `${endYear}`)
    const contributorTypeBreakdown = buildTypeBreakdown(currentCycleRows)
    const donorCount = contributorTypeBreakdown.reduce((sum, t) => sum + t.donorCount, 0)
    const currentCycleRaised = contributorTypeBreakdown.reduce((sum, t) => sum + t.amount, 0)

    const rowsByYear = new Map<string, typeof allTypeRows>()
    for (const row of allTypeRows) {
      if (row.election_year === `${endYear}`) continue
      const year = row.election_year ?? 'Unknown'
      rowsByYear.set(year, [...(rowsByYear.get(year) ?? []), row])
    }
    const historicalByYear: YearBreakdown[] = Array.from(rowsByYear.entries())
      .map(([year, rows]) => {
        const typeBreakdown = buildTypeBreakdown(rows)
        const yearRaised = typeBreakdown.reduce((sum, t) => sum + t.amount, 0)
        const yearDonorCount = typeBreakdown.reduce((sum, t) => sum + t.donorCount, 0)
        return {
          year,
          raised: yearRaised,
          donorCount: yearDonorCount,
          avgDonationPerDonor: yearDonorCount > 0 ? yearRaised / yearDonorCount : null,
          typeBreakdown,
        }
      })
      .sort((a, b) => b.year.localeCompare(a.year))

    const loanReceived = ids.reduce((sum, id) => sum + (loanReceivedByFiler[id] ?? 0), 0)
    const outstanding = owedFromReports(outstandingLoanRows.filter((r) => ids.includes(r.filer_id)))

    const internal = internalTransfers(transferSenderRows.filter((r) => ids.includes(r.filer_id)), official.filerIDs.map((f) => f.committeeName))
    const scheduleTotal = (s: string) =>
      Math.round(outstandingLoanRows.filter((r) => ids.includes(r.filer_id) && r.filing_sched_abbrev === s).reduce((t, r) => t + (parseFloat(r.amount ?? '0') || 0), 0) * 100) / 100
    const outside = Math.round((transfers - internal) * 100) / 100
    result[official.name] = {
      raised: direct + outside,
      directContributions: direct,
      transfersIn: outside,
      internalTransfers: internal,
      inKind: scheduleTotal('D'),
      refunds: scheduleTotal('M'),
      lastReported,
      latestYear,
      donorCount,
      avgDonationPerDonor: donorCount > 0 ? currentCycleRaised / donorCount : null,
      contributorTypeBreakdown,
      loanAmount: loanReceived > 0 ? loanReceived : null,
      outstandingLoanAmount: outstanding && outstanding.amount > 0 ? outstanding.amount : null,
      outstandingLoanYear: outstanding?.report ?? null,
      historicalByYear,
      petrocelliContributions: null,       // populated by fetchAllWatchContributions after the main fetch
      scottPointeContributions: null,
      sandyPondContributions: null,
      candidateFamilyContributions: null,
    }
  }

  return result
}

// Riverhead Town-race contribution limits under NY Election Law § 14-114, computed by
// the Business Council of NYS from the registered-voter-count formula (most donors:
// registered voters x $0.05, minimum $1,000; family donors: the greater of registered
// voters x $0.25 or $1,250). Published August 2022, so it reflects that cycle's
// registered-voter count, not necessarily the current one — voter rolls (and therefore
// these dollar caps) shift over time, so treat this as a concrete recent reference point
// rather than this exact cycle's number. Confirm the current figure with the Suffolk
// County Board of Elections' own Comprehensive Limits Report before relying on it.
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
