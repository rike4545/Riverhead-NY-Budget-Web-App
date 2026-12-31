'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import LoadError from './LoadError'
import { LoadingCard } from './useFetchJson'
import { fetchJSON } from '../lib/fetch-errors'
import { HISTORY_URL, SAYS, isMove, lastCalled, longDate, payWords, rate, span, when, type History, type Job, type Kind, type Person, type Vote } from '../lib/job-history'

// Titles and promotions since 2009 (/job-history/): look up a person or a job, then every change of job by year. Both read one
// file, fetched when the page opens (etl/build_job_history.py). A link can name what to look up: /job-history/?q=Testa.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const field = { minHeight: 44, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontSize: 16, fontFamily: 'inherit', width: '100%' } as const
const label = { fontWeight: 700, color: 'var(--rbl-text-strong)', fontSize: 15 } as const
const btn = { minHeight: 44, marginTop: 12, padding: '8px 14px', borderRadius: 10, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontWeight: 700, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const th = { textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--rbl-border)', fontWeight: 700, color: 'var(--rbl-text-strong)' } as const
const td = { padding: '9px 8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const FIRST = 20
/** How many of a list to show at first: all of it when that is only a few more. */
const start = (n: number) => (n <= FIRST + 5 ? n : FIRST)
const TRY = ['Town Engineer', 'Chief of Police', 'Building Inspector']

let kept: History | null = null
function useHistory() {
  const [data, setData] = useState<History | null>(kept)
  const [error, setError] = useState<unknown>(null)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (kept) return
    let here = true
    setError(null)
    fetchJSON<History>(HISTORY_URL, 'site').then((d) => { kept = d; if (here) setData(d) }).catch((e) => { if (here) setError(e) })
    return () => { here = false }
  }, [tries])
  return { data, error, retry: () => setTries((n) => n + 1) }
}

/** "Resolution 2018-521, July 17, 2018 agenda packet, page 20" */
function Source({ all, vote }: { all: History; vote: Vote }) {
  const [event, meeting, title] = all.docs[vote.d]
  return <><a href={all.link.replace('{event}', String(event))} style={link}>Resolution {vote.r}</a>, {longDate(meeting)} {title.toLowerCase()}, page {vote.g}</>
}
const isVote = (v: Partial<Vote>): v is Vote => v.r !== undefined

/** "$54,110 a year, up from $48,227", each amount marked with its year so the inflation switch adjusts it from there. */
function Pay({ j }: { j: Job }) {
  const pay = payWords(j)
  if (!pay) return <>Pay not in the resolution</>
  const hourly = j.u === 'h'
  return <><span data-dollars={hourly ? 'none' : pay.year}>{pay.now}</span>{pay.was && <>, <span data-dollars={hourly ? 'none' : pay.before}>{pay.was}</span></>}{j.n && isVote(j) ? ', from the next January list' : ''}</>
}

const words = (text: string) => text.trim().toLowerCase().split(/[\s,.]+/).filter(Boolean)
type Found = { p: Person; job: number | null }

/** People whose name has every word, then people who held a job whose title does. A whole name beats part of one: "Shaw, Eric" is not Shawn Erickson. */
function search(all: History, text: string): Found[] {
  const want = words(text)
  if (!want.length) return []
  const has = (s: string) => want.every((w) => s.toLowerCase().includes(w))
  const whole = (s: string) => { const in_ = words(s); return want.every((w) => in_.includes(w)) }
  const named = (is: (s: string) => boolean) => all.people.filter((p) => is(p.n) || p.a?.some(is))
  const exact = named(whole)
  const byName = exact.length ? exact : named(has)
  if (byName.length) return byName.map((p) => ({ p, job: null }))
  const titles = all.titles.map(has)
  const held = all.people.flatMap((p): Found[] => {
    const i = p.j.map((j) => titles[j.t] || !!j.b?.some((b) => titles[b])).lastIndexOf(true)
    return i >= 0 ? [{ p, job: i }] : p.x?.some((x) => titles[x.t]) ? [{ p, job: null }] : []
  })
  // Whoever has it now comes first, then the most recent.
  const ended = (f: Found) => (f.job === null ? 0 : span(f.p, f.job, all.last).startsWith('since') ? 9999 : Number(span(f.p, f.job, all.last).slice(-4)))
  return held.sort((a, b) => ended(b) - ended(a) || a.p.n.localeCompare(b.p.n))
}

