// Titles and promotions since 2009 (/job-history/): the shape of public/data/payroll/job-history.json and the words the page
// puts to it. etl/build_job_history.py makes the file from the Board's January salary lists, the votes in between and the Town's
// pay reports; its "note" says what each short key holds. The file is fetched in the browser, so nothing here imports it.

export const HISTORY_URL = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/data/payroll/job-history.json`

export type Kind = 'here' | 'first' | 'listed' | 'again' | 'promoted' | 'appointed' | 'elected' | 'transferred' | 'retitled' | 'back' | 'list'
/** A resolution, the place of its document in `docs`, and the page. */
export type Vote = { r: string; d: number; g: number }
/** How long a vote gives a seasonal or temporary job: its last day, or the longest it may run. */
type Term = { e?: string; lim?: string }
export type Again = Vote & Term & { s: string; p?: number }
export type Job = Partial<Vote> & Term & {
  t: number
  s: string
  k: Kind
  p?: number
  u?: 'h'
  n?: 1
  w?: number
  down?: 1
  ft?: 1
  about?: 1
  fix?: Vote
  b?: number[]
  z?: Again[]
  to?: number
}
export type Leaving = Vote & { s: string; k: 'retired' | 'resigned' | 'transferred'; at?: string; by?: 1; about?: 1 }
/** A year's pay: `p` the rate, `e` what a salary comes to by December 31 (`a` if only about right, `m` if it came to more), `g` everything the Town paid. */
export type Year = { y: number; p?: number; u?: 'h'; e?: number; a?: 1; m?: 1; f?: string; t?: string; o?: 1; g?: number; q?: 1; c?: number }
export type Covered = { paid: number; here: number; program: number; boards: number; other: number }
export type Person = {
  id: string
  n: string
  a?: string[]
  k?: string
  h?: string
  c?: [first: number, last: number]
  j: Job[]
  y: Year[]
  q?: Leaving[]
  late?: number[]
  x?: (Partial<Vote> & { t: number; s: string; z?: (Vote & { s: string })[] })[]
  r?: (Vote & { s: string; p?: number; u?: 'h'; step?: string; about?: 1 })[]
}
export type History = {
  first: number
  last: number
  read: { meetings: number; resolutions: number; first: string; last: string; indexed: number; unread: number; failed: number }
  covered: Record<string, Covered>
  link: string
  docs: [event: number, meeting: string, title: string][]
  titles: string[]
  people: Person[]
}

/** The start of a stretch of work for the Town, not a move within it. */
export const STARTS: readonly Kind[] = ['here', 'first', 'listed', 'again']
/** Work by the season, for a set time or as needed. It is listed on its own and never counted as a change of job. */
export const isShort = (title: string) => /^(?:Seasonal|Temporary|Call-In)\b/.test(title)
export const isMove = (titles: string[], p: Person, i: number) => i > 0 && !STARTS.includes(p.j[i].k) && !isShort(titles[p.j[i].t])

/** What happened, said the way the record says it. */
export const SAYS: Record<Kind, string> = {
  here: 'Already in this job on the first list on file',
  first: 'First job on record',
  listed: 'First seen on this January’s list, with no vote found',
  again: 'Back at work for the Town',
  promoted: 'Promoted',
  appointed: 'Appointed to another job',
  elected: 'Elected',
  transferred: 'Transferred',
  retitled: 'The job got a new title',
  back: 'Returned to an earlier job',
  list: 'Another job on this January’s list, with no vote found',
}

/** How someone left, said the way the record says it. The Board can accept a retirement weeks ahead. */
export const left = (q: Leaving, today = new Date().toISOString().slice(0, 10)) =>
  q.s > today ? (q.k === 'retired' ? 'Retires' : 'Leaves') : q.k === 'transferred' && q.at ? `Moved to a job with ${q.at}` : q.k === 'retired' ? 'Retired' : 'Resigned'
/** The job someone was leaving. */
export const jobLeft = (p: Person, q: Leaving) => p.j[Math.max(0, p.j.map((j) => j.s <= q.s).lastIndexOf(true))]
/** "to September 15, 2012, the last day the vote gives" */
export const term = (x: Term) => (x.e ? `To ${longDate(x.e)}, the last day the vote gives` : x.lim ? `For up to ${x.lim}` : null)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "2018-07-05" as "July 5, 2018". */
export const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}, ${y}`
}
/** The day a job began, or the January whose list first shows it. */
export const when = (j: Pick<Job, 's' | 'r'>) => (j.r ? longDate(j.s) : `January ${j.s.slice(0, 4)}`)

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
/** Yearly pay to the dollar, and an hourly rate to four decimals, as the Town's lists print one. */
export const rate = (n: number, hourly: boolean) => (hourly ? `$${n.toFixed(4)} an hour` : `${money(n)} a year`)
/** The pay with a job, and the pay before it: "$54,110 a year", "up from $48,227". Each amount is some year's money, so each names its year. */
export function payWords(j: Job): { now: string; year: number; was: string | null; before: number } | null {
  if (j.p === undefined) return null
  const year = Number(j.s.slice(0, 4))
  const was = j.w === undefined ? null : Math.abs(j.p - j.w) < 0.005 ? 'the same as before' : `${j.p > j.w ? 'up' : 'down'} from ${rate(j.w, j.u === 'h').replace(/ an? (year|hour)$/, '')}`
  return { now: rate(j.p, j.u === 'h'), year: j.n ? year + (j.s.endsWith('-01-01') ? 0 : 1) : year, was, before: j.s.endsWith('-01-01') ? year - 1 : year }
}
/** What a job was called when it ended: the latest list's wording, which can be newer than the resolution's. */
export const lastCalled = (all: History, j: Job) => all.titles[j.b?.length ? j.b[j.b.length - 1] : j.t]

/** When someone held a job, in years: "2016 to 2019", "since 2020", or "from 2017" where nothing says when it ended. */
export function span(p: Person, i: number): string {
  const { s, to } = p.j[i]
  const from = s.slice(0, 4)
  if (to === 0) return `since ${from}`
  if (to === undefined) return `from ${from}`
  return String(to) === from ? `in ${from}` : `${from} to ${to}`
}

/** The part of a year someone worked, or null for all of it: "from Aug 10", "to Jun 14", "May 1 to Jun 14". */
export function part({ f, t }: Year): string | null {
  const day = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1].slice(0, 3)} ${Number(iso.slice(8))}`
  return f && t ? `${day(f)} to ${day(t)}` : f ? `from ${day(f)}` : t ? `to ${day(t)}` : null
}
