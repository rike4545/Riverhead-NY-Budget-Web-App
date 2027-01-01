import PageShell from '../../components/PageShell'
import ProvenanceLine from '../../components/ProvenanceLine'
import PlainCallout from '../../components/PlainCallout'
import BuyoutEligible, { type EligibleEmployee } from '../../components/BuyoutEligible'
import { buyout2026 as b, outcome } from '../../lib/buyout-2026'
import { INCENTIVE_PAYOUTS, MEETING, PAYOUTS_FORM, WATCH } from '../../lib/police-stipulations-2027'
import { statusPhrase, watched } from '../../lib/watched-resolutions'
import { released2027 } from '../../lib/tentative-2027'
import { LETTER_2027 } from '../../lib/tentative-letters'
import analysis from '../../public/data/buyout-analysis.json'
import retireeHealthComparison from '../../public/data/retiree-health-comparison.json'
import {
  uptake, confirmed, pending, rejected, incentiveCostIfAllElected, savingEstimate, retiredOutsideModeledPool,
  limits as actualLimits, windowSettled,
} from '../../lib/retirement-actuals-2026'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

export const metadata = {
  title: '2026 Early Retirement Buyout: final terms',
  description:
    'The Town of Riverhead’s 2026 Voluntary Retirement Incentive Program: the final CSEA, PBA, and SOA buyout terms, eligibility, deadlines, and what each retiree receives.',
}

