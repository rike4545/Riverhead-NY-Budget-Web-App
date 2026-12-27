'use client'

import { useState } from 'react'

// Mirrors the serializable shapes exported by lib/overtime-staffing.ts. That lib
// reads the full payroll record set at build time and is server-only, so the
// computed summary arrives here as props rather than being imported.
export type RankYearProp = {
  year: number
  headcount: number
  totalBase: number
  totalOvertime: number
  avgBase: number
  otShareOfBase: number
  fteCovered: number
}
export type RankTrendProp = {
  union: string
  title: string
  years: RankYearProp[]
  latest: RankYearProp
  meanFte: number
  persistent: boolean
}
export type FillCostProp = {
  path: 'external hire' | 'promotion + backfill'
  cost: { low: number; mid: number; high: number }
  promotionDifferential?: number
  backfillBase?: number
}
export type CostComparisonProp = {
  union: string
  title: string
  avgBase: number
  entryBase: number
  isEntryRank: boolean
  overtimeCost: number
  fill: FillCostProp
  hireAtAverage: { low: number; mid: number; high: number }
  savingAtEntryMid: number
  rankAnnualOpportunityMid: number
}
export type IndividualCheckProp = {
  threshold: number
  recordsChecked: number
  countOverThreshold: number
  countOverHalfBase: number
  highestRatio: number
  highestRatioYear: number
  highestRatioTitle: string
}

import { UNIFORM_OT, type PoliceOvertimeBudget } from '../lib/police-overtime-budget'
import { OT_SOURCE, type overtimeByDepartment } from '../lib/overtime-by-department'
import type { AccountChange } from '../lib/account-changes'
import { lineStageLabel } from '../lib/budget-stages'

export type OvertimeStaffingProps = {
  budgetLine: PoliceOvertimeBudget
  departments: ReturnType<typeof overtimeByDepartment>
  otChanges: { year: number; through: string; byAccount: Record<string, AccountChange[]> }
  trends: RankTrendProp[]
  flagged: RankTrendProp[]
  comparisons: CostComparisonProp[]
  individual: IndividualCheckProp
  totalOpportunityMid: number
  benefitLoad: { low: number; mid: number; high: number }
  benefitBasis: { low: string; mid: string; high: string }
  benefitExplainer: string
  benefitSource: { title: string; detail: string; url: string }
  otPremium: number
  latestYear: number
  caveats: string[]
  sourceNote: string
  unionLabels: Record<string, string>
}

const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const

