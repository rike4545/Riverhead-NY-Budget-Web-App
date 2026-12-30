'use client'

import { useId, useState, type ReactNode } from 'react'
import { daysIn, spread, type Department } from '../lib/dept-efficiency'

// What each department costs a day, a month and a year (/department-efficiency/): a year's money spread evenly over it,
// from the same figures as the comparison further down. The total is /spending-by-year/'s for the year, and the shared costs
// are the part of it that is in no department.
// On a phone each row is a name with its three figures side by side under it (site.css, .rbl-rates).

const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 15.5, lineHeight: 1.6, maxWidth: '75ch' } as const
const field = { minHeight: 44, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontSize: 16, fontFamily: 'inherit', width: '100%' } as const
const label = { fontWeight: 700, color: 'var(--rbl-text-strong)', fontSize: 15 } as const
const btn = { minHeight: 44, padding: '8px 14px', borderRadius: 10, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontWeight: 700, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit', marginTop: 10 } as const
const th = { textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--rbl-border)', fontWeight: 700, color: 'var(--rbl-text-strong)', whiteSpace: 'nowrap' } as const
const td = { padding: '7px 8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const FIRST = 10

function Row({ name, note, amount, year, strong }: { name: string; note?: string; amount: number; year: number; strong?: boolean }) {
  const rate = spread(amount, year)
  const weight = strong ? { fontWeight: 700, color: 'var(--rbl-text-strong)' } : undefined
  return (
    <tr>
      <th scope="row" style={{ ...td, textAlign: 'left', color: 'var(--rbl-text-strong)', fontWeight: strong ? 700 : 600 }}>{name}{note && <div style={{ ...help, fontSize: 13, fontWeight: 400 }}>{note}</div>}</th>
      <td data-label="A day" style={{ ...num, ...weight }}>{usd(rate.day)}</td>
      <td data-label="A month" style={{ ...num, ...weight }}>{usd(rate.month)}</td>
      <td data-label="A year" style={{ ...num, ...weight }}>{usd(rate.year)}</td>
    </tr>
  )
}

export default function DepartmentRates({ departments, totals, lastYear, currentYear, children }: {
  departments: Department[]
  /** Everything the Town spent, or has budgeted to spend, in each year to choose from. */
  totals: Record<number, number>
  lastYear: number; currentYear: number
  /** Where a real day differs from the average. */
  children?: ReactNode
}) {
  const id = useId()
  const years = Object.keys(totals).map(Number).sort((a, b) => b - a)
  const [year, setYear] = useState(years[0])
  const [find, setFind] = useState('')
  const [all, setAll] = useState(false)

  const which = year === lastYear ? 'latestActual' : year === currentYear ? 'currentBudget' : 'proposed'
  const name = (y: number) => (y === lastYear ? `${y}, what was spent` : `${y} adopted budget`)
  const rows = departments.filter((d) => d[which] !== 0).sort((a, b) => b[which] - a[which])
  const own = rows.reduce((s, d) => s + d[which], 0)
  const whole = totals[year]
  const wanted = find.trim().toLowerCase()
  const found = wanted ? rows.filter((d) => `${d.name} ${d.fundName} ${d.key}`.toLowerCase().includes(wanted)) : rows
  const shown = all || wanted ? found : found.slice(0, FIRST)

  return (
    <section style={card} aria-labelledby="a-day">
      <h2 id="a-day" style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 20 }}>What each department costs a day</h2>
      <p style={prose}>
        {year === lastYear ? `In ${year} the Town spent` : `For ${year} the Town budgeted`} <strong>{usd(spread(whole, year).day)} a day</strong>:{' '}
        {usd(spread(own, year).day)} in the departments listed here, and the rest on shared costs, such as employee benefits and debt. Each figure is the
        year’s money spread evenly, divided by {daysIn(year)} for a day and by 12 for a month. That is often called a run rate.
      </p>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(min(240px,100%),1fr))', marginBottom: 12 }}>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-year`} style={label}>Which year</label>
          <select id={`${id}-year`} value={year} onChange={(e) => setYear(Number(e.target.value))} style={field}>
            {years.map((y) => <option key={y} value={y}>{name(y)}</option>)}
          </select>
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          <label htmlFor={`${id}-find`} style={label}>Find a department</label>
          <input id={`${id}-find`} type="search" autoComplete="off" value={find} onChange={(e) => setFind(e.target.value)} style={field} />
        </div>
      </div>
      <div className="rbl-rates-layout">
        <div>
          {found.length === 0 ? <p role="status" style={prose}>No department matches “{find.trim()}”.</p> : (
            <div data-scroll-region style={{ overflowX: 'auto' }}>
              <table className="rbl-stack rbl-rates" data-dollars={year} style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14.5 }}>
                <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>{name(year)}, highest first, to the nearest dollar.</caption>
                <thead>
                  <tr>
                    <th scope="col" style={th}>Department</th>
                    <th scope="col" style={{ ...th, textAlign: 'right' }}>A day</th>
                    <th scope="col" style={{ ...th, textAlign: 'right' }}>A month</th>
                    <th scope="col" style={{ ...th, textAlign: 'right' }}>A year</th>
                  </tr>
                </thead>
                <tbody>{shown.map((d) => <Row key={d.key} name={d.name} note={d.fundName === d.name ? undefined : d.fundName} amount={d[which]} year={year} />)}</tbody>
                {!wanted && (
                  <tbody>
                    <Row strong name="All departments" amount={own} year={year} />
                    <Row name="Shared costs" note="Benefits, debt, insurance and others budgeted for a whole fund" amount={whole - own} year={year} />
                    <Row strong name="The whole Town" amount={whole} year={year} />
                  </tbody>
                )}
              </table>
            </div>
          )}
          {!wanted && rows.length > FIRST && (
            <button type="button" onClick={() => setAll((v) => !v)} style={btn} aria-expanded={all}>{all ? `Show the first ${FIRST}` : 'Show all departments'}</button>
          )}
        </div>
        <div>{children}</div>
      </div>
    </section>
  )
}
