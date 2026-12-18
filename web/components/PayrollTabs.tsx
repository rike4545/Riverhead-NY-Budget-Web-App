'use client'

import { useEffect, useState } from 'react'
import PayrollExplorer from './PayrollExplorer'
import AuthorizedSalary from './AuthorizedSalary'
import SalaryRaises from './SalaryRaises'
import OvertimeStaffing, { type OvertimeStaffingProps } from './OvertimeStaffing'
import SeparationPay, { type SeparationPayProps } from './SeparationPay'
import PoliceStepSchedule from './PoliceStepSchedule'
import RecordTrail from './RecordTrail'
import { readPayrollLink, type PayrollLink, type PayrollTab } from '../lib/payroll-link'

export default function PayrollTabs({
  overtime, separation,
}: { overtime: OvertimeStaffingProps; separation: SeparationPayProps }) {
  const [tab, setTab] = useState<PayrollTab>('actual')
  // A link from search names one view: a tab and, inside it, a search, year,
  // department or row. It is applied once, on arrival; choosing a tab drops it.
  const [link, setLink] = useState<PayrollLink | null>(null)
  useEffect(() => {
    const named = readPayrollLink(window.location.search)
    if (!named) return
    setLink(named)
    setTab(named.tab)
    // The record tabs scroll to their own search box once their data loads.
    if (named.tab !== 'actual' && named.tab !== 'authorized' && named.tab !== 'raises') {
      requestAnimationFrame(() => document.getElementById('payroll-data')?.scrollIntoView({ block: 'start' }))
    }
  }, [])
  const pick = (next: PayrollTab) => {
    setLink(null)
    setTab(next)
  }
  const linked = link?.tab === tab ? link : undefined

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
      <p style={{ margin: 0, color: 'var(--rbl-text-body)', lineHeight: 1.55, maxWidth: '72ch' }}>
        Keep two numbers separate: <strong>authorized salary</strong> is the Board-set base rate; <strong>actual pay</strong> is what an employee received, including overtime and other compensation.
      </p>

      <div id="payroll-data" style={{ scrollMarginTop: 18 }}>
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--rbl-text-muted)' }}>Payroll records</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Tab active={tab === 'actual'} onClick={() => pick('actual')} title="Employees & Pay" sub="Actual earnings, 2018–2025" />
            <Tab active={tab === 'authorized'} onClick={() => pick('authorized')} title="Authorized Salary" sub="Board-set base pay" />
            <Tab active={tab === 'raises'} onClick={() => pick('raises')} title="Raises 2025 → 2026" sub="Who received a raise" />
          </div>
        </div>
        <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--rbl-text-muted)' }}>Analysis</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Tab active={tab === 'overtime'} onClick={() => pick('overtime')} title="Overtime & Staffing" sub="Overtime pressure and police staffing patterns" />
            <Tab active={tab === 'separation'} onClick={() => pick('separation')} title="Separation Pay" sub="Unused leave liabilities and departure costs" />
            <Tab active={tab === 'steps'} onClick={() => pick('steps')} title="Police Pay Steps" sub="How PBA step increases work" />
          </div>
        </div>
      </div>


      {tab === 'actual' ? <PayrollExplorer link={linked} />
        : tab === 'authorized' ? <AuthorizedSalary link={linked} />
        : tab === 'raises' ? <SalaryRaises link={linked} />
        : tab === 'overtime' ? <OvertimeStaffing {...overtime} />
        : tab === 'separation' ? <SeparationPay {...separation} />
        : <PoliceStepSchedule />}

      <RecordTrail
        title="Put payroll in context"
        intro="Actual pay is only one part of the public record. Check the budget, Board decisions, fiscal impact, and source documents alongside it."
        items={[
          { href: '/funds/', label: 'Budget & Funds', text: 'See the accounts and departments that fund Town operations.' },
          { href: '/meetings/', label: 'Town Board Votes', text: 'Follow the resolutions and recorded decisions behind policy and spending.' },
          { href: '/fiscal-impact/', label: 'Fiscal Impact', text: 'Review the Town’s fiscal-impact statements in resident-readable form.' },
          { href: '/campaign-finance/', label: 'Campaign Finance', text: 'Check campaign filings separately from payroll and budget records.' },
          { href: '/sources/', label: 'Source Library', text: 'Inspect the official documents supporting the payroll datasets.' },
        ]}
      />
    </div>
  )
}

function Tab({ active, onClick, title, sub }: { active: boolean; onClick: () => void; title: string; sub: string }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} style={{
      flex: '1 1 260px', textAlign: 'left', cursor: 'pointer', borderRadius: 12, padding: '12px 16px',
      border: '1px solid', borderColor: active ? 'var(--rbl-accent-border)' : 'var(--rbl-border-strong)',
      background: active ? 'var(--rbl-fill-accent)' : 'var(--rbl-surface)', color: active ? 'white' : 'var(--rbl-text-strong)',
    }}>
      <span style={{ display: 'block', fontWeight: 900, fontSize: 16 }}>{title}</span>
      <span style={{ display: 'block', fontSize: 12.5, color: active ? 'white' : 'var(--rbl-text-body)' }}>{sub}</span>
    </button>
  )
}