export default function OvertimeStaffing(p: OvertimeStaffingProps) {
  const [load, setLoad] = useState<'low' | 'mid' | 'high'>('mid')

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
      {/* How to read this */}
      <section style={{ background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)', borderRadius: 14, padding: '16px 18px' }}>
        <strong style={{ color: 'var(--rbl-title)', fontSize: 16 }}>The question this answers</strong>
        <p style={{ color: 'var(--rbl-info-text)', fontSize: 14.5, lineHeight: 1.6, margin: '6px 0 0' }}>
          Overtime is paid at <strong>{p.otPremium}×</strong> the normal rate. So {usd(150_000)} of overtime buys about{' '}
          {usd(100_000)} worth of actual labor hours: roughly one more officer&apos;s worth of coverage. When one rank
          runs a full position or more of overtime <em>year after year</em>, the Town is staffing that rank by premium
          instead of by headcount, and it is worth costing out whether a hire would be cheaper.
        </p>
      </section>

      <PoliceOvertimeBudgetPanel b={p.budgetLine} />
      <DepartmentOvertimePanel d={p.departments} ch={p.otChanges} />

      {/* The individual test that finds nothing — stated first, on purpose */}
      <section style={{ ...card, borderColor: 'var(--rbl-success-border)', background: 'var(--rbl-success-bg)' }}>
        <h3 style={{ margin: '0 0 6px', color: 'var(--rbl-success-strong)', fontSize: 17 }}>
          First, what this is <em>not</em>: there is no runaway-individual overtime problem
        </h3>
        <p style={{ color: 'var(--rbl-success-strong)', fontSize: 14.5, lineHeight: 1.65, margin: 0 }}>
          The obvious test is to flag any officer whose overtime exceeds{' '}
          <strong>{p.individual.threshold}× their base salary</strong>. Across all{' '}
          {p.individual.recordsChecked.toLocaleString('en-US')} sworn pay records on file, that test flags{' '}
          <strong>{p.individual.countOverThreshold}</strong> people. The highest individual ratio ever recorded is{' '}
          <strong>{pct(p.individual.highestRatio)}</strong> of base ({p.individual.highestRatioTitle || 'sworn officer'},{' '}
          {p.individual.highestRatioYear}), and only {p.individual.countOverHalfBase} record
          {p.individual.countOverHalfBase === 1 ? ' has' : 's have'} ever exceeded even half of base pay. Whatever is
          happening in Riverhead&apos;s overtime line, it is not a handful of people running up enormous individual
          totals. The pattern is structural, and it shows up by rank.
        </p>
      </section>

      {/* Flagged ranks */}
      <section>
        <h3 style={{ margin: '0 0 4px', color: 'var(--rbl-title)', fontSize: 20 }}>
          Ranks running a full position or more of overtime
        </h3>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px', maxWidth: 880 }}>
          A rank is flagged when its overtime covers at least one full position&apos;s worth of straight-time hours in{' '}
          {p.latestYear} <em>and</em> did so in most years on record: a sustained pattern, not a single bad year.
        </p>

        {p.flagged.length === 0 ? (
          <div style={{ ...card }}>
            <p style={{ margin: 0, color: 'var(--rbl-text-body)' }}>No rank currently meets both conditions.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {p.flagged.map((t) => {
              const c = p.comparisons.find((x) => x.union === t.union && x.title === t.title)
              return <RankCard key={`${t.union}|${t.title}`} t={t} c={c} load={load} unionLabels={p.unionLabels} benefitLoad={p.benefitLoad} />
            })}
          </div>
        )}
      </section>

      {/* Benefit-load control */}
      <section style={{ ...card, borderColor: 'var(--rbl-warn-border)', background: 'var(--rbl-warn-bg)' }}>
        <h3 style={{ margin: '0 0 6px', color: 'var(--rbl-warn)', fontSize: 16 }}>
          What a hire costs beyond salary, from Riverhead&apos;s own filing
        </h3>
        <p style={{ color: 'var(--rbl-warn-strong)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 10px' }}>{p.benefitExplainer}</p>
        <p style={{ color: 'var(--rbl-warn-strong)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 12px' }}>
          So the range below is not doubt about the Town&apos;s numbers. It is one methodological choice, shown rather
          than hidden: split health insurance per person and the load lands near{' '}
          <strong>{Math.round(p.benefitLoad.low * 100)}%</strong>; split it per dollar of wages and it reaches{' '}
          <strong>{Math.round(p.benefitLoad.high * 100)}%</strong>.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['low', 'mid', 'high'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={load === k}
              onClick={() => setLoad(k)}
              title={p.benefitBasis[k]}
              style={{
                cursor: 'pointer', borderRadius: 999, padding: '7px 15px', fontWeight: 800, fontSize: 13.5, textAlign: 'left',
                border: '1px solid', borderColor: load === k ? 'var(--rbl-warn)' : 'var(--rbl-warn-border)',
                background: load === k ? 'var(--rbl-fill-warn)' : 'var(--rbl-surface)', color: load === k ? 'white' : 'var(--rbl-warn)',
              }}
            >
              +{Math.round(p.benefitLoad[k] * 100)}%
              <span style={{ display: 'block', fontSize: 11, fontWeight: 600, opacity: 0.85 }}>{p.benefitBasis[k]}</span>
            </button>
          ))}
        </div>
        <div style={{ color: 'var(--rbl-warn)', fontSize: 12.5, marginTop: 10 }}>
          Source: {p.benefitSource.title}: {p.benefitSource.detail}.
        </div>
        {p.totalOpportunityMid > 0 && load === 'mid' && (
          <p style={{ color: 'var(--rbl-warn-strong)', fontSize: 14.5, lineHeight: 1.6, margin: '12px 0 0' }}>
            At this load, covering the flagged ranks&apos; overtime hours with entry-step hires instead models out to
            roughly <strong>{usd(p.totalOpportunityMid)} a year</strong>: before the caveats below, every one of which
            matters.
          </p>
        )}
      </section>

      {/* Caveats */}
      <section style={{ ...card }}>
        <h3 style={{ margin: '0 0 10px', color: 'var(--rbl-title)', fontSize: 17 }}>Why this is a question to cost out, not a conclusion</h3>
        <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 9 }}>
          {p.caveats.map((c, i) => (
            <li key={i} style={{ display: 'flex', gap: 9, alignItems: 'baseline', color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6 }}>
              <span aria-hidden style={{ color: 'var(--rbl-text-faint)', fontWeight: 900 }}>›</span>
              <span>{c}</span>
            </li>
          ))}
        </ul>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.6, margin: '14px 0 0', paddingTop: 12, borderTop: '1px solid var(--rbl-border-subtle)' }}>
          {p.sourceNote}
        </p>
      </section>
    </div>
  )
}

