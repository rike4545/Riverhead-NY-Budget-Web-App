// What a part-year 2026 does to a full-year 2027.
//
// THE MECHANISM. A person hired in September draws four months of pay in 2026,
// but the appropriation line carrying them is a FULL-YEAR line. The 2027 budget
// has to fund twelve months of the same person on the same line. Nothing in the
// 2026 adopted budget shows that increase, and nothing in the resolution that
// hired them shows it either. The same thing runs in reverse for a departure: a
// retirement effective in September saves four months in 2026 and a full year in
// 2027. Turnover compounds it — a seat vacated and refilled inside one year can
// charge one line for two people's part-years plus any payout, so that year's
// spending on the line is a poor guide to what the next year needs.
//
// WHAT THIS PAGE CAN AND CANNOT COUNT. The Fiscal Impact Statement names the
// appropriation account an appointment is charged to and never the salary. The
// resolution's own RESOLVED clause usually does: "sets his salary at Group 6,
// Step 4A ... which is $57,912.70 per annum", with the date the job starts.
// etl/parse_fiscal_impact.py reads those words (personnel_terms) and
// etl/build_resolution_events.py lists them, so the hire side is priced here
// wherever a resolution states an annual salary and a start date. Hourly and
// seasonal hires, contract-rate promotions and hires with no stated start are
// counted, not priced.

import fiscalIndex from '../public/data/meetings/fiscal-index.json'
import eventsDoc from '../public/data/meetings/resolution-events.json'
import { lookupAccount, type StatementAccount } from './account-lookup'
import { inWindow, sworn, savingEstimate } from './retirement-actuals-2026'

type Res = {
  number: string | null
  title: string
  category: string
  amount: number | null
  funding?: { accounts?: StatementAccount[] } | null
  vote: { adopted: boolean | null } | null
}
type Meeting = { meetingDate: string; resolutions: Res[] }

/** 2026's meetings only: what the Board votes in 2027 is not part of the 2026 record this page carries forward. */
const during2026 = (date: string | null | undefined) => (date ?? '').startsWith('2026-')
const meetings: Meeting[] = (fiscalIndex.meetings as string[]).filter((slug) => during2026(slug)).map(
  (slug) => require(`../public/data/meetings/${slug}-fiscal.json`) as Meeting,
)

const personnel = meetings.flatMap((m) =>
  m.resolutions
    .filter((r) => r.category === 'personnel')
    .map((r) => ({
      month: m.meetingDate.slice(0, 7),
      meetingDate: m.meetingDate,
      title: r.title,
      number: r.number,
      amount: r.amount,
      accounts: (r.funding?.accounts ?? []).filter((a) => a.kind === 'appropriation'),
    })),
)


/**
 * The gap this site cannot close from the record.
 *
 * The Board is told which line an appointment charges and never what it costs.
 * That is not a parsing limitation — the form has no field for it.
 */
export const whatTheFormOmits = {
  personnelResolutions: personnel.length,
  namingAnAccount: personnel.filter((p) => p.accounts.length > 0).length,
  namingAnAmount: personnel.filter((p) => p.amount !== null).length,
  namingBoth: personnel.filter((p) => p.accounts.length > 0 && p.accounts.some((a) => a.amount)).length,
  note:
    'The Fiscal Impact Statement asks for the appropriation account to be charged, and Riverhead fills it in. It does not ask what the appointment pays. The resolution itself usually does, in its RESOLVED clause, which is where this page reads the salary from.',
}



/** Payroll lines the 2026 record touches more than once — where turnover lands. */
export const linesWithRepeatedActions = (() => {
  const hits = new Map<string, number>()
  for (const p of personnel) {
    for (const a of p.accounts) hits.set(a.code, (hits.get(a.code) ?? 0) + 1)
  }
  return Array.from(hits.entries())
    .filter(([, n]) => n > 1)
    .map(([code, actions]) => {
      const match = lookupAccount(code)
      return {
        code,
        actions,
        line: match.status === 'matched' ? match.lineName : null,
        department: match.status === 'matched' ? match.department : null,
        fund: match.status === 'matched' ? match.fundName : null,
        adopted2026: match.status === 'matched' ? match.adopted2026 : null,
      }
    })
    .sort((a, b) => b.actions - a.actions)
})()

