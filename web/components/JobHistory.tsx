'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import LoadError from './LoadError'
import { PersonCard, how, isVote, useHistory } from './TownService'
import { LoadingCard } from './useFetchJson'
import { isMove, isShort, jobLeft, lastCalled, left, longDate, term, when, type History, type Job, type Kind, type Leaving, type Person } from '../lib/job-history'

// Titles and promotions since 2009 (/job-history/): look up a person or a job, then every change of job by year. Both read one
// file, fetched when the page opens (etl/build_job_history.py). A link can name what to look up: /job-history/?q=Testa.
// A person found starts with what the Town paid them each year. "See details" opens their full service (TownService.tsx).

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

const words = (text: string) => text.trim().toLowerCase().split(/[\s,.]+/).filter(Boolean)
/** `job` is the one a search for a title found, and `as` the other name a search for a person did. */
type Found = { p: Person; job: number | null; as?: string }

/** People whose name has every word, then people who held a job whose title does. A whole name beats part of one: "Shaw, Eric" is not Shawn Erickson. */
function search(all: History, text: string): Found[] {
  const want = words(text)
  if (!want.length) return []
  const has = (s: string) => want.every((w) => s.toLowerCase().includes(w))
  const whole = (s: string) => { const in_ = words(s); return want.every((w) => in_.includes(w)) }
  // Whoever goes by the name now comes before whoever used to.
  const named = (is: (s: string) => boolean): Found[] => [
    ...all.people.filter((p) => is(p.n)).map((p) => ({ p, job: null })),
    ...all.people.filter((p) => !is(p.n) && p.a?.some(is)).map((p) => ({ p, job: null, as: p.a!.find(is) })),
  ]
  const exact = named(whole)
  const byName = exact.length ? exact : named(has)
  if (byName.length) return byName
  const titles = all.titles.map(has)
  const held = all.people.flatMap((p): Found[] => {
    const i = p.j.map((j) => titles[j.t] || !!j.b?.some((b) => titles[b])).lastIndexOf(true)
    return i >= 0 ? [{ p, job: i }] : p.x?.some((x) => titles[x.t]) ? [{ p, job: null }] : []
  })
  // Whoever has it now comes first, then the most recent.
  const ended = (f: Found) => { const j = f.job === null ? null : f.p.j[f.job]; return !j ? 0 : j.to === 0 ? 9999 : j.to ?? Number(j.s.slice(0, 4)) }
  return held.sort((a, b) => ended(b) - ended(a) || a.p.n.localeCompare(b.p.n))
}

/** One line of the list by year: a job, one more season of it, or the day someone left. */
type Row = { p: Person; s: string; i: number; move: boolean; short: boolean; more?: boolean } & ({ j: Job; q?: undefined } | { q: Leaving; j?: undefined })
const listRows = (all: History): Row[] => all.people.flatMap((p) => [
  ...p.j.flatMap((j, i): Row[] => {
    const short = isShort(all.titles[j.t])
    return [{ p, s: j.s, i, j, move: isMove(all.titles, p, i), short }, ...(j.z ?? []).map((z): Row => ({ p, s: z.s, i, j: { t: j.t, k: j.k, u: j.u, ...z }, move: false, short: true, more: true }))]
  }),
  ...(p.q ?? []).map((q): Row => ({ p, s: q.s, i: -1, q, move: false, short: false })),
])

type Choice = 'moves' | 'promoted' | 'other' | 'retitled' | 'back' | 'down' | 'fulltime' | 'starts' | 'short' | 'left'
const moved = (...kinds: Kind[]) => (r: Row) => r.move && !!r.j && kinds.includes(r.j.k)
const CHOICES: Record<Choice, { says: string; is: (r: Row) => boolean }> = {
  moves: { says: 'Every change of job', is: (r) => r.move },
  promoted: { says: 'Promotions', is: moved('promoted') },
  other: { says: 'Other new jobs', is: moved('appointed', 'elected', 'transferred', 'list') },
  retitled: { says: 'New titles for the same position', is: moved('retitled') },
  back: { says: 'Back to an earlier job', is: moved('back') },
  down: { says: 'Moves to lower pay', is: (r) => r.move && r.j?.down === 1 },
  fulltime: { says: 'Part-time or hourly to full-time', is: (r) => r.move && r.j?.ft === 1 },
  starts: { says: 'First jobs and returns', is: (r) => !!r.j && !r.move && !r.short && r.j.k !== 'here' },
  short: { says: 'Seasonal, temporary and call-in jobs', is: (r) => r.short },
  left: { says: 'Retirements and resignations', is: (r) => !!r.q },
}

/** What changed, for the list by year: the new job, or how the person left. */
function Change({ all, r }: { all: History; r: Row }) {
  const strong = { color: 'var(--rbl-text-strong)' } as const, under = { ...help, display: 'block' } as const
  if (r.q) return <><strong style={strong}>{left(r.q)}</strong><span style={under}>{all.titles[jobLeft(r.p, r.q).t]}</span></>
  const until = term(r.j)
  return (
    <>
      <strong style={strong}>{all.titles[r.j.t]}</strong>
      <span style={under}>{r.more ? 'The same job again' : how(r.j).replace(/, with no vote found$/, '')}{until ? `. ${until}` : ''}{r.move ? `. Before: ${lastCalled(all, r.p.j[r.i - 1])}` : ''}</span>
    </>
  )
}