function RankCard({
  t, c, load, unionLabels, benefitLoad,
}: {
  t: RankTrendProp
  c?: CostComparisonProp
  load: 'low' | 'mid' | 'high'
  unionLabels: Record<string, string>
  benefitLoad: { low: number; mid: number; high: number }
}) {
  const maxFte = Math.max(...t.years.map((y) => y.fteCovered), 1)
  const hire = c ? c.fill.cost[load] : 0
  const saving = c ? c.overtimeCost - hire : 0

  return (
    <section style={{ ...card, borderColor: 'var(--rbl-warn-border)' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <h4 style={{ margin: 0, color: 'var(--rbl-title)', fontSize: 18 }}>{t.title}</h4>
        <span style={{ background: 'var(--rbl-violet-bg)', color: 'var(--rbl-violet-strong)', border: '1px solid var(--rbl-violet-border)', borderRadius: 999, padding: '3px 10px', fontSize: 11.5, fontWeight: 800 }}>
          {unionLabels[t.union] ?? t.union}
        </span>
        <span style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>
          {t.latest.headcount} on the payroll in {t.latest.year}
        </span>
      </div>

      <div data-dollars={t.latest.year} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10, margin: '14px 0' }}>
        <Stat label={`Positions' worth of hours on overtime, ${t.latest.year}`} value={t.latest.fteCovered.toFixed(1)} accent />
        <Stat label="Overtime paid" value={usd(t.latest.totalOvertime)} />
        <Stat label="Overtime as a share of base pay" value={pct(t.latest.otShareOfBase)} />
        <Stat label={`Average base, ${t.latest.year}`} value={usd(t.latest.avgBase)} />
      </div>

      {/* Year-by-year bars */}
      <div style={{ margin: '0 0 14px' }}>
        <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700, marginBottom: 7 }}>
          Positions&apos; worth of overtime hours, by year
        </div>
        <div style={{ display: 'grid', gap: 5 }}>
          {t.years.map((y) => (
            <div key={y.year} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, fontWeight: 700, width: 38 }}>{y.year}</span>
              <div style={{ flex: 1, background: 'var(--rbl-surface-3)', borderRadius: 5, height: 18, position: 'relative', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, (y.fteCovered / maxFte) * 100)}%`, background: 'var(--rbl-fill-warn)', height: '100%', borderRadius: 5 }} />
              </div>
              <span style={{ color: 'var(--rbl-text)', fontSize: 12.5, fontWeight: 800, width: 62, textAlign: 'right' }}>
                {y.fteCovered.toFixed(1)} FTE
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Cost comparison */}
      {c && (
        <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: '14px 16px' }}>
          <div style={{ color: 'var(--rbl-title)', fontWeight: 900, fontSize: 14, marginBottom: 10 }}>
            Covering one position&apos;s hours: overtime vs. a hire
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 10 }}>
            <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-danger-border)', borderRadius: 10, padding: '11px 13px' }}>
              <div style={{ color: 'var(--rbl-danger)', fontSize: 13.5, fontWeight: 700 }}>With overtime</div>
              <div style={{ color: 'var(--rbl-danger)', fontSize: 21, fontWeight: 950, margin: '3px 0' }}>{usd(c.overtimeCost)}</div>
              <div style={{ color: 'var(--rbl-danger-strong)', fontSize: 12.5 }}>Average base {usd(c.avgBase)} × 1.5</div>
            </div>
            <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-success-border)', borderRadius: 10, padding: '11px 13px' }}>
              <div style={{ color: 'var(--rbl-success-strong)', fontSize: 13.5, fontWeight: 700 }}>
                {c.isEntryRank ? 'With an entry-step hire' : 'With a promotion + backfill'}
              </div>
              <div style={{ color: 'var(--rbl-success-strong)', fontSize: 21, fontWeight: 950, margin: '3px 0' }}>{usd(hire)}</div>
              <div style={{ color: 'var(--rbl-success-strong)', fontSize: 12.5, lineHeight: 1.45 }}>
                {c.isEntryRank ? (
                  <>Entry base {usd(c.entryBase)} + {Math.round(benefitLoad[load] * 100)}% benefits</>
                ) : (
                  <>
                    This rank is promotional: it can&apos;t be hired into. Promoting an officer costs{' '}
                    {usd(c.fill.promotionDifferential ?? 0)} more than their current pay, and backfilling the vacancy
                    costs an entry officer at {usd(c.fill.backfillBase ?? 0)}. Both loaded at{' '}
                    {Math.round(benefitLoad[load] * 100)}% benefits.
                  </>
                )}
              </div>
            </div>
          </div>
          <div style={{ marginTop: 11, fontSize: 14.5, lineHeight: 1.6, color: saving > 0 ? 'var(--rbl-success-strong)' : 'var(--rbl-warn)', fontWeight: 700 }}>
            {saving > 0
              ? `Filling the post is about ${usd(saving)} a year cheaper than covering it with overtime: roughly ${usd(saving * t.latest.fteCovered)} across the ${t.latest.fteCovered.toFixed(1)} positions' worth this rank actually runs.`
              : `At this benefit load, filling the post costs about ${usd(Math.abs(saving))} a year more than the overtime it would replace: the case for adding headcount here rests on coverage and fatigue, not savings.`}
          </div>
          <div style={{ marginTop: 8, fontSize: 13, color: 'var(--rbl-text-muted)', lineHeight: 1.55 }}>
            Backfilling at the rank&apos;s <em>average</em> base instead of the bottom of the schedule costs{' '}
            {usd(c.hireAtAverage[load])}: the saving depends entirely on hiring at the bottom of the ladder, not at
            the top of it.
          </div>
        </div>
      )}
    </section>
  )
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div style={{ background: accent ? 'var(--rbl-warn-bg)' : 'var(--rbl-surface-2)', border: `1px solid ${accent ? 'var(--rbl-warn-border)' : 'var(--rbl-border-subtle)'}`, borderRadius: 10, padding: '10px 13px' }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700, lineHeight: 1.35 }}>{label}</div>
      <div style={{ color: accent ? 'var(--rbl-warn)' : 'var(--rbl-title)', fontSize: 21, fontWeight: 950, marginTop: 3 }}>{value}</div>
    </div>
  )
}

