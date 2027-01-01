'use client'

import { useEffect, useState } from 'react'
import { fetchJSON } from '../lib/fetch-errors'
import { HISTORY_URL, SAYS, left, longDate, part, payWords, rate, span, term, when, type Again, type History, type Job, type Leaving, type Person, type Vote, type Year } from '../lib/job-history'

// What this site shows about one Town employee, in two steps. First, what the Town paid them each year (YearTotals). Then, once a
// reader chooses "See details", their full Town service (Service): every job in order with the vote behind it, the day they left
// where the Board accepted it, each year's pay and each vote on it. Employee pay (/payroll/) and titles and promotions
// (/job-history/) both use these. The jobs come from one file, fetched when it is first needed (etl/build_job_history.py).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const small = { display: 'block', color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 400, lineHeight: 1.35 } as const
const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

let kept: History | null = null
/** The job records, fetched once a page needs them. */
export function useHistory(needed = true) {
  const [data, setData] = useState<History | null>(kept)
  const [error, setError] = useState<unknown>(null)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (!needed) return
    if (kept) { setData(kept); return }
    let here = true
    setError(null)
    fetchJSON<History>(HISTORY_URL, 'site').then((d) => { kept = d; if (here) setData(d) }).catch((e) => { if (here) setError(e) })
    return () => { here = false }
  }, [needed, tries])
  return { data, error, retry: () => setTries((n) => n + 1) }
}

/** The label that opens and closes someone's details. */
export const More = () => <span className="yt-more"><span>See details</span><span>Hide details</span></span>

/** What the Town paid someone each year, newest first. */
export function YearTotals({ all, p }: { all: History; p: Person }) {
  const reports = Object.keys(all.covered).map(Number), first = reports[0], last = reports[reports.length - 1]
  const paid = new Map(p.y.map((y) => [y.y, y.g]))
  if (!reports.some((y) => paid.get(y) !== undefined)) {
    const from = p.y[0].y, to = p.y[p.y.length - 1].y
    return <span className="yt-none">{to < first ? `On the Town’s records ${from === to ? `in ${from}` : `from ${from} to ${to}`}, before the pay reports on file start in ${first}.` : from > last ? `Started in ${from}. The pay reports on file end with ${last}.` : `Not found in the Town’s pay reports, which run from ${first} to ${last}.`}</span>
  }
  return (
    <span className="yt">
      {reports.reverse().map((y) => { const g = paid.get(y); return <span key={y}><small>{y}</small>{g === undefined ? <i>—<span className="rbl-sr-only"> not paid</span></i> : <b data-dollars={y}>{dollars(g)}</b>}</span> })}
    </span>
  )
}

/** "Resolution 2018-521, July 17, 2018 agenda packet, page 20" */
function Source({ all, vote }: { all: History; vote: Vote }) {
  const [event, meeting, title] = all.docs[vote.d]
  return <><a href={all.link.replace('{event}', String(event))} style={link}>Resolution {vote.r}</a>, {longDate(meeting)} {title.toLowerCase()}, page {vote.g}</>
}
export const isVote = (v: Partial<Vote>): v is Vote => v.r !== undefined

/** "$54,110 a year, up from $48,227", each amount marked with its year so the inflation switch adjusts it from there. */
function Pay({ j }: { j: Job }) {
  const pay = payWords(j)
  if (!pay) return <>The resolution gives no pay</>
  const hourly = j.u === 'h'
  return <><span data-dollars={hourly ? 'none' : pay.year}>{pay.now}</span>{pay.was && <>, <span data-dollars={hourly ? 'none' : pay.before}>{pay.was}</span></>}{j.n && isVote(j) ? ', from the next January list' : ''}</>
}

/** What kind of change it was. */
export const how = (j: Job) => (j.ft && j.k === 'appointed' ? 'Moved from part-time or hourly work to a full-time salary' : `${SAYS[j.k]}${j.down ? ', at lower pay' : ''}`)

