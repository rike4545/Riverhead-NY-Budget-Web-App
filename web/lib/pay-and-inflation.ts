// Has Town pay kept up with prices? (/pay-and-inflation/)
//
// The pay comes from etl/build_pay_and_inflation.py as the records give it: what every salary on the January 2026 list
// pays, what the same step, rank, office or title paid in 2019, and each person's own first salary since then. This file
// puts the earlier pay in 2026 dollars with the site's price index and compares. No result is typed in, here or on the
// page, so a new month of prices reaches them at the next build. scripts/verify-pay-and-inflation.mjs works them out again.

import data from '../public/data/salary/pay-and-inflation.json'
import prices from '../public/data/price-index.json'
import { PBA, YEARS as POLICE_YEARS } from './police-stipulations-2027'
import { CSEA_TERMS } from './raises-2027'

export type Kind = 'civilian' | 'police' | 'elected' | 'manager'
type Salary = {
  name: string
  title: string
  step: string | null
  kind: Kind
  pay: number
  then: number | null
  note: string | null
  first: { year: number; pay: number; same: boolean } | null
}
export type Contract = { union: string; years: string; resolution: string; approved: string; event: number; file: number; page: number; words: string; did: string }

export const START = data.start
export const NOW = data.now
const SALARIES = data.salaries as Salary[]
export const LISTED = SALARIES.length
export const CONTRACTS = data.contracts as Contract[]
export const CHECKED = data.checked
export const SUPERVISOR_OFFICE = data.supervisor.office

const INDEX = prices.years as Record<string, { index: number; through: number }>
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const PRICES = {
  source: prices.source,
  url: prices.url,
  then: INDEX[START].index,
  now: INDEX[NOW].index,
  /** Which months the latest year's figure averages. */
  months: INDEX[NOW].through === 12 ? 'the yearly average' : `the average of January to ${MONTHS[INDEX[NOW].through - 1]}`,
}

/** How many 2026 dollars one of `year`'s comes to. */
export const worth = (year: number) => INDEX[NOW].index / INDEX[year].index
/** How much prices rose in the year. */
export const priceRise = (year: number) => INDEX[year].index / INDEX[year - 1].index - 1
/** How much more or less `pay` buys than `was` did in `year`. */
const change = (pay: number, was: number, year: number) => pay / (was * worth(year)) - 1

/** Within 2% of keeping up counts as about even. */
export const EVEN = 0.02
export type Side = 'less' | 'even' | 'more'
export const side = (c: number): Side => (c < -EVEN ? 'less' : c > EVEN ? 'more' : 'even')

const total = (n: number[]) => n.reduce((s, x) => s + x, 0)
const median = (n: number[]) => {
  const s = [...n].sort((a, b) => a - b)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}
const count = (changes: number[]) => ({
  count: changes.length,
  less: changes.filter((c) => side(c) === 'less').length,
  even: changes.filter((c) => side(c) === 'even').length,
  more: changes.filter((c) => side(c) === 'more').length,
  median: median(changes),
})

// ---- The jobs

type Compared = Salary & { then: number }
const compared = SALARIES.filter((s): s is Compared => s.then !== null)
export const NOT_COMPARED = SALARIES.filter((s) => s.then === null)
export const JOBS = count(compared.map((s) => change(s.pay, s.then, START)))

/** What a set of jobs paid in 2019, in 2026 dollars, against what they pay now. */
function together(rows: Compared[]) {
  const then = total(rows.map((r) => r.then)) * worth(START)
  const now = total(rows.map((r) => r.pay))
  return { jobs: rows.length, then, now, saved: then - now, change: now / then - 1 }
}
export const ALL = together(compared)
export const BY_KIND = Object.fromEntries((['civilian', 'police', 'elected', 'manager'] as const).map((k) => [k, together(compared.filter((s) => s.kind === k))])) as Record<Kind, ReturnType<typeof together>>

const job = (title: string, step?: string) => {
  const s = compared.find((x) => x.title === title && (step === undefined || x.step === step))
  if (!s) throw new Error(`pay-and-inflation: no ${title}${step ? `, ${step}` : ''} to compare`)
  return { pay: s.pay, then: s.then, change: change(s.pay, s.then, START) }
}
export const COUNCIL = job('Council member')
export const SUPERVISOR = job('Town Supervisor')
export const TOP_OFFICER = job('Police Officer', 'Top step')
const managers = compared.filter((s) => s.kind === 'manager').map((s) => ({ title: s.title, change: change(s.pay, s.then, START) })).sort((a, b) => a.change - b.change)
export const MANAGERS = { lowest: managers[0], highest: managers[managers.length - 1], less: managers.filter((m) => side(m.change) === 'less').length, more: managers.filter((m) => side(m.change) === 'more').length }

