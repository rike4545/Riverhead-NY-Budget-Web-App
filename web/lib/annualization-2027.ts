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

const meetings: Meeting[] = (fiscalIndex.meetings as string[]).map(
  (slug) => require(`../public/data/meetings/${slug}-fiscal.json`) as Meeting,
)

/** NY chart of accounts object codes on the personal-services lines. */
const OBJECT = { fullTime: '101', partTime: '102', overtime: '103' } as const
const objectOf = (code: string) => code.split('-')[3] ?? ''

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

// ── The side the record does support: departures ────────────────────────────
//
// Retirements carry an effective date bounded by the incentive itself — no later
// than October 1, 2026 — and the saving per sworn retirement is already derived
// from the contract step schedule. So the 2027 increment can be bracketed, and
// bracketed is how it is reported: two bounds, not a point estimate.
const MONTHS_IN_YEAR = 12

function monthsRemainingIn2026(iso: string): number {
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))
  return Math.max(0, MONTHS_IN_YEAR - (month - 1) - day / 30)
}

export const retirementAnnualisation = (() => {
  const full = savingEstimate.annualFromSworn
  // Earliest: each retirement effective the day the Board accepted it.
  const earliestMonths = sworn.reduce((s, r) => s + monthsRemainingIn2026(r.meetingDate), 0)
  const caught2026Earliest = (full * earliestMonths) / (sworn.length * MONTHS_IN_YEAR || 1)
  // Latest: every one effective on the October 1 deadline.
  const caught2026Latest = (full * 3) / MONTHS_IN_YEAR
  return {
    fullYearSaving: full,
    swornCount: sworn.length,
    caught2026Low: Math.round(caught2026Latest),
    caught2026High: Math.round(caught2026Earliest),
    increment2027Low: Math.round(full - caught2026Earliest),
    increment2027High: Math.round(full - caught2026Latest),
    note:
      'Bracketed because the resolutions state the Board accepted a retirement, not the day it took effect. The low bound assumes every one landed on the October 1 deadline; the high bound assumes each took effect the day it was accepted.',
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
  pay?: { basis: string; amount: number | null; group?: string; step?: string; schedule?: string } | null
  account?: { code: string; name: string | null; fund: string | null } | null
}
const hireEvents = (eventsDoc.events as HireEvent[]).filter((e) => e.group === 'hire')
const NEW_HIRES = new Set(['appointment', 'rehire'])

function shareOf2026Left(iso: string): number {
  const start = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
  const end = Date.UTC(2027, 0, 1)
  return Math.max(0, Math.min(1, (end - start) / (365 * 86_400_000)))
}

export const hireAnnualisation = (() => {
  const newHires = hireEvents.filter((e) => NEW_HIRES.has(e.kind))
  const priceable = newHires.filter(
    (e) => e.pay?.basis === 'annual' && e.pay.amount && e.effective?.startsWith('2026') && !e.through && !e.partTime,
  )
  const rows = priceable
    .map((e) => {
      const people = e.people ?? 1
      const full = (e.pay!.amount as number) * people
      const in2026 = full * shareOf2026Left(e.effective as string)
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
      'Each row is a 2026 appointment the Board set at an annual salary with a stated start date, priced at that salary for the rest of 2026 and for all of 2027. ' +
      'It shows what the hires cost in each year, not whether the 2027 budget funds the seats: most fill positions the budget already carries. ' +
      'Hourly, seasonal and temporary hires, contract-rate promotions and appointments with no stated start are counted but not priced.',
  }
})()

// ── Civilian departures, priced at the title's January salary ───────────────
//
// A resignation, termination or civilian retirement names a title, never a
// salary, so each year-round one is priced at the median salary the January
// 2026 salary resolutions set for that title (resolution-events.json carries it
// as estimatedSalary). Sworn retirements are left out: retirementAnnualisation
// above prices them from the contract steps. A departure with no stated
// effective date is dated by the meeting that accepted it, which is usually a
// little after the last day worked, so the 2027 figure leans high.
type DepartureEvent = HireEvent & { estimatedSalary?: { amount: number; basis: string; holders: number | null } }
const SWORN_TITLE = /police|detective|sergeant|lieutenant|captain/i
const departures = (eventsDoc.events as DepartureEvent[]).filter(
  (e) => e.group === 'departure' && (e.meeting ?? '').startsWith('2026'),
)

export const departureAnnualisation = (() => {
  const civilian = departures.filter((e) => !SWORN_TITLE.test(e.position ?? ''))
  const priceable = civilian.filter((e) => e.estimatedSalary && !e.partTime)
  const rows = priceable
    .map((e) => {
      const dated = e.effective ?? e.meeting
      const full = e.estimatedSalary!.amount
      const in2026 = full * shareOf2026Left(dated)
      return {
        number: e.number,
        kind: e.kind,
        position: e.position ?? null,
        date: dated,
        dateIsMeeting: !e.effective,
        salary: full,
        fullYear: Math.round(full),
        in2026: Math.round(in2026),
        carriedInto2027: Math.round(full - in2026),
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
      'It is a saving only while the seat stays empty: a replacement hire shows up on the hire side above, and the two net. ' +
      'Part-time posts and titles not on the January salary list are counted, not priced.',
  }
})()

/** The 2026 salaried headcount by title: January's salary resolutions, then each adopted hire, departure and move. */
export const headcount = eventsDoc.headcount

/** What 2027 carries from 2026's staff changes, hires less civilian departures, before sworn retirements. */
export const netStaffChange2027 = hireAnnualisation.carriedInto2027 - departureAnnualisation.carriedInto2027

/** When the 2026 staff hires started, which decides how much carries into 2027. */
export const appointmentTiming = (() => {
  // New staff hires only (not board seats or pay changes), counted in people and
  // dated by the start the resolution states, or the meeting where it states none.
  const hires = hireEvents.filter((e) => NEW_HIRES.has(e.kind) && (e.meeting ?? '').startsWith('2026'))
  const byMonth = new Map<string, number>()
  const fullTimeByMonth = new Map<string, number>()
  for (const e of hires) {
    const month = (e.effective ?? e.meeting).slice(0, 7)
    const n = e.people ?? 1
    byMonth.set(month, (byMonth.get(month) ?? 0) + n)
    if (!e.partTime && objectOf(e.account?.code ?? '') === OBJECT.fullTime) fullTimeByMonth.set(month, (fullTimeByMonth.get(month) ?? 0) + n)
  }
  const months = Array.from(byMonth.keys()).sort()
  const total = months.reduce((s, m) => s + (byMonth.get(m) ?? 0), 0)
  const firstHalf = months.filter((m) => m <= '2026-06').reduce((s, m) => s + (byMonth.get(m) ?? 0), 0)
  const h = hireAnnualisation
  const r = retirementAnnualisation
  const usd0 = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
  const range = `${usd0(r.increment2027Low)}–${usd0(r.increment2027High)}`
  const compare =
    h.carriedInto2027 > r.increment2027High
      ? `more than the ${range} the sworn retirements save running the other way`
      : h.carriedInto2027 < r.increment2027Low
        ? `less than the ${range} the sworn retirements save running the other way`
        : `about what the sworn retirements save running the other way (${range})`
  return {
    total,
    byMonth: months.map((m) => ({ month: m, count: byMonth.get(m) ?? 0, fullTime: fullTimeByMonth.get(m) ?? 0 })),
    firstHalf,
    secondHalf: total - firstHalf,
    firstHalfShare: total > 0 ? firstHalf / total : 0,
    reading:
      `The ${h.people} people the Board hired at an annual salary cost ${usd0(h.in2026)} in 2026 and ${usd0(h.fullYear)} in a full year, ` +
      `so 2027 carries ${usd0(h.carriedInto2027)} more for the same people: ${compare}.`,
  }
})()

export const bothDirections = {
  headline: 'Part-year 2026, full-year 2027, and it runs both ways',
  body:
    `Two things in the 2026 record change size in 2027 without anyone voting on them again. ` +
    `${appointmentTiming.secondHalf} of the year’s ${appointmentTiming.total} staff hires started in the second half of the year, ` +
    `and each year-round one will draw a full twelve months from the same appropriation line next year. Running against that, ` +
    `${sworn.length} sworn retirements took effect between July and October, so 2027 is the first budget to carry the ` +
    `whole of that saving rather than a part of it. The departures are priced from the contract step schedule; the ` +
    `arrivals, where a resolution sets an annual salary and a start date, from the salary it sets.`,
  windowRetirements: inWindow.length,
}

export const limits = [
  'The hire side is priced only where a resolution states an annual salary and a 2026 start date; hourly, seasonal and temporary hires, contract-rate promotions and appointments with no stated start are counted, not priced. The salary is the rate the resolution set, before any 2027 raise.',
  'Civilian departures are priced at the median January 2026 salary for the title, not the departing person’s pay, which the resolutions do not state. Where a resolution gives no effective date the meeting date stands in for it. Titles not on the January salary list (a title created later in the year, or an hourly post) and part-time posts are counted, not priced.',
  'The headcount ledger starts from the January 2026 salary resolutions and moves each title by the hires, departures and promotions the Board adopted. It misses a change made without a resolution, and three departures name no title.',
  'Appointment month is the meeting that approved or ratified the appointment, which is close to but not the same as the start date. Several resolutions ratify an appointment already made.',
  'Repeated actions on one payroll line are a signal of turnover, not proof of it: a line can be named twice for two different seats in the same department.',
  'Nothing here covers contractual step movement or an across-the-board raise. Those are separate 2027 pressures and are modeled elsewhere on this site.',
]