/** The later votes that gave the same seasonal, temporary or call-in job again. */
function Seasons({ all, again }: { all: History; again: Again[] }) {
  return (
    <details>
      <summary>The same job again {again.length === 1 ? 'once' : `${again.length} times`}, {again.length === 1 ? 'from' : 'most recently from'} {longDate(again[again.length - 1].s)}</summary>
      <ul>
        {again.map((z, i) => (
          <li key={i}>{longDate(z.s)}{z.e ? ` to ${longDate(z.e)}` : ''}{z.p !== undefined && <>, <span data-dollars="none">{rate(z.p, true)}</span></>}. <span className="jh-from"><Source all={all} vote={z} />.</span></li>
        ))}
      </ul>
    </details>
  )
}

function Entry({ all, j }: { all: History; j: Job }) {
  const until = term(j)
  return (
    <li>
      <span className="jh-when">{when(j)}</span>
      <div>
        <strong>{all.titles[j.t]}</strong>
        <span className="jh-how">{how(j)}</span>
        {j.p !== undefined && <span><Pay j={j} /></span>}
        {until && <span>{until}</span>}
        {isVote(j) && <span className="jh-from"><Source all={all} vote={j} />{j.about ? '. It gives no start date, so this is the day of the vote' : ''}{j.fix && <>. Corrected by <Source all={all} vote={j.fix} /></>}</span>}
        {j.b && <span className="jh-from">The January lists call the job {j.b.map((b) => all.titles[b]).join(', then ')}</span>}
        {j.z && <Seasons all={all} again={j.z} />}
      </div>
    </li>
  )
}

/** The day someone left, where the Board accepted a retirement, a resignation or a move to another employer. */
function Left({ all, q, late }: { all: History; q: Leaving; late: number[] }) {
  return (
    <li className="jh-left">
      <span className="jh-when">{q.by ? 'By ' : ''}{longDate(q.s)}</span>
      <div>
        <strong>{left(q)}</strong>
        <span className="jh-from"><Source all={all} vote={q} />{q.about ? '. It gives no date, so this is the day of the vote' : ''}</span>
        {late.length > 0 && <span className="jh-from">The January {late.length === 1 ? `list for ${late[0]} still has` : `lists for ${late.join(' and ')} still have`} the name</span>}
      </div>
    </li>
  )
}

