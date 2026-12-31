'use client'

import { useId, useState } from 'react'
import type { Scale } from '../lib/pay-and-inflation'

// "Every step" (/pay-and-inflation/): each pay scale the Town has, one group at a time. The civilian groups have 33 steps, by
// halves, so a row holds a step and the half step above it. Police scales have a rung to a row. The reader picks the scale, the
// group, by its number or the jobs in it, and the year.

const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const field = { minHeight: 44, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontSize: 16, fontFamily: 'inherit', width: '100%' } as const
const label = { fontWeight: 700, color: 'var(--rbl-text-strong)', fontSize: 15 } as const
const th = { textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--rbl-border)', fontWeight: 700, color: 'var(--rbl-text-strong)' } as const
const td = { padding: '7px 8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-strong)', verticalAlign: 'top', fontVariantNumeric: 'tabular-nums' } as const

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`

/** `now` is the year whose list says how many people are on each step. */
export default function PayScale({ scales, hours, now }: { scales: Scale[]; hours: Record<35 | 40, number>; now: number }) {
  const id = useId()
  const [scaleId, setScaleId] = useState(scales[0].id)
  const scale = scales.find((s) => s.id === scaleId)!
  const busiest = (s: Scale) => s.ladders.reduce((a, b) => (b.titles.length > a.titles.length ? b : a)).id
  const [groupId, setGroupId] = useState(busiest(scales[0]))
  const [year, setYear] = useState(now)
  const ladder = scale.ladders.find((l) => l.id === groupId) ?? scale.ladders[0]
  const at = scale.years.indexOf(year)
  const choose = (next: Scale) => { setScaleId(next.id); setGroupId(busiest(next)); if (!next.years.includes(year)) setYear(now) }

  const byHalves = ladder.rungs.length === 33
  // Start and 3A, then each whole step and its half, then 19 alone.
  const rows = byHalves ? Array.from({ length: 17 }, (_, i) => ladder.rungs.slice(i * 2, i * 2 + 2)) : ladder.rungs.map((r) => [r])
  const hour = (pay: number) => `$${(pay / hours[scale.week]).toFixed(4)}`
  const Pay = ({ rung, named }: { rung: Scale['ladders'][number]['rungs'][number]; named?: boolean }) => (
    <>
      {named && <span style={{ ...help, display: 'block' }}>{rung[0]}</span>}
      {usd(rung[1][at])}
      <span style={{ ...help, display: 'block' }}>{hour(rung[1][at])} an hour{rung[2] > 0 && <strong style={{ color: 'var(--rbl-text-strong)' }}>, {people(rung[2])}</strong>}</span>
    </>
  )
  const first = ladder.rungs[0], last = ladder.rungs[ladder.rungs.length - 1]

  return (
    <div>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(min(200px,100%),1fr))', marginBottom: 14 }}>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-scale`} style={label}>Pay scale</label>
          <select id={`${id}-scale`} value={scale.id} onChange={(e) => choose(scales.find((s) => s.id === e.target.value)!)} style={field}>
            {scales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-group`} style={label}>Group</label>
          <select id={`${id}-group`} value={ladder.id} onChange={(e) => setGroupId(e.target.value)} style={field}>
            {scale.ladders.map((l) => <option key={l.id} value={l.id}>{l.group}{l.titles.length > 0 ? `: ${l.titles[0]}${l.titles.length > 1 ? ` and ${l.titles.length - 1} more` : ''}` : ''}</option>)}
          </select>
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-year`} style={label}>Year</label>
          <select id={`${id}-year`} value={year} onChange={(e) => setYear(Number(e.target.value))} style={field}>
            {scale.years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>
      <p role="status" style={{ margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' }}>
        <strong>{scale.name}, {ladder.group.charAt(0).toLowerCase() + ladder.group.slice(1)}:</strong> from {usd(first[1][at])} to {usd(last[1][at])} in {year}, on a {scale.week}-hour week.
        {byHalves && ` Each half step adds ${usd(ladder.rungs[4][1][at] - ladder.rungs[3][1][at])} a year.`}
        {ladder.titles.length > 0 && ` Jobs: ${ladder.titles.join('; ')}.`}
        {byHalves && ladder.titles.length === 0 && ` No one was in this group in January ${now}.`}
      </p>
      <table className="ps-table" style={{ width: '100%', maxWidth: 560, borderCollapse: 'collapse', fontSize: 15 }}>
        <caption className="rbl-sr-only">{scale.name}, {ladder.group}: yearly and hourly pay at each step in {year}, with the number of people on it in January {now}</caption>
        <thead>
          <tr>
            <th scope="col" style={th}>Step</th>
            <th scope="col" style={th}>Pays</th>
            {byHalves && <th scope="col" style={th}>Half step up</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0][0]}>
              <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 700 }}>{r[0][0]}</th>
              <td style={td}><Pay rung={r[0]} /></td>
              {byHalves && <td style={td}>{r[1] && <Pay rung={r[1]} named />}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