function Entry({ all, p, i }: { all: History; p: Person; i: number }) {
  const j = p.j[i]
  return (
    <li>
      <span className="jh-when">{when(j)}</span>
      <div>
        <strong>{all.titles[j.t]}</strong>
        <span className="jh-how">{SAYS[j.k]}{j.down ? ', at lower pay' : ''}</span>
        {j.p !== undefined && <span><Pay j={j} /></span>}
        {isVote(j) && <span className="jh-from"><Source all={all} vote={j} />{j.about ? '. It gives no start date, so this is the day of the vote' : ''}{j.fix && <>. Corrected by <Source all={all} vote={j.fix} /></>}</span>}
        {j.b && <span className="jh-from">The January lists call the job {j.b.map((b) => all.titles[b]).join(', then ')}</span>}
      </div>
    </li>
  )
}

function Card({ all, found, open }: { all: History; found: Found; open: boolean }) {
  const { p, job } = found
  const at = job ?? p.j.length - 1
  const lists = p.l.map(([y]) => y)
  return (
    <details className="jh-person" open={open}>
      <summary>
        <strong>{p.n}</strong>
        <span>{all.titles[p.j[at].t]}, {span(p, at, all.last)}</span>
      </summary>
      <div className="jh-body">
        <ol className="jh-jobs">{p.j.map((_, i) => <Entry key={i} all={all} p={p} i={i} />)}</ol>
        {p.x && (
          <p><strong>Also held</strong> {p.x.map((x, i) => <span key={i}>{i > 0 && '; '}{all.titles[x.t]}, from {when(x)}{isVote(x) && <> (<Source all={all} vote={x} />)</>}</span>)}.</p>
        )}
        {p.r && (
          <details>
            <summary>{p.r.length === 1 ? 'A pay change' : `${p.r.length} pay changes`} the Board voted for this person</summary>
            <ul>
              {p.r.map((r, i) => (
                <li key={i}>{longDate(r.s)}: {r.p !== undefined ? <span data-dollars={r.u ? 'none' : r.s.slice(0, 4)}>{rate(r.p, r.u === 'h')}</span> : `moved to Group ${r.step?.replace('/', ', step ')} of the pay scale`}. <span className="jh-from"><Source all={all} vote={r} />.</span></li>
              ))}
            </ul>
          </details>
        )}
        {lists.length > 0 && (
          <details>
            <summary>Pay on each January list, {lists.length === 1 ? lists[0] : `${lists[0]} to ${lists[lists.length - 1]}`}</summary>
            <ul className="jh-pay">
              {p.l.map(([y, , pay, unit]) => <li key={y} data-dollars={unit ? 'none' : y}><span>{y}</span> <strong>{rate(pay, unit === 'h')}</strong></li>)}
            </ul>
          </details>
        )}
        <p style={{ ...help, margin: '10px 0 0' }}>
          {p.a && <>Also in the records as {p.a.join('; ')}. </>}
          {p.k ? <a href={`${base}/payroll/?tab=actual&year=all&q=${encodeURIComponent(p.k)}`} style={link}>What the Town paid {p.n.split(', ').reverse().join(' ')} each year</a> : 'Left before 2018, the first year of pay on file.'}
        </p>
      </div>
    </details>
  )
}