/** Each year's pay: the rate, what a salary comes to by December 31, and everything the Town paid. */
function Years({ all, p, open }: { all: History; p: Person; open: boolean }) {
  const salaried = p.y.some((y) => y.e !== undefined), paid = p.y.some((y) => y.g !== undefined)
  const first = p.y[0].y, last = p.y[p.y.length - 1].y
  const set = (y: Year) => (y.p !== undefined ? <span data-dollars={y.u ? 'none' : y.y}>{y.u ? rate(y.p, true) : dollars(y.p)}</span>
    : <span style={small}>{y.c !== undefined ? `No vote found; payroll has “${all.titles[y.c]}”` : y.q ? 'Paid after leaving' : 'Not in the vote'}</span>)
  return (
    <details open={open}>
      <summary>Pay the Board set, year by year, {first === last ? first : `${first} to ${last}`}</summary>
      <div data-scroll-region style={{ overflowX: 'auto' }}>
        <table className="jh-years">
          <caption className="rbl-sr-only">Pay of {p.n}, year by year</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Pay the Board set</th>{salaried && <th scope="col">Comes to by December 31</th>}{paid && <th scope="col">What the Town paid</th>}</tr></thead>
          <tbody>
            {p.y.map((y) => (
              <tr key={y.y}>
                <th scope="row">{y.y}{part(y) && <span style={small}>{part(y)}</span>}</th>
                <td>{set(y)}</td>
                {salaried && <td>{y.e !== undefined ? <>{y.a ? 'about ' : y.m ? 'at least ' : ''}<span data-dollars={y.y}>{dollars(y.e)}</span></> : y.o ? <span style={small}>No leaving date on record</span> : '—'}</td>}
                {paid && <td>{y.g !== undefined ? <span data-dollars={y.y}>{dollars(y.g)}</span> : '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ ...help, margin: '6px 0 0' }}>See <a href={`${base}/job-history/#year-pay`} style={link}>what each column means</a>.</p>
    </details>
  )
}

/**
 * Everything on record about one person's work for the Town. On the payroll page the kinds of pay follow it, so it doesn't link
 * there. That page gives payroll's forms of the name as `onPayroll`, the one it shows first.
 */
export function Service({ all, p, onPayroll }: { all: History; p: Person; onPayroll?: string[] }) {
  const events = [...(p.q ?? []).map((q) => ({ s: q.s, q, j: null })), ...p.j.map((j) => ({ s: j.s, q: null, j }))].sort((a, b) => a.s.localeCompare(b.s))
  const lastLeft = p.q?.[p.q.length - 1]
  const others = Array.from(new Set([...(onPayroll ?? []), p.n, ...(p.a ?? [])])).filter((name) => name !== (onPayroll?.[0] ?? p.n))
  return (
    <div className="jh-body">
      <ol className="jh-jobs">{events.map((x, i) => (x.q ? <Left key={i} all={all} q={x.q} late={x.q === lastLeft ? p.late ?? [] : []} /> : <Entry key={i} all={all} j={x.j!} />))}</ol>
      {p.x && (
        <p><strong>Also held</strong> {p.x.map((x, i) => <span key={i}>{i > 0 && '; '}{all.titles[x.t]}, from {when(x)}{isVote(x) && <> (<Source all={all} vote={x} />)</>}</span>)}.</p>
      )}
      <Years all={all} p={p} open={!onPayroll} />
      {p.r && (
        <details>
          <summary>{p.r.length === 1 ? 'A pay change' : `${p.r.length} pay changes`} the Board voted for this person</summary>
          <ul>
            {p.r.map((r, i) => (
              <li key={i}>{longDate(r.s)}: {r.p !== undefined ? <span data-dollars={r.u ? 'none' : r.s.slice(0, 4)}>{rate(r.p, r.u === 'h')}</span> : `moved to Group ${r.step?.replace('/', ', step ')} of the pay scale`}. <span className="jh-from"><Source all={all} vote={r} />{r.about ? '. It gives no start date, so this is the day of the vote' : ''}.</span></li>
            ))}
          </ul>
        </details>
      )}
      <p style={{ ...help, margin: '10px 0 0' }}>
        {others.length > 0 && <>Also in the records as {others.join('; ')}. </>}
        {p.h && <>Payroll gives the hire date as {p.h.length === 4 ? p.h : longDate(p.h)}. </>}
        {p.c && <>Payroll has this person under an individual contract, not a union agreement, {p.c[0] === p.c[1] ? `in ${p.c[0]}` : `from ${p.c[0]} to ${p.c[1]}`}. </>}
        {p.k && !onPayroll && <a href={`${base}/payroll/?tab=actual&year=all&q=${encodeURIComponent(p.k)}&open=all`} style={link}>Overtime and other pay of {p.n.split(', ').reverse().join(' ')} each year</a>}
      </p>
    </div>
  )
}

/** One person: their totals, then their full service once a reader asks. `job` and `as` say why a search found them: a job it named, or an earlier name. */
export function PersonCard({ all, p, job = null, as, open }: { all: History; p: Person; job?: number | null; as?: string; open: boolean }) {
  const [seen, setSeen] = useState(open)
  return (
    <details className="jh-person" open={open} onToggle={(e) => { if (e.currentTarget.open) setSeen(true) }}>
      <summary>
        <strong>{p.n}</strong>
        <More />
        {job !== null && <span className="jh-held">{all.titles[p.j[job].t]}, {span(p, job)}</span>}
        {as && <span className="jh-held">Also in the records as {as}</span>}
        <YearTotals all={all} p={p} />
      </summary>
      {seen && <Service all={all} p={p} />}
    </details>
  )
}

