import ChartCard from '../../components/infographics/ChartCard'
import LevyDollarBar from '../../components/infographics/LevyDollarBar'
import Link from 'next/link'
import PageShell from '../../components/PageShell'
import RecordTrail from '../../components/RecordTrail'
import DataStatus from '../../components/DataStatus'
import ProvenanceLine from '../../components/ProvenanceLine'
import TaxpayerLevyCalculator from '../../components/TaxpayerLevyCalculator'
import { allOperatingFunds2026 } from '../../lib/all-funds'
import { adoptedLevyByFund } from '../../lib/budget-stages'
import { dollars } from '../../lib/financial-data'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''

export const metadata = {
  title: 'Where your Town levy goes',
  description: 'The Town tax levy in the newest adopted budget, fund by fund, with what each fund pays for.',
}

export default function TaxpayerImpactPage() {
  // The newest Adopted budget's Summary page (budget-stages, budget-stages.json);
  // each fund's description comes from all-funds.
  const adopted = adoptedLevyByFund()
  const year = adopted.year
  const descriptions = new Map(allOperatingFunds2026.map((fund) => [fund.code, fund.description]))
  const levyFunds = adopted.funds.map((fund) => ({ ...fund, description: descriptions.get(fund.code) ?? '' }))

  const levyTotal = adopted.total
  const calculatorFunds = levyFunds.map((fund) => ({
    code: fund.code,
    name: fund.name,
    share: levyTotal ? fund.levy / levyTotal : 0,
    description: fund.description,
  }))

  return (
    <PageShell
      title="Where your Town levy goes"
      subtitle={`Here is the Town’s ${year} tax levy, by fund, from the ${year} Adopted Budget. This is how the Town levy is divided, not your whole property-tax bill or every dollar the Town spends.`}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12 }}>
          <Stat label={`${year} Town levy`} value={dollars(levyTotal)} sub="the funds shown below" />
          <Stat label="Levy-funded accounts" value={String(levyFunds.length)} sub="funds with a positive levy" />
          <Stat label="Largest share" value={levyFunds[0] ? `${((levyFunds[0].levy / levyTotal) * 100).toFixed(1)}%` : '—'} sub={levyFunds[0]?.name ?? 'No levy data'} />
        </section>

        <section style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0 }}>{year} levy by fund</h2>
              <p style={{ color: 'var(--rbl-text-muted)', lineHeight: 1.55, marginBottom: 0 }}>
                The percentage below answers: “What share of the Town’s operating levy is assigned to this fund?”
                It is not a claim that the same percentage of every taxpayer’s total property-tax bill goes to that fund.
              </p>
            </div>
            <DataStatus status="official" text={`From the ${year} Adopted Budget’s Summary page`} />
          </div>
        </section>

        <ProvenanceLine
          claimId="taxpayer-impact-levy-allocation"
          status="calculated"
          source={`Town of Riverhead ${adopted.source.title}, Summary page, tax levy by fund`}
          sourceHref={adopted.source.url}
          asOf={`${year} adopted budget`}
          calculation="Each fund's published levy divided by the sum of positive operating-fund levies displayed on this page. This is not a full property-tax bill allocation."
          evidenceHref="/sources/"
          evidenceLabel="Review source records"
        />

        <ChartCard>
          <LevyDollarBar />
        </ChartCard>

        <TaxpayerLevyCalculator funds={calculatorFunds} />

        <section style={{ display: 'grid', gap: 10 }}>
          {levyFunds.map((fund) => {
            const share = levyTotal ? fund.levy / levyTotal : 0
            const detailHref = `/funds/${fund.code}/`
            return (
              <article key={fund.code} style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'start' }}>
                  <div style={{ minWidth: 220, flex: 1 }}>
                    <div style={{ color: 'var(--rbl-link)', fontSize: 13.5, fontWeight: 700 }}>{fund.code}</div>
                    <h3 style={{ margin: '3px 0 6px' }}>{fund.name}</h3>
                    <p style={{ color: 'var(--rbl-text-body)', lineHeight: 1.5, margin: 0 }}>{fund.description}</p>
                  </div>
                  <div style={{ minWidth: 165, textAlign: 'right' }}>
                    <strong style={{ display: 'block', fontSize: 24, color: 'var(--rbl-title)' }}>{dollars(fund.levy)}</strong>
                    <span style={{ color: 'var(--rbl-text-muted)', fontSize: 13 }}>{(share * 100).toFixed(1)}% of Town levy</span>
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <div style={{ height: 10, borderRadius: 999, background: 'var(--rbl-surface-3)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.max(share * 100, 1.5)}%`, background: 'var(--rbl-fill-accent)', borderRadius: 999 }} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
                  <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5 }}>
                    About {(share * 100).toFixed(2)} cents of each Town-levy dollar is assigned here.
                  </span>
                  <Link href={detailHref} style={{ color: 'var(--rbl-accent)', fontWeight: 800, fontSize: 13.5, textDecoration: 'none' }}>
                    Open fund record →
                  </Link>
                </div>
              </article>
            )
          })}
        </section>

        <RecordTrail
          title="Follow the levy into the budget"
          intro="Start with the levy allocation, then inspect the fund, compare budget changes, and trace the underlying records."
          items={[
            { href: '/tax-bill/', label: 'My Taxes', text: 'Estimate the Town share of a property-tax bill and see how the levy is allocated.' },
            { href: '/funds/', label: 'Funds & Accounts', text: 'Open the full fund list and inspect each fund’s adopted budget figures.' },
            { href: '/compare/', label: 'Budget Changes', text: 'See how adopted appropriations changed across budget years.' },
            { href: '/sources/', label: 'Source Library', text: 'Review the budget schedules and public records behind these numbers.' },
          ]}
        />

        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5, marginBottom: 0 }}>
          Important: this page allocates the Town’s operating levy among funds. It does not include every component of a property-tax bill,
          and it does not imply that all spending in a fund is paid by the levy. Other funding can include fees, grants, fund balance,
          interfund support, or other revenues.
        </p>
      </div>
    </PageShell>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <section style={{ ...card, background: 'var(--rbl-surface-2)' }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ display: 'block', marginTop: 2, fontSize: 24, color: 'var(--rbl-title)' }}>{value}</strong>
      <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5 }}>{sub}</span>
    </section>
  )
}

const card = {
  background: 'var(--rbl-surface)',
  border: '1px solid var(--rbl-border-subtle)',
  borderRadius: 16,
  padding: 18,
  
} as const