// ── Sworn retirements ───────────────────────────────────────────────────────
//
// Each resolution quotes the retiree's letter, which gives the day the retirement
// takes effect (resolution-events.json carries it), and the saving per sworn
// retirement is derived from the contract step schedule. So the part 2026 caught
// and the part 2027 adds are worked out from the days themselves.

/** The share of a year still to come on a date: all of it before the year starts, none after it ends. */
function shareLeft(iso: string, year: number): number {
  const start = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
  const end = Date.UTC(year + 1, 0, 1)
  return Math.max(0, Math.min(1, (end - start) / (365 * 86_400_000)))
}

/** The day each departure took effect, by resolution, where the resolution gives one. */
const leftOn = new Map(
  (eventsDoc.events as unknown as HireEvent[]).filter((e) => e.group === 'departure' && e.number && e.effective).map((e) => [e.number, e.effective as string]),
)

export const retirementAnnualisation = (() => {
  const full = savingEstimate.annualFromSworn
  const each = sworn.length ? full / sworn.length : 0
  const days = sworn.map((r) => leftOn.get(r.number) ?? r.meetingDate)
  const in2026 = days.reduce((s, day) => s + each * shareLeft(day, 2026), 0)
  return {
    fullYearSaving: full,
    swornCount: sworn.length,
    /** How many of them a resolution dates; any other would be dated by its meeting. */
    datedByResolution: sworn.filter((r) => leftOn.has(r.number)).length,
    first: [...days].sort()[0] ?? null,
    last: [...days].sort().slice(-1)[0] ?? null,
    caught2026: Math.round(in2026),
    increment2027: Math.round(full - in2026),
    counterweight:
      'This runs the other way if the seats are slow to fill. The per-retirement figure is a steady-state number that already nets a replacement at the entry step, so a seat left empty saves more than it says in the months it stays empty, and 2027 gives that back once the seat is filled.',
  }
})()

// ── The hire side, from the resolutions' own words ───────────────────────────
//
// A new hire the Board set at an annual salary, starting on a stated 2026 date,
// costs that salary for the part of 2026 left and the whole of it in 2027. The
// difference is what 2027 carries that 2026 did not. Raises the 2027 contracts
// add on top are modeled elsewhere; this uses the rate the resolution set.
type HireEvent = {
  meeting: string
  number: string | null
  title: string | null
  kind: string
  group: string
  position?: string | null
  effective?: string | null
  through?: string | null
  partTime?: boolean
  people?: number | null
  /** How many of them were new to the salaried staff, where a person has read the vote. */
  newStaff?: number
  /** The salaried job they left for this one: a move, not a hire. */
  fromPosition?: string | null
  /** Appointed, but on unpaid leave until the police academy's next class. */
  onLeave?: number
  /** The day the pay starts, where the resolution puts the person on unpaid leave until then. */
  paidFrom?: string | null
  pay?: { basis: string; amount: number | null; group?: string; step?: string; schedule?: string } | null
  account?: { code: string; name: string | null; fund: string | null } | null
}
const hireEvents = (eventsDoc.events as unknown as HireEvent[]).filter((e) => e.group === 'hire' && during2026(e.meeting))
const NEW_HIRES = new Set(['appointment', 'rehire'])
/** Someone the Board moved from one salaried Town job to another is already in the budget, so only the rest are hires. */
const isNewHire = (e: HireEvent) => NEW_HIRES.has(e.kind) && !e.fromPosition && e.newStaff !== 0