export default function BuyoutPage() {
  return (
    <PageShell contents
      title="2026 Early Retirement Buyout"
      subtitle="These are the final, executed terms of the Town’s 2026 Voluntary Retirement Incentive Program, offered to eligible CSEA, police (PBA), and superior-officer (SOA) employees who retired by October 1, 2026."
    >
      <PlainCallout
        tips={[
          { label: 'What a buyout is', text: 'it is a one-time payment the Town offers to encourage eligible longtime employees to retire now, so it can reshape or trim staffing and reduce future payroll cost.' },
          { label: 'This is final language', text: 'these are the actual executed union agreements (not a proposal or a model), transcribed from the Town Board agenda.' },
          { label: 'Two deadlines', text: 'an eligible employee had to commit in writing by September 1, 2026, and retire by October 1, 2026. Both have passed.' },
        ]}
      >
        In 2026 the Town reached agreements with all three of its unions to offer a <strong>voluntary early-retirement
        buyout</strong>. This page lays out who qualified, the deadlines, what each retiree was paid, and what the records show since.
      </PlainCallout>

      <ProvenanceLine
        claimId="buyout-outcomes"
        status="calculated"
        source="Town Board resolutions 2026-678 through 2026-680, subsequent retirement resolutions, and Town payroll records"
        asOf="October 20, 2026"
        calculation="Board votes establish retirements; the salary-step model estimates recurring payroll savings and does not assume incentive uptake."
        sourceHref="https://www.townofriverheadny.gov/129/Agendas-Minutes"
        evidenceHref="/sources/"
        evidenceLabel="Review the source library"
      />

      {/* Status + timeline */}
      <section style={{ ...card, marginBottom: 18 }}>
        <div style={{ display: 'inline-block', background: 'var(--rbl-warn-bg)', color: 'var(--rbl-warn)', fontWeight: 800, fontSize: 12.5, padding: '5px 12px', borderRadius: 999 }}>
          Status: {b.status}
        </div>
        <p style={{ color: 'var(--rbl-text-body)', margin: '12px 0 14px', lineHeight: 1.55 }}>{b.agendaNote}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
          {b.timeline.map((t) => (
            <div key={t.date} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 }}>
              <div style={{ color: 'var(--rbl-accent)', fontWeight: 900 }}>{t.date}</div>
              <div style={{ color: 'var(--rbl-text-strong)', fontSize: 14, lineHeight: 1.45, marginTop: 4 }}>{t.event}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Actual ratified numbers */}
      <section style={{ ...card, marginBottom: 18, borderColor: 'var(--rbl-success-border)' }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>The real numbers, now that it&apos;s ratified</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, marginBottom: 10 }}>
          <Stat label="Actually eligible" value={String(b.actualEligible.total)} sub={`${b.actualEligible.csea} CSEA · ${b.actualEligible.pba} PBA · ${b.actualEligible.soa} SOA`} accent />
          <Stat label="Town's savings estimate" value={`${usd(b.estimatedSavings.low)}–${usd(b.estimatedSavings.high)}`} sub="depends on uptake" />
        </div>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.55, margin: 0 }}>
          The Town has now confirmed the actual eligible headcount and its own savings estimate: see the cost-and-savings
          analysis further down this page for how that compares to the payroll-derived upper-bound model. The Town
          declined to give a gross cost estimate until it knew which of the 53 eligible employees opted in. It has one
          now: on {MEETING.date}, the Board moved {usd(INCENTIVE_PAYOUTS.fromFundBalance)} of General Fund savings for the
          payouts. The sections below set out who took it and what the Board&apos;s own resolutions show.
        </p>
      </section>

      {released2027 && <OutcomeSection />}

      {/* What the resolution record shows, now that both deadlines have passed */}
      <section style={{ ...card, marginBottom: 18 }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>Who actually went</h3>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 12px' }}>
          The September 1, 2026 election deadline has passed, so nobody new can opt in.{' '}
          {windowSettled
            ? `The last effective retirement date was October 1, and the Board has since met past the October 20 cutoff this page uses for late acceptances, so the count below is as final as the published record can make it.`
            : `Retirements could still take effect through October 1, and the Board can accept one after it takes effect, so this count is current rather than final: acceptances are counted through the October 20 meeting.`}{' '}
          The Board accepts every retirement by its own
          numbered resolution. Since ratification on July 7 it has accepted <strong>{uptake.windowRetirements}</strong>: against{' '}
          <strong>{uptake.beforeProgram}</strong> in the six months before it. That is <strong>{Math.round(uptake.shareOfEligibleCeiling * 100)}%</strong>{' '}
          of the {uptake.townEligibleTotal} employees the Town said were eligible, and it is a <strong>ceiling</strong>, not a
          participation rate: accepting a retirement is not proof the retiree elected the incentive.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, marginBottom: 12 }}>
          <Stat label="Confirmed since ratification" value={String(uptake.windowRetirements)} sub={`${uptake.sworn} sworn police · ${uptake.civilian} civilian${uptake.awaitingVoteRecord > 0 ? ` · ${uptake.awaitingVoteRecord} more filed, vote record pending` : ''}`} accent />
          <Stat label="Incentive cost if all elected" value={usd(incentiveCostIfAllElected.total)} sub="a scenario: the true floor is $0" />
          <Stat label="Annual payroll saving" value={usd(savingEstimate.annualFromSworn)} sub={`${savingEstimate.swornCount} sworn × ${usd(savingEstimate.perSwornRetirement)} chain-corrected`} />
          <Stat label="First full year of it" value={String(savingEstimate.firstFullYear)} sub="effective dates run July–October 2026" />
        </div>
        {(uptake.acceptedAfterWindow > 0 || uptake.afterWindowAwaitingRecord > 0) && (
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.55, margin: '0 0 12px' }}>
            {uptake.acceptedAfterWindow > 0 && (
              <>
                The Board has accepted <strong>{uptake.acceptedAfterWindow}</strong> further retirement
                {uptake.acceptedAfterWindow === 1 ? '' : 's'} since the incentive window closed on October 20, 2026.{' '}
              </>
            )}
            {uptake.afterWindowAwaitingRecord > 0 && (
              <>
                A further <strong>{uptake.afterWindowAwaitingRecord}</strong> post-window retirement
                {uptake.afterWindowAwaitingRecord === 1 ? ' is' : 's are'} on the agenda with no published vote record,
                so {uptake.afterWindowAwaitingRecord === 1 ? 'it is' : 'they are'} not described as accepted.{' '}
              </>
            )}
            Neither counted above nor priced: the incentive required an effective date no later than October 1,
            2026, and the resolutions name a title rather than an effective date, so on the published record an ordinary
            retirement and a late ratification of an incentive one look identical. Neither is claimed.
          </p>
        )}
        {savingEstimate.annualFromSworn >= savingEstimate.townEstimate.low && savingEstimate.annualFromSworn <= savingEstimate.townEstimate.high ? (
          <div style={{ background: 'var(--rbl-success-bg)', border: '1px solid var(--rbl-success-border)', borderRadius: 10, padding: '11px 14px', marginBottom: 12 }}>
            <strong style={{ color: 'var(--rbl-success-strong)', fontSize: 14 }}>This lands inside the Town&apos;s own estimate</strong>
            <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.6, lineHeight: 1.55, margin: '4px 0 0' }}>
              The Financial Administrator put savings at {usd(savingEstimate.townEstimate.low)}–{usd(savingEstimate.townEstimate.high)} depending on
              uptake. Pricing the sworn retirements the Board has actually accepted, at the promotion-chain figure this page
              derives elsewhere: a top-step officer ({usd(savingEstimate.officerTopStep)}) replaced at the entry step
              ({usd(savingEstimate.officerEntryStep)}): gives {usd(savingEstimate.annualFromSworn)} a year. Two independent
              routes to the same range. Note what it is not: 2026 catches only part of it, because the effective dates run
              July to October. <strong>2027 is the first budget that carries the whole saving</strong>, and the first that
              carries a full year of whatever replaces these seats.
            </p>
          </div>
        ) : (
          <div data-short-of-estimate style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '11px 14px', marginBottom: 12 }}>
            <strong style={{ color: 'var(--rbl-warn)', fontSize: 14 }}>Short of the Town&apos;s estimate, on the published votes alone</strong>
            <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.6, lineHeight: 1.55, margin: '4px 0 0' }}>
              The Financial Administrator put savings at {usd(savingEstimate.townEstimate.low)}–{usd(savingEstimate.townEstimate.high)} depending on
              uptake. The retirements with a published vote record so far are worth {usd(savingEstimate.annualFromSworn)} a year at the
              promotion-chain figure this page derives elsewhere: a top-step officer ({usd(savingEstimate.officerTopStep)}) replaced at the
              entry step ({usd(savingEstimate.officerEntryStep)}).
              {uptake.awaitingVoteRecord > 0 && (
                <> If the {uptake.awaitingVoteRecord} still waiting for a vote record are confirmed, it becomes{' '}
                {usd(savingEstimate.annualIfPendingConfirmed)}
                {savingEstimate.annualIfPendingConfirmed >= savingEstimate.townEstimate.low && savingEstimate.annualIfPendingConfirmed <= savingEstimate.townEstimate.high ? ', inside that range' : ''}.</>
              )}{' '}
              <strong>2027 is the first budget that carries the whole saving</strong>, because the effective dates run July to October.
            </p>
          </div>
        )}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={{ padding: '8px 9px' }}>Meeting</th>
                <th style={{ padding: '8px 9px' }}>Res #</th>
                <th style={{ padding: '8px 9px' }}>Position</th>
                <th style={{ padding: '8px 9px' }}>In the eligible-pool model</th>
              </tr>
            </thead>
            <tbody>
              {[...confirmed, ...pending, ...rejected].map((r) => (
                <tr key={`${r.meetingDate}-${r.number ?? r.title}`} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', verticalAlign: 'top' }}>
                  <td style={{ padding: '9px', whiteSpace: 'nowrap' }}>
                    {r.meetingDate}
                    {r.adopted === null && <div style={{ fontSize: 10.5, color: 'var(--rbl-warn)', fontWeight: 700 }}>vote record pending</div>}
                    {r.adopted === false && <div style={{ fontSize: 10.5, color: 'var(--rbl-danger-strong)', fontWeight: 700 }}>not adopted</div>}
                  </td>
                  <td style={{ padding: '9px', whiteSpace: 'nowrap', fontWeight: 800, color: 'var(--rbl-title)' }}>{r.number ?? '—'}</td>
                  <td style={{ padding: '9px', color: 'var(--rbl-text-strong)' }}>
                    {r.title.replace(/^(Accepts|Approves|Ratifies and Accepts)\s+the\s+Retirement\s+of\s+(an?|An|the)\s*/i, '')}{' '}
                    <span style={{ display: 'inline-block', marginLeft: 6, background: r.sworn ? 'var(--rbl-info-bg)' : 'var(--rbl-surface-2)', color: r.sworn ? 'var(--rbl-info-text)' : 'var(--rbl-text-body)', fontSize: 10.5, fontWeight: 800, padding: '1px 7px', borderRadius: 999 }}>
                      {r.sworn ? 'sworn' : 'civilian'}
                    </span>
                  </td>
                  <td style={{ padding: '9px', color: 'var(--rbl-text-muted)', fontSize: 12.5 }}>
                    {r.pool
                      ? `${r.pool.yearsService} years of service · incentive ${usd(r.pool.estIncentive)}`
                      : r.surname
                        ? 'named, but not in the modeled pool'
                        : 'resolution names a title, not a person'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {retiredOutsideModeledPool.length > 0 && (
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.55, margin: '12px 0 0' }}>
            <strong>{retiredOutsideModeledPool.length}</strong> named retiree
            {retiredOutsideModeledPool.length === 1 ? ' does' : 's do'} not appear in the eligible-pool model below, which
            is worth saying out loud rather than quietly dropping: that pool is built from hire date and union, and real
            retirement eligibility also turns on age and service credit the Town does not publish. It is an upper bound
            that still misses people.
          </p>
        )}
        <ul style={{ color: 'var(--rbl-text-muted)', fontSize: 12.8, lineHeight: 1.55, paddingLeft: 18, margin: '12px 0 0' }}>
          {actualLimits.map((l, i) => <li key={i}>{l}</li>)}
        </ul>
      </section>

      {/* Per-union programs */}
      <h2 style={{ color: 'var(--rbl-title)' }}>What each retiree was offered</h2>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(300px,100%),1fr))', gap: 14, marginBottom: 18 }}>
        {b.programs.map((p) => (
          <article key={p.unit} style={{ ...card }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
              <h3 style={{ margin: 0, color: 'var(--rbl-title)' }}>{p.unit}</h3>
              <a href={`${base}/meetings/`} title="Ratifying resolution" style={{ color: 'var(--rbl-link)', fontWeight: 900, fontSize: 12, textDecoration: 'none' }}>{p.resolution} →</a>
            </div>
            <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 2, lineHeight: 1.4 }}>{p.unitFull}</div>
            <div style={{ background: 'var(--rbl-success-bg)', color: 'var(--rbl-success-strong)', fontWeight: 900, fontSize: 15, padding: '8px 12px', borderRadius: 10, margin: '12px 0' }}>{p.benefitSummary}</div>
            <ul style={{ color: 'var(--rbl-text-strong)', fontSize: 14, lineHeight: 1.5, paddingLeft: 18, margin: '0 0 10px' }}>
              {p.benefitDetail.map((d, i) => <li key={i}>{d}</li>)}
            </ul>
            <div style={{ color: 'var(--rbl-text-body)', fontSize: 13, lineHeight: 1.45, borderTop: '1px solid var(--rbl-border-subtle)', paddingTop: 8 }}>
              <strong>Retirement system:</strong> {p.retirementSystem}<br />
              {p.serviceRequirement}
            </div>
          </article>
        ))}
      </section>

      {/* Eligibility + terms */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(300px,100%),1fr))', gap: 14, marginBottom: 18 }}>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Who was eligible</h3>
          <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, marginTop: 0 }}>The agreements set these conditions, and an employee had to meet all of them:</p>
          <ul style={{ color: 'var(--rbl-text-strong)', fontSize: 14, lineHeight: 1.55, paddingLeft: 18, margin: 0 }}>
            {b.commonEligibility.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>What the agreements asked of them</h3>
          <ul style={{ color: 'var(--rbl-text-strong)', fontSize: 14, lineHeight: 1.55, paddingLeft: 18, margin: 0 }}>
            {b.commonTerms.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </div>
      </section>

      {/* Why it matters */}
      <section style={{ ...card, marginBottom: 18, background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)' }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>Why this matters for the budget</h3>
        <p style={{ color: 'var(--rbl-info-text)', fontSize: 15, lineHeight: 1.6, margin: 0 }}>
          Personnel is the Town’s largest controllable cost. A buyout trades a one-time payment now for the chance to
          hold positions vacant, consolidate roles, or refill at lower cost: turning recurring payroll pressure into a
          near-term expense. Used well it can support tax stabilization and reserve health; used poorly it spends money
          without proving lasting savings. You can see the workforce it applies to in the{' '}
          <a href={`${base}/payroll/`} style={{ color: 'var(--rbl-accent)', fontWeight: 800 }}>Payroll Explorer</a>, and the
          ratifying votes in the{' '}
          <a href={`${base}/meetings/`} style={{ color: 'var(--rbl-accent)', fontWeight: 800 }}>Town Board Votes</a> record.
        </p>
      </section>

      {/* Cost & savings analysis */}
      <h2 id="cost" style={{ color: 'var(--rbl-title)' }}>What it costs, and will the Town save money?</h2>
      <PlainCallout title="The short answer">
        <strong>It depends on what the Town does with the vacated jobs, but the math favors savings.</strong> The
        payment is small next to the salaries: about {usd(analysis.perRetiree.cseaIncentive)} per CSEA retiree and
        roughly {usd(analysis.perRetiree.policeAvgIncentive)} per police retiree, against average base salaries of
        {' '}{usd(analysis.perRetiree.cseaAvgBase)} (CSEA) and {usd(analysis.perRetiree.policeAvgBase)} (police). If jobs
        are refilled at a lower starting step, the Town recovers the payment in about{' '}
        {analysis.breakEvenYears_refill80.csea}–{analysis.breakEvenYears_refill80.police} years and saves after that.
        If jobs are held vacant, savings are immediate. Only if every job is refilled at the same cost is it a pure
        one-time expense.
      </PlainCallout>

      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, marginBottom: 14 }}>
        <Stat label="Modeled eligible (upper bound)" value={String(analysis.eligibility.totalCount)} sub={`${analysis.eligibility.csea.count} CSEA · ${analysis.eligibility.police.count} police: actual is ${b.actualEligible.total}`} />
        <Stat label="Their annual base salary" value={usd(analysis.eligibility.totalAnnualBase)} sub="reshapeable payroll" accent />
        <Stat label="Max one-time cost" value={usd(analysis.oneTimeCostMax)} sub="if everyone eligible takes it" />
        <Stat label="Break-even (refill at lower step)" value={`~${analysis.breakEvenYears_refill80.csea}–${analysis.breakEvenYears_refill80.police} yrs`} />
      </section>

      <h2 style={{ margin: '26px 0 4px', color: 'var(--rbl-title)', fontSize: 18 }}>Go deeper: the full cost-and-savings analysis</h2>
      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, margin: '0 0 8px' }}>The detail behind the short answer: open only what you want.</p>

      <Detail title="Cost & yearly savings by how many take the buyout">
      <section style={{ ...card, marginBottom: 14 }}>
        <h3 style={{ marginTop: 0 }}>Cost and yearly savings by how many take the buyout</h3>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, marginTop: 0 }}>
          These are the scenarios modeled before the deadline, kept because they show how the arithmetic moves with uptake.
          For what actually happened, see <strong>Who actually went</strong> above: the Board confirmed{' '}
          {uptake.windowRetirements} retirements in the months after ratification. Yearly savings still depend on whether each vacated
          job is refilled at the same cost, refilled cheaper (a new hire starts at a lower step), or held open.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={th}>If this many take it</th>
                <th style={{ ...th, textAlign: 'right' }}>Retirees</th>
                <th style={{ ...th, textAlign: 'right' }}>One-time cost</th>
                <th style={{ ...th, textAlign: 'right' }}>Refill same cost</th>
                <th style={{ ...th, textAlign: 'right' }}>Refill cheaper (~20%)</th>
                <th style={{ ...th, textAlign: 'right' }}>Hold vacant</th>
              </tr>
            </thead>
            <tbody>
              {analysis.scenarios.map((s) => (
                <tr key={s.uptakePct} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <td style={td}><strong>{s.uptakePct}% of eligible</strong></td>
                  <td style={{ ...td, textAlign: 'right' }}>{s.retirees}</td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-warn)', fontWeight: 700 }}>{usd(s.oneTimeCost)}</td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-muted)' }}>$0/yr</td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-success)', fontWeight: 700 }}>{usd(s.annualSavings_refill80)}/yr</td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-success)', fontWeight: 700 }}>{usd(s.annualSavings_holdVacant)}/yr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 10, marginBottom: 0, lineHeight: 1.5 }}>
          &quot;Refill cheaper&quot; assumes a replacement hired at ~80% of the retiree&apos;s pay (a new employee near the
          bottom of the salary scale). Savings recur every year; the one-time cost is paid once.
        </p>
      </section>

      {analysis.realisticBackfill && (
        <section style={{ ...card, marginBottom: 18, borderColor: 'var(--rbl-success-border)' }}>
          <h3 style={{ marginTop: 0 }}>A more realistic backfill (using the actual salary steps)</h3>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.55, marginTop: 0 }}>
            The 20% figure above is a round number. Using the Town&apos;s actual salary schedule, where each job has a
            full ladder of steps from entry to top: the gap between a long-tenured retiree and a new hire is usually
            much larger. For the {analysis.realisticBackfill.matched} eligible positions where the schedule shows an
            entry step, refilling each at the bottom of the scale would cut their combined salary from
            {' '}<strong>{usd(analysis.realisticBackfill.currentBase)}</strong> to
            {' '}<strong>{usd(analysis.realisticBackfill.replacementAtEntryStep)}</strong>: an annual salary saving of
            {' '}<strong style={{ color: 'var(--rbl-success)' }}>{usd(analysis.realisticBackfill.annualSavings)}/yr</strong>
            {' '}(about {analysis.realisticBackfill.savedShare}% of their pay, not 20%).
          </p>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.55, margin: '0 0 12px' }}>
            The effect is largest for police: a top-step officer earns well over $110,000, while a new officer starts
            near <strong>{usd(analysis.realisticBackfill.policeOfficerEntryStep ?? 0)}</strong>, so replacing one with
            a rookie saves roughly <strong>$60,000 a year</strong>, every year. (This is a salary figure only;
            an academy-trained replacement also carries training costs, and the Town may choose to hold the post open
            instead.)
          </p>
          <div style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderRadius: 10, padding: '12px 14px' }}>
            <strong style={{ color: 'var(--rbl-warn)' }}>Important: a retirement isn&apos;t always &quot;replace with a rookie.&quot;</strong>
            <p style={{ color: 'var(--rbl-warn-strong)', fontSize: 13.5, lineHeight: 1.55, margin: '6px 0 0' }}>
              A vacancy can also be filled by <strong>promoting</strong> a current employee, who then gets a raise, so
              the savings shrink and the vacancy just shifts down to <em>their</em> old role. It can be filled by a
              <strong> transfer</strong> from another department (moving the gap elsewhere), or the position can be
              <strong> eliminated or restructured</strong> (which saves more). For ranked jobs like police, that&apos;s
              exactly what happens: a retiring sergeant triggers a promotion chain, and the rookie is hired at the
              bottom, so the real saving lands there, not in the sergeant&apos;s slot (<a href="#police-chain" style={{ color: 'var(--rbl-warn)', fontWeight: 800 }}>modeled below</a>).
              Treat the figures above as one illustrative path (direct replacement), not a guaranteed result.
            </p>
          </div>
        </section>
      )}
      </Detail>

      <Detail title="Police: where the saving really lands (the promotion chain)">
      {analysis.policeChain && (
        <section id="police-chain" style={{ ...card, marginBottom: 18 }}>
          <h3 style={{ marginTop: 0 }}>Police: where the saving really lands (the promotion chain)</h3>
          <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.6, marginTop: 0 }}>
            A ranked officer can&apos;t be replaced by a rookie of the same rank: the Town still needs a sergeant, a
            lieutenant, a captain. So a ranked retirement doesn&apos;t erase that salary; it sets off a
            {' '}<strong>chain of promotions</strong> that keeps every rank filled and ends with one rookie hired at the
            bottom. The recurring saving is therefore <strong>a top-step officer swapped for a rookie</strong>: the same
            for every ranked retirement, no matter how senior: <em>not</em> the retiree&apos;s own rank salary swapped
            for a rookie.
          </p>

          {/* Worked example: a retiring sergeant */}
          <div style={{ background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)', borderRadius: 12, padding: '14px 16px', margin: '4px 0 16px' }}>
            <div style={{ fontWeight: 900, color: 'var(--rbl-info-text)', fontSize: 14 }}>{analysis.policeChain.example.title}</div>
            <ol style={{ color: 'var(--rbl-title)', fontSize: 13.8, lineHeight: 1.55, margin: '8px 0 12px', paddingLeft: 20 }}>
              {analysis.policeChain.example.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'baseline' }}>
              <div>
                <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>A simple model would claim</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--rbl-text-muted)', textDecoration: 'line-through' }}>{usd(analysis.policeChain.example.naiveClaim)}/yr</div>
                <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12 }}>sergeant&apos;s pay − rookie</div>
              </div>
              <div style={{ fontSize: 22, color: 'var(--rbl-text-muted)' }}>→</div>
              <div>
                <div style={{ color: 'var(--rbl-success-strong)', fontSize: 13.5, fontWeight: 700 }}>Realistic recurring saving</div>
                <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--rbl-success)' }}>{usd(analysis.policeChain.example.netSaving)}/yr</div>
                <div style={{ color: 'var(--rbl-success-strong)', fontSize: 12 }}>top-step officer − rookie</div>
              </div>
            </div>
          </div>

          {/* Rank ladder */}
          <div style={{ fontWeight: 800, color: 'var(--rbl-text-strong)', fontSize: 13.5, margin: '2px 0 8px' }}>The rank ladder the vacancy travels down</div>
          <div style={{ display: 'grid', gap: 4, marginBottom: 16 }}>
            {analysis.policeChain.ladder.map((r) => (
              <div key={r.rank} style={{
                display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px', padding: '7px 12px', borderRadius: 8,
                background: r.isOfficer ? 'var(--rbl-success-bg)' : 'var(--rbl-surface-2)', border: `1px solid ${r.isOfficer ? 'var(--rbl-success-border)' : 'var(--rbl-border-subtle)'}`,
              }}>
                <span style={{ fontWeight: 800, color: 'var(--rbl-title)', flex: '1 1 5rem', fontSize: 13.5 }}>{r.rank}</span>
                <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5 }}>{r.count} {r.count === 1 ? 'position' : 'positions'}</span>
                <span style={{ fontWeight: 800, color: r.isOfficer ? 'var(--rbl-success)' : 'var(--rbl-text-strong)', fontSize: 13.5, minWidth: 92, textAlign: 'right' }}>{usd(r.top)}</span>
                {r.isOfficer && <span style={{ background: 'var(--rbl-fill-success)', color: 'var(--rbl-on-fill)', fontSize: 12, fontWeight: 900, padding: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap' }}>rookie hired here · {usd(analysis.policeChain!.officerEntryStep)}</span>}
              </div>
            ))}
          </div>

          {/* By-rank table for the eligible pool */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                  <th style={th}>Eligible police, by rank</th>
                  <th style={{ ...th, textAlign: 'right' }}>Count</th>
                  <th style={{ ...th, textAlign: 'right' }}>Simple estimate / retiree</th>
                  <th style={{ ...th, textAlign: 'right' }}>Realistic / retiree</th>
                </tr>
              </thead>
              <tbody>
                {analysis.policeChain.ranked.byRank.map((r) => (
                  <tr key={r.title} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                    <td style={{ ...td, fontWeight: 700, color: 'var(--rbl-title)' }}>{r.title.replace(/\s+Police-Towns and Village/, '')}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{r.count}</td>
                    <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-muted)', textDecoration: 'line-through' }}>{usd(r.naivePer)}</td>
                    <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-success)', fontWeight: 800 }}>{usd(r.chainPer)}</td>
                  </tr>
                ))}
                <tr style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <td style={{ ...td, fontWeight: 700, color: 'var(--rbl-title)' }}>Police Officer (rank-and-file)</td>
                  <td style={{ ...td, textAlign: 'right' }}>{analysis.policeChain.officers.count}</td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-muted)' }} colSpan={2}>replaced directly by a rookie → {usd(analysis.policeChain.officers.netSavings)}/yr total</td>
                </tr>
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--rbl-border-subtle)' }}>
                  <td style={{ ...td, fontWeight: 900, color: 'var(--rbl-title)' }}>All {analysis.policeChain.officers.count + analysis.policeChain.ranked.count} eligible police, if all retire &amp; all posts refilled</td>
                  <td style={td}></td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-muted)', textDecoration: 'line-through' }}>{usd(analysis.policeChain.ranked.naiveSavings + analysis.policeChain.officers.netSavings)}/yr</td>
                  <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-success)', fontWeight: 900, fontSize: 15 }}>{usd(analysis.policeChain.totalNetSavings)}/yr</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 12, marginBottom: 0, lineHeight: 1.55 }}>
            Ranks and step salaries come from the Town&apos;s <a href={`${base}/downloads/`} style={{ color: 'var(--rbl-accent)', fontWeight: 700 }}>authorized 2025 salary schedule</a>.
            The chain model treats each ranked retirement as a top-step officer (about {usd(analysis.policeChain.officerTopStep)}) replaced by a
            rookie ({usd(analysis.policeChain.officerEntryStep)}): trimming the ranked group&apos;s claimed saving by
            about {usd(analysis.policeChain.ranked.correction)}/yr versus assuming each rank&apos;s whole salary disappears.
            It is deliberately conservative: if newly promoted people start at lower steps of their higher ranks, the Town saves somewhat more.
          </p>
        </section>
      )}

      </Detail>

      <Detail title="Retiree healthcare: the recurring cost the salary numbers miss">
      {analysis.retireeHealthcare && (
        <section style={{ ...card, marginBottom: 18, borderColor: 'var(--rbl-warn-border)' }}>
          <h3 style={{ marginTop: 0 }}>What about retiree healthcare?</h3>
          <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.6, marginTop: 0 }}>
            The savings figures above count <strong>salary only</strong>: they do <strong>not</strong> subtract
            retiree healthcare, which is the biggest recurring cost of a retirement. Riverhead retirees keep
            Town-subsidized health coverage for life. As of the 2023 audit the Town already carried a
            {' '}<strong>{usd(analysis.retireeHealthcare.opebLiability2023)}</strong> retiree-health liability and paid
            {' '}<strong>{usd(analysis.retireeHealthcare.annualBenefitPayments2023)}</strong> that year for
            {' '}{analysis.retireeHealthcare.retireesReceivingBenefits} retirees, about
            {' '}<strong>{usd(analysis.retireeHealthcare.perRetireeAnnualEstimate)} per retiree per year</strong>.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12, margin: '4px 0 14px' }}>
            <Stat label="Retiree-health liability (2023)" value={usd(analysis.retireeHealthcare.opebLiability2023)} />
            <Stat label="Paid for retiree health (2023)" value={usd(analysis.retireeHealthcare.annualBenefitPayments2023)} />
            <Stat label="Retirees on Town health" value={String(analysis.retireeHealthcare.retireesReceivingBenefits)} />
            <Stat label="Per retiree / year" value={usd(analysis.retireeHealthcare.perRetireeAnnualEstimate)} accent />
          </div>
          <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.6, margin: 0 }}>
            Two things cut into the salary savings: <strong>(1)</strong> the buyout pulls each retiree&apos;s ~$17k/year
            health cost <em>forward</em>, and <strong>(2)</strong> if the job is refilled, the Town then pays health for
            <strong> both</strong> the retiree <strong>and</strong> the new active employee, so healthcare spending for
            that position can nearly double even as salary falls. So the true net saving is smaller than the salary
            numbers: for a police officer, roughly $60k/yr in salary savings minus ~$17k/yr of added retiree health is
            closer to <strong>~$43k/yr net</strong>; for a lower-paid CSEA role the health cost can offset most or all of
            the salary saving. (Tellingly, the <strong>2019</strong> incentive <em>was</em> retiree healthcare: 48
            months of paid premiums, which is exactly why it&apos;s such a large factor.)
          </p>
          <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 10, marginBottom: 0 }}>
            Source: {analysis.retireeHealthcare.source} A precise net figure needs the Town&apos;s per-employee
            health cost-share and each retiree&apos;s age (pre- vs. post-Medicare), which payroll does not show.
          </p>
        </section>
      )}

      <section style={{ ...card, marginBottom: 18 }}>
        <h3 style={{ marginTop: 0 }}>{retireeHealthComparison.title}</h3>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.6, marginTop: 0 }}>{retireeHealthComparison.intro}</p>

        <div style={{ overflowX: 'auto', margin: '4px 0 12px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5, minWidth: 480 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={th}>Town</th>
                <th style={{ ...th, textAlign: 'right' }}>Net OPEB liability</th>
                <th style={{ ...th, textAlign: 'right' }}>Per resident</th>
              </tr>
            </thead>
            <tbody>
              {retireeHealthComparison.towns
                .slice()
                .sort((a, b) => b.perResident - a.perResident)
                .map((t) => (
                  <tr
                    key={t.name}
                    style={{
                      borderBottom: '1px solid var(--rbl-border-subtle)',
                      background: t.isRiverhead ? 'var(--rbl-teal-bg)' : undefined,
                      fontWeight: t.isRiverhead ? 800 : 400,
                    }}
                  >
                    <td style={{ ...td, color: t.isRiverhead ? 'var(--rbl-teal)' : 'var(--rbl-title)' }}>{t.name}{t.isRiverhead ? ' ← this site' : ''}</td>
                    <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-body)' }}>{usd(t.netLiability)}</td>
                    <td style={{ ...td, textAlign: 'right', color: t.isRiverhead ? 'var(--rbl-teal)' : 'var(--rbl-text-strong)', fontWeight: 800 }}>{usd(t.perResident)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14, lineHeight: 1.6 }}>{retireeHealthComparison.ranking}</p>

        <div style={{ display: 'grid', gap: 8, margin: '10px 0' }}>
          {retireeHealthComparison.whyItVaries.map((point, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <span style={{ color: 'var(--rbl-teal)', fontWeight: 900, fontSize: 13 }}>•</span>
              <span style={{ color: 'var(--rbl-text-body)', fontSize: 13.8, lineHeight: 1.5 }}>{point}</span>
            </div>
          ))}
        </div>

        <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.8, lineHeight: 1.55, background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '10px 12px' }}>
          {retireeHealthComparison.empireContext}
        </p>

        <div style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderRadius: 10, padding: '10px 12px', marginTop: 10 }}>
          <strong style={{ color: 'var(--rbl-warn)', fontSize: 13 }}>A note on the numbers:</strong>{' '}
          <span style={{ color: 'var(--rbl-warn-strong)', fontSize: 13, lineHeight: 1.5 }}>{retireeHealthComparison.methodologyNote}</span>
        </div>

        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12, marginTop: 10, marginBottom: 0 }}>Sources: {retireeHealthComparison.sources.join(' · ')}</p>
      </section>
      </Detail>

      <Detail title="How this estimate was built & its limits">
      <section style={{ ...card, marginBottom: 18 }}>
        <h3 style={{ marginTop: 0 }}>How this estimate was built &amp; its limits</h3>
        <ul style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.55, paddingLeft: 18, margin: 0 }}>
          {analysis.assumptions.map((a, i) => <li key={i}>{a}</li>)}
          <li style={{ color: 'var(--rbl-warn)', fontWeight: 600 }}>
            What the record shows since: the Board confirmed {uptake.windowRetirements}{' '}
            retirements in the window: {uptake.sworn} sworn, {uptake.civilian} civilian, read off the resolution record rather than
            modeled.{' '}
            {windowSettled
              ? `The Board has since met past the October 20, 2026 cutoff this page uses for late acceptances, so no further resolution can join that count.`
              : `That count is not final: the incentive allows an effective retirement date as late as October 1, 2026, and because the Board can accept a retirement after it takes effect, acceptances are counted through the October 20, 2026 meeting. A resolution adopted before then still adds to it.`}{' '}
            The uptake scenarios are kept as
            published because they show the shape of the arithmetic across the full range.
          </li>
        </ul>
      </section>
      </Detail>

      {/* Who appears eligible */}
      <Detail title="Which employees appear eligible (estimate, not a decision)">
      <PlainCallout title="Read this first">
        These are current employees whose <strong>hire date and union</strong> match the program&apos;s service
        requirements: an <strong>estimate, not a decision</strong>. Actual eligibility also depends on age and pension
        tier, which payroll doesn&apos;t show, and taking the buyout is entirely voluntary. Listing someone here does
        not mean they are retiring. Names and hire dates are already public payroll records.
      </PlainCallout>
      <BuyoutEligible employees={analysis.eligibleEmployees as EligibleEmployee[]} />
      </Detail>

      {/* 2019 vs 2026 */}
      <Detail title="How this compares to the 2019 buyout">
      <PlainCallout title="No one can be counted twice">
        {analysis.reconciliation}
      </PlainCallout>
      <section style={{ ...card, marginBottom: 18 }}>
        <p style={{ color: 'var(--rbl-text-body)', marginTop: 0, fontSize: 14.5, lineHeight: 1.55 }}>{analysis.compare2019.note}</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={th}><span className="rbl-sr-only">Term</span></th>
                <th style={th}>2019 program</th>
                <th style={th}>2026 program</th>
              </tr>
            </thead>
            <tbody>
              {analysis.compare2019.rows.map((r) => (
                <tr key={r.item} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', verticalAlign: 'top' }}>
                  <td style={{ ...td, fontWeight: 800, color: 'var(--rbl-title)', whiteSpace: 'nowrap' }}>{r.item}</td>
                  <td style={{ ...td, color: 'var(--rbl-text-body)', lineHeight: 1.5 }}>{r.y2019}</td>
                  <td style={{ ...td, color: 'var(--rbl-text-strong)', lineHeight: 1.5 }}>{r.y2026}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 12, marginBottom: 0, lineHeight: 1.5 }}>
          Sources: {analysis.compare2019.sources.join(' · ')}
        </p>
      </section>
      </Detail>

      <Detail title="Important caveats">
      <section style={{ ...card, marginBottom: 18 }}>
        <h3 style={{ marginTop: 0 }}>Important caveats</h3>
        <ul style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.55, paddingLeft: 18, margin: 0 }}>
          {b.caveats.map((c, i) => <li key={i}>{c}</li>)}
        </ul>
      </section>
      </Detail>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5 }}>
        Source: {b.source.title}. Transcribed from the official agenda packet. Cost estimate built from the Town&apos;s
        2025 Gross Earnings report (active employees, hire dates). Verify against the executed agreements and
        the adopted resolutions before relying on these terms.
      </p>
    </PageShell>
  )
}

