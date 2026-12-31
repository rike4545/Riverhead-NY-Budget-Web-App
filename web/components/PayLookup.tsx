'use client'

import { useId, useMemo, useState } from 'react'
import type { Kind, LookupRow, NextRow, Week } from '../lib/pay-and-inflation'

// "Look up a job or a person" (/pay-and-inflation/): every salary on the 2026 list beside what the same job paid in 2019, or
// beside the person's own first yearly salary on a list since 2009, with what that pay would be now had it kept up with prices,
// and with raises at private companies. A third view has everyone on the draft 2027 lists, beside their 2026 pay and with no
// inflation in it. Today's pay is given by the hour too, where payroll says how many hours a week it is for.
// Amounts put in 2026 dollars have four figures, as everywhere on the site: the indexes have no more to give.
// On a phone each row is a name with its figures listed under it (site.css, .rbl-stack).

const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const field = { minHeight: 44, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontSize: 16, fontFamily: 'inherit', width: '100%' } as const
const label = { fontWeight: 700, color: 'var(--rbl-text-strong)', fontSize: 15 } as const
const btn = { minHeight: 44, marginTop: 12, padding: '8px 14px', borderRadius: 10, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontWeight: 700, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit' } as const
const th = { textAlign: 'right', padding: '6px 8px', borderBottom: '1px solid var(--rbl-border)', fontWeight: 700, color: 'var(--rbl-text-strong)' } as const
const td = { padding: '9px 8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const four = (n: number) => usd(Number(n.toPrecision(4)))
const FIRST = 10
/** "$41.2620 an hour", to four decimals as the Town prints an hourly rate, or nothing for a job with no set hours. */
function Hour({ pay, week, hours }: { pay: number; week: Week; hours: Record<35 | 40, number> }) {
  return week === null ? null : <span style={{ ...help, display: 'block' }}>${(pay / hours[week]).toFixed(4)} an hour</span>
}

type View = 'job' | 'person' | 'next'
type Worth = Record<number, [prices: number, companies: number]>
/** One line of the table. `was` is the earlier pay in 2026 dollars, `like` that pay with private companies' raises since, and `change` how much more or less the pay buys. */
type Line = { kind: Kind; title: string; step: string | null; people: string[]; pay: number; week: Week; then: number | null; year: number | null; was: number | null; like: number | null; change: number | null; note: string | null; as: string | null }

function lines(rows: LookupRow[], view: View, start: number, now: number, worth: Worth): Line[] {
  const all = new Map<string, Line>()
  for (const [name, title, step, kind, pay, week, job, note, year, first, as] of rows) {
    const [then, from] = view === 'job' ? [job, start] : [first, year]
    const [was, like] = then === null || from === null ? [null, null] : worth[from].map((w) => then * w)
    // Jobs that pay the same for the same step, rank or office share a line. People each have their own.
    const key = view === 'job' ? [title, step, pay, week, then].join('|') : name
    const line = all.get(key)
    if (line) line.people.push(name)
    else all.set(key, { kind, title, step, people: [name], pay, week, then, year: from, was, like, change: was === null ? null : pay / was - 1, note: view === 'job' ? note : was === null ? `First on the list in ${now}.` : null, as: view === 'person' ? as : null })
  }
  return Array.from(all.values())
}
/** The draft 2027 lists: each person's pay in 2026, and what 2027 would bring with any raise the draft adds to the list's. */
const ahead = (rows: NextRow[]): Line[] => rows.map(([name, title, step, kind, week, was, list, raised]) => {
  const pay = raised ?? list
  return { kind, title, step, people: [name], pay, week, then: was, year: null, was, like: null, change: was === null ? null : pay / was - 1, note: raised === null ? null : `Includes a separate raise of ${usd(raised - list)}.`, as: null }
})
type Sort = 'loss' | 'gain' | 'pay' | 'name'
const SORTS: Record<Sort, string> = { loss: 'Furthest behind prices first', gain: 'Furthest ahead of prices first', pay: 'Highest pay first', name: 'A to Z' }
const RAISE_SORTS: Record<Sort, string> = { ...SORTS, loss: 'Smallest raise first', gain: 'Biggest raise first' }
const KINDS: Record<Kind, string> = { civilian: 'Civilian staff', police: 'Police', elected: 'Elected offices', manager: 'Managers' }

function Difference({ row, even }: { row: Line; even: number }) {
  if (row.change === null || row.was === null) return null
  const gap = Math.round(Math.abs(row.pay - row.was) / 100) * 100
  const [word, side] = row.change < 0 ? ['behind', 'less'] : ['ahead', 'more']
  if (Math.abs(row.change) <= even) return <><strong>About even</strong><span style={{ ...help, display: 'block' }}>{(Math.abs(row.change) * 100).toFixed(1)}% {word}</span></>
  return <><strong className={`pi-${side}`}>{(Math.abs(row.change) * 100).toFixed(1)}% {word}</strong><span style={{ ...help, display: 'block' }}>{usd(gap)} a year</span></>
}

/** `status` is how the vote on the 2027 lists stands, with its verb ("are proposed, not yet voted on"), and `rise` how much prices rose in the latest year. */
export default function PayLookup({ rows, next, worth, hours, start, since, now, even, rise, status }: { rows: LookupRow[]; next: NextRow[]; worth: Worth; hours: Record<35 | 40, number>; start: number; since: number; now: number; even: number; rise: number; status: string }) {
  const id = useId()
  const [view, setView] = useState<View>('job')
  const listed = useMemo(() => (view === 'next' ? ahead(next) : lines(rows, view, start, now, worth)), [rows, next, view, start, now, worth])
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [find, setFind] = useState('')
  const [sort, setSort] = useState<Sort>('loss')
  const [all, setAll] = useState(false)
  const choose = (v: View) => { setView(v); setSort(v === 'job' ? 'loss' : 'name'); setAll(false) }

  const words = find.trim().toLowerCase().split(/[\s,]+/).filter(Boolean)
  const has = (text: string) => words.every((w) => text.toLowerCase().includes(w))
  const matched = (r: Line) => (words.length ? r.people.filter(has) : [])
  const found = listed
    .filter((r) => (kind === 'all' || r.kind === kind) && (has(`${r.title} ${r.step ?? ''}`) || matched(r).length > 0))
    .sort((a, b) => {
      const by = sort === 'pay' ? b.pay - a.pay
        : sort === 'name' ? (view === 'job' ? 0 : a.people[0].localeCompare(b.people[0]))
        // A row with nothing to compare goes last whichever way the rest run.
        : (a.change === null ? 1 : 0) - (b.change === null ? 1 : 0) || (sort === 'loss' ? 1 : -1) * ((a.change ?? 0) - (b.change ?? 0))
      return by || a.title.localeCompare(b.title) || b.pay - a.pay
    })
  const shown = all || words.length ? found : found.slice(0, FIRST)
  const several = (r: Line) => {
    const names = matched(r)
    return names.length ? `${names.join('; ')}${r.people.length > names.length ? `, one of ${r.people.length} people` : ''}` : r.people.length > 1 ? `${r.people.length} people` : r.people[0]
  }

  return (
    <div>
      <div className="rbl-toggle" role="group" aria-label="What to compare">
        <button type="button" aria-pressed={view === 'job'} onClick={() => choose('job')}>The job</button>
        <button type="button" aria-pressed={view === 'person'} onClick={() => choose('person')}>The person</button>
        <button type="button" aria-pressed={view === 'next'} onClick={() => choose('next')}>{now + 1} raises</button>
      </div>
      <p style={prose}>
        {view === 'job' && <>What the same job paid in {start}, whoever held it, and what it would pay now if it had kept up.</>}
        {view === 'person' && <>Each person’s first yearly salary on a Town list, from {since} on, and what it would be now if it had kept up. Steps and promotions count here, so most people are ahead.</>}
        {view === 'next' && <>What the draft salary lists would pay each person in {now + 1}, beside their {now} pay. The lists {status}. A step up, a promotion or a separate raise counts here. Prices rose {(rise * 100).toFixed(1)}% in {now}.</>}
      </p>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(min(200px,100%),1fr))', marginBottom: 14 }}>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-find`} style={label}>Find a job or a name</label>
          <input id={`${id}-find`} type="search" autoComplete="off" value={find} onChange={(e) => setFind(e.target.value)} style={field} />
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-kind`} style={label}>Which jobs</label>
          <select id={`${id}-kind`} value={kind} onChange={(e) => { setKind(e.target.value as Kind | 'all'); setAll(false) }} style={field}>
            <option value="all">All of them</option>
            {(Object.keys(KINDS) as Kind[]).map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}
          </select>
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-sort`} style={label}>Order</label>
          <select id={`${id}-sort`} value={sort} onChange={(e) => setSort(e.target.value as Sort)} style={field}>
            {(Object.keys(SORTS) as Sort[]).map((k) => <option key={k} value={k}>{(view === 'next' ? RAISE_SORTS : SORTS)[k]}</option>)}
          </select>
        </div>
      </div>
      <p role="status" style={{ ...help, margin: '0 0 6px' }}>
        {found.length === 0 ? `Nothing matches “${find.trim()}”.` : found.length === 1 ? `1 ${view === 'job' ? 'line' : 'person'}.` : `${shown.length === found.length ? found.length : `${shown.length} of ${found.length}`} ${view === 'job' ? 'lines. People paid the same for the same step share one.' : 'people.'}`}
      </p>
      {found.length > 0 && (
        <div data-scroll-region style={{ overflowX: 'auto' }}>
          <table className="rbl-stack pi-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <caption className="rbl-sr-only">{view === 'job' ? `Each job’s ${start} pay, its ${now} pay, and what it would be had it kept up` : view === 'person' ? `Each person’s first salary, their ${now} pay, and what it would be had it kept up` : `Each person’s ${now} pay, beside the pay proposed for ${now + 1}`}</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>{view === 'job' ? 'Job' : 'Person'}</th>
                {view === 'next' ? (
                  <>
                    <th scope="col" style={th}>Paid in {now}</th>
                    <th scope="col" style={th}>Proposed for {now + 1}</th>
                    <th scope="col" style={th}>Raise</th>
                  </>
                ) : (
                  <>
                    <th scope="col" style={th}>{view === 'job' ? `Paid in ${start}` : 'First salary'}</th>
                    <th scope="col" style={th}>Pays in {now}</th>
                    <th scope="col" style={th}>If it had kept up with prices</th>
                    <th scope="col" style={th}>If it had grown like private pay</th>
                    <th scope="col" style={th}>Beside prices</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={`${r.title}|${r.step}|${r.pay}|${r.people[0]}`}>
                  <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 400 }}>
                    <span style={{ display: 'block', color: 'var(--rbl-text-strong)', fontWeight: 700 }}>{view === 'job' ? r.title : r.people[0]}</span>
                    <span style={{ ...help, display: 'block' }}>{view === 'job' ? [r.step, several(r)].filter(Boolean).join(' · ') : [r.title, r.step && r.step[0].toLowerCase() + r.step.slice(1)].filter(Boolean).join(', ')}</span>
                    {r.as && <span style={{ ...help, display: 'block' }}>Started as {r.as}</span>}
                    {r.note && <span style={{ ...help, display: 'block' }}>{r.note}</span>}
                  </th>
                  {view === 'next' ? (
                    <>
                      <td data-label={`Paid in ${now}`} style={num}>{r.was === null ? `Not on the ${now} list` : usd(r.was)}</td>
                      <td data-label={`Proposed for ${now + 1}`} style={num}>{usd(r.pay)}<Hour pay={r.pay} week={r.week} hours={hours} /></td>
                      <td data-label="Raise" className={r.change === null ? 'pi-blank' : undefined} style={{ ...num, whiteSpace: 'normal' }}>
                        {r.change !== null && r.was !== null && (Math.abs(r.change) < 0.0005 ? <strong className="pi-less">None</strong> : (
                          <>
                            <strong className={r.change >= rise ? 'pi-more' : 'pi-less'}>{(r.change * 100).toFixed(1)}%</strong>
                            <span style={{ ...help, display: 'block' }}>{usd(r.pay - r.was)} a year, {r.change >= rise ? 'more' : 'less'} than prices rose</span>
                          </>
                        ))}
                      </td>
                    </>
                  ) : r.then === null || r.was === null || r.like === null ? (
                    <>
                      <td data-label={view === 'job' ? `Paid in ${start}` : 'First salary'} style={num}>Not compared</td>
                      <td data-label={`Pays in ${now}`} style={num}>{usd(r.pay)}<Hour pay={r.pay} week={r.week} hours={hours} /></td>
                      <td className="pi-blank" style={num} />
                      <td className="pi-blank" style={num} />
                      <td className="pi-blank" style={num} />
                    </>
                  ) : (
                    <>
                      <td data-label={view === 'job' ? `Paid in ${start}` : 'First salary'} style={num}>{usd(r.then)}{view === 'person' && <span style={{ ...help, display: 'block' }}>in {r.year}</span>}</td>
                      <td data-label={`Pays in ${now}`} style={num}><strong>{usd(r.pay)}</strong><Hour pay={r.pay} week={r.week} hours={hours} /></td>
                      <td data-label="Kept up with prices" style={num}>{four(r.was)}</td>
                      <td data-label="Grown like private pay" style={num}>{four(r.like)}</td>
                      <td data-label="Beside prices" style={num}><Difference row={r} even={even} /></td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!words.length && found.length > FIRST && (
        <button type="button" onClick={() => setAll((v) => !v)} style={btn} aria-expanded={all}>{all ? `Show the first ${FIRST}` : `Show all ${found.length}`}</button>
      )}
    </div>
  )
}