export const hireAnnualisation = (() => {
  const newHires = hireEvents.filter(isNewHire)
  const priceable = newHires.filter(
    (e) => e.pay?.basis === 'annual' && e.pay.amount && e.effective?.startsWith('2026') && !e.through && !e.partTime,
  )
  const rows = priceable
    .map((e) => {
      const people = e.newStaff ?? e.people ?? 1
      const full = (e.pay!.amount as number) * people
      const in2026 = full * shareLeft((e.paidFrom ?? e.effective) as string, 2026)
      return {
        number: e.number,
        position: e.position ?? null,
        effective: e.effective as string,
        people,
        salary: e.pay!.amount as number,
        step: e.pay?.group && e.pay?.step ? `Group ${e.pay.group}, Step ${e.pay.step}` : null,
        account: e.account?.code ?? null,
        fullYear: Math.round(full),
        in2026: Math.round(in2026),
        carriedInto2027: Math.round(full - in2026),
      }
    })
    .sort((a, b) => a.effective.localeCompare(b.effective))
  const sum = (k: 'fullYear' | 'in2026' | 'carriedInto2027') => rows.reduce((s, r) => s + r[k], 0)
  const unpriced = newHires.filter((e) => !priceable.includes(e))
  return {
    rows,
    people: rows.reduce((s, r) => s + r.people, 0),
    fullYear: sum('fullYear'),
    in2026: sum('in2026'),
    carriedInto2027: sum('carriedInto2027'),
    secondHalf: rows.filter((r) => r.effective >= '2026-07-01'),
    unpriced: {
      total: unpriced.length,
      hourly: unpriced.filter((e) => e.pay?.basis === 'hourly').length,
      contract: unpriced.filter((e) => e.pay?.basis === 'contract' || e.pay?.basis === 'set-elsewhere').length,
      noChange: unpriced.filter((e) => e.pay?.basis === 'no-change' || e.pay?.basis === 'unpaid').length,
      temporary: unpriced.filter((e) => e.pay?.basis === 'annual' && (e.through || e.partTime)).length,
      noRateOrDate: unpriced.filter((e) => !e.pay || (e.pay.basis === 'annual' && !e.effective?.startsWith('2026'))).length,
    },
    note:
      'Each hire here is a 2026 appointment the Board set at an annual salary with a stated start date, priced at that salary for the rest of 2026 and for all of 2027. ' +
      'It shows what the hires cost in each year, not whether the 2027 budget funds the seats: most fill positions the budget already carries. ' +
      'Someone the Board moved from one salaried Town job to another isn’t counted as a hire. ' +
      'Hourly, seasonal and temporary hires, contract-rate promotions and appointments with no stated start are counted but not priced.',
  }
})()

// ── Civilian departures, priced at the title's January salary ───────────────
//
// A resignation, termination or civilian retirement names a title, never a
// salary, so each year-round one is priced at the median salary the January
// 2026 salary resolutions set for that title (resolution-events.json carries it
// as estimatedSalary). Sworn retirements are left out: retirementAnnualisation
// above prices them from the contract steps. Each is dated by the day its
// resolution gives, or by the meeting where it gives none. Someone gone before
// January 1, 2026 is left out: 2026 already carried the whole of that saving.
type DepartureEvent = HireEvent & { estimatedSalary?: { amount: number; basis: string; holders: number | null } }
const SWORN_TITLE = /police|detective|sergeant|lieutenant|captain/i
const departures = (eventsDoc.events as unknown as DepartureEvent[]).filter(
  (e) => e.group === 'departure' && during2026(e.meeting) && (e.effective ?? e.meeting) >= '2026-01-01',
)

export const departureAnnualisation = (() => {
  const civilian = departures.filter((e) => !SWORN_TITLE.test(e.position ?? ''))
  const priceable = civilian.filter((e) => e.estimatedSalary && !e.partTime)
  const rows = priceable
    .map((e) => {
      const dated = e.effective ?? e.meeting
      const full = e.estimatedSalary!.amount
      const in2026 = full * shareLeft(dated, 2026)
      return {
        number: e.number,
        kind: e.kind,
        position: e.position ?? null,
        date: dated,
        dateIsMeeting: !e.effective,
        salary: full,
        fullYear: Math.round(full),
        in2026: Math.round(in2026),
        // Someone who leaves in January 2027 saves the rest of 2027, not all of it.
        carriedInto2027: Math.round(full * shareLeft(dated, 2027) - in2026),
      }
    })
    .sort((a, b) => a.date.localeCompare(b.date))
  const sum = (k: 'fullYear' | 'in2026' | 'carriedInto2027') => rows.reduce((s, r) => s + r[k], 0)
  return {
    rows,
    count: rows.length,
    fullYear: sum('fullYear'),
    in2026: sum('in2026'),
    carriedInto2027: sum('carriedInto2027'),
    datedByMeeting: rows.filter((r) => r.dateIsMeeting).length,
    swornLeftOut: departures.length - civilian.length,
    unpriced: civilian.length - rows.length,
    note:
      'Each row is a 2026 civilian resignation, termination or retirement of a year-round employee, priced at the median salary the January 2026 salary resolutions set for the title. ' +
      'The resolutions name no salary for the person who left, so this is the going rate for the seat, not that person’s pay. ' +
      'Each is dated by the day its resolution gives, or by the meeting where it gives none. ' +
      'It is a saving only while the seat stays empty: a replacement hire shows up on the hire side above, and the two net. ' +
      'Part-time posts and titles not on the January salary list are counted, not priced.',
  }
})()