export default function JobHistory() {
  const id = useId()
  const { data, error, retry } = useHistory()
  const [find, setFind] = useState('')
  const [all, setAll] = useState(false)
  const [year, setYear] = useState<number | 'all' | null>(null)
  const [choice, setChoice] = useState<Choice>('moves')
  const [more, setMore] = useState(false)
  // The person chosen in the list by year, whose details open: choosing a name there asks for them.
  const [opened, setOpened] = useState<string | null>(null)
  const top = useRef<HTMLElement>(null)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) setFind(q)
  }, [])

  const found = useMemo(() => (data ? search(data, find) : []), [data, find])
  const rows = useMemo(() => (data ? listRows(data) : []), [data])
  const at = year ?? data?.last ?? null
  const chosen = useMemo(() => rows.filter(CHOICES[choice].is), [rows, choice])
  const listed = useMemo(
    () => chosen.filter((r) => at === 'all' || r.s.startsWith(String(at))).sort((a, b) => b.s.localeCompare(a.s) || a.p.n.localeCompare(b.p.n)),
    [chosen, at],
  )
  const years = data ? Array.from({ length: data.last - data.first + 1 }, (_, i) => data.last - i) : []
  const count = (y: number) => chosen.filter((r) => r.s.startsWith(String(y))).length
  const look = (text: string) => { setFind(text); setAll(false); setOpened(null) }
  const show = (p: Person) => { setFind(p.n); setAll(false); setOpened(p.id); top.current?.scrollIntoView({ block: 'start' }) }
  const waiting = error
    ? <LoadError what="The job records didn’t load." still="The rest of this page is unaffected." error={error} onRetry={retry} />
    : <LoadingCard label="Loading the job records…" />

  return (
    <>
      <section ref={top} style={{ ...card, scrollMarginTop: 12 }} aria-labelledby="look-up">
        <h2 id="look-up" style={h2}>Look up a person or a job</h2>
        <div style={{ display: 'grid', gap: 4, maxWidth: 520 }}>
          <label htmlFor={`${id}-find`} style={label}>Name or job title</label>
          <input id={`${id}-find`} type="search" autoComplete="off" value={find} onChange={(e) => look(e.target.value)} style={field} />
        </div>
        {!find.trim() && (
          <div className="jh-try">
            <span style={help}>For example:</span>
            {TRY.map((t) => <button key={t} type="button" onClick={() => look(t)}>{t}</button>)}
          </div>
        )}
        {!data ? (error || find.trim() ? <div style={{ marginTop: 14 }}>{waiting}</div> : null) : find.trim() ? (
          <>
            <p role="status" style={{ ...help, margin: '12px 0 8px' }}>
              {found.length === 0 ? `No name or job title matches “${find.trim()}”.` : found.length === 1 ? '1 person.' : all || start(found.length) === found.length ? `${found.length} people.` : `${FIRST} of ${found.length} people.`}
            </p>
            {(all ? found : found.slice(0, start(found.length))).map((f) => <PersonCard key={`${f.p.id} ${opened}`} all={data} p={f.p} job={f.job} as={f.as} open={f.p.id === opened} />)}
            {start(found.length) < found.length && <button type="button" onClick={() => setAll((v) => !v)} style={btn} aria-expanded={all}>{all ? `Show the first ${FIRST}` : `Show all ${found.length}`}</button>}
          </>
        ) : null}
      </section>

      <section style={card} aria-labelledby="by-year">
        <h2 id="by-year" style={h2}>Promotions, new jobs and departures, year by year</h2>
        <p style={prose}>Choose a year and what to list. Choose a name to see all of that person’s jobs and pay.</p>
        {!data ? waiting : (
          <>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(min(220px,100%),1fr))', maxWidth: 560 }}>
              <div style={{ display: 'grid', gap: 4 }}>
                <label htmlFor={`${id}-year`} style={label}>Year</label>
                <select id={`${id}-year`} value={String(at)} onChange={(e) => { setYear(e.target.value === 'all' ? 'all' : Number(e.target.value)); setMore(false) }} style={field}>
                  {years.map((y) => <option key={y} value={y}>{y} ({count(y)})</option>)}
                  <option value="all">All years ({chosen.length})</option>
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
                  <thead><tr><th scope="col" style={th}>Who</th><th scope="col" style={th}>What changed</th><th scope="col" style={th}>Vote</th></tr></thead>
                  <tbody>
                    {(more ? listed : listed.slice(0, start(listed.length))).map((r, n) => (
                      <tr key={`${r.p.id}-${r.s}-${n}`}>
                        <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 400 }}>
                          <button type="button" className="jh-name" onClick={() => show(r.p)}>{r.p.n}</button>
                          <span style={{ ...help, display: 'block' }}>{r.q ? `${r.q.by ? 'By ' : ''}${longDate(r.s)}` : when(r.j)}</span>
                        </th>
                        <td data-label="What changed" className="rbl-stack-prose" style={td}><Change all={data} r={r} /></td>
                        <td data-label="Vote" className="rbl-stack-prose" style={{ ...td, whiteSpace: 'nowrap' }}>{(() => { const v = r.j ?? r.q; return isVote(v) ? <a href={data.link.replace('{event}', String(data.docs[v.d][0]))} style={link}>Resolution {v.r}</a> : r.j?.k === 'elected' ? 'An election' : 'None found' })()}</td>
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