type Choice = 'moves' | 'promoted' | 'other' | 'retitled' | 'back' | 'down' | 'starts'
const CHOICES: Record<Choice, { says: string; is: (j: Job, move: boolean) => boolean }> = {
  moves: { says: 'Every change of job', is: (_, move) => move },
  promoted: { says: 'Promotions', is: (j, move) => move && j.k === 'promoted' },
  other: { says: 'Other new jobs', is: (j, move) => move && (['appointed', 'elected', 'transferred', 'list'] as Kind[]).includes(j.k) },
  retitled: { says: 'New titles for the same position', is: (j, move) => move && j.k === 'retitled' },
  back: { says: 'Back to an earlier job', is: (j, move) => move && j.k === 'back' },
  down: { says: 'Moves to lower pay', is: (j, move) => move && j.down === 1 },
  starts: { says: 'First jobs and returns', is: (j, move) => !move && j.k !== 'here' },
}

export default function JobHistory() {
  const id = useId()
  const { data, error, retry } = useHistory()
  const [find, setFind] = useState('')
  const [all, setAll] = useState(false)
  const [year, setYear] = useState<number | 'all' | null>(null)
  const [choice, setChoice] = useState<Choice>('moves')
  const [more, setMore] = useState(false)
  const top = useRef<HTMLElement>(null)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) setFind(q)
  }, [])

  const found = useMemo(() => (data ? search(data, find) : []), [data, find])
  const rows = useMemo(() => (data ? data.people.flatMap((p) => p.j.map((j, i) => ({ p, j, i, move: isMove(p, i) }))) : []), [data])
  const at = year ?? data?.last ?? null
  const listed = useMemo(
    () => rows.filter((r) => CHOICES[choice].is(r.j, r.move) && (at === 'all' || r.j.s.startsWith(String(at)))).sort((a, b) => b.j.s.localeCompare(a.j.s) || a.p.n.localeCompare(b.p.n)),
    [rows, choice, at],
  )
  const years = data ? Array.from({ length: data.last - data.first + 1 }, (_, i) => data.last - i) : []
  const count = (y: number) => rows.filter((r) => CHOICES[choice].is(r.j, r.move) && r.j.s.startsWith(String(y))).length
  const show = (name: string) => { setFind(name); setAll(false); top.current?.scrollIntoView({ block: 'start' }) }
  const waiting = error
    ? <LoadError what="The job records didn’t load." still="The rest of this page is unaffected." error={error} onRetry={retry} />
    : <LoadingCard label="Loading the job records…" />

  return (
    <>
      <section ref={top} style={{ ...card, scrollMarginTop: 12 }} aria-labelledby="look-up">
        <h2 id="look-up" style={h2}>Look up a person or a job</h2>
        <div style={{ display: 'grid', gap: 4, maxWidth: 520 }}>
          <label htmlFor={`${id}-find`} style={label}>Name or job title</label>
          <input id={`${id}-find`} type="search" autoComplete="off" value={find} onChange={(e) => { setFind(e.target.value); setAll(false) }} style={field} />
        </div>
        {!find.trim() && (
          <div className="jh-try">
            <span style={help}>For example:</span>
            {TRY.map((t) => <button key={t} type="button" onClick={() => setFind(t)}>{t}</button>)}
          </div>
        )}
        {!data ? (error || find.trim() ? <div style={{ marginTop: 14 }}>{waiting}</div> : null) : find.trim() ? (
          <>
            <p role="status" style={{ ...help, margin: '12px 0 8px' }}>
              {found.length === 0 ? `No name or job title matches “${find.trim()}”.` : found.length === 1 ? '1 person.' : all || start(found.length) === found.length ? `${found.length} people.` : `${FIRST} of ${found.length} people.`}
            </p>
            {(all ? found : found.slice(0, start(found.length))).map((f) => <Card key={f.p.id} all={data} found={f} open={found.length === 1} />)}
            {start(found.length) < found.length && <button type="button" onClick={() => setAll((v) => !v)} style={btn} aria-expanded={all}>{all ? `Show the first ${FIRST}` : `Show all ${found.length}`}</button>}
          </>
        ) : null}
      </section>

      <section style={card} aria-labelledby="by-year">
        <h2 id="by-year" style={h2}>Promotions and new jobs, year by year</h2>
        <p style={prose}>Choose a year and what to list. Choose a name to see all of that person’s jobs.</p>
        {!data ? waiting : (
          <>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(min(220px,100%),1fr))', maxWidth: 560 }}>
              <div style={{ display: 'grid', gap: 4 }}>
                <label htmlFor={`${id}-year`} style={label}>Year</label>
                <select id={`${id}-year`} value={String(at)} onChange={(e) => { setYear(e.target.value === 'all' ? 'all' : Number(e.target.value)); setMore(false) }} style={field}>
                  {years.map((y) => <option key={y} value={y}>{y} ({count(y)})</option>)}
                  <option value="all">All years ({rows.filter((r) => CHOICES[choice].is(r.j, r.move)).length})</option>
                </select>
              </div>
              <div style={{ display: 'grid', gap: 4 }}>
                <label htmlFor={`${id}-what`} style={label}>What to list</label>
                <select id={`${id}-what`} value={choice} onChange={(e) => { setChoice(e.target.value as Choice); setMore(false) }} style={field}>
                  {(Object.keys(CHOICES) as Choice[]).map((c) => <option key={c} value={c}>{CHOICES[c].says}</option>)}
                </select>
              </div>
            </div>
            <p role="status" style={{ ...help, margin: '12px 0 6px' }}>
              {listed.length === 0 ? `None on record ${at === 'all' ? '' : `in ${at}`}.`.replace(' .', '.') : more || start(listed.length) === listed.length ? `${listed.length}, latest first.` : `${FIRST} of ${listed.length}, latest first.`}
            </p>
            {listed.length > 0 && (
              <div data-scroll-region style={{ overflowX: 'auto' }}>
                <table className="rbl-stack jh-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
                  <caption className="rbl-sr-only">{CHOICES[choice].says}{at === 'all' ? ' since 2009' : ` in ${at}`}</caption>
                  <thead><tr><th scope="col" style={th}>Who</th><th scope="col" style={th}>What changed</th><th scope="col" style={th}>Pay</th><th scope="col" style={th}>Vote</th></tr></thead>
                  <tbody>
                    {(more ? listed : listed.slice(0, start(listed.length))).map(({ p, j, i, move }) => (
                      <tr key={`${p.id}-${i}`}>
                        <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 400 }}>
                          <button type="button" className="jh-name" onClick={() => show(p.n)}>{p.n}</button>
                          <span style={{ ...help, display: 'block' }}>{when(j)}</span>
                        </th>
                        <td data-label="What changed" className="rbl-stack-prose" style={td}>
                          <strong style={{ color: 'var(--rbl-text-strong)' }}>{data.titles[j.t]}</strong>
                          <span style={{ ...help, display: 'block' }}>{SAYS[j.k].replace(/\. No vote found$/, '')}{j.down ? ', at lower pay' : ''}{move ? `. Before: ${lastCalled(data, p.j[i - 1])}` : ''}</span>
                        </td>
                        <td data-label="Pay" className="rbl-stack-prose" style={td}><Pay j={j} /></td>
                        <td data-label="Vote" className="rbl-stack-prose" style={{ ...td, whiteSpace: 'nowrap' }}>{isVote(j) ? <a href={data.link.replace('{event}', String(data.docs[j.d][0]))} style={link}>Resolution {j.r}</a> : j.k === 'elected' ? 'An election' : 'None found'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {start(listed.length) < listed.length && <button type="button" onClick={() => setMore((v) => !v)} style={btn} aria-expanded={more}>{more ? `Show the first ${FIRST}` : `Show all ${listed.length}`}</button>}
          </>
        )}
      </section>
    </>
  )
}