const th = { padding: '8px 10px' } as const
const td = { padding: '7px 10px' } as const

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details style={{ ...card, padding: 0, marginBottom: 12, overflow: 'hidden' }}>
      <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '15px 18px', fontWeight: 800, color: 'var(--rbl-title)', fontSize: 15.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span>{title}</span>
        <span aria-hidden style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>Open ▾</span>
      </summary>
      <div style={{ padding: '0 18px 18px' }}>{children}</div>
    </details>
  )
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div style={{ background: accent ? 'var(--rbl-info-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ fontSize: 20, color: 'var(--rbl-title)' }}>{value}</strong>
      {sub && <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

// What the Town itself says happened, from the Supervisor's letter in the 2027
// Tentative. Set beside this page's own count from the Board's resolutions, which
// it can confirm or contradict; the letter names no one.
function OutcomeSection() {
  const t = outcome.took
  const gross = outcome.salariesAndPayrollTaxes + outcome.retirementContributions
  const recordTotal = uptake.ifPendingConfirmed
  const recordSworn = uptake.ifPendingConfirmedSworn
  const matches = recordTotal === t.total && recordSworn === t.pba + t.soa && recordTotal - recordSworn === t.csea
  const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
  const say = (n: number) => words[n] ?? String(n)
  const vsEstimate = outcome.savings2027 > b.estimatedSavings.high ? 'just above' : outcome.savings2027 < b.estimatedSavings.low ? 'below' : 'inside'
  return (
    <section data-incentive-outcome style={{ ...card, marginBottom: 18, borderColor: 'var(--rbl-success-border)' }}>
      <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>What the Town says: {say(t.total)} took it</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, marginBottom: 10 }}>
        <Stat label="Took the incentive" value={String(t.total)} sub={`${t.csea} CSEA · ${t.pba} PBA · ${t.soa} SOA`} accent />
        <Stat label="2027 General Fund saving" value={usd(outcome.savings2027)} sub="after higher retiree health insurance" />
        <Stat label="Before retiree health" value={usd(gross)} sub={`${usd(outcome.salariesAndPayrollTaxes)} salaries and payroll taxes · ${usd(outcome.retirementContributions)} State retirement`} />
      </div>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: '0 0 8px' }}>
        Supervisor Halpin’s letter in the 2027 Tentative Budget, dated September 24, 2026, gives the Town’s own count:{' '}
        {say(t.csea)} CSEA members and {say(t.pba)} PBA members took the incentive{t.soa === 0 ? ', and no SOA members' : ''}. It budgets{' '}
        <strong>{usd(outcome.savings2027)}</strong> of General Fund savings for 2027: {usd(outcome.salariesAndPayrollTaxes)} less in
        salaries and payroll taxes and {usd(outcome.retirementContributions)} less in State retirement contributions, partly offset by
        higher retiree health insurance: {usd(outcome.retireeHealthOffset)}, the difference in the letter&apos;s figures and the amount
        the Financial Administrator gave at the September 24 meeting, where she also said replacements for the retirees are
        budgeted for 2027 (Riverhead News-Review). Unlike the salary-only
        figures further down this page, that nets out retiree health. It is {vsEstimate} the {usd(b.estimatedSavings.low)}–{usd(b.estimatedSavings.high)}{' '}
        the Financial Administrator estimated in July.
      </p>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
        {matches
          ? `It matches this site’s count from the Board’s resolutions: ${recordTotal} retirements filed since ratification, ${recordSworn} of them sworn police and ${recordTotal - recordSworn} civilian${uptake.awaitingVoteRecord > 0 ? `, though ${uptake.awaitingVoteRecord} still have no published vote record` : ''}.`
          : `This site’s count from the Board’s resolutions is ${recordTotal} retirements filed since ratification, ${recordSworn} of them sworn police, so the two don’t line up exactly: a retirement in the window need not be an incentive one.`}{' '}
        The letter doesn’t say who took it, or give the one-time cost of the incentive payments, which fall in 2026.
      </p>
      <p data-incentive-payouts style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: '8px 0 0' }}>
        <strong>The one-time cost{watched(WATCH.payouts).status === 'pending' ? ', proposed' : ''}.</strong> Item {INCENTIVE_PAYOUTS.item} on the{' '}
        <a href={MEETING.agendaUrl} style={{ color: 'var(--rbl-accent)' }}>{MEETING.date} agenda</a> asked the Board to move{' '}
        <strong>{usd(INCENTIVE_PAYOUTS.fromFundBalance)}</strong> of General Fund balance to pay the severance payouts, saying “
        {INCENTIVE_PAYOUTS.took}”: {INCENTIVE_PAYOUTS.lines.map((l) => `${usd(l.amount)} to ${l.name}`).join(', ')}. That is
        the cost of the payouts alone, against the {usd(outcome.savings2027)} the Town budgets to save in 2027 (agenda packet page{' '}
        {INCENTIVE_PAYOUTS.packetPage}). Status: <span data-watch-status>{statusPhrase(watched(WATCH.payouts))}</span>.
      </p>
      <p data-payouts-form style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: '8px 0 0' }}>
        <strong>One box on its cost form is wrong.</strong> The item’s Fiscal Impact Statement (packet page {PAYOUTS_FORM.packetPage}) rightly
        answers “yes” and lists the same accounts and amounts. But it is initialled under box E(a), which is for a cost that can be “absorbed
        by Town/Department existing resources set forth in approved Town Annual Budget” and tells the preparer to skip the cost sections. The
        form then fills them in: “{PAYOUTS_FORM.years}”, paid from “{PAYOUTS_FORM.source}”. Money from fund balance is not in the approved
        budget, so box E(b), with the cost explained, is the one that fits.
      </p>
      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, margin: '8px 0 0' }}>
        Source: <a href={outcome.source.url} style={{ color: 'var(--rbl-accent)' }}>{outcome.source.title}</a>. The letter is a scanned image, read by hand.
        The Financial Administrator&apos;s figures at the meeting:{' '}
        <a href={LETTER_2027.meetingReport.url} style={{ color: 'var(--rbl-accent)' }}>{LETTER_2027.meetingReport.title}</a>.
      </p>
    </section>
  )
}