// 2026 so far and the 2027 Preliminary (unchanged from the Tentative), from the Budget Supplements, beside each
// year's budget and what was spent (lib/police-overtime-budget.ts).
function PoliceOvertimeBudgetPanel({ b }: { b: PoliceOvertimeBudget }) {
  const cell = { padding: '7px 10px' } as const
  return (
    <section data-police-ot-budget style={card}>
      <h3 style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>Police overtime in {b.thisYear} and the {b.thisYear + 1} budget</h3>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 10px' }}>
        The payroll records below run through {b.lastActualYear}. For {b.thisYear} and {b.thisYear + 1}, the Budget Supplement’s uniformed police
        overtime line is the record. The Town budgeted {usd(b.adoptedThisYear)} for {b.thisYear} and had spent {usd(b.ytdNow)} by{' '}
        {UNIFORM_OT.ytdThrough}, {pct(Math.abs(b.ytdChange))} {b.ytdChange < 0 ? 'less' : 'more'} than the {usd(b.ytdThen)} spent by the same date in{' '}
        {b.lastActualYear}. If the second half of {b.thisYear} runs as {b.lastActualYear}’s did, the year would end near {usd(Math.round(b.paceEstimate / 10_000) * 10_000)}, this
        site’s estimate.
      </p>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 10px' }}>
        The {b.thisYear + 1} {lineStageLabel(b.thisYear + 1)} budget sets <strong>{usd(b.tentative ?? 0)}</strong>, the same as the Tentative
        {b.request === b.tentative ? ', the amount the department requested' : ''}. Spending was above its budget in{' '}
        <strong>{b.yearsOver} of the last {b.rows.length} years</strong>, and above {usd(b.tentative ?? 0)} in{' '}
        {b.actualsAboveTentative.length} of the last {b.recentYears.length} ({b.actualsAboveTentative.join(', ')}). That is a likely concern
        for residents to raise: a budget set below what overtime usually costs has to be made up from other lines or from savings.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
              <th style={cell}>Year</th>
              <th style={{ ...cell, textAlign: 'right' }}>Budgeted</th>
              <th style={{ ...cell, textAlign: 'right' }}>Spent</th>
              <th style={{ ...cell, textAlign: 'right' }}>Over budget</th>
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r) => (
              <tr key={r.year} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                <td style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}><span>{r.year}</span></td>
                <td data-label="Budgeted" style={{ ...cell, textAlign: 'right' }}><span>{usd(r.adopted)}</span></td>
                <td data-label="Spent" style={{ ...cell, textAlign: 'right' }}><span>{usd(r.actual)}</span></td>
                <td data-label="Over budget" style={{ ...cell, textAlign: 'right' }}><span>{r.over > 0 ? usd(r.over) : `${usd(-r.over)} under`}</span></td>
              </tr>
            ))}
            <tr style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
              <td style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}><span>{b.thisYear}</span></td>
              <td data-label="Budgeted" style={{ ...cell, textAlign: 'right' }}><span>{usd(b.adoptedThisYear)}</span></td>
              <td data-label="Spent" style={{ ...cell, textAlign: 'right' }}><span>{usd(b.ytdNow)} by {UNIFORM_OT.ytdThrough}</span></td>
              <td data-label="Over budget" style={{ ...cell, textAlign: 'right' }}><span>about {usd(Math.round((b.paceEstimate - b.adoptedThisYear) / 10_000) * 10_000)} at {b.lastActualYear}’s pace, an estimate</span></td>
            </tr>
            <tr>
              <td style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}><span>{b.thisYear + 1}</span></td>
              <td data-label="Budgeted" style={{ ...cell, textAlign: 'right' }}><span>{usd(b.tentative ?? 0)}, {lineStageLabel(b.thisYear + 1)}</span></td>
              <td data-label="Spent" style={{ ...cell, textAlign: 'right' }}><span>—</span></td>
              <td data-label="Over budget" style={{ ...cell, textAlign: 'right' }}><span>—</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, lineHeight: 1.5, margin: '10px 0 0' }}>
        Account {UNIFORM_OT.account}, “{UNIFORM_OT.name}”, Budget Supplements {b.rows[0].year + 1}–{b.thisYear + 1} (the {b.thisYear + 1} edition, p. {b.page}):{' '}
        <a href={UNIFORM_OT.source.url} style={{ color: 'var(--rbl-link)' }}>{UNIFORM_OT.source.title}</a>. The line covers uniformed officers’ overtime.
        The payroll records’ sworn overtime runs within a few percent of it; they count each officer by union, the budget by account.
      </p>
    </section>
  )
}

