'use client'

import { useState } from 'react'
import LimitBars from '../charts/LimitBars'
import { money } from './format'

type Row = { label: string; budget: number; spent: number }

/**
 * Spending against budget, on one of two scales. Dollars show which overrun cost
 * most; the share of the line's own budget shows which was furthest off, so a
 * $6,000 line is not lost beside a $1 million one.
 */
export default function BudgetVsSpent({ rows, title, lede, source }: { rows: Row[]; title: string; lede: string; source: string }) {
  const [mode, setMode] = useState<'dollars' | 'share'>('dollars')
  const share = mode === 'share'
  const off = (r: Row) => (share ? r.spent / r.budget - 1 : r.spent - r.budget)
  const sorted = [...rows].sort((a, b) => off(b) - off(a))
  const pct = (r: Row) => `${Math.round(Math.abs(r.spent / r.budget - 1) * 100)}%`
  const verdict = (r: Row) => (r.spent > r.budget ? 'over' : r.spent < r.budget ? 'under' : 'on budget')
  const unit = (v: number, r: Row) => (share ? (v / r.budget) * 100 : v)
  return (
    <LimitBars
      title={title} lede={lede} source={source}
      controls={
        <div className="rbl-toggle" role="group" aria-label="Measure the bars in">
          <button type="button" aria-pressed={!share} onClick={() => setMode('dollars')}>In dollars</button>
          <button type="button" aria-pressed={share} onClick={() => setMode('share')}>As a share of its budget</button>
        </div>
      }
      rows={sorted.map((r) => ({
        label: r.label,
        parts: [
          { value: unit(Math.min(r.spent, r.budget), r), color: 'var(--rbl-series-blue)', name: 'Spent within the budget' },
          { value: unit(Math.max(r.spent - r.budget, 0), r), color: 'var(--rbl-series-gold)', name: 'Spent beyond the budget' },
        ],
        mark: unit(r.budget, r),
        display: r.spent === r.budget ? 'on budget' : `${share ? pct(r) : money(Math.abs(r.spent - r.budget))} ${verdict(r)}`,
        note: `${money(r.spent)} spent of ${money(r.budget)} budgeted`,
      }))}
      markLabel="Adopted budget"
      legend={[{ label: 'Spent within the budget', color: 'var(--rbl-series-blue)' }, { label: 'Spent beyond it', color: 'var(--rbl-series-gold)' }]}
      table={{ head: ['Budget line', 'Budget', 'Spent', 'Difference'], rows: sorted.map((r) => [r.label, money(r.budget), money(r.spent), r.spent === r.budget ? 'none' : `${pct(r)} ${verdict(r)}`]) }}
    />
  )
}
