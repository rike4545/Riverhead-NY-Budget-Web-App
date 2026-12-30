'use client'

import { useId, useMemo, useState } from 'react'
import type { Kind, LookupRow } from '../lib/pay-and-inflation'

// "Look up a salary" (/pay-and-inflation/): every salary on the 2026 list beside what the same job paid in 2019, or beside
// the person's own first salary since then, both in 2026 dollars. The reader picks which, and finds a job or a name.
// Amounts put in 2026 dollars have four figures, as everywhere on the site: the price index has no more to give.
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

type View = 'job' | 'person'
/** One line of the table. `was` is the earlier pay in 2026 dollars, and `change` how much more or less the pay buys. */
type Line = { kind: Kind; title: string; step: string | null; people: string[]; pay: number; then: number | null; year: number | null; was: number | null; change: number | null; note: string | null }

function lines(rows: LookupRow[], view: View, start: number, now: number, worth: Record<number, number>): Line[] {
  const all = new Map<string, Line>()
  for (const [name, title, step, kind, pay, job, note, year, first] of rows) {
    const [then, from] = view === 'job' ? [job, start] : [first, year]
    const was = then === null || from === null ? null : then * worth[from]
    // Jobs that pay the same for the same step, rank or office share a line. People each have their own.
    const key = view === 'job' ? [title, step, pay, then].join('|') : name
    const line = all.get(key)
    if (line) line.people.push(name)
    else all.set(key, { kind, title, step, people: [name], pay, then, year: from, was, change: was === null ? null : pay / was - 1, note: view === 'job' ? note : was === null ? `First on the list in ${now}.` : null })
  }
  return Array.from(all.values())
}
type Sort = 'loss' | 'gain' | 'pay' | 'name'
const SORTS: Record<Sort, string> = { loss: 'Biggest loss first', gain: 'Biggest gain first', pay: 'Highest pay first', name: 'A to Z' }
const KINDS: Record<Kind, string> = { civilian: 'Civilian staff', police: 'Police', elected: 'Elected offices', manager: 'Managers' }

function Difference({ row, even }: { row: Line; even: number }) {
  if (row.change === null || row.was === null) return null
  const gap = Math.round(Math.abs(row.pay - row.was) / 100) * 100
  const word = row.change < 0 ? 'less' : 'more'
  if (Math.abs(row.change) <= even) return <><strong>About even</strong><span style={{ ...help, display: 'block' }}>{(Math.abs(row.change) * 100).toFixed(1)}% {word}</span></>
  return <><strong className={`pi-${word}`}>{(Math.abs(row.change) * 100).toFixed(1)}% {word}</strong><span style={{ ...help, display: 'block' }}>{usd(gap)} a year</span></>
}

export default function PayLookup({ rows, worth, start, now, even }: { rows: LookupRow[]; worth: Record<number, number>; start: number; now: number; even: number }) {
  const id = useId()
  const [view, setView] = useState<View>('job')
  const listed = useMemo(() => lines(rows, view, start, now, worth), [rows, view, start, now, worth])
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
      </div>
      <p style={prose}>
        {view === 'job'
          ? <>What the same step, rank, office or title paid in {start}, whoever held it. This shows whether the job keeps up with prices.</>
          : <>What each person earned the first time they were on the list, from {start} on. Moving up a step or being promoted counts here.</>}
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
            {(Object.keys(SORTS) as Sort[]).map((k) => <option key={k} value={k}>{SORTS[k]}</option>)}
          </select>
        </div>
      </div>
      <p role="status" style={{ ...help, margin: '0 0 6px' }}>
        {found.length === 0 ? `Nothing matches “${find.trim()}”.` : `${shown.length === found.length ? found.length : `${shown.length} of ${found.length}`} ${view === 'job' ? 'lines. People paid the same for the same step share one.' : 'people.'}`}
      </p>
      {found.length > 0 && (
        <div data-scroll-region style={{ overflowX: 'auto' }}>
          <table className="rbl-stack pi-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <caption className="rbl-sr-only">{view === 'job' ? `Each job’s ${start} pay in ${now} dollars, beside its ${now} pay` : `Each person’s first salary in ${now} dollars, beside their ${now} pay`}</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>{view === 'job' ? 'Job' : 'Person'}</th>
                <th scope="col" style={th}>{view === 'job' ? `Paid in ${start}` : 'First salary'}</th>
                <th scope="col" style={th}>In {now} dollars</th>
                <th scope="col" style={th}>Pays in {now}</th>
                <th scope="col" style={th}>What it buys</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={`${r.title}|${r.step}|${r.pay}|${r.people[0]}`}>
                  <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 400 }}>
                    <span style={{ display: 'block', color: 'var(--rbl-text-strong)', fontWeight: 700 }}>{view === 'job' ? r.title : r.people[0]}</span>
                    <span style={{ ...help, display: 'block' }}>{view === 'job' ? [r.step, several(r)].filter(Boolean).join(' · ') : r.title}</span>
                    {r.note && <span style={{ ...help, display: 'block' }}>{r.note}</span>}
                  </th>
                  {r.then === null || r.was === null ? (
                    <>
                      <td data-label={view === 'job' ? `Paid in ${start}` : 'First salary'} style={num}>Not compared</td>
                      <td className="pi-blank" style={num} />
                      <td data-label={`Pays in ${now}`} style={num}>{usd(r.pay)}</td>
                      <td className="pi-blank" style={num} />
                    </>
                  ) : (
                    <>
                      <td data-label={view === 'job' ? `Paid in ${start}` : 'First salary'} style={num}>{usd(r.then)}{view === 'person' && <span style={{ ...help, display: 'block' }}>in {r.year}</span>}</td>
                      <td data-label={`In ${now} dollars`} style={num}>{four(r.was)}</td>
                      <td data-label={`Pays in ${now}`} style={num}>{usd(r.pay)}</td>
                      <td data-label="What it buys" style={num}><Difference row={r} even={even} /></td>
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
