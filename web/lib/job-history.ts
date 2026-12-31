// Titles and promotions since 2009 (/job-history/): the shape of public/data/payroll/job-history.json and the words the page
// puts to it. etl/build_job_history.py makes the file from the Board's January salary lists and the votes in between; its "note"
// says what each short key holds. The file is fetched in the browser, so nothing here imports it.

export const HISTORY_URL = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/data/payroll/job-history.json`

export type Kind = 'here' | 'first' | 'listed' | 'again' | 'promoted' | 'appointed' | 'elected' | 'transferred' | 'retitled' | 'back' | 'list'
/** A resolution, the place of its document in `docs`, and the page. */
export type Vote = { r: string; d: number; g: number }
export type Job = Partial<Vote> & {
  t: number
  s: string
  k: Kind
  p?: number
  u?: 'h'
  n?: 1
  w?: number
  down?: 1
  about?: 1
  fix?: Vote
  b?: number[]
}
export type Person = {
  id: string
  n: string
  a?: string[]
  k?: string
  h?: string
  j: Job[]
  x?: (Partial<Vote> & { t: number; s: string })[]
  r?: (Vote & { s: string; p?: number; u?: 'h'; step?: string })[]
  l: ([year: number, title: number, pay: number] | [year: number, title: number, pay: number, unit: 'h'])[]
}
export type History = {
  first: number
  last: number
  read: { meetings: number; resolutions: number; first: string; last: string; indexed: number; unread: number }
  link: string
  docs: [event: number, meeting: string, title: string][]
  titles: string[]
  people: Person[]
}

/** The start of a stretch of work for the Town, not a move within it. */
export const STARTS: readonly Kind[] = ['here', 'first', 'listed', 'again']
export const isMove = (p: Person, i: number) => i > 0 && !STARTS.includes(p.j[i].k)

/** What happened, said the way the record says it. */
export const SAYS: Record<Kind, string> = {
  here: 'Already in this job on the first list on file',
  first: 'First job with the Town on record',
  listed: 'First seen on this January’s list. No vote found',
  again: 'Came back to work for the Town',
  promoted: 'Promoted',
  appointed: 'Appointed to another job',
  elected: 'Elected',
  transferred: 'Transferred',
  retitled: 'The job got a new title',
  back: 'Returned to an earlier job',
  list: 'Another job on this January’s list. No vote found',
}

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

/** When someone held a job, in years: "2016 to 2019", "since 2020". `last` is the year of the latest list. */
export function span(p: Person, i: number, last: number): string {
  const from = p.j[i].s.slice(0, 4)
  const next = p.j[i + 1]
  const onLast = p.l[p.l.length - 1]?.[0] === last || Number(from) >= last
  if (!next && onLast) return `since ${from}`
  const to = next ? (next.k === 'again' ? String(Math.max(Number(from), ...p.l.filter(([y]) => `${y}-12-31` < next.s).map(([y]) => y))) : next.s.slice(0, 4)) : String(Math.max(Number(from), p.l[p.l.length - 1]?.[0] ?? 0))
  return to === from ? `in ${from}` : `${from} to ${to}`
}
