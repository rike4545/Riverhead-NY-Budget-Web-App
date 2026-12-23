'use client'

import { useState } from 'react'
import { CUT, afterCut, average } from '../lib/social-security'

// A reader's own benefit, before and after the cut the Trustees describe.
// Nothing is saved or sent.

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const START = Math.round(average / 12 / 25) * 25

export default function BenefitCheck() {
  const [monthly, setMonthly] = useState(START)
  const a = afterCut(monthly)
  const bar = (n: number, color: string) => <div style={{ width: `${(n / monthly) * 100}%`, height: 14, borderRadius: 4, background: color }} />
  return (
    <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', alignItems: 'start' }}>
      <div>
        <label htmlFor="benefit" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: 'var(--rbl-text-strong)', fontSize: 15.5, fontWeight: 600 }}>
          <span>Social Security each month</span><span>{usd(monthly)}</span>
        </label>
        <input
          id="benefit" type="range" min={400} max={5000} step={25} value={monthly} aria-valuetext={`${usd(monthly)} a month`}
          onChange={(e) => setMonthly(Number(e.target.value))}
          style={{ width: '100%', minHeight: 28, margin: '6px 0 0', accentColor: 'var(--rbl-series-blue)' }}
        />
        <p style={{ margin: '4px 0 0', color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 }}>
          It starts at the average for Riverhead households that get Social Security. Nothing you enter is saved or sent.
        </p>
      </div>
      <div>
        <div style={{ display: 'grid', gap: 8 }} role="img" aria-label={`${usd(monthly)} a month today. ${usd(a.becomes)} a month after a ${CUT} percent cut.`}>
          <div><div style={{ marginBottom: 3, color: 'var(--rbl-text-body)', fontSize: 14.5 }}>Today: <strong>{usd(monthly)}</strong></div>{bar(monthly, 'var(--rbl-series-slate)')}</div>
          <div><div style={{ marginBottom: 3, color: 'var(--rbl-text-body)', fontSize: 14.5 }}>After the cut: <strong>{usd(a.becomes)}</strong></div>{bar(a.becomes, 'var(--rbl-series-blue)')}</div>
        </div>
        <p aria-live="polite" style={{ margin: '12px 0 0', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6 }}>
          That is <strong>{usd(a.less)} less a month</strong>, or {usd(a.year)} less a year.
        </p>
      </div>
    </div>
  )
}