// Every overtime line in the budget, beside the police panel above
// (lib/overtime-by-department.ts; checked by scripts/verify-overtime-departments.mjs).
function DepartmentOvertimePanel({ d, ch }: { d: ReturnType<typeof overtimeByDepartment>; ch: OvertimeStaffingProps['otChanges'] }) {
  const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
  const named = d.rows.filter((r) => ch.byAccount[r.account]?.length)
  const cell = { padding: '7px 10px' } as const
  const right = { ...cell, textAlign: 'right' as const, whiteSpace: 'nowrap' as const }
  const over = d.restSpentLast - d.restBudgetLast
  return (
    <section id="overtime-by-department" data-ot-departments style={{ ...card, scrollMarginTop: 16 }}>
      <h3 style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>Overtime by department</h3>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 10px' }}>
        Overtime budgets mostly stay the same from year to year, whatever was spent. <strong>{d.unchangedLines} of the {d.budgetedLines}</strong>{' '}
        overtime lines with a {d.thisYear} budget carry into the {d.thisYear + 1} {lineStageLabel(d.thisYear + 1)} budget at exactly the same amount. Without the sworn
        police line above, departments spent <strong>{usd(d.restSpentLast)}</strong> on overtime in {d.lastActual} against {usd(d.restBudgetLast)}{' '}
        budgeted, {usd(Math.abs(over))} {over > 0 ? 'over' : 'under'}. By {OT_SOURCE.ytdThrough}, {d.thisYear} they had spent {usd(d.restYtdNow)}{' '}
        of {usd(d.restBudgetNow)}, and the {d.thisYear + 1} {lineStageLabel(d.thisYear + 1)} budget sets {usd(d.restProposed)}.
        {d.spentByJune.length > 0 && <> {d.spentByJune.length === 1 ? 'One line' : `${d.spentByJune.length} lines`} had spent the whole year’s budget by {OT_SOURCE.ytdThrough}: {d.spentByJune.map((r) => r.department).join(', ')}.</>}
      </p>
      <div data-scroll-region style={{ overflowX: 'auto' }}>
        <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
          <caption style={{ textAlign: 'left', fontWeight: 700, color: 'var(--rbl-text-strong)', paddingBottom: 6 }}>
            Overtime lines, largest overspend in {d.lastActual} first
          </caption>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
              <th scope="col" style={cell}>Department</th>
              <th scope="col" style={{ ...cell, textAlign: 'right' }}>{d.lastActual} budget</th>
              <th scope="col" style={{ ...cell, textAlign: 'right' }}>{d.lastActual} spent</th>
              <th scope="col" style={{ ...cell, textAlign: 'right' }}>{d.thisYear} budget</th>
              <th scope="col" style={{ ...cell, textAlign: 'right' }}>Spent by {OT_SOURCE.ytdThrough}</th>
              <th scope="col" style={{ ...cell, textAlign: 'right' }}>{d.thisYear + 1} {lineStageLabel(d.thisYear + 1)}</th>
              <th scope="col" style={{ ...cell, textAlign: 'right' }}>Years over, of 5</th>
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r) => (
              <tr key={r.account} data-ot-line={r.account} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 700, color: 'var(--rbl-title)' }}>
                  {r.department}
                  <span style={{ display: 'block', fontWeight: 400, fontSize: 12, color: 'var(--rbl-text-muted)' }}>{r.account}</span>
                </th>
                <td data-label={`${d.lastActual} budget`} style={right}><span>{usd(r.budgetLast)}</span></td>
                <td data-label={`${d.lastActual} spent`} style={{ ...right, fontWeight: r.spentLast > r.budgetLast ? 700 : 400 }}><span>{usd(r.spentLast)}</span></td>
                <td data-label={`${d.thisYear} budget`} style={right}><span>{usd(r.budgetNow)}</span></td>
                <td data-label={`Spent by ${OT_SOURCE.ytdThrough}`} style={right}>
                  <span>{usd(r.ytdNow)}{r.ytdShare !== null && r.ytdShare >= 1 ? ', over the year’s budget' : ''}</span>
                </td>
                <td data-label={`${d.thisYear + 1} ${lineStageLabel(d.thisYear + 1)}`} style={right}><span>{usd(r.proposed)}{r.unchanged && r.budgetNow > 0 ? ', unchanged' : ''}</span></td>
                <td data-label="Years over, of 5" style={right}><span>{r.yearsOver}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p data-original-budget-note style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '10px 0 0' }}>
        <strong>Original, not amended, budgets.</strong> The budgets here are as the Board first adopted them, which is what the Supplements
        print. The Board can amend a line during the year by resolution, so an overrun may have been covered by a transfer from another line.{' '}
        {named.length === 0
          ? <>No budget change the Board adopted in {ch.year} names one of these overtime accounts, in the records through {longDate(ch.through)}: but not every fiscal impact statement lists its accounts, so a change could be missing from this count.</>
          : <>In the records through {longDate(ch.through)}, {ch.year} budget changes name {named.length === 1 ? 'one of these accounts' : `${named.length} of these accounts`}: {named.map((r, i) => (
              <span key={r.account}>{i > 0 ? '; ' : ''}{r.department}, {ch.byAccount[r.account].map((c) => `Resolution ${c.number} (${longDate(c.date)}, ${usd(c.amount)})`).join(', ')}</span>
            ))}. Not every fiscal impact statement lists its accounts, so the list can be incomplete.</>}
      </p>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '10px 0 0' }}>
        A budget set below what a department usually spends has to be covered by transfers from other lines during the year, and one
        set above it holds money that could be used elsewhere. Questions residents may want to ask: why do the lines that run over every
        year keep the same budget, and is overtime charged to the line for the work done? On the Highway Fund, plowing overtime appears
        to be charged to repairs; see <a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/funds/DA1/#snow-overtime`} style={{ color: 'var(--rbl-link)' }}>snow-plowing overtime</a>.
      </p>
      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, lineHeight: 1.5, margin: '10px 0 0' }}>
        Every account with object code 111 (overtime) in the <a href={OT_SOURCE.url} style={{ color: 'var(--rbl-link)' }}>{OT_SOURCE.title}</a>, with the
        Supplements before it for earlier years. “Spent by {OT_SOURCE.ytdThrough}” is the Supplement’s year-to-date column. Department names are
        this site’s plain-English labels for the account codes.
      </p>
    </section>
  )
}
