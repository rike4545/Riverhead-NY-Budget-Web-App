// The people and committees on /campaign-finance/, put together from three files:
//
//   campaign-finance.json         facts typed by hand: name, committees (filer
//                                 IDs), salary, photo and notes
//   office-terms.json             who holds which office and until when, so a term,
//                                 the next election and the years someone served are
//                                 never typed on this page
//   campaign-finance-totals.json  figures built from the State's data by
//                                 etl/build_campaign_totals.py on every data refresh
//
// The refresh never rewrites the hand-typed file, and a hand edit never touches a
// figure. Each card shows the stored figures until a visitor presses Refresh.

import facts from '../public/data/campaign-finance.json'
import totalsJson from '../public/data/campaign-finance-totals.json'
import type { CampaignFilerRef, CampaignOfficial } from './campaign-finance'
import { BUILT, OFFICES, TERMS, ballotDay, boardYearsText, inOffice, longDate, nextTerm, termYears, type Term } from './office-terms'

export type CommitteeTotals = {
  filerIDs: string[]
  raised: number
  directContributions: number
  transfersIn: number
  internalTransfers: number
  inKind: number
  refunds: number
  lastContribution: string | null
  loansReceived: number
  owed: number
  owedReport: string | null
  cycleRaised: number
  cycleItems: number
}

const totals = totalsJson as unknown as {
  source: { label: string; url: string }
  fetchedOn: string
  window: [number, number]
  committees: Record<string, CommitteeTotals>
}

type Facts = {
  name: string
  /** The surname in office-terms.json; a party committee has none. */
  last?: string
  /** The Town's own title for a Board seat; the other offices take theirs from office-terms.json. */
  office?: string
  isPartyCommittee?: boolean
  salary?: number
  salaryBudgeted?: number
  salaryNote?: string
  photoUrl?: string
  filerIDs: CampaignFilerRef[]
  note: string
}

type Standing = Pick<CampaignOfficial, 'group' | 'office' | 'earlier' | 'termStarts' | 'termEnds' | 'nextElection' | 'currentlyServing' | 'termYears' | 'nextTermStarts' | 'nextTermEnds' | 'nextTermYears' | 'nextTermStatus'>
const NO_TERM = { earlier: null, termStarts: null, termEnds: null, nextElection: null, currentlyServing: false }
const onBoard = (t: Term) => t.office === 'supervisor' || t.office === 'council'

/**
 * Someone with no term on the day of this build: a former Board member, someone whose term in another office has ended,
 * or someone whose first term is still to come. The day a term ends must never stop the site's build, so only a surname
 * with no term at all, which is a typing mistake, is an error. verify-office-terms.mjs warns about a seat with no one in it.
 */
function outOfOffice(name: string, last: string): Standing {
  const own = TERMS.filter((t) => t.last === last).sort((a, b) => a.ends.localeCompare(b.ends))
  const latest = own.filter((t) => t.ends < BUILT).at(-1)
  const coming = own.find((t) => t.starts > BUILT)
  const served = boardYearsText(last) || null
  if (coming) return { ...NO_TERM, group: onBoard(coming) ? 'board' : 'office', office: `${OFFICES[coming.office].title} from ${longDate(coming.starts)}`, earlier: served }
  if (!latest) throw new Error(`campaign-finance.json: ${name} has no term in office-terms.json`)
  if (!onBoard(latest)) return { ...NO_TERM, group: 'former', office: `Former ${OFFICES[latest.office].title}, term ended ${longDate(latest.ends)}`, earlier: served }
  return { ...NO_TERM, group: 'former', office: `Former ${served?.replace(/ (\d{4}(?:–\d{4})?)/g, ' ($1)')}` }
}

/** The office, the term and the group, from the record of who holds each office on the day of this build. */
function standing(o: Facts): Standing {
  if (o.isPartyCommittee) return { ...NO_TERM, group: 'party', office: o.office ?? 'Town party committee', currentlyServing: true }
  const last = o.last ?? ''
  const term = inOffice().find((t) => t.last === last)
  if (!term) return outOfOffice(o.name, last)
  const next = nextTerm(term)
  return {
    group: onBoard(term) ? 'board' : 'office',
    office: o.office ?? OFFICES[term.office].title,
    earlier: onBoard(term) ? null : boardYearsText(last) || null,
    termStarts: term.starts,
    termEnds: term.ends,
    termYears: termYears(term),
    nextElection: ballotDay(term),
    currentlyServing: true,
    ...(next && { nextTermStarts: next.starts, nextTermEnds: next.ends, nextTermYears: termYears(next), nextTermStatus: next.unofficial ? 'unofficial' : 'certified' }),
  }
}

/** Every official and committee, in the hand-typed file's order. */
export const campaignOfficials: CampaignOfficial[] = (facts.officials as Facts[]).map((o) => {
  const { last: _last, isPartyCommittee: _party, ...typed } = o
  const base = { ...typed, ...standing(o) }
  const t = totals.committees[o.name]
  // A committee the totals file does not cover yet, or someone with no committee, shows no stored figures rather than wrong ones.
  if (!t || t.filerIDs.join() !== o.filerIDs.map((f) => f.filerID).join()) {
    return { ...base, seedRaised: null, seedDirectContributions: null, seedTransfersIn: null, seedLastReported: null }
  }
  return {
    ...base,
    seedRaised: t.raised,
    seedDirectContributions: t.directContributions,
    seedTransfersIn: t.transfersIn,
    seedInternalTransfers: t.internalTransfers,
    seedInKind: t.inKind,
    seedRefunds: t.refunds,
    seedLastReported: t.lastContribution,
    seedLoansReceived: t.loansReceived,
    seedOwed: t.owed,
    seedOwedReport: t.owedReport,
    seedCycleRaised: t.cycleRaised,
    seedCycleItems: t.cycleItems,
  }
})

export const campaignFacts = { title: facts.title, intro: facts.intro, startYear: facts.campaignFilingStartYear, endYear: facts.campaignFilingEndYear }
export const totalsSource = { ...totals.source, fetchedOn: totals.fetchedOn }
