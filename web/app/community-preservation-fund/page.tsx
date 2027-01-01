import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import LineChart from '../../components/charts/LineChart'
import { CPF_AUDIT } from '../../lib/osc-findings'
import { cpfDebt, cpfDebtPayoffProposal, cpfHistory, cpfMechanics, cpfTotalRevenue, revenueSwing } from '../../lib/cpf'
import { forgoneHigh, forgoneLow, forgoneThroughYear, fourTownTotal, HOUSING_FUND_RATE, statute } from '../../lib/community-housing'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const pct = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`

export const metadata = {
  title: 'Peconic Bay Community Preservation Fund: is the 2% rate still enough?',
  description:
    "The CPF's 2% real-estate transfer tax revenue history across every audited year with usable data: a trend explainer on what the volatility means, without taking a position on whether the rate should change.",
}

export default function CommunityPreservationFundPage() {
  const latest = cpfHistory[cpfHistory.length - 1]
  const isPeakLatest = revenueSwing.peakYear === revenueSwing.latestYear

  // Cite each distinct source document once, most recent first.
  const sources = [...cpfHistory].reverse().filter((y, i, arr) => arr.findIndex((x) => x.sourceUrl === y.sourceUrl) === i)

  return (
    <PageShell
      title="Peconic Bay Community Preservation Fund"
      subtitle="The 2% real-estate transfer tax pays for land preservation. This page covers its revenue history, what it owes, and what talk of raising the rate turns on."
    >
      <PlainCallout
        tips={[
          { label: 'What the CPF is', text: `it is a ${pct(cpfMechanics.ratePercent, 0)} tax on real-estate sales above $${(cpfMechanics.unimprovedThreshold / 1000).toFixed(0)}K (unimproved) or $${(cpfMechanics.improvedThreshold / 1000).toFixed(0)}K (improved), dedicated to farmland, open space, and historic-site preservation.` },
          { label: 'Why it swings', text: 'the tax is a cut of real-estate sale prices, so its revenue rises and falls with the housing market, not with anything the Town controls year to year.' },
          { label: 'This page', text: 'it lays out the real numbers so residents can judge the volatility question themselves. It is not an argument for or against a rate increase.' },
        ]}
      >
        Since {cpfMechanics.authorityBeganYear}, the CPF has funded{' '}
        {cpfMechanics.lifetimeLandPurchases != null ? <strong>{usd(cpfMechanics.lifetimeLandPurchases)}</strong> : 'a large amount'} of
        land purchases, protecting over <strong>{cpfMechanics.acresProtected.toLocaleString()}</strong> acres, but its
        transfer-tax revenue swung from <strong>{usd(revenueSwing.lowAmount)}</strong> in {revenueSwing.lowYear} to{' '}
        <strong>{usd(revenueSwing.peakAmount)}</strong> in {revenueSwing.peakYear}
        {isPeakLatest ? (
          '.'
        ) : (
          <>
            , then pulled back <strong>{pct(Math.abs(revenueSwing.peakToLatestChangePercent ?? 0))}</strong> to{' '}
            <strong>{usd(revenueSwing.latestAmount)}</strong> in {revenueSwing.latestYear}.
          </>
        )}
      </PlainCallout>

      <section style={{ ...card, marginBottom: 16 }}>
        <LineChart
          title="Transfer-tax revenue, every audited year with usable data"
          lede="The fund's only revenue source is a fixed share of real-estate sale prices, so the line tracks the housing market rather than any Town decision."
          categories={cpfHistory.map((y) => String(y.year))}
          series={[{ label: 'Transfer-tax revenue', color: 'var(--rbl-series-teal)', values: cpfHistory.map((y) => y.transferTaxRevenue), area: true }]}
          format={(n) => `$${(n / 1e6).toFixed(1)}M`}
          source="Each figure is the transfer-tax line from that year's CPF financial statement, not a projection. Older years are absent because their source PDFs are scanned images with no extractable text."
        />
        <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
          {cpfHistory.map((y) => (
            <div key={y.year} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--rbl-text-muted)' }}>
              <span><strong style={{ color: 'var(--rbl-title)' }}>{y.year}</strong>: {usd(y.transferTaxRevenue)} + {usd(y.interestIncome)} interest</span>
              <span>Fund balance, year end: {usd(y.fundBalanceEnd)}</span>
            </div>
          ))}
        </div>
        <hr style={{ border: 'none', borderTop: '1px solid var(--rbl-border-subtle)', margin: '14px 0' }} />
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5 }}>
          {revenueSwing.lowYear} to {revenueSwing.peakYear}, transfer-tax revenue rose about{' '}
          {revenueSwing.lowToPeakMultiple.toFixed(1)}x as the real-estate market ran hot
          {isPeakLatest ? (
            ', and the most recent year is still the high point: no pullback to report yet.'
          ) : (
            <>
              ; {revenueSwing.peakYear} to {revenueSwing.latestYear} it pulled back{' '}
              {pct(Math.abs(revenueSwing.peakToLatestChangePercent ?? 0))} as the market cooled.
            </>
          )}{' '}
          The fund balance kept growing through all of it, because the Town has been spending less than it takes in
          most years, but the revenue line itself has no floor built in.
        </p>
      </section>

      {cpfDebt && (
        <section style={{ ...card, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>What the fund still owes</h3>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, marginTop: 0 }}>
            {cpfDebt.description} The fund transfers money to the Town&apos;s debt service fund each year to pay this
            down: that transfer competes with land-purchase capacity for the same revenue.
          </p>
          {cpfDebt.rows.map((row) => (
            <div key={`${row.description}-${row.issued}`} style={{ borderTop: '1px solid var(--rbl-border-subtle)', paddingTop: 8, marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5 }}>
                <span>{row.description} ({row.issued})</span>
                <strong>{usd(row.outstanding)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--rbl-text-muted)', marginTop: 4 }}>
                <span>Rate {pct(row.rateLow, 2)}–{pct(row.rateHigh, 2)}</span>
                <span>Matures {row.matures}</span>
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5, marginTop: 10, fontWeight: 800 }}>
            <span>Total outstanding, year-end {latest.year}</span>
            <span>{usd(cpfDebt.totalOutstanding)}</span>
          </div>
        </section>
      )}

      <section style={{ ...card, marginBottom: 16, background: 'var(--rbl-success-bg)', border: '1px solid var(--rbl-success-border)', borderColor: 'var(--rbl-success-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, color: 'var(--rbl-success-strong)' }}>Adopted: paying off the remaining preservation debt 5 years early</h3>
          <span style={{ background: 'var(--rbl-fill-success)', color: 'var(--rbl-on-fill)', fontWeight: 700, fontSize: 13, padding: '3px 10px', borderRadius: 999 }}>Adopted {cpfDebtPayoffProposal.adoptedDate}</span>
        </div>
        <p style={{ color: 'var(--rbl-success-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          On {cpfDebtPayoffProposal.adoptedDate}, the Town Board voted{' '}
          <strong>{cpfDebtPayoffProposal.resolutionVote}ly</strong> (Resolution{' '}
          <a href={`${base}${cpfDebtPayoffProposal.voteUrl}`} style={{ color: 'var(--rbl-success-strong)', fontWeight: 800 }}>{cpfDebtPayoffProposal.resolutionNumber}</a>) to use{' '}
          <strong>{usd(cpfDebtPayoffProposal.cpfFundBalanceUsed)}</strong> of CPF fund balance (plus about{' '}
          <strong>{usd(cpfDebtPayoffProposal.generalFundShare)}</strong> from the general fund) to retire the
          remaining land-preservation debt: the borrowing that otherwise ran annually through{' '}
          {cpfDebtPayoffProposal.originalFinalMaturityYear}, about {cpfDebtPayoffProposal.yearsEarly} years early,
          saving an estimated <strong>{usd(cpfDebtPayoffProposal.interestSaved)}</strong> in future interest.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12, margin: '4px 0 12px' }}>
          <div><div style={{ color: 'var(--rbl-success-strong)', fontSize: 13.5, fontWeight: 700 }}>CPF balance, end 2025</div><strong style={{ fontSize: 20, color: 'var(--rbl-success-strong)' }}>{usd(cpfDebtPayoffProposal.fundBalanceEnd2025)}</strong></div>
          <div><div style={{ color: 'var(--rbl-success-strong)', fontSize: 13.5, fontWeight: 700 }}>Balance after paydown</div><strong style={{ fontSize: 20, color: 'var(--rbl-success-strong)' }}>~{usd(cpfDebtPayoffProposal.projectedFundBalanceAfter)}</strong></div>
          <div><div style={{ color: 'var(--rbl-success-strong)', fontSize: 13.5, fontWeight: 700 }}>Interest saved</div><strong style={{ fontSize: 20, color: 'var(--rbl-success-strong)' }}>~{usd(cpfDebtPayoffProposal.interestSaved)}</strong></div>
        </div>
        <p style={{ color: 'var(--rbl-success-strong)', fontSize: 13, lineHeight: 1.6, marginBottom: 0 }}>
          The vote (a budget adjustment to pay down the 2018 Series B refunding bonds) draws the CPF balance down to
          roughly {usd(cpfDebtPayoffProposal.projectedAfterReserves)} after reserves: a one-time cash use in exchange
          for lower long-run debt service. Sources: the Town Board&apos;s own{' '}
          <a href={`${base}${cpfDebtPayoffProposal.voteUrl}`} style={{ color: 'var(--rbl-success-strong)', fontWeight: 800 }}>July 7 vote record</a>{' '}
          (Resolution {cpfDebtPayoffProposal.resolutionNumber}, {cpfDebtPayoffProposal.resolutionVote}) and{' '}
          <a href={cpfDebtPayoffProposal.source.url} target="_blank" rel="noreferrer" style={{ color: 'var(--rbl-success-strong)', fontWeight: 800 }}>
            {cpfDebtPayoffProposal.source.title}
          </a>.
        </p>
      </section>

      <section style={{ ...card, marginBottom: 16 }} aria-labelledby="osc-audit">
        <h3 id="osc-audit" style={{ marginTop: 0, color: 'var(--rbl-title)' }}>What the State Comptroller&apos;s audit found</h3>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          The State Comptroller audited the fund for {CPF_AUDIT.period}, and reported in {CPF_AUDIT.released} (report{' '}
          {CPF_AUDIT.number}). It looked at all {CPF_AUDIT.collections.count} transfer-tax payments the Town received,{' '}
          {CPF_AUDIT.collections.total} in all, and at what the fund paid out. In the report&apos;s words:
        </p>
        <ul style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65, paddingLeft: 20, display: 'grid', gap: 6 }}>
          {CPF_AUDIT.findings.map((f) => <li key={f.label}><strong>{f.label}.</strong> &ldquo;{f.quote}&rdquo; <span style={{ color: 'var(--rbl-text-muted)' }}>(page {f.page})</span></li>)}
        </ul>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          Town officials told the auditors the late checks had gone to the wrong office first: &ldquo;{CPF_AUDIT.cause}&rdquo;{' '}
          (page {CPF_AUDIT.causePage}). The Comptroller recommended that the Supervisor:
        </p>
        <ul style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65, paddingLeft: 20 }}>
          {CPF_AUDIT.recommendations.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          <strong>The Town&apos;s response</strong> ({CPF_AUDIT.response.signedBy}, {CPF_AUDIT.response.date}):{' '}
          &ldquo;{CPF_AUDIT.response.quotes[0]}&rdquo; {CPF_AUDIT.response.summary} The Comptroller&apos;s summary:{' '}
          &ldquo;{CPF_AUDIT.overall}&rdquo;
        </p>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, lineHeight: 1.55, marginBottom: 0 }}>
          The report asked the Board to send the Comptroller a written corrective action plan within 90 days and encouraged
          it to make the plan available at the Town Clerk&apos;s office. This site has not found it; the Clerk can be asked for a copy. Source: <a href={CPF_AUDIT.url} style={{ color: 'var(--rbl-link)', fontWeight: 600 }}>{CPF_AUDIT.title} ({CPF_AUDIT.number})</a>.
        </p>
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>Is the current rate still enough?</h3>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          There is no acute crisis in these numbers: the fund balance has grown every year shown here
          {cpfDebt && ' and the outstanding debt is shrinking each year'}. The concern is reliability, not
          solvency: the CPF&apos;s only revenue source is a fixed {pct(cpfMechanics.ratePercent, 0)} share of
          real-estate sale prices, which means every dollar of future land-preservation ambition or debt capacity
          rises and falls with a market the Town does not control.
          {!isPeakLatest && (
            <>
              {' '}The {pct(Math.abs(revenueSwing.peakToLatestChangePercent ?? 0))} pullback from{' '}
              {revenueSwing.peakYear} to {revenueSwing.latestYear} happened without any change in Town policy: it
              was purely the market cooling.
            </>
          )}
        </p>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          Whether that argues for a higher rate, an expanded eligible-use list, or simply budgeting land purchases
          more conservatively in strong years to build a cushion for weak ones, is a Town Board policy
          question. This page does not take a position on it: it lays out the real volatility so residents can weigh
          in with the actual numbers rather than a general impression that preservation funding is either flush or at
          risk.
        </p>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginBottom: 0 }}>
          The authority to levy this tax runs through {cpfMechanics.authorityExpiresYear} (extended by referendum in{' '}
          {cpfMechanics.authorityExtendedYear}), and up to {pct(cpfMechanics.waterQualityCapPercent, 0)} of annual
          revenue may be used for water-quality projects rather than land purchases, both are facts about the
          program&apos;s current scope, not arguments either way on the rate.
        </p>
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>The other half-percent: the housing fund Riverhead didn&apos;t adopt</h3>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          The same state law that created this fund was extended in {statute.enactedYear} to allow a second,
          separate transfer tax: {(HOUSING_FUND_RATE * 100).toFixed(1)}% dedicated to community housing, in the
          same five Peconic Bay towns. Four of them adopted it, put it to their voters in November 2022, and began
          collecting {statute.collectionsBegan}; together they have raised about{' '}
          <strong>${(fourTownTotal.amount / 1e6).toFixed(1)}M</strong> since. Riverhead&apos;s board did not put the question on the
          ballot, so a Riverhead buyer pays 2% at closing where a Southold or Shelter Island buyer pays 2.5%.
        </p>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          Applying that quarter-rate to the audited revenue on this page sizes the difference at roughly{' '}
          <strong>${(forgoneLow / 1e6).toFixed(2)}M–${(forgoneHigh / 1e6).toFixed(2)}M</strong> through {forgoneThroughYear}: before the exemption
          changes that come with adopting it, which would trim both funds.
        </p>
        <a href={`${base}/housing-plan/`} style={{ color: 'var(--rbl-accent)', fontWeight: 800, fontSize: 14.5, textDecoration: 'none' }}>
          See the Community Housing Plan page: what the law requires, and what the other four towns did →
        </a>
      </section>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.55 }}>
        Sources: Town of Riverhead Peconic Bay Community Preservation Fund financial statements —{' '}
        {sources.map((s, i) => (
          <span key={s.sourceUrl}>
            <a href={s.sourceUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--rbl-accent)', fontWeight: 700 }}>
              {s.sourceTitle}
            </a>
            {i < sources.length - 1 ? ', ' : '.'}
          </span>
        ))}
      </p>
    </PageShell>
  )
}