/** The 2026 salaried headcount by title: January's salary resolutions, then each adopted hire, departure and move. */
export const headcount = eventsDoc.headcount

/** What 2027 carries from 2026's staff changes, hires less civilian departures, before sworn retirements. */
export const netStaffChange2027 = hireAnnualisation.carriedInto2027 - departureAnnualisation.carriedInto2027

/** When the year-round staff hired in 2026 started, which decides how much carries into 2027. */
export const appointmentTiming = (() => {
  // Only year-round jobs, counted in people and dated by the start the resolution states, or the meeting where it states none.
  // Hourly and seasonal staff are left out: many are hired from an attached list whose length the resolution doesn't give.
  const AS_STAFF = new Set(['hourly', 'unpaid', 'no-change'])
  const hires = hireEvents.filter((e) => isNewHire(e) && e.position && !e.partTime && !AS_STAFF.has(e.pay?.basis ?? '') && (e.meeting ?? '').startsWith('2026'))
  const starts = hires.map((e) => ({ day: e.effective ?? e.meeting, people: e.newStaff ?? e.people ?? 1 }))
  const count = (from: string, before: string) => starts.filter((x) => x.day >= from && x.day < before).reduce((s, x) => s + x.people, 0)
  const total = starts.reduce((s, x) => s + x.people, 0)
  const firstHalf = count('2026-01-01', '2026-07-01')
  const later = count('2027-01-01', '2028-01-01')
  const h = hireAnnualisation
  const r = retirementAnnualisation
  const usd0 = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
  const compare = `${h.carriedInto2027 > r.increment2027 ? 'more' : 'less'} than the ${usd0(r.increment2027)} the sworn retirements save running the other way`
  return {
    total,
    firstHalf,
    secondHalf: total - firstHalf - later,
    /** Hired in 2026 to start in 2027, which carries the whole of their pay. */
    startIn2027: later,
    reading:
      `The ${h.people} people the Board hired at an annual salary cost ${usd0(h.in2026)} in 2026 and ${usd0(h.fullYear)} in a full year, ` +
      `so 2027 carries ${usd0(h.carriedInto2027)} more for the same people: ${compare}.`,
  }
})()

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const monthOf = (iso: string | null) => (iso ? MONTHS[Number(iso.slice(5, 7)) - 1] : '')

export const bothDirections = {
  headline: 'Part-year 2026, full-year 2027, and it runs both ways',
  body:
    `Two things in the 2026 record change size in 2027 without anyone voting on them again. ` +
    `${appointmentTiming.secondHalf} of the ${appointmentTiming.total} year-round staff hired in 2026 started in the second half of the year, ` +
    `and each will draw a full twelve months from the same appropriation line next year. Running against that, ` +
    `${sworn.length} sworn retirements took effect between ${monthOf(retirementAnnualisation.first)} and ${monthOf(retirementAnnualisation.last)}, so 2027 is the first budget to carry the ` +
    `whole of that saving rather than a part of it. The retirements are priced from the contract step schedule; the ` +
    `arrivals, where a resolution sets an annual salary and a start date, from the salary it sets.`,
  windowRetirements: inWindow.length,
}

export const limits = [
  'The hire side is priced only where a resolution states an annual salary and a 2026 start date; hourly, seasonal and temporary hires, contract-rate promotions and appointments with no stated start are counted, not priced. The salary is the rate the resolution set, before any 2027 raise.',
  'Civilian departures are priced at the median January 2026 salary for the title, not the departing person’s pay, which the resolutions do not state. Titles not on the January salary list (a title created later in the year, or an hourly post) and part-time posts are counted, not priced.',
  'The headcount starts from the January 2026 salary resolutions and moves each title by the hires, departures and promotions the Board adopted, each checked against the resolution’s own words. It misses a change made without a resolution.',
  'Repeated actions on one payroll line are a signal of turnover, not proof of it: a line can be named twice for two different seats in the same department.',
  'Nothing here covers contractual step movement or an across-the-board raise. Those are separate 2027 pressures and are modeled elsewhere on this site.',
]
