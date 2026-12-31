// Has Town pay kept up with prices, and with raises at private companies? (/pay-and-inflation/)
//
// The pay comes from etl/build_pay_and_inflation.py as the records give it: what every salary on the January 2026 list
// pays, what the same step, rank, office or title paid in 2019, each person's own first salary on a list since 2009, and a
// few jobs' pay every year since 2009. This file sets the earlier pay against two federal measures: prices (the site's price
// index) and the raises private companies in the New York area gave for the same jobs (private-pay.json). No result is typed
// in, here or on the page, so a new month of prices reaches them at the next build. scripts/verify-pay-and-inflation.mjs
// works them out again.

import data from '../public/data/salary/pay-and-inflation.json'
import prices from '../public/data/price-index.json'
import privatePay from '../public/data/private-pay.json'
import { PBA, SOA, YEARS as POLICE_YEARS } from './police-stipulations-2027'
import { CSEA_TERMS } from './raises-2027'

export type Kind = 'civilian' | 'police' | 'elected' | 'manager'
/** Hours a week a salary is for, by payroll's own record; null where none is on file or the job has no set hours. */
export type Week = 35 | 40 | null
type ScaleId = 'clerical' | 'administrative' | 'operational' | 'dispatch'
type Salary = {
  name: string
  title: string
  step: string | null
  kind: Kind
  scale: ScaleId | null
  week: Week
  pay: number
  then: number | null
  /** What the draft 2027 lists would pay the same job, where it is on them. */
  next: number | null
  note: string | null
  /** The person's own first salary from 2019 on. `same`: on the same step, rank and job as now. */
  first: { year: number; pay: number; same: boolean } | null
  /** Their key on /job-history/, their hire date in payroll, and their first yearly salary on a January list since 2009. */
  person: string
  hired: string | null
  began: { year: number; pay: number; title: string } | null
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

const CHANGES = privatePay.years as Record<string, number[]>
/**
 * How many times over private companies' pay for the same jobs has grown since `year`. The Bureau gives a local area's change
 * over 12 months, four times a year, so each quarter's changes are multiplied from year to year, and the quarters published
 * for the latest year are averaged.
 */
export const privateGrowth = (year: number) => {
  const quarters = CHANGES[NOW].map((_, q) => Array.from({ length: NOW - year }, (_, i) => 1 + CHANGES[year + 1 + i][q] / 100).reduce((a, b) => a * b, 1))
  return quarters.reduce((a, b) => a + b, 0) / quarters.length
}
export const PRIVATE = { source: privatePay.source, url: privatePay.url, through: `${privatePay.quarters[CHANGES[NOW].length - 1]} ${NOW}` }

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

/** What the same jobs would cost now, over what they do, had their pay grown as private companies' did. */
export const PRIVATE_COST = total(compared.map((s) => s.then)) * privateGrowth(START) - total(compared.map((s) => s.pay))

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

// ---- How much each has gone up, beside prices and private companies

export const SINCE = data.long.first
const LONG = Object.fromEntries(data.long.series.map((l) => [l.id, l.pay as Record<string, number>]))
const rose = (id: string) => (from: number, to = NOW) => LONG[id][to] / LONG[id][from] - 1
/** The two yardsticks, then five Town jobs. `rose(from)` is the rise from that January's list to the latest. */
export const GROWTH: { id: string; label: string; yardstick?: true; rose: (from: number, to?: number) => number }[] = [
  { id: 'prices', label: 'Prices', yardstick: true, rose: (from, to = NOW) => worth(from) / worth(to) - 1 },
  { id: 'private', label: 'Raises at private companies', yardstick: true, rose: (from, to = NOW) => privateGrowth(from) / privateGrowth(to) - 1 },
  { id: 'sergeant', label: 'Police sergeant', rose: rose('sergeant') },
  { id: 'officer', label: 'Police officer, top step', rose: rose('officer') },
  { id: 'civilian', label: 'Civilian staff', rose: rose('civilian') },
  { id: 'council', label: 'Council member', rose: rose('council') },
  { id: 'supervisor', label: 'Town Supervisor', rose: rose('supervisor') },
]
const growth = (id: string, from: number) => GROWTH.find((g) => g.id === id)!.rose(from)
export const ROSE = { prices: growth('prices', START), private: growth('private', START), sergeant: growth('sergeant', START), officer: growth('officer', START), civilian: growth('civilian', START), council: growth('council', START), civilianLong: growth('civilian', SINCE), privateLong: growth('private', SINCE), pricesLong: growth('prices', SINCE) }
export const LONG_YEARS = Array.from({ length: NOW - SINCE + 1 }, (_, i) => SINCE + i)
/** Each one's rise since the first list, year by year, for the chart. The Supervisor's pay moves with the Council's, so it is left out. */
export const RISES = GROWTH.filter((g) => g.id !== 'supervisor' && g.id !== 'sergeant').map((g) => ({ id: g.id, label: g.label, values: LONG_YEARS.map((y) => g.rose(SINCE, y)) }))
export const LISTED_RAISES = data.long.raises
// The page says these in words.
if (!(ROSE.private < ROSE.prices && ROSE.sergeant < ROSE.prices && ROSE.officer < ROSE.sergeant && ROSE.civilian < ROSE.officer && ROSE.council < ROSE.civilian)) throw new Error('pay-and-inflation: the order of the raises since 2019 has changed')

// ---- The people

type Known = Salary & { began: NonNullable<Salary['began']> }
const people = SALARIES.filter((s): s is Known => s.began !== null)
const against = (s: Known) => change(s.pay, s.began.pay, s.began.year)
/** The same salary against private companies' raises since then. */
const againstPrivate = (s: Known) => s.pay / (s.began.pay * privateGrowth(s.began.year)) - 1
const own = (rows: Known[]) => ({ ...count(rows.map(against)), aheadOfPrivate: rows.filter((s) => side(againstPrivate(s)) === 'more').length })
const since2019 = SALARIES.filter((s): s is Salary & { first: NonNullable<Salary['first']> } => s.first !== null && s.first.year === START)
const settled = (rows: typeof since2019) => count(rows.map((s) => change(s.pay, s.first.pay, s.first.year)))
/** By the January list they first show up on with a yearly salary. */
const joined = (from: number, to: number) => own(people.filter((s) => s.began.year >= from && s.began.year <= to))
export const PEOPLE = {
  all: own(people),
  before: people.filter((s) => s.began.year < START).length,
  groups: [
    { from: SINCE, to: SINCE, label: `${SINCE} or before`, ...joined(SINCE, SINCE) },
    { from: 2010, to: 2014, label: '2010 to 2014', ...joined(2010, 2014) },
    { from: 2015, to: 2018, label: '2015 to 2018', ...joined(2015, 2018) },
    { from: START, to: NOW - 1, label: `${START} to ${NOW - 1}`, ...joined(START, NOW - 1) },
  ],
  moved: settled(since2019.filter((s) => !s.first.same)),
  stayed: settled(since2019.filter((s) => s.first.same)),
  sinceStart: since2019.length,
}
if (PEOPLE.groups.reduce((n, g) => n + g.count, 0) !== PEOPLE.all.count) throw new Error('pay-and-inflation: someone is in none of the groups, or in two')

// ---- The whole list

const whole = (year: number) => {
  const l = data.lists.find((x) => x.year === year)!
  return { salaries: l.salaries, pay: l.pay * worth(year) }
}
export const LIST = { then: whole(START), now: whole(NOW) }

// ---- What the draft lists for January 5 would pay in 2027

type Coming = { name: string; title: string; step: string | null; kind: Kind; scale: ScaleId | null; week: Week; was: number | null; list: number; raised: number | null; raise: string | null }
const coming = data.next.salaries as Coming[]
/** A person's pay with any raise the draft adds to the lists. */
const ends = (s: Coming) => s.raised ?? s.list
const both = coming.filter((s): s is Coming & { was: number } => s.was !== null)
const raises = both.map((s) => ends(s) / s.was - 1)
/** The rise in prices a raise is set against: the latest year's. */
const rise = priceRise(NOW)

const jobRaises = SALARIES.filter((s): s is Salary & { next: number } => s.next !== null).map((s) => ({ ...s, raise: s.next / s.pay - 1 }))
const raiseFor = (rows: { raise: number }[]) => ({ jobs: rows.length, low: Math.min(...rows.map((r) => r.raise)), high: Math.max(...rows.map((r) => r.raise)) })
const TOP_POLICE = ['Chief of Police', 'Police Captain']
const same = (a: number, b: number) => Math.abs(a - b) < 0.0002
const chief = jobRaises.find((s) => s.title === 'Chief of Police')!.raise
// The chief, the captain and the two water superintendents share one percentage, and most other managers another.
const withChief = jobRaises.filter((s) => (s.kind === 'manager' || TOP_POLICE.includes(s.title)) && same(s.raise, chief))
const managed = jobRaises.filter((s) => s.kind === 'manager' && !same(s.raise, chief))
const usual = managed.find((s) => s.title === 'Chief Accountant')!.raise
const most = managed.filter((s) => same(s.raise, usual))
const none = managed.filter((s) => s.raise === 0)
const apart = managed.filter((s) => !same(s.raise, usual) && s.raise !== 0)
if (withChief.map((s) => s.title).sort().join('; ') !== 'Assistant Water District Superintendent; Chief of Police; Police Captain; Water District Superintendent') throw new Error('pay-and-inflation: other jobs now share the chief’s 2027 raise')
if (none.map((s) => s.title).sort().join('; ') !== 'Deputy Town Supervisor; Secretary, Supervisor’s office') throw new Error('pay-and-inflation: other managers now have no 2027 raise')
if (apart.length !== 1 || apart[0].title !== 'Legislative Secretary') throw new Error('pay-and-inflation: another manager’s 2027 raise stands apart')
const officers = jobRaises.filter((s) => s.title === 'Police Officer')
/** The officers' steps whose 2027 raise is at least the rise in prices, of those anyone was on. */
const stepsAhead = Array.from(new Set(officers.filter((s) => s.raise >= rise).map((s) => s.step))).sort()
if (stepsAhead.join('; ') !== '1st year; 2nd year') throw new Error('pay-and-inflation: other police steps now keep up with prices in 2027')
const terms = data.next.civilian

// The jobs that can be followed from 2019 to the draft, together.
const followed = compared.filter((s): s is Compared & { next: number } => s.next !== null)
const gap = (pay: number, prices: number) => pay / (total(followed.map((s) => s.then)) * worth(START) * prices) - 1

export const NEXT = {
  year: data.next.year,
  meeting: data.next.meeting,
  published: data.next.published,
  event: data.next.event,
  file: data.next.file,
  rise,
  civilian: { ...terms, ...raiseFor(jobRaises.filter((s) => s.kind === 'civilian')), /** The pay below which the flat amount carries a raise past the rise in prices. */ below: terms.flat / (rise - terms.percent / 100) },
  police: { ...raiseFor(jobRaises.filter((s) => s.kind === 'police' && !TOP_POLICE.includes(s.title))) },
  chief,
  managers: { jobs: most.length, raise: usual },
  legislative: apart[0].raise,
  people: {
    both: both.length,
    keepUp: raises.filter((r) => r >= rise).length,
    less: raises.filter((r) => r < rise && r > 0).length,
    none: raises.filter((r) => r <= 0).length,
    median: median(raises),
  },
  extra: {
    people: data.next.raises.people,
    single: data.next.raises.one.length,
    moved: total(data.next.raises.groups.map((g) => g.people)),
    cost: total(coming.map((s) => ends(s) - s.list)),
    why: data.next.raises.why,
  },
  whole: { salaries: coming.length, pay: total(coming.map(ends)), change: total(coming.map(ends)) / LIST.now.pay - 1 },
  /** Together, how far behind their 2019 pay the jobs are now, and would be if prices rise as much again. */
  gap: { now: gap(total(followed.map((s) => s.pay)), 1), then: gap(total(followed.map((s) => s.next)), 1 + rise) },
}
if (NEXT.people.none !== 15 || NEXT.legislative < rise || chief < rise || usual > rise) throw new Error('pay-and-inflation: the 2027 table’s words no longer hold')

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

// ---- Pay by the hour, and every step of the pay scales

/** Hours in a work year of 261 days, by the hours in the week. */
export const HOURS = { 35: data.hours[35], 40: data.hours[40] } as const
export const hourly = (pay: number, week: Week) => (week === null ? null : pay / HOURS[week])
/** "$31.0611": to four decimals, as the Town's own water district list prints an hourly rate. */
export const perHour = (rate: number) => `$${rate.toFixed(4)}`
const paidHourly = SALARIES.filter((s) => s.week !== null).map((s) => ({ title: s.title, rate: hourly(s.pay, s.week)! })).sort((a, b) => a.rate - b.rate)
const noHours = SALARIES.filter((s) => s.week === null)
export const HOURLY = {
  count: paidHourly.length,
  low: paidHourly[0],
  high: paidHourly[paidHourly.length - 1],
  median: median(paidHourly.map((r) => r.rate)),
  elected: noHours.filter((s) => s.kind === 'elected').length,
  /** The others with no set hours on file. */
  others: noHours.filter((s) => s.kind !== 'elected').map((s) => s.title),
}
if (HOURLY.others.length !== 5 || !HOURLY.others.includes('Chief of Police') || !HOURLY.others.includes('Police Captain')) throw new Error('pay-and-inflation: other jobs now have no set hours')

/** One rung: its name, what it pays in each year, and how many people are on it on the 2026 list. */
export type Rung = [step: string, pay: number[], people: number]
export type Ladder = { id: string; group: string; titles: string[]; rungs: Rung[] }
export type Scale = { id: string; name: string; week: 35 | 40; years: number[]; ladders: Ladder[] }

const { steps: STEP_NAMES, terms: RAISES, years: SCALE_YEARS } = data.scale
const everyYear = (pay: number) => RAISES.reduce((all, t) => [...all, all[all.length - 1] * (1 + t.percent / 100) + t.flat], [pay]).map((n) => Math.round(n * 100) / 100)
const uniqueTitles = (rows: { title: string }[]) => Array.from(new Set(rows.map((r) => r.title))).sort()
const civilianScales: Scale[] = data.scale.schedules.map((s) => ({
  id: s.id,
  name: s.name,
  week: s.week as 35 | 40,
  years: SCALE_YEARS,
  ladders: (s.groups as { group: string; start: number; half: number; from11A?: number }[]).map((g) => {
    const here = SALARIES.filter((x) => x.scale === s.id && x.step?.startsWith(`Group ${g.group},`))
    return {
      id: g.group,
      group: `Group ${g.group}`,
      titles: uniqueTitles(here),
      rungs: STEP_NAMES.map((step, i): Rung => [
        step === 'P' ? 'Start' : step,
        everyYear(i > 16 && g.from11A !== undefined ? g.from11A + (i - 17) * g.half : g.start + i * g.half),
        here.filter((x) => x.step === `Group ${g.group}, ${step === 'P' ? 'starting step' : `step ${step}`}`).length,
      ]),
    }
  }),
}))
const onRate = (title: string, rate: number) => SALARIES.filter((s) => s.title === title && Math.abs(s.pay - rate) < 0.02).length
const police: Scale = {
  id: 'police',
  name: 'Police',
  week: 40,
  years: [...POLICE_YEARS],
  ladders: [
    { id: 'officer', group: 'Police officer', titles: [], rungs: PBA.officers.map((r) => [r.title.replace(' officer', ''), [...r.rates], onRate('Police Officer', r.rates[0])]) },
    { id: 'detective', group: 'Detective', titles: [], rungs: PBA.detectives.map((r) => [r.title.replace('Detective grade', 'Grade'), [...r.rates], onRate(r.title.replace('Detective grade', 'Detective, grade'), r.rates[0])]) },
    { id: 'superior', group: 'Sergeant and lieutenant', titles: [], rungs: SOA.ranks.map((r) => [r.title, [...r.rates], onRate(({ 'Probationary sergeant': 'Police Sergeant', Sergeant: 'Police Sergeant', 'Detective sergeant': 'Detective Sergeant', Lieutenant: 'Police Lieutenant' } as Record<string, string>)[r.title], r.rates[0])]) },
  ],
}
export const SCALES: Scale[] = [...civilianScales, police]
export const SCALE_LINK = data.scale.link
/** How many groups the civilian scales have, and everyone who is on a rung of any scale. */
export const RUNGS = { groups: total(civilianScales.map((s) => s.ladders.length)), steps: STEP_NAMES.length, people: total(SCALES.flatMap((s) => s.ladders.flatMap((l) => l.rungs.map((r) => r[2])))) }
if (RUNGS.people !== SALARIES.filter((s) => s.kind === 'civilian' || (s.kind === 'police' && !TOP_POLICE.includes(s.title))).length) throw new Error('pay-and-inflation: someone on a union’s pay scale is on none of its steps')

// ---- For the lookup (components/PayLookup.tsx), which works out both of its views from one row a person

/** One salary: name, title, step, kind, 2026 pay, hours a week, the job's 2019 pay, a note, and the person's first list, salary and job there. */
export type LookupRow = [name: string, title: string, step: string | null, kind: Kind, pay: number, week: Week, then: number | null, note: string | null, year: number | null, first: number | null, as: string | null]
export const LOOKUP: LookupRow[] = SALARIES.map((s) => [s.name, s.title, s.step, s.kind, s.pay, s.week, s.then, s.note, s.began?.year ?? null, s.began?.pay ?? null, s.began && s.began.title !== s.title ? s.began.title : null])
/** One salary on the draft 2027 lists: name, title, step, kind, hours a week, 2026 pay, the list's 2027 pay, and the pay with a raise the draft adds to it. */
export type NextRow = [name: string, title: string, step: string | null, kind: Kind, week: Week, was: number | null, list: number, raised: number | null]
export const NEXT_LOOKUP: NextRow[] = coming.map((s) => [s.name, s.title, s.step, s.kind, s.week, s.was, s.list, s.raised])
/** For one dollar of each year's pay: what it takes to keep up with prices, and with private companies' raises. */
export const WORTH = Object.fromEntries(LONG_YEARS.map((y) => [y, [worth(y), privateGrowth(y)]])) as Record<number, [prices: number, companies: number]>
