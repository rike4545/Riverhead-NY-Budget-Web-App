import PageShell from '../../components/PageShell'
import LineChart from '../../components/charts/LineChart'
import PlainCallout from '../../components/PlainCallout'
import { generalFund } from '../../lib/general-fund'
import { afr2025, generalFundAfr } from '../../lib/afr'
import { debtProfile, debtIssues } from '../../lib/debt-profile'
import { dollars } from '../../lib/financial-data'

const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const

const COLORS = {
  appropriations: 'var(--rbl-series-blue)',
  levy: 'var(--rbl-series-gold)',
  estimates: 'var(--rbl-series-teal)',
  actualRevenue: 'var(--rbl-series-teal)',
  actualSpending: 'var(--rbl-series-blue)',
}

export const metadata = {
  title: 'Historical fiscal trends',
  description:
    'Riverhead fiscal history: General Fund budget plans since 2007, recent audited revenue and spending, and the latest debt position, with source and coverage limits made explicit.',
}

export default function FiscalHistoryPage() {
  const rows = generalFund.rows.filter((r) => r.year >= 2007)
  const years = [...afr2025.years].sort((a, b) => a - b)
  const actualRevenue = years.map((year) => generalFundAfr.revenues?.[String(year)] ?? null)
  const actualSpending = years.map((year) => generalFundAfr.expenditures?.[String(year)] ?? null)
  const debtTotal = debtProfile.totalBondedDebt + debtProfile.bondAnticipationNotes
  const gfFirst = rows.find((r) => r.appropriations != null)
  const gfLast = [...rows].reverse().find((r) => r.appropriations != null)
  const growth = gfFirst && gfLast && gfFirst.appropriations
    ? ((gfLast.appropriations! / gfFirst.appropriations) - 1) * 100
    : null
  const actualLastYear = Math.max(...years)
  const actualLastRevenue = generalFundAfr.revenues?.[String(actualLastYear)] ?? null
  const actualLastSpending = generalFundAfr.expenditures?.[String(actualLastYear)] ?? null
  const debtIssuesSorted = [...debtIssues].sort((a, b) => b.outstanding - a.outstanding)

  return (
    <PageShell
      title="Riverhead’s fiscal history"
      subtitle="Follow how the Town’s budget, actual operating results and debt have changed. Each series is labeled by what it measures, when it is available and where it comes from."
    >
      <PlainCallout
        tips={[
          { label: 'Budget is a plan', text: 'Appropriations and estimated revenues are what the Town authorized or expected to spend and collect. They are not the amounts that actually came in or went out.' },
          { label: 'Actuals are results', text: 'Annual Financial Reports show year-end results. The recent actual-results chart uses the General Fund only, not a sum that could double-count transfers between funds.' },
          { label: 'Debt is a balance', text: 'Outstanding bonds and Bond Anticipation Notes are what the Town owed at year-end. Debt service is the annual payment; it is not the same thing as the outstanding balance.' },
        ]}
      >
        A long view is useful only when unlike numbers are kept apart. This page separates the adopted General Fund plan from actual year-end results and from the Town’s debt balance. The first chart reaches back to 2007; the current audited actual-results series begins in 2023.
      </PlainCallout>

      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12, marginBottom: 18 }}>
        <Stat label={`General Fund appropriations, ${gfFirst?.year ?? '—'}`} value={gfFirst?.appropriations != null ? dollars(gfFirst.appropriations) : '—'} />
        <Stat label={`General Fund appropriations, ${gfLast?.year ?? '—'}`} value={gfLast?.appropriations != null ? dollars(gfLast.appropriations) : '—'} accent />
        <Stat label="Change across the budget series" value={growth == null ? '—' : `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`} />
        <Stat label="Bonds + BANs outstanding" value={dollars(debtTotal)} accent />
      </section>

      <section style={{ ...card, marginBottom: 18 }}>
        <LineChart
          title={`General Fund budget plan, ${rows[0]?.year ?? 2007}–${rows[rows.length - 1]?.year ?? 'present'}`}
          lede="The adopted (or, where explicitly labelled, Tentative) General Fund budget: planned spending, estimated non-levy revenue and the property-tax levy."
          categories={rows.map((r) => String(r.year))}
          series={[
            { label: 'Appropriations', color: COLORS.appropriations, values: rows.map((r) => r.appropriations) },
            { label: 'Tax levy', color: COLORS.levy, values: rows.map((r) => r.taxLevy) },
            { label: 'Estimated revenue', color: COLORS.estimates, values: rows.map((r) => r.estimatedRevenues) },
          ]}
          format={(n) => `$${(n / 1e6).toFixed(0)}M`}
          height={340}
          source={`${generalFund.source.title}. ${generalFund.note} Budget estimates are not actual receipts or expenditures.`}
        />
      </section>

      <section style={{ ...card, marginBottom: 18 }}>
        <LineChart
          title="General Fund actual revenue and spending"
          lede="What the General Fund reported at year-end. This is a shorter audited series, not an extension of the budget chart."
          categories={years.map(String)}
          series={[
            { label: 'Actual revenue and other sources', color: COLORS.actualRevenue, values: actualRevenue },
            { label: 'Actual expenditures and other uses', color: COLORS.actualSpending, values: actualSpending },
          ]}
          format={(n) => `$${(n / 1e6).toFixed(0)}M`}
          height={300}
          source={`${afr2025.source.title}; the Annual Financial Report's reported totals include other sources/uses. ${afr2025.note}`}
        />
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.55, marginBottom: 0 }}>
          In {actualLastYear}, the General Fund reported {actualLastRevenue == null ? '—' : dollars(actualLastRevenue)} in revenue and other sources and {actualLastSpending == null ? '—' : dollars(actualLastSpending)} in expenditures and other uses. These are the AFR totals, not a cash-only measure; other sources and uses can include transfers.
        </p>
      </section>

      <section style={{ ...card, marginBottom: 18 }}>
        <h2 style={{ marginTop: 0 }}>Debt outstanding</h2>
        <p style={{ color: 'var(--rbl-text-body)', lineHeight: 1.6 }}>
          At {debtProfile.asOf}, the Town reported {dollars(debtProfile.totalBondedDebt)} in bonds and {dollars(debtProfile.bondAnticipationNotes)} in Bond Anticipation Notes, {dollars(debtTotal)} combined. This is a year-end balance, not the amount budgeted for annual debt service.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12, margin: '14px 0 18px' }}>
          <Stat label="Serial bonds" value={dollars(debtProfile.totalBondedDebt)} />
          <Stat label="Bond anticipation notes" value={dollars(debtProfile.bondAnticipationNotes)} />
          <Stat label="Principal paid during 2025" value={dollars(debtProfile.principalPaid2025.bonds + debtProfile.principalPaid2025.bans)} />
        </div>
        <h3>Largest outstanding issues</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
              <th style={th}>Purpose</th><th style={{ ...th, textAlign: 'right' }}>Type</th><th style={{ ...th, textAlign: 'right' }}>Outstanding</th>
            </tr></thead>
            <tbody>
              {debtIssuesSorted.map((issue) => (
                <tr key={issue.purpose + issue.issued} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <td style={td}>{issue.purpose}</td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-muted)' }}>{issue.kind === 'ban' ? 'BAN' : 'Bond'}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{dollars(issue.outstanding)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5 }}>
          Source: {debtProfile.source.title}, {debtProfile.source.detail}. This balance is fixed at December 31, 2025. Later 2026 paydowns and note retirements are not folded into it; they are discussed separately on the Projects and Borrowing page.
        </p>
      </section>

      <section style={card}>
        <h2 style={{ marginTop: 0 }}>What this first historical view can and cannot say</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16 }}>
          <div>
            <h3 style={{ marginTop: 0 }}>Available now</h3>
            <ul style={{ paddingLeft: 20, lineHeight: 1.7 }}>
              <li>General Fund budget plans from 2007 onward, with any Tentative year identified.</li>
              <li>General Fund actual revenues and expenditures for 2023–2025, from the filed Annual Financial Report.</li>
              <li>Itemized bonds and BANs outstanding at December 31, 2025.</li>
            </ul>
          </div>
          <div>
            <h3 style={{ marginTop: 0 }}>Still to normalize</h3>
            <ul style={{ paddingLeft: 20, lineHeight: 1.7 }}>
              <li>A continuous 2007–2025 actual revenue and expenditure series across all Town funds.</li>
              <li>Year-by-year debt outstanding, new borrowing and principal retired from 2007 onward.</li>
              <li>Comparable peer-town benchmarks, per-resident measures and inflation-adjusted trends.</li>
            </ul>
          </div>
        </div>
        <p style={{ color: 'var(--rbl-text-body)', lineHeight: 1.6 }}>
          The Town’s archived Annual Financial Reports and the State Comptroller’s local-government financial datasets provide the underlying records for the longer series. They must be reconciled to a consistent fund and account basis before the page can responsibly describe 2007–present actual spending, revenue and debt as one continuous trend.
        </p>
        <p style={{ fontSize: 13, lineHeight: 1.5 }}>
          Sources: <a href={generalFund.source.url} target="_blank" rel="noreferrer">Town financial reports</a> · <a href="https://www.osc.ny.gov/local-government/data" target="_blank" rel="noreferrer">NYS Comptroller local-government data</a> · <a href="https://www.seethroughny.net/benchmarking/local-government-spending-and-revenue/" target="_blank" rel="noreferrer">SeeThroughNY benchmarking</a>
        </p>
      </section>
    </PageShell>
  )
}

const th = { padding: '9px 10px' } as const
const td = { padding: '9px 10px' } as const

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div style={{ background: accent ? 'var(--rbl-info-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ fontSize: 19, color: 'var(--rbl-title)' }}>{value}</strong>
    </div>
  )
}
