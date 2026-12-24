// One person's committees in full, fetched from New York State's open data when a reader asks for donors, years or newer
// figures (components/CampaignExplorer.tsx). It takes two requests: every report added up by schedule, and every gift. The
// figures are worked out as etl/build_campaign_totals.py works out the stored ones, so the two can't disagree.

import { donorList, isOwnGift, type DonorList, type GiftRow } from './campaign-donors'
import { fetchOpenData, giverOf, openDataURL, plainName, reportRank, type CampaignFigures, type CampaignOfficial, type Givers } from './campaign-finance'

/** One committee's entries in one report, schedule and type of contributor, added up. */
export type ReportRow = {
  filer_id?: string
  election_year?: string
  filing_desc?: string
  r_amend?: string
  filing_sched_abbrev?: string
  cntrbr_type_desc?: string
  amount?: string
  still_owed?: string
  row_count?: string
  last_date?: string
}

export type CampaignReport = { committee: string; name: string; amended: boolean; entries: number; through: string | null }
/** One year of reports: the contributions in them, who gave, and the reports themselves, newest first. */
export type CampaignYear = { year: string; raised: number; gifts: number; givers: Givers; reports: CampaignReport[] }
export type CampaignRecord = { figures: CampaignFigures; years: CampaignYear[]; donors: DonorList }

const cents = (n: number) => Math.round(n * 100) / 100
const CONTRIBUTIONS = ['A', 'B', 'C']
/** Not entries of their own: N repeats what is owed in every report, and O splits contributions already counted. */
const REPEATED = ['N', 'O']

export function campaignRecord(rows: ReportRow[], gifts: GiftRow[], official: Pick<CampaignOfficial, 'name' | 'filerIDs'>, endYear: number): CampaignRecord {
  const add = (some: ReportRow[], field: 'amount' | 'still_owed' = 'amount') => cents(some.reduce((t, r) => t + (Number(r[field] ?? 0) || 0), 0))
  const count = (some: ReportRow[]) => some.reduce((t, r) => t + (Number(r.row_count ?? 0) || 0), 0)
  const on = (some: ReportRow[], ...schedules: string[]) => some.filter((r) => schedules.includes(r.filing_sched_abbrev ?? ''))
  const latest = (some: ReportRow[]) => some.map((r) => r.last_date?.slice(0, 10)).filter((d): d is string => !!d).sort().at(-1) ?? null
  const ownGifts = gifts.filter((g) => isOwnGift(g, official))
  const giversOf = (some: ReportRow[], year?: string) => {
    const by = (who: string) => add(on(some, ...CONTRIBUTIONS).filter((r) => giverOf(r.filing_sched_abbrev, r.cntrbr_type_desc) === who))
    const own = ownGifts.filter((g) => !year || g.election_year === year).reduce((t, g) => t + (Number(g.org_amt ?? 0) || 0), 0)
    return { people: cents(by('people') - own), family: cents(by('family') + own), corporations: by('corporations'), groups: by('groups') }
  }

  // Transfers from the official's own other or earlier committee are money moved, not newly raised.
  const own = new Set(official.filerIDs.map((f) => plainName(f.committeeName)))
  const internalTransfers = cents(gifts
    .filter((g) => g.filing_sched_abbrev === 'G' && own.has(plainName(g.flng_ent_name || `${g.flng_ent_first_name ?? ''} ${g.flng_ent_last_name ?? ''}`)))
    .reduce((t, g) => t + (Number(g.org_amt ?? 0) || 0), 0))
  const transfersIn = cents(add(on(rows, 'G')) - internalTransfers)

  const last = Math.max(0, ...rows.map((r) => reportRank(r.election_year, r.filing_desc)))
  const lastReport = rows.filter((r) => reportRank(r.election_year, r.filing_desc) === last)
  const cycle = on(rows, ...CONTRIBUTIONS).filter((r) => r.election_year === String(endYear))
  const figures: CampaignFigures = {
    raised: cents(add(on(rows, ...CONTRIBUTIONS)) + transfersIn),
    givers: giversOf(rows),
    transfersIn,
    internalTransfers,
    inKind: add(on(rows, 'D')),
    refunds: add(on(rows, 'M')),
    lastContribution: latest(on(rows, ...CONTRIBUTIONS, 'G')),
    loansReceived: add(on(rows, 'I')),
    owed: add(on(lastReport, 'N'), 'still_owed'),
    owedReport: lastReport.length ? `${lastReport[0].election_year} ${lastReport[0].filing_desc}` : null,
    cycleRaised: add(cycle),
    cycleItems: count(cycle),
  }

  const committee = Object.fromEntries(official.filerIDs.map((f) => [f.filerID, f.committeeName]))
  const years = Array.from(new Set(rows.map((r) => r.election_year ?? ''))).sort().reverse().map((year): CampaignYear => {
    const inYear = rows.filter((r) => r.election_year === year), given = on(inYear, ...CONTRIBUTIONS)
    const reports = Array.from(new Set(inYear.map((r) => `${r.filer_id}|${r.filing_desc}`))).map((key) => {
      const some = inYear.filter((r) => `${r.filer_id}|${r.filing_desc}` === key), entries = some.filter((r) => !REPEATED.includes(r.filing_sched_abbrev ?? ''))
      return { committee: committee[some[0].filer_id ?? ''] ?? '', name: some[0].filing_desc ?? 'Unnamed', amended: some.some((r) => r.r_amend === 'Y'), entries: count(entries), through: latest(entries) }
    }).sort((a, b) => reportRank(year, b.name) - reportRank(year, a.name) || a.committee.localeCompare(b.committee))
    return { year, raised: add(given), gifts: count(given), givers: giversOf(inYear, year), reports }
  })
  return { figures, years, donors: donorList(gifts, official) }
}

export async function fetchCampaignRecord(official: CampaignOfficial, startYear: number, endYear: number): Promise<CampaignRecord> {
  const quoted = (values: (string | number)[]) => values.map((v) => `'${v}'`).join(',')
  const where = `filer_id in(${quoted(official.filerIDs.map((f) => f.filerID))}) and election_year in(${quoted(Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i))})`
  const by = 'filer_id,election_year,filing_desc,r_amend,filing_sched_abbrev,cntrbr_type_desc'
  const [rows, gifts] = await Promise.all([
    fetchOpenData<ReportRow>(openDataURL('e9ss-239a', { $select: `${by},sum(org_amt) as amount,sum(owed_amt) as still_owed,count(*) as row_count,max(sched_date) as last_date`, $where: where, $group: by })),
    fetchOpenData<GiftRow>(openDataURL('e9ss-239a', {
      $select: 'flng_ent_name,flng_ent_first_name,flng_ent_last_name,flng_ent_add1,org_amt,filing_sched_abbrev,cntrbr_type_desc,election_year',
      $where: `${where} and filing_sched_abbrev in('A','B','C','G')`,
    })),
  ])
  return campaignRecord(rows.filter((r) => r.election_year && r.filing_desc && r.filing_sched_abbrev), gifts, official, endYear)
}
