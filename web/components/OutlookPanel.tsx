'use client'

import { useState } from 'react'
import ColumnChart from './charts/ColumnChart'
import { BASE_REVENUE, DEFAULTS, levyToBalance, project, type Assumptions } from '../lib/three-year-outlook'

// The outlook's assumptions, for the reader to change. The model is in
// lib/three-year-outlook.ts; this only sets its inputs and shows the answer.

const usd = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`
const million = (n: number) => `$${(Math.abs(n) / 1e6).toFixed(1)} million`
const label = { display: 'flex', justifyContent: 'space-between', gap: 12, color: 'var(--rbl-text-strong)', fontSize: 15, fontWeight: 600 } as const
const button = { minHeight: 44, padding: '6px 14px', borderRadius: 10, border: '1px solid var(--rbl-border-strong)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', font: 'inherit', fontSize: 15, fontWeight: 600 } as const
const hint = { margin: '2px 0 0', color: 'var(--rbl-text-muted)', fontSize: 13.5, lineHeight: 1.45 } as const

const SLIDERS: { key: keyof Assumptions; name: string; min: number; max: number; step: number; show: (n: number) => string; hint: string }[] = [
  { key: 'levy', name: 'Property tax levy', min: 0, max: 7, step: 0.25, show: (n) => `${n}% a year`, hint: `Each 1% raises about ${usd(BASE_REVENUE.levy / 100)} in the first year.` },
  { key: 'health', name: 'Health insurance', min: 0, max: 12, step: 0.5, show: (n) => `${n}% a year`, hint: 'The Town’s actuary uses 7%. The 2027 budget raised it 10%.' },
  { key: 'other', name: 'Services, supplies and equipment', min: 0, max: 6, step: 0.5, show: (n) => `${n}% a year`, hint: 'The actuary’s inflation rate is 3%.' },
  { key: 'revenue', name: 'Other revenue', min: -2, max: 6, step: 0.5, show: (n) => `${n}% a year`, hint: 'Fees, sales tax, interest, rents and State aid.' },
  { key: 'savings', name: 'Savings used', min: 0, max: 3_000_000, step: 20_000, show: (n) => `${usd(n)} a year`, hint: 'The 2027 budget uses $880,000.' },
]

export default function OutlookPanel() {
  const [a, setA] = useState<Assumptions>(DEFAULTS)
  const years = project(a)
  const last = years[years.length - 1]
  const changed = (Object.keys(DEFAULTS) as (keyof Assumptions)[]).some((k) => a[k] !== DEFAULTS[k])
  const short = last.gap > 0
  return (
    <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' }}>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        {SLIDERS.map((s) => (
          <div key={s.key}>
            <label htmlFor={`outlook-${s.key}`} style={label}><span>{s.name}</span><span>{s.show(a[s.key])}</span></label>
            <input
              id={`outlook-${s.key}`} type="range" min={s.min} max={s.max} step={s.step} value={a[s.key]} aria-valuetext={s.show(a[s.key])}
              onChange={(e) => setA({ ...a, [s.key]: Number(e.target.value) })}
              style={{ width: '100%', minHeight: 28, margin: '4px 0 0', accentColor: 'var(--rbl-series-blue)' }}
            />
            <p style={hint}>{s.hint}</p>
          </div>
        ))}
        <div>
          <button type="button" disabled={!changed} onClick={() => setA(DEFAULTS)} style={{ ...button, cursor: changed ? 'pointer' : 'default', opacity: changed ? 1 : 0.65 }}>Put back the starting figures</button>
        </div>
      </div>
      <div style={{ minWidth: 0 }}>
        <ColumnChart
          title={short ? 'How far short the budget would be' : 'The budget would balance by 2030'}
          lede="The General Fund’s spending less the money coming in, each year. Below zero means money to spare."
          source="This site’s projection from the adopted 2027 budget. Not a Town forecast."
          columns={years.map((y) => ({ label: String(y.year), value: y.gap / 1e6, display: `${y.gap < 0 ? '−' : ''}$${(Math.abs(y.gap) / 1e6).toFixed(1)}M`, color: y.gap > 0 ? 'var(--rbl-series-gold)' : 'var(--rbl-series-teal)', emphasis: true }))}
          format={(n) => `${n < 0 ? '−' : ''}$${Math.abs(n).toFixed(1)}M`}
          valueLabel="Shortfall"
          height={190}
          table={false}
        />
        <p aria-live="polite" style={{ margin: '12px 0 0', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6 }}>
          {short
            ? <>By 2030 the budget would be <strong>{million(last.gap)}</strong> short. To close that with property taxes alone, the levy would have to grow about <strong>{levyToBalance(a).toFixed(1)}%</strong> a year.</>
            : <>By 2030 the budget would have <strong>{million(last.gap)}</strong> to spare.</>}
        </p>
        <details style={{ marginTop: 10 }}>
          <summary style={{ minHeight: 28, color: 'var(--rbl-link)', cursor: 'pointer', fontSize: 14.5, fontWeight: 600 }}>Show every line</summary>
          <table className="rbl-stack" style={{ width: '100%', marginTop: 8, borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr><th scope="col" style={{ padding: '6px 8px', textAlign: 'left' }}>Line</th>{years.map((y) => <th key={y.year} scope="col" style={{ padding: '6px 8px', textAlign: 'right' }}>{y.year}</th>)}</tr></thead>
            <tbody>
              {([['Pay', 'pay'], ['Payroll tax', 'payrollTax'], ['Pensions', 'pensions'], ['Health insurance', 'health'], ['Other costs', 'other'], ['Debt', 'debt'], ['All spending', 'spending'], ['Property taxes', 'levy'], ['Other revenue', 'otherRevenue'], ['Savings', 'savings'], ['All money in', 'revenue'], ['Shortfall', 'gap']] as const).map(([name, key]) => {
                const total = key === 'spending' || key === 'revenue' || key === 'gap'
                return (
                  <tr key={key} style={{ borderTop: '1px solid var(--rbl-border-subtle)', fontWeight: total ? 700 : 400 }}>
                    <th scope="row" style={{ padding: '6px 8px', textAlign: 'left', fontWeight: 'inherit' }}><span>{name}</span></th>
                    {years.map((y) => <td key={y.year} data-label={String(y.year)} style={{ padding: '6px 8px', textAlign: 'right' }}><span>{usd(y[key])}</span></td>)}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </details>
      </div>
    </div>
  )
}