/** One bar for each office and police rank, and one each for the civilian scale and the managers. */
export const BARS: { label: string; note?: string; change: number }[] = [
  // The office's salary, not what the Supervisor chose to take of it.
  { label: 'Town Supervisor', note: 'The office’s full salary', change: change(SUPERVISOR_OFFICE, SUPERVISOR.then, START) },
  { label: 'Council member', change: COUNCIL.change },
  { label: 'Superintendent of Highways', change: job('Superintendent of Highways').change },
  { label: 'Town Clerk, justices and assessors', change: job('Town Clerk').change },
  { label: 'Receiver of Taxes', change: job('Receiver of Taxes').change },
  { label: 'Civilian staff', note: `${BY_KIND.civilian.jobs} jobs together`, change: BY_KIND.civilian.change },
  { label: 'Police captain', change: job('Police Captain').change },
  { label: 'Police officer, top step', change: TOP_OFFICER.change },
  { label: 'Police officer, first year', change: job('Police Officer', '1st year').change },
  { label: 'Detective, grade I', change: job('Detective, grade I').change },
  { label: 'Police lieutenant', change: job('Police Lieutenant').change },
  { label: 'Police sergeant', change: job('Police Sergeant').change },
  { label: 'Chief of Police', change: job('Chief of Police').change },
  { label: 'Managers', note: `${BY_KIND.manager.jobs} jobs together`, change: BY_KIND.manager.change },
].sort((a, b) => a.change - b.change)

/** Buying power by year, 2019 = 100. */
export const YEARS = Array.from({ length: NOW - START + 1 }, (_, i) => START + i)
export const SERIES = data.series.map((s) => {
  const pay = s.pay as Record<string, number>
  return { id: s.id, values: YEARS.map((y) => (pay[y] * worth(y)) / (pay[START] * worth(START)) * 100) }
})

// ---- The people

const people = SALARIES.filter((s): s is Salary & { first: NonNullable<Salary['first']> } => s.first !== null)
const own = (rows: typeof people) => count(rows.map((s) => change(s.pay, s.first.pay, s.first.year)))
const since2019 = people.filter((s) => s.first.year === START)
export const PEOPLE = { all: own(people), moved: own(since2019.filter((s) => !s.first.same)), stayed: own(since2019.filter((s) => s.first.same)), sinceStart: since2019.length }

// ---- The whole list, with the sewer district left out of every year

const whole = (year: number) => {
  const l = data.lists.find((x) => x.year === year)!
  return { salaries: l.salaries, pay: l.pay * worth(year) }
}
export const LIST = { then: whole(START), now: whole(NOW) }

// ---- What is agreed already

const middle = median(compared.filter((s) => s.kind === 'civilian').map((s) => s.pay))
const civilianAhead = CSEA_TERMS.filter((t) => t.year > NOW)
const civilianBy = civilianAhead.reduce((pay, t) => pay * (1 + t.pct) + t.flat, middle)
// The top step in the schedule the Board approved for 2027 to 2030, which starts from the 2026 rate.
const topStep = PBA.officers[PBA.officers.length - 1].rates
const policeYears = POLICE_YEARS[POLICE_YEARS.length - 1] - NOW
const [policeNow, policeBy] = [topStep[0], topStep[topStep.length - 1]]
if (policeNow !== TOP_OFFICER.pay) throw new Error('pay-and-inflation: the 2027 police schedule starts from another 2026 rate')
/** The same rise in prices every year that would leave the pay buying what it buys now. */
const breakEven = (by: number, from: number, years: number) => (by / from) ** (1 / years) - 1
export const AHEAD = {
  civilian: { pay: middle, until: civilianAhead[civilianAhead.length - 1].year, terms: civilianAhead, breakEven: breakEven(civilianBy, middle, civilianAhead.length), at: (rise: number) => civilianBy / middle / (1 + rise) ** civilianAhead.length - 1 },
  police: { until: NOW + policeYears, breakEven: breakEven(policeBy, policeNow, policeYears), at: (rise: number) => policeBy / policeNow / (1 + rise) ** policeYears - 1 },
}

// ---- For the lookup (components/PayLookup.tsx), which works out both of its views from one row a person

/** One salary: name, title, step, kind, 2026 pay, the job's 2019 pay, a note, and the person's first year and salary since. */
export type LookupRow = [name: string, title: string, step: string | null, kind: Kind, pay: number, then: number | null, note: string | null, year: number | null, first: number | null]
export const LOOKUP: LookupRow[] = SALARIES.map((s) => [s.name, s.title, s.step, s.kind, s.pay, s.then, s.note, s.first?.year ?? null, s.first?.pay ?? null])
/** 2026 dollars for one of each year's, for the lookup. */
export const WORTH = Object.fromEntries(YEARS.map((y) => [y, worth(y)])) as Record<number, number>
