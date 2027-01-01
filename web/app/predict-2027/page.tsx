import PageShell from '../../components/PageShell'
import Budget2027Table from '../../components/Budget2027Table'
import ProvenanceLine from '../../components/ProvenanceLine'
import TentativeReleased from '../../components/TentativeReleased'
import { preliminaryIsLatest } from '../../components/PreliminaryUpdate'
import { adopted2027, released2027, levySentence, statedLimitPct } from '../../lib/tentative-2027'
import p from '../../public/data/budget-2027-prediction-september.json'
import {
  boardOptions, leversAvailable, overlapCaveat, calendar, scorecard, release,
  levy2026, capAllowed, onePercent,
} from '../../lib/budget-2027-options'
import {
  drawCounts, yearlyBudgetCounts, generalFundCommitments2026, committedTotal, openingSurplusAbovePolicy,
  remainingHeadroomCeiling, reductionPct, effectOnOptions, limits as commitmentLimits, corpus,
  headroomLedger, supersessions, documentedChangedTotalBy, committedDocumented, committedAtCeiling,
  otherTierGeneralFundDraws,
} from '../../lib/fiscal-commitments-2027'
import {
  whatTheFormOmits, appointmentTiming, retirementAnnualisation, linesWithRepeatedActions, hireAnnualisation,
  departureAnnualisation, netStaffChange2027, headcount,
  bothDirections, limits as annualisationLimits,
} from '../../lib/annualization-2027'
import {
  units as laborUnits, openUnits, policeSettled, headline as laborHeadline,
  whyItMatters as laborWhyItMatters, limits as laborLimits,
  triborough, placeholderVsFloor,
} from '../../lib/labor-contracts-2027'
import {
  UPDATED, ADOPTION_DEADLINE, updatedPrediction as updated, record, unchangedCount, largestChange, amendmentsLevyChange,
  basis, scenarios, modelMiss, type PredictionRow,
} from '../../lib/predict-2027-update'
import { countWord, RECORD } from '../../lib/budget-adoption'
import { stageDoc } from '../../lib/budget-stages'

const adoptedBook = stageDoc(2027, 'adopted')
const adoptedVote = RECORD.find((r) => r.year === 2027)?.adoption ?? null

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const
const th = { padding: '8px 10px' } as const
const td = { padding: '8px 10px' } as const
const chip = { fontWeight: 850, fontSize: 12, padding: '4px 10px', borderRadius: 999 } as const

// Three kinds of certainty, so three badges. A two-way test here rendered every
// account-derived row as "Ceiling" — the opposite of what it is, and flatly
// contradicted by the copy under this table calling those figures the Town's
// own booked amounts. The ledger below already distinguished all three.
const certaintyTone: Record<string, { label: string; bg: string; color: string }> = {
  documented: { label: 'Documented', bg: 'var(--rbl-success-bg)', color: 'var(--rbl-success-strong)' },
  authorized: { label: 'Authorized', bg: 'var(--rbl-warn-bg)', color: 'var(--rbl-warn-strong)' },
  ceiling: { label: 'Ceiling', bg: 'var(--rbl-surface-2)', color: 'var(--rbl-text-muted)' },
}

const OSC_2027 = 'https://www.osc.ny.gov/press/releases/2026/07/dinapoli-tax-cap-remains-2-percent-2027'
const OSC_OVERRIDES = 'https://www.osc.ny.gov/press/releases/2026/08/dinapoli-growing-number-local-governments-reporting-plans-override-property-tax-cap'
const OSC_CAP = 'https://www.osc.ny.gov/local-government/property-tax-cap'
const RIVERHEAD_2026 = 'https://riverheadlocal.com/2025/11/20/riverhead-town-board-approves-2026-budget-nov-18-meeting-wrap-up/'

export const metadata = {
  title: '2027 Budget Projection: tax-cap scenarios, Board choices, and scorecard',
  description:
    'A resident-facing 2027 Riverhead budget projection that separates the 2% allowable levy growth factor from the final tax-cap formula, shows override context, Board choices, and the line-by-line model.',
}

const t = p.totals
const le = p.levyEstimate
const generalFund2027 = p.byFund.find((f) => f.fundCode === 'A01')?.v2027 ?? 0
const knownPensionExclusion = p.capGap.pensionExclusion?.totalEstimate ?? 0
const exclusionProxyLevy = p.capGap.allowedLevy + knownPensionExclusion
const exclusionProxyGap = Math.max(0, p.capGap.predictedLevy - exclusionProxyLevy)
const predictedPct = le.levyIncreasePct
const signedPct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}%`
const signedUsd = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${usd(Math.abs(n))}`
const cell = (r: PredictionRow, n: number) => (r.kind === 'pct' ? signedPct(n) : usd(n))
/** The adopted draws with no dollar figure, as the end of "N of them state a dollar figure". */
const unpricedDraws = (() => {
  const { unpriced, unpricedGeneralFund } = drawCounts
  if (unpriced === 0) return ''
  if (unpriced === 1) return `, and the other is ${unpricedGeneralFund === 0 ? 'not ' : ''}on the General Fund`
  const others = `the other ${unpriced === 2 ? 'two' : unpriced}`
  if (unpricedGeneralFund === 0) return `, and ${unpriced === 2 ? 'neither' : 'none'} of ${others} is on the General Fund`
  return `, and ${unpricedGeneralFund} of ${others} ${unpricedGeneralFund === 1 ? 'is' : 'are'} on the General Fund`
})()

export default function Predict2027Page() {
  return (
    <PageShell
      title={adoptedBook ? '2027 budget: what this site predicted, and what the Board adopted' : '2027 budget outlook: what the model says, and what the tax cap really means'}
      subtitle={adoptedBook
        ? 'This page sets two predictions this site made before the vote against the budget the Town Board adopted on November 17, 2026. One is a line-by-line model from September, built from recent cost trends and contract raises, and the other is an October update built from the Tentative and its six amendments. They were projections, not the Town’s budget and not a record of what happened.'
        : 'Here is what this site now expects the Town Board to adopt for 2027, beside the line-by-line model it made before the Tentative, the legal tax-cap calculation and the Board’s choices. This is an independent prediction, not the Town’s budget.'}
    >
      <div style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderColor: 'var(--rbl-warn-border)', borderRadius: 12, padding: '14px 16px', marginBottom: 16, color: 'var(--rbl-warn-strong)', fontSize: 14.5, lineHeight: 1.55 }}>
        <strong>Read the levy number as a baseline, not a filed tax-cap calculation.</strong>{' '}
        {p.disclaimer} The 2027 allowable levy growth factor for calendar-year local governments is officially 2%, but Riverhead’s final legal levy limit also depends on the full State Comptroller formula.
      </div>

      <TentativeReleased adoptedNote={<>The September model on this page is kept as it was made, before the Tentative, so it can be set against what the Board adopted; the{' '}<a href="#scorecard" style={{ color: 'var(--rbl-link)', fontWeight: 800 }}>scorecard</a> lines them up.</>}>
        The September model on this page is left as it was before the Tentative came out, so the two can be compared; the{' '}
        <a href="#scorecard" style={{ color: 'var(--rbl-link)', fontWeight: 800 }}>scorecard</a> lines them up. The{' '}
        <a href="#updated-prediction" style={{ color: 'var(--rbl-link)', fontWeight: 800 }}>updated prediction</a> starts from the Tentative.
      </TentativeReleased>

      <nav aria-label="On this page" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {[
          ...(updated ? [['Updated prediction', '#updated-prediction']] : []),
          ['Tax-cap reality', '#cap-reality'],
          ['State context', '#state-context'],
          ['Board choices', '#board-choices'],
          ['Budget clock', '#budget-clock'],
          ['Scorecard', '#scorecard'],
          ['Model detail', '#model-detail'],
        ].map(([label, href]) => (
          <a key={href} href={href} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 999, padding: '6px 13px', color: 'var(--rbl-link)', fontWeight: 750, fontSize: 13, textDecoration: 'none' }}>{label} ↓</a>
        ))}
      </nav>

      {updated && (() => {
        const townWide = updated.row('town-wide-levy')
        const allFunds = updated.row('all-funds-levy')
        const savings = updated.row('general-fund-savings')
        const [likely, ...others] = scenarios.outcomes
        return (
          <section id="updated-prediction" data-updated-prediction style={{ ...card, marginBottom: 16, scrollMarginTop: 16, borderColor: 'var(--rbl-info-border)' }}>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, color: 'var(--rbl-title)', fontSize: 20 }}>Updated prediction: the Board adopts the Tentative with all six amendments</h2>
              <span style={{ ...chip, background: 'var(--rbl-info-bg)', color: 'var(--rbl-info-text)', border: '1px solid var(--rbl-border-subtle)' }}>Made {UPDATED.date}</span>
            </div>
            <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '10px 0 12px' }}>
              In September this site’s model, built on the 2026 budget, put the levy across all funds at {usd(updated.model.levy)}, up {updated.model.levyPct}%,
              above a 2% increase. The Tentative came in at {usd(allFunds.tentative)}, up {updated.allFundsPct.tentative.toFixed(2)}%, which the Supervisor’s letter
              puts within the tax cap. Knowing the Tentative and the six amendments to it, this site {adoptedBook ? 'predicted on October 17, 2026,' : 'now predicts'} that by {ADOPTION_DEADLINE}, the Board {adoptedBook ? 'would adopt' : 'adopts'} a
              town-wide levy of {usd(townWide.predicted)}, up {updated.row('town-wide-change').predicted.toFixed(2)}% from 2026: {usd(allFunds.predicted)} across
              all funds, up {updated.allFundsPct.predicted.toFixed(2)}%.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(180px,100%),1fr))', gap: 12, marginBottom: 14 }}>
              <Stat label="Predicted town-wide levy" value={usd(townWide.predicted)} sub={`${signedPct(updated.row('town-wide-change').predicted)} over 2026; the Tentative ${signedPct(updated.row('town-wide-change').tentative)}`} accent />
              <Stat label="General Fund savings used" value={usd(savings.predicted)} sub={`${usd(savings.tentative)} in the Tentative, ${usd(savings.y2026 ?? 0)} in 2026, plus ${usd(updated.equipmentFromSavings)} of equipment bought from savings during 2027`} />
              <Stat label="Town-wide tax, $800,000 example home" value={likely.homeTax !== null ? `about ${usd(likely.homeTax)}` : '—'} sub={likely.homeChange !== null ? `${signedUsd(likely.homeChange)} over 2026’s ${usd(scenarios.home2026 ?? 0)}` : undefined} />
              <Stat label="Tax-cap override" value="None expected" sub={updated.statedLimitPct !== null ? `The Supervisor’s letter puts the Tentative within its ${updated.statedLimitPct}% limit, and the amendments only lower the levy.` : 'The amendments only lower the levy.'} />
            </div>
            <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5, margin: '0 0 6px' }}>
              {adoptedBook
                ? 'The prediction beside the Tentative and the adopted budget. The prediction stays as it was made.'
                : 'The prediction beside the Tentative. The adopted column fills in when the Town publishes the adopted budget, and the prediction stays as it is.'}
            </p>
            {adoptedBook?.townWide && (
              <p data-prediction-outcome style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 10px' }}>
                <strong>The outcome.</strong> The Board adopted the 2027 budget on November 17, 2026{adoptedVote?.resolution ? <> (Resolution {adoptedVote.resolution.replace('#', '')}, {adoptedVote.vote})</> : null},
                with all six amendments and no other change. The adopted town-wide levy is {usd(adoptedBook.townWide.levy)}
                {Math.round(adoptedBook.townWide.levy) === Math.round(townWide.predicted) ? ', exactly as predicted' : `, against a prediction of ${usd(townWide.predicted)}`}.
              </p>
            )}
            <div style={{ overflowX: 'auto' }}>
              <table data-updated-table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.3 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                    <th style={th}>Measure</th><th style={th}>Basis</th><th style={{ ...th, textAlign: 'right' }}>2026 adopted</th>
                    <th style={{ ...th, textAlign: 'right' }}>2027 Tentative</th><th style={{ ...th, textAlign: 'right' }}>Prediction</th><th style={{ ...th, textAlign: 'right' }}>Adopted</th>
                  </tr>
                </thead>
                <tbody>
                  {updated.rows.map((r) => (
                    <tr key={r.id} data-row={r.id} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                      <td style={{ ...td, fontWeight: 750, color: 'var(--rbl-title)' }}><span>{r.metric}</span></td>
                      <td data-label="Basis" style={{ ...td, color: 'var(--rbl-text-muted)' }}><span>{r.basis}</span></td>
                      <td data-label="2026 adopted" className={r.y2026 === null ? 'rbl-narrow-hide' : undefined} style={{ ...td, textAlign: 'right' }}>
                        <span>{r.y2026 === null ? '—' : usd(r.y2026)}</span>
                      </td>
                      <td data-label="2027 Tentative" style={{ ...td, textAlign: 'right' }}><span>{cell(r, r.tentative)}</span></td>
                      <td data-label="Prediction" style={{ ...td, textAlign: 'right', fontWeight: 800, color: 'var(--rbl-title)' }}><span>{cell(r, r.predicted)}</span></td>
                      <td data-adopted data-label="Adopted" style={{ ...td, textAlign: 'right', ...(r.adopted === null ? { color: 'var(--rbl-text-faint)' } : { fontWeight: 700 }) }}>
                        <span>{r.adopted === null ? 'Not yet adopted' : cell(r, r.adopted)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 style={{ margin: '18px 0 6px', color: 'var(--rbl-title)', fontSize: 16 }}>{adoptedBook ? 'Why this site expected it' : 'Why this site expects it'}</h3>
            <ul data-updated-basis style={{ margin: 0, paddingLeft: 20, color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6 }}>
              <li>
                The six are printed as resolutions, items {basis.items[0]} to {basis.items[basis.items.length - 1]} on the draft agenda for the Board’s{' '}
                {basis.meeting.date} meeting, each with a fiscal impact statement dated {basis.statementsDated}.{' '}
                <a href={`${base}/budget-amendments-2027/`} style={{ color: 'var(--rbl-link)', fontWeight: 750 }}>What each one changes →</a>
              </li>
              <li data-amendments-adopted>
                The Board adopted all six on {basis.meeting.date}, with no votes against, so they {adoptedBook ? 'became' : 'are now'} part of the Preliminary Budget.
                {adoptedBook ? ' The budget the Board adopted on November 17 keeps all six.' : ' What remains to be seen is whether the budget the Board adopts in November keeps them.'}
              </li>
              <li>
                {basis.article.outlet} reported on {basis.article.published}, that Council Member Ken Rothwell developed them with the Town’s financial administrator
                and the other council members. “{basis.support}” With his own vote, that is four of the Board’s five, and a resolution needs three.
              </li>
              <li>Supervisor Jerry Halpin, whose Tentative it is, had not commented when {basis.article.outlet} reported: “{basis.noResponse}”</li>
              {amendmentsLevyChange !== null && (
                <li>
                  The Board seldom changes a Tentative. Of the {countWord(record.length)} on record, it adopted {countWord(unchangedCount)} unchanged; the largest change, in{' '}
                  {largestChange.year}, {largestChange.levyDelta > 0 ? 'raised' : 'cut'} the levy {usd(Math.abs(largestChange.levyDelta))}. The six would cut it{' '}
                  {usd(Math.abs(amendmentsLevyChange))}, more than any year on record, so this prediction rests on the votes announced, not on habit.
                </li>
              )}
            </ul>

            <h3 style={{ margin: '18px 0 6px', color: 'var(--rbl-title)', fontSize: 16 }}>{adoptedBook ? 'What could have changed it' : 'What would change it'}</h3>
            <div style={{ overflowX: 'auto' }}>
              <table data-scenarios className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.3 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                    <th style={th}>Outcome</th><th style={{ ...th, textAlign: 'right' }}>Town-wide levy</th><th style={{ ...th, textAlign: 'right' }}>Change from 2026</th>
                    <th style={{ ...th, textAlign: 'right' }}>$800,000 home</th><th style={th}>Call</th>
                  </tr>
                </thead>
                <tbody>
                  {[likely, ...others].map((o) => (
                    <tr key={o.id} data-outcome={o.id} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                      <td style={{ ...td, fontWeight: 750, color: 'var(--rbl-title)' }}><span>{o.name}</span></td>
                      <td data-label="Town-wide levy" style={{ ...td, textAlign: 'right' }}><span>{usd(o.levy)}</span></td>
                      <td data-label="Change from 2026" style={{ ...td, textAlign: 'right' }}><span>{signedPct(o.pct)}</span></td>
                      <td data-label="$800,000 home" style={{ ...td, textAlign: 'right' }}><span>{o.homeTax === null ? '—' : `${o.printed ? '' : 'about '}${usd(o.homeTax)}`}</span></td>
                      <td data-label="Call" style={{ ...td, color: o.id === likely.id ? 'var(--rbl-title)' : 'var(--rbl-text-muted)', fontWeight: o.id === likely.id ? 800 : 600 }}><span>{o.call}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul style={{ margin: '10px 0 0', paddingLeft: 20, color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6 }}>
              <li>{adoptedBook ? 'A vote the other way, or an amendment withdrawn, would have moved' : 'A vote that goes the other way, or an amendment withdrawn, moves'} the levy back toward the Tentative’s {updated.row('town-wide-change').tentative.toFixed(2)}%.</li>
              <li>
                More changes before adoption. This site’s{' '}
                <a href={`${base}/zero-percent-2027/`} style={{ color: 'var(--rbl-link)', fontWeight: 750 }}>zero-percent page</a> shows a 1% increase {adoptedBook ? 'was' : 'is'} within
                reach by budgeting interest at the pace it is coming in, but no one {adoptedBook ? 'proposed' : 'has proposed'} it.
              </li>
              <li>{adoptedBook ? 'The November 3 election did not change who voted: the Board that adopted the budget on November 17 was the one already sitting.' : <>The November 3 election does not change who votes: the Board that adopts the budget by {ADOPTION_DEADLINE} is the one sitting now.</>}</li>
            </ul>
            <div style={{ marginTop: 12 }}>
              <ProvenanceLine
                claimId="2027-updated-prediction"
                status="projected"
                source="2027 Tentative Budget, changed by the six amendments on the October 20 draft agenda"
                asOf={UPDATED.date}
                calculation={`Each amendment’s FROM and TO lines applied to the Tentative’s Summary; scored against the adopted budget${adoptedBook ? '' : ' once it is published'}`}
                evidenceHref="/budget-amendments-2027/"
              />
            </div>
          </section>
        )
      })()}

      <h2 style={{ margin: '4px 0 8px', color: 'var(--rbl-title)', fontSize: 19 }}>The September model, made before the Tentative</h2>
      {adoptedBook && (
        <p data-model-framing style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 10px', maxWidth: '80ch' }}>
          This is a prediction, kept as it was made. It grew each line of the 2026 budget by a rate for its kind of cost, drawn from the 2024–2026
          trend and the Town’s stated cost drivers (contract raises, health insurance, pensions). It is not the Town’s budget and not what happened: the
          Board adopted a levy across all funds of {usd(adoptedBook.totals.levy)}, against the model’s {usd(le.levy2027)}.
        </p>
      )}
      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(180px,100%),1fr))', gap: 12, marginBottom: 4 }}>
        <Stat label="2026 adopted · all operating funds" value={usd(t.appropriations2026)} sub="All 19 operating funds" />
        <Stat label="2027 model · all operating funds" value={usd(t.appropriations2027)} sub={`General Fund: ${usd(generalFund2027)}`} accent />
        <Stat label="Modeled spending growth" value={`+${t.pct}%`} sub={`+${usd(t.delta)} across ${t.lineItems.toLocaleString()} lines`} />
        <Stat label="Modeled levy growth" value={`+${predictedPct}%`} sub={`${usd(le.levy2026)} → ${usd(le.levy2027)}`} amber />
      </section>
      <div style={{ ...card, padding: '0 14px 12px', marginBottom: 16, borderTop: 0, boxShadow: 'none' }}>
        <ProvenanceLine
          claimId="2027-model-headline"
          status="projected"
          source="2027 line-item projection built from the adopted 2026 budget"
          asOf="2026 adopted-budget baseline"
          calculation={`${t.lineItems.toLocaleString()} indexed line items projected by category assumptions`}
          evidenceHref="/sources/"
        />
      </div>

      <section id="cap-reality" style={{ ...card, marginBottom: 16, scrollMarginTop: 16, borderColor: 'var(--rbl-danger-border)' }}>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: '4px 0 0', color: 'var(--rbl-title)', fontSize: 20 }}>The model is above the 2% planning proxy, but the final legal limit is not simply “last year × 1.02.”</h2>
          </div>
          <span style={{ ...chip, background: 'var(--rbl-danger-bg)', color: 'var(--rbl-danger-strong)', border: '1px solid var(--rbl-danger-border)', fontSize: 13 }}>
            Model gap vs. 2% proxy: {usd(p.capGap.gap)}
          </span>
        </div>

        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.6, margin: '12px 0' }}>
          The State Comptroller set the <strong>2027 allowable levy growth factor at 2%</strong> for calendar-year local governments because the inflation factor was 3.13%. That 2% factor is one input to the tax-cap formula. Riverhead’s filed limit can also reflect tax-base growth, available carryover, PILOT adjustments and statutory exclusions. So this page uses the flat 2% number as a transparent planning benchmark, not as a claim that the final OSC filing has already been calculated.
        </p>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 660, borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={th}>Scenario</th>
                <th style={{ ...th, textAlign: 'right' }}>Levy</th>
                <th style={{ ...th, textAlign: 'right' }}>Change</th>
                <th style={{ ...th, textAlign: 'right' }}>Gap vs. model</th>
                <th style={th}>What it means</th>
              </tr>
            </thead>
            <tbody>
              <CapRow label="Hold 2026 levy flat" levy={levy2026} pct={0} gap={le.levy2027 - levy2026} note="A true zero-levy-growth year. Requires the largest offsetting package." />
              <CapRow label="2% allowable-growth planning proxy" levy={p.capGap.allowedLevy} pct={2} gap={p.capGap.gap} note="Useful benchmark. Not the final Riverhead-specific OSC limit." />
              <CapRow label="2% proxy + known PFRS exclusion estimate" levy={exclusionProxyLevy} pct={Number((((exclusionProxyLevy / levy2026) - 1) * 100).toFixed(2))} gap={exclusionProxyGap} note={`Adds this model’s ${usd(knownPensionExclusion)} estimate for the known PFRS exclusion only; tax-base growth and other formula items remain unfilled.`} />
              {statedLimitPct !== null && (
                <CapRow
                  label={`${statedLimitPct}%, the limit the Supervisor’s letter gives`}
                  levy={Math.round(levy2026 * (1 + statedLimitPct / 100))}
                  pct={statedLimitPct}
                  gap={le.levy2027 - Math.round(levy2026 * (1 + statedLimitPct / 100))}
                  note={`From the 2027 Tentative’s opening letter, applied here to the 2026 levy across all funds. The letter gives no dollar figure, and the Tentative itself proposes ${released2027 ? usd(released2027.levy) : 'less'}.`}
                />
              )}
              <CapRow label="Current model baseline" levy={le.levy2027} pct={predictedPct} gap={0} note="What the levy could look like if modeled spending and non-levy revenue assumptions hold without offsetting action." danger />
            </tbody>
          </table>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(245px,100%),1fr))', gap: 10, marginTop: 14 }}>
          <Callout title="Known today" text={`The statewide 2027 allowable levy growth factor is 2%. The model also identifies a PFRS exclusion estimate tied to retirement-rate growth above the statutory threshold.${statedLimitPct !== null ? ` The Supervisor’s letter in the 2027 Tentative puts Riverhead’s limit at ${statedLimitPct}%.` : ''}`} />
          <Callout title={adopted2027 ? 'Not in the budget' : 'Not known yet'} text={statedLimitPct !== null ? `How the Town reached ${statedLimitPct}%: the tax-base-growth factor, carryover, PILOT adjustments and exclusions behind it, and the limit in dollars. Those are in the Town’s filing with the State Comptroller.` : 'Riverhead’s final filed tax-cap limit, including its tax-base-growth factor, carryover, PILOT adjustments and final exclusion amounts.'} />
          {adopted2027?.townWide && adopted2027.townWide.levyPct !== null && statedLimitPct !== null ? (
            <Callout title="What happened" text={`The adopted town-wide levy is up ${adopted2027.townWide.levyPct.toFixed(2)}%, inside the ${statedLimitPct}% limit the Supervisor’s letter gives, and the meeting records show no override law for 2027. A Board that goes over its limit has to adopt the override local law first, with at least 60% of its voting power.`} />
          ) : (
            <Callout title="Decision point" text="If the adopted levy exceeds the final legal limit, the Board can still do so lawfully by enacting an override local law with at least 60% of its voting power before budget adoption." />
          )}
        </div>

        <ProvenanceLine
          claimId="2027-growth-factor"
          status="official"
          source="NYS OSC: 2027 allowable levy growth factor"
          sourceHref={OSC_2027}
          asOf="July 15, 2026"
          evidenceHref="/sources/#osc-guidance"
        />
      </section>

      <section id="state-context" style={{ ...card, marginBottom: 16, scrollMarginTop: 16 }}>
        <h2 style={{ margin: '4px 0 8px', color: 'var(--rbl-title)', fontSize: 20 }}>Overrides are becoming more common as local costs outpace the cap.</h2>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 12px' }}>
          The statewide trend highlighted in recent reporting is real: the State Comptroller says <strong>28.6% of towns</strong> reported plans to override for fiscal year 2026, up from <strong>16.6% in 2022</strong>. Villages were at 35.5% and cities at 45%. OSC ties the trend to rising costs and slower recurring-revenue growth.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(190px,100%),1fr))', gap: 10 }}>
          <Stat label="Towns planning override · 2022" value="16.6%" />
          <Stat label="Towns planning override · 2026" value="28.6%" amber />
          <Stat label="Riverhead adopted levy increase · 2026" value="7.74%" sub="Override local law and budget both adopted unanimously" amber />
        </div>
        <div style={{ background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)', borderRadius: 10, padding: '11px 14px', marginTop: 12 }}>
          <strong style={{ color: 'var(--rbl-info-text)' }}>Important distinction:</strong>{' '}
          <span style={{ color: 'var(--rbl-info-text)', fontSize: 13.8, lineHeight: 1.55 }}>
            A municipality reporting that it <em>plans</em> to override does not mean it ultimately adopts a levy above the cap. An override can be adopted as procedural protection while officials continue to reduce the budget. For Riverhead, the useful question is therefore not “are overrides unusual?” but “what level of levy is justified, what alternatives were tested, and was any override deliberate and transparent?”
          </span>
        </div>
        <ProvenanceLine
          claimId="override-trend"
          status="official"
          source="NYS OSC: planned tax-cap overrides"
          sourceHref={OSC_OVERRIDES}
          asOf="August 20, 2026"
          evidenceHref="/sources/#osc-guidance"
        />
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, lineHeight: 1.5, margin: '10px 0 0' }}>Riverhead 2026 budget context: <a href={RIVERHEAD_2026} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 750 }}>adopted-budget reporting ↗</a></p>
      </section>

      <section id="board-choices" style={{ marginBottom: 16, scrollMarginTop: 16 }}>
        <h2 style={{ margin: '26px 0 5px', color: 'var(--rbl-title)', fontSize: 21 }}>{adoptedBook ? 'The choices the Board had, as priced in September' : 'The Board’s practical choices'}</h2>
        <p data-board-choices-intro style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, margin: '0 0 12px', maxWidth: 820 }}>
          {adopted2027 && adopted2027.levyPct !== null ? (
            <>
              These options are kept as they were written before the Tentative, each measured against the September model. On November 17 the
              Board adopted a levy across all funds of {usd(adopted2027.levy)}, up {adopted2027.levyPct.toFixed(2)}%: {usd(Math.abs(capAllowed - adopted2027.levy))}{' '}
              {adopted2027.levy <= capAllowed ? 'under' : 'over'} the 2% option, with no override.
            </>
          ) : 'The model is a baseline, not destiny. The Board can hold the levy flat, target a conservative 2% benchmark, combine recurring savings with one-time resources, or adopt a higher levy with a lawful override. The comparison below keeps the arithmetic visible without pretending one option is automatically correct.'}
        </p>
        <div style={{ display: 'grid', gap: 10 }}>
          {boardOptions.map((o) => {
            const proxy = o.id === 'at-cap' || o.id === 'hybrid'
            return (
              <article key={o.id} style={{ ...card, padding: 16, borderColor: o.legalTone === 'override' ? 'var(--rbl-danger)' : proxy ? 'var(--rbl-warn)' : 'var(--rbl-accent-border)' }}>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <strong style={{ color: 'var(--rbl-title)', fontSize: 16 }}>{proxy && o.id === 'at-cap' ? 'A 2% planning-proxy increase' : o.name}</strong>
                  <span style={{ ...chip, background: o.legalTone === 'override' ? 'var(--rbl-danger-bg)' : 'var(--rbl-surface-2)', color: o.legalTone === 'override' ? 'var(--rbl-danger-strong)' : 'var(--rbl-title)', border: '1px solid var(--rbl-border-subtle)' }}>
                    {usd(o.levy)} · {o.changePct > 0 ? '+' : ''}{o.changePct}%
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(170px,100%),1fr))', gap: 8, marginTop: 10 }}>
                  <MiniStat label="Offset needed vs. model" value={o.mustFind > 0 ? usd(o.mustFind) : 'None'} />
                  <MiniStat label="Override required" value={o.legalTone === 'override' ? 'Yes · 3 of 5' : proxy ? 'Depends on final filed limit' : 'No'} />
                  <MiniStat label="Identified-lever read" value={o.reach === 'covered' ? 'Reachable' : o.reach === 'tight' ? 'Tight' : o.reach === 'short' ? 'Short' : 'Not applicable'} />
                </div>
                <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.8, lineHeight: 1.55, margin: '10px 0 0' }}>{o.whatItTakes}</p>
                {proxy && <p style={{ color: 'var(--rbl-warn-strong)', fontSize: 12.8, lineHeight: 1.5, margin: '7px 0 0' }}><strong>Cap note:</strong> this option uses the model’s 2% planning proxy. Compare it with Riverhead’s final filed tax-cap limit before treating it as the legal ceiling.</p>}
              </article>
            )
          })}
        </div>
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <h2 style={{ margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 18 }}>{adoptedBook ? 'What could have closed the modeled gap' : 'What can close the modeled gap?'}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(180px,100%),1fr))', gap: 10 }}>
          <Stat label="Full savings catalogue" value={usd(leversAvailable.package)} />
          <Stat label="Firm items only" value={usd(leversAvailable.firm)} />
          <Stat label="Retirement incentive" value={`${usd(leversAvailable.incentiveLow)}–${usd(leversAvailable.incentiveHigh)}`} />
          <Stat label="Every 1% of 2026 levy" value={usd(onePercent)} />
          <Stat label="Above the 15% policy floor, net of 2026 draws" value={usd(remainingHeadroomCeiling)} sub={`${usd(openingSurplusAbovePolicy)} audited, less ${usd(committedTotal)} committed`} />
        </div>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.7, lineHeight: 1.55, margin: '10px 0 0' }}>{overlapCaveat}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <a href={`${base}/spending-reduction-2027/`} style={pillLink}>Build a spending package →</a>
          <a href={`${base}/scenarios/`} style={pillLink}>Test scenarios →</a>
          <a href={`${base}/reserves/`} style={pillLink}>Review reserves →</a>
          <a href="#committed" style={pillLink}>What&apos;s already committed →</a>
        </div>
      </section>

      {/* ============ WHAT IS ALREADY SPENT ============
          The surplus these options lean on is an AUDITED OPENING BALANCE. The Board
          has been spending against it all year, and a dollar already voted cannot
          fund a suggested action as well. Netting the documented draws moves the
          figure by about a quarter, so presenting the opening balance alone overstated
          what is available. */}
      <section id="committed" style={{ ...card, marginBottom: 16, scrollMarginTop: 16, borderColor: 'var(--rbl-danger-border)' }}>
        <h2 style={{ margin: '0 0 4px', color: 'var(--rbl-title)', fontSize: 19 }}>
          What the Board has already committed from fund balance
        </h2>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.2, lineHeight: 1.6, margin: '0 0 14px', maxWidth: 800 }}>
          The surplus these options draw on is the audited position at <strong>December 31, 2025</strong>. The Board
          has been spending against it all through 2026. Every adopted resolution that draws on fund balance reduces
          what is left{adoptedBook ? ' for the 2028 budget' : ' for the choices above'}, so the number to plan against is the netted one, not the opening balance.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(190px,100%),1fr))', gap: 10, marginBottom: 14 }}>
          <Stat label="Audited balance above the 15% floor" value={usd(openingSurplusAbovePolicy)} sub="December 31, 2025" />
          <Stat label="Documented 2026 commitments" value={`− ${usd(committedTotal)}`} sub={`${generalFundCommitments2026.length} General Fund draws on the record`} />
          <Stat label="Ceiling on what remains" value={usd(remainingHeadroomCeiling)} sub={`${reductionPct.toFixed(0)}% below the opening figure`} />
        </div>

        <div style={{ overflowX: 'auto', marginBottom: 14 }}>
          <table style={{ width: '100%', minWidth: 560, borderCollapse: 'collapse', fontSize: 13.6 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={{ padding: '8px 10px' }}>What</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '8px 10px' }}>Certainty</th>
              </tr>
            </thead>
            <tbody>
              {generalFundCommitments2026.map((c) => (
                <tr key={c.label} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', verticalAlign: 'top' }}>
                  <td style={{ padding: '7px 10px', fontWeight: 800, color: 'var(--rbl-title)' }}>
                    {c.label}
                    <div style={{ color: 'var(--rbl-text-muted)', fontWeight: 500, fontSize: 12.6, lineHeight: 1.45, marginTop: 3, maxWidth: 460 }}>{c.note}</div>
                    <div style={{ color: 'var(--rbl-text-faint)', fontWeight: 600, fontSize: 12, marginTop: 3 }}>{c.source}</div>
                  </td>
                  <td style={{ padding: '7px 10px', textAlign: 'right', fontWeight: 800, whiteSpace: 'nowrap', color: 'var(--rbl-warn)' }}>{usd(c.amount)}</td>
                  <td style={{ padding: '7px 10px', whiteSpace: 'nowrap' }}>
                    <span style={{ fontWeight: 800, fontSize: 12, padding: '3px 10px', borderRadius: 999, whiteSpace: 'nowrap', background: certaintyTone[c.certainty].bg, color: certaintyTone[c.certainty].color, border: '1px solid var(--rbl-border-subtle)' }}>
                      {certaintyTone[c.certainty].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* The running ledger — what each vote left behind */}
        <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-strong)', borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
          <strong style={{ color: 'var(--rbl-title)', fontSize: 14 }}>
            What each vote left behind
          </strong>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.5, lineHeight: 1.6, margin: '4px 0 10px' }}>
            A pair of totals says the surplus fell. This says which votes spent it. Every row is a General Fund draw,
            largest first, against the audited opening position, and <strong>{usd(committedDocumented)}</strong> of it is
            now the Town&apos;s own figure, booked against its A01-9999 Appropriated Fund Balance account rather than read
            from prose or bounded by this site.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                  <th style={th}>Draw</th>
                  <th style={{ ...th, textAlign: 'center' }}>Basis</th>
                  <th style={{ ...th, textAlign: 'right' }}>Amount</th>
                  <th style={{ ...th, textAlign: 'right' }}>Left above the floor</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <td style={{ ...td, fontWeight: 800, color: 'var(--rbl-title)' }} colSpan={3}>
                    Audited position at December 31, 2025
                  </td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 900, color: 'var(--rbl-title)' }}>{usd(headroomLedger.opening)}</td>
                </tr>
                {headroomLedger.rows.map((r) => (
                  <tr key={r.label} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', verticalAlign: 'top' }}>
                    <td style={td}>
                      <div style={{ color: 'var(--rbl-text-strong)' }}>{r.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--rbl-text-faint)' }}>{r.source}</div>
                    </td>
                    <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <span style={{
                        ...chip,
                        fontSize: 10.5,
                        background: r.certainty === 'documented' ? 'var(--rbl-success-bg)' : r.certainty === 'ceiling' ? 'var(--rbl-warn-bg)' : 'var(--rbl-surface-3)',
                        color: r.certainty === 'documented' ? 'var(--rbl-success-strong)' : r.certainty === 'ceiling' ? 'var(--rbl-warn-strong)' : 'var(--rbl-text-body)',
                      }}>{r.certainty}</span>
                    </td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>− {usd(r.amount)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{usd(r.remainingAfter)}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ ...td, fontWeight: 800, color: 'var(--rbl-title)' }} colSpan={3}>
                    Ceiling on what remains
                  </td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 900, color: 'var(--rbl-warn)' }}>{usd(headroomLedger.closing)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {supersessions.map((sup) => (
            <p key={sup.label} style={{ color: 'var(--rbl-text-body)', fontSize: 13.2, lineHeight: 1.6, margin: '10px 0 0' }}>
              <strong>Reading the account codes changed this figure.</strong> “{sup.label}” was carried here at{' '}
              <strong>{usd(sup.was)}</strong>: a ceiling, because the resolution that authorized it stated no amount, so
              the most it could have been was the whole balance outstanding. The Town later booked{' '}
              <strong>{usd(sup.by)}</strong> against its own Appropriated Fund Balance account for that paydown. The
              ceiling overstated the draw by <strong>{usd(Math.abs(sup.by - sup.was))}</strong>, and the documented figure
              replaces it.
            </p>
          ))}
          {otherTierGeneralFundDraws.length > 0 && (
            <div style={{ background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)', borderRadius: 10, padding: '11px 14px', margin: '10px 0 0' }}>
              <strong style={{ color: 'var(--rbl-info-text)', fontSize: 13.5 }}>
                Drawn from the General Fund, but not from the cushion this page measures
              </strong>
              <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.2, lineHeight: 1.6, margin: '4px 0 0' }}>
                Every figure above is measured against <strong>unassigned</strong> fund balance, which is one of the{' '}
                <a href={`${base}/reserves/`} style={{ color: 'var(--rbl-link)' }}>five GASB classifications</a>. These
                votes draw on a different tier, so they are shown but never netted against the headroom: subtracting
                them would report the cushion shrinking when the cushion has not moved.
              </p>
              <ul style={{ color: 'var(--rbl-text-body)', fontSize: 13, lineHeight: 1.55, margin: '6px 0 0', paddingLeft: 18 }}>
                {otherTierGeneralFundDraws.map((d) => (
                  <li key={d.number ?? d.title}>
                    <strong>{usd(d.amount)}</strong>: {d.title} (resolution {d.number ?? '—'};{' '}
                    {d.tiers.join(', ')} fund balance, per the account&apos;s own description).
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, lineHeight: 1.55, margin: '8px 0 0' }}>
            Net of that correction and of the draws the account codes surfaced for the first time, the committed total
            moved by {documentedChangedTotalBy < 0 ? '−' : '+'}{usd(Math.abs(documentedChangedTotalBy))} on the
            supersession alone. {committedAtCeiling === 0
              ? 'No row in this table is now a ceiling: every dollar is either the Town’s own booked figure or an amount a resolution stated.'
              : `${usd(committedAtCeiling)} of the total is still carried at a ceiling.`}
          </p>
        </div>

        <div style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
          <strong style={{ color: 'var(--rbl-warn-strong)', fontSize: 14 }}>
            What the total above can’t include
          </strong>
          <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.6, lineHeight: 1.55, margin: '4px 0 0' }}>
            Across {corpus.resolutions.toLocaleString()} resolutions in {corpus.meetings} meetings, the Town’s own account
            codes or the budget tables the Board adopted show <strong>{drawCounts.adopted}</strong> adopted resolutions
            that draw on fund balance, counting the General Fund and every other fund. <strong>{drawCounts.priced}</strong> of
            them state a dollar figure{unpricedDraws}.
            Many other statements answer &ldquo;Yes&rdquo; or &ldquo;absorbed by existing budget&rdquo; and name no
            account, so a draw behind one of those would not show here. The total above is therefore
            a <strong>floor</strong>, and the remaining headroom a <strong>ceiling</strong>.
          </p>
        </div>

        <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
          <strong style={{ color: 'var(--rbl-title)', fontSize: 14 }}>
            A separate {yearlyBudgetCounts.adopted} adopted resolutions change the yearly budget
          </strong>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.6, lineHeight: 1.6, margin: '4px 0 0' }}>
            Salaries and appointments ({yearlyBudgetCounts.byCategory.personnel ?? 0}), contracts and bids
            ({yearlyBudgetCounts.byCategory.contract ?? 0}), fees ({yearlyBudgetCounts.byCategory.fees ?? 0})
            and labor agreements ({yearlyBudgetCounts.byCategory['labor-contract'] ?? 0}), each answered &ldquo;Yes&rdquo; on
            the Town’s form. Some come back every year, such as a year-round job. Others, such as an appraisal, are paid
            once. Where a form names an account, it is a line in the yearly budget and not savings, so these are counted
            here and never netted against the headroom above.
          </p>
        </div>

        {/* Which unions have a signed 2027 rate and which do not */}
        <div style={{ background: openUnits.length ? 'var(--rbl-warn-bg)' : 'var(--rbl-surface-2)', border: `1px solid ${openUnits.length ? 'var(--rbl-warn-border)' : 'var(--rbl-border-subtle)'}`, borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
          <strong style={{ color: openUnits.length ? 'var(--rbl-warn-strong)' : 'var(--rbl-title)', fontSize: 14 }}>
            {openUnits.length ? 'Two of the three union contracts run out before the year this page is about' : 'All three union contracts now set a 2027 raise'}
          </strong>
          <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.6, lineHeight: 1.6, margin: '4px 0 10px' }}>{laborHeadline}</p>

          <div style={{ display: 'grid', gap: 8, marginBottom: 10 }}>
            {laborUnits.map((u) => (
              <div key={u.unit} style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 9, padding: '10px 12px' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <strong style={{ color: 'var(--rbl-title)', fontSize: 14 }}>{u.unit}</strong>
                  <span style={{
                    ...chip,
                    background: u.contractual2027 ? 'var(--rbl-success-bg)' : 'var(--rbl-warn-bg)',
                    color: u.contractual2027 ? 'var(--rbl-success-strong)' : 'var(--rbl-warn-strong)',
                  }}>
                    {u.contractual2027 ? '2027 rate is contractual' : '2027 rate is a placeholder'}
                  </span>
                  <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3 }}>{u.contractTerm}</span>
                </div>
                <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.2, lineHeight: 1.55, margin: '5px 0 0' }}>{u.finding}</p>
                {u.candidates.length > 0 && (
                  <div style={{ marginTop: 6, color: 'var(--rbl-text-muted)', fontSize: 12.2, lineHeight: 1.5 }}>
                    {u.candidates.length} agreement{u.candidates.length === 1 ? '' : 's'} before the Board this year, most recently{' '}
                    <strong>{u.candidates[u.candidates.length - 1].number ?? '—'}</strong> on{' '}
                    {u.candidates[u.candidates.length - 1].meetingDate}.
                  </div>
                )}
              </div>
            ))}
          </div>

          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.6, margin: '0 0 8px' }}>{laborWhyItMatters}</p>

          {/* An expired contract is not a pay freeze */}
          <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, padding: '11px 13px', margin: '0 0 10px' }}>
            <strong style={{ color: 'var(--rbl-title)', fontSize: 13.8 }}>
              {policeSettled
                ? `With no new police contract, step raises alone would have cost ${usd(triborough.stepCost2027)} in 2027`
                : `An expired contract is not a pay freeze: it costs ${usd(triborough.stepCost2027)} in 2027`}
            </strong>
            <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.2, lineHeight: 1.6, margin: '5px 0 8px' }}>
              New York&apos;s Taylor Law makes it an improper practice for a public employer{' '}
              <a href={triborough.statuteUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 700, textDecoration: 'none' }}>
                &ldquo;{triborough.statuteQuote}&rdquo;
              </a>
              , the Triborough Amendment, {triborough.statute}. {triborough.reading}
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.8 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                    <th style={th}>Officers moving up a rung</th>
                    <th style={{ ...th, textAlign: 'right' }}>Each</th>
                    <th style={{ ...th, textAlign: 'right' }}>Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {triborough.rungs.map((r) => (
                    <tr key={r.from} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                      <td style={td}>
                        <strong>{r.officers}</strong> · {r.from} → {r.to}
                      </td>
                      <td style={{ ...td, textAlign: 'right' }}>{usd(r.perOfficer)}</td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{usd(r.cost)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td style={{ ...td, color: 'var(--rbl-text-muted)' }}>
                      <strong>{triborough.officersAtTopStep}</strong> already at top step: no movement, no cost
                    </td>
                    <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-faint)' }}>—</td>
                    <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-faint)' }}>—</td>
                  </tr>
                  <tr style={{ borderTop: '2px solid var(--rbl-border-subtle)' }}>
                    <td style={{ ...td, fontWeight: 800, color: 'var(--rbl-title)' }}>
                      {triborough.scope}, {triborough.officersCounted} officers
                    </td>
                    <td style={td} />
                    <td style={{ ...td, textAlign: 'right', fontWeight: 900, color: 'var(--rbl-title)' }}>{usd(triborough.stepCost2027)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.2, lineHeight: 1.6, margin: '8px 0 0' }}>{placeholderVsFloor}</p>
            <ul style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3, lineHeight: 1.5, paddingLeft: 18, margin: '8px 0 0' }}>
              {triborough.caveats.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
          <ul style={{ color: 'var(--rbl-text-muted)', fontSize: 12.4, lineHeight: 1.5, paddingLeft: 18, margin: 0 }}>
            {laborLimits.map((l, i) => <li key={i}>{l}</li>)}
          </ul>
        </div>

        {/* Part-year 2026 becomes full-year 2027, in both directions */}
        <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
          <strong style={{ color: 'var(--rbl-title)', fontSize: 14 }}>{bothDirections.headline}</strong>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.6, lineHeight: 1.6, margin: '4px 0 10px' }}>{bothDirections.body}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(200px,100%),1fr))', gap: 10, marginBottom: 10 }}>
            <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 9, padding: '10px 12px' }}>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>Retirement saving 2027 carries and 2026 does not</div>
              <strong style={{ fontSize: 19, color: 'var(--rbl-success-strong)' }}>
                {usd(retirementAnnualisation.increment2027)}
              </strong>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3, marginTop: 2 }}>
                of {usd(retirementAnnualisation.fullYearSaving)} a year from {retirementAnnualisation.swornCount} sworn retirements
              </div>
            </div>
            <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 9, padding: '10px 12px' }}>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>Hire cost 2027 carries and 2026 does not</div>
              <strong style={{ fontSize: 19, color: 'var(--rbl-title)' }}>{usd(hireAnnualisation.carriedInto2027)}</strong>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3, marginTop: 2 }}>
                of {usd(hireAnnualisation.fullYear)} a year for {hireAnnualisation.people} people hired at an annual salary in 2026
              </div>
            </div>
            <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 9, padding: '10px 12px' }}>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>Civilian departure saving 2027 carries and 2026 does not</div>
              <strong style={{ fontSize: 19, color: 'var(--rbl-success-strong)' }}>{usd(departureAnnualisation.carriedInto2027)}</strong>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3, marginTop: 2 }}>
                of {usd(departureAnnualisation.fullYear)} a year for {departureAnnualisation.count} year-round civilians who left, at the going rate for each title
              </div>
            </div>
            <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 9, padding: '10px 12px' }}>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>Year-round staff who started in the second half of 2026</div>
              <strong style={{ fontSize: 19, color: 'var(--rbl-title)' }}>{appointmentTiming.secondHalf}</strong>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3, marginTop: 2 }}>
                of {appointmentTiming.total} hired in 2026. By the end of June, {appointmentTiming.firstHalf} had started
                {appointmentTiming.startIn2027 > 0 && <>, and {appointmentTiming.startIn2027} {appointmentTiming.startIn2027 === 1 ? 'starts' : 'start'} in January 2027</>}.
              </div>
            </div>
          </div>

          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.6, margin: '0 0 10px' }}>
            {appointmentTiming.reading} {retirementAnnualisation.counterweight}
          </p>

          <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 9, padding: '10px 12px', marginBottom: 10 }}>
            <strong style={{ color: 'var(--rbl-title)', fontSize: 13.4 }}>
              The form names the budget line; the resolution names the pay
            </strong>
            <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.3, lineHeight: 1.55, margin: '4px 0 6px' }}>
              Of <strong>{whatTheFormOmits.personnelResolutions}</strong> personnel resolutions in the 2026 record,{' '}
              <strong>{whatTheFormOmits.namingAnAccount}</strong> name the appropriation account to be charged on the Fiscal
              Impact Statement and <strong>{whatTheFormOmits.namingBoth}</strong> state an amount against it. The salary is in the
              resolution&apos;s own words instead, and the figure above reads it from there. Priced:{' '}
              <strong>{hireAnnualisation.rows.length}</strong> appointments at an annual salary with a 2026 start date.
              Counted but not priced: <strong>{hireAnnualisation.unpriced.total}</strong> more ({hireAnnualisation.unpriced.hourly} hourly,{' '}
              {hireAnnualisation.unpriced.temporary} temporary or part-time at an annual rate, {hireAnnualisation.unpriced.contract} at a
              rate set by contract or elsewhere, {hireAnnualisation.unpriced.noChange} at no change in pay or unpaid, and{' '}
              {hireAnnualisation.unpriced.noRateOrDate} with no stated rate or 2026 start).
            </p>
            <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.4, lineHeight: 1.5, margin: 0 }}>{hireAnnualisation.note}</p>
          </div>

          <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 9, padding: '10px 12px', marginBottom: 10 }}>
            <strong style={{ color: 'var(--rbl-title)', fontSize: 13.4 }}>Salaried staff by title, January to now</strong>
            <p data-staff-count style={{ color: 'var(--rbl-text-strong)', fontSize: 13.3, lineHeight: 1.55, margin: '4px 0 6px' }}>
              The January 2026 salary resolutions set pay for <strong>{headcount.january}</strong> salaried employees. Since then the
              Board has hired <strong>{headcount.hired}</strong> year-round staff and voted on <strong>{headcount.left}</strong>{' '}
              departures from salaried titles, which leaves about <strong>{headcount.now}</strong>.
              {headcount.hiredOnLeave > 0 && <> Of the new hires, {headcount.hiredOnLeave} {headcount.hiredOnLeave === 1 ? 'is a police officer' : 'are police officers'} on unpaid leave until the police academy’s next class.</>} Hires add{' '}
              {usd(hireAnnualisation.carriedInto2027)} to 2027 and civilian departures take away{' '}
              {usd(departureAnnualisation.carriedInto2027)}, a net {netStaffChange2027 >= 0 ? 'cost' : 'saving'} of{' '}
              <strong>{usd(Math.abs(netStaffChange2027))}</strong> before the sworn retirements above.
              {' '}The count leaves out {headcount.leftNotOnSalariedList} departures from hourly or part-time posts
              {headcount.leftTitleNotStated > 0 && <> and {headcount.leftTitleNotStated} {headcount.leftTitleNotStated === 1 ? 'vote' : 'votes'} that ended a job without saying what it was</>}.
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', fontSize: 12.6, width: '100%', minWidth: 420 }}>
                <caption style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', fontSize: 12.3, paddingBottom: 4 }}>
                  Titles with a 2026 hire, departure or promotion. Moving from one Town job to another doesn’t change the total.
                </caption>
                <thead>
                  <tr style={{ textAlign: 'right', color: 'var(--rbl-text-muted)' }}>
                    <th scope="col" style={{ textAlign: 'left', padding: '3px 6px' }}>Title</th>
                    <th scope="col" style={{ padding: '3px 6px' }}>January</th>
                    <th scope="col" style={{ padding: '3px 6px' }}>Hired</th>
                    <th scope="col" style={{ padding: '3px 6px' }}>Left</th>
                    <th scope="col" style={{ padding: '3px 6px' }}>Moved in or out</th>
                    <th scope="col" style={{ padding: '3px 6px' }}>Now</th>
                  </tr>
                </thead>
                <tbody>
                  {headcount.titles.map((t) => (
                    <tr key={t.title} style={{ borderTop: '1px solid var(--rbl-border-subtle)', textAlign: 'right' }}>
                      <th scope="row" style={{ textAlign: 'left', fontWeight: 400, padding: '3px 6px' }}>
                        {t.title}{t.onJanuaryList ? '' : ' (new in 2026)'}
                      </th>
                      <td style={{ padding: '3px 6px' }}>{t.january}</td>
                      <td style={{ padding: '3px 6px' }}>{t.hired || ''}</td>
                      <td style={{ padding: '3px 6px' }}>{t.left || ''}</td>
                      <td style={{ padding: '3px 6px' }}>{t.movedIn || t.movedOut ? `+${t.movedIn} / −${t.movedOut}` : ''}</td>
                      <td style={{ padding: '3px 6px', fontWeight: 700 }}>{t.now}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.4, lineHeight: 1.5, margin: '6px 0 0' }}>{departureAnnualisation.note}</p>
          </div>

          <div style={{ color: 'var(--rbl-text-body)', fontSize: 13.3, lineHeight: 1.6 }}>
            <strong>Where turnover concentrates.</strong> {linesWithRepeatedActions.length} payroll sub-accounts are named
            by more than one 2026 personnel resolution. A seat vacated and refilled inside one year can charge the same
            line for two people&apos;s part-years, so that year&apos;s spending on it is a poor guide to what the next year
            needs.
            <div style={{ overflowX: 'auto', marginTop: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.8 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                    <th style={th}>Budget line</th>
                    <th style={th}>Department</th>
                    <th style={{ ...th, textAlign: 'right' }}>2026 actions</th>
                    <th style={{ ...th, textAlign: 'right' }}>Adopted 2026</th>
                  </tr>
                </thead>
                <tbody>
                  {linesWithRepeatedActions.slice(0, 6).map((l) => (
                    <tr key={l.code} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                      <td style={td}>
                        {l.line ?? l.code}
                        <div style={{ fontSize: 10.5, color: 'var(--rbl-text-faint)', fontFamily: 'ui-monospace, monospace' }}>{l.code}</div>
                      </td>
                      <td style={td}>{l.department ?? '—'}</td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 800 }}>{l.actions}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{l.adopted2026 != null ? usd(l.adopted2026) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <ul style={{ color: 'var(--rbl-text-muted)', fontSize: 12.4, lineHeight: 1.5, paddingLeft: 18, margin: '10px 0 0' }}>
            {annualisationLimits.map((l, i) => <li key={i}>{l}</li>)}
          </ul>
        </div>

        <div style={{ background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)', borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
          <strong style={{ color: 'var(--rbl-info-text)', fontSize: 14 }}>{effectOnOptions.headline}</strong>
          <p style={{ color: 'var(--rbl-info-text)', fontSize: 13.8, lineHeight: 1.6, margin: '5px 0 8px' }}>{effectOnOptions.body}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'baseline' }}>
            <div>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>Freeze covered, opening figure</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--rbl-text-muted)', textDecoration: 'line-through' }}>{effectOnOptions.coverageBefore.toFixed(1)}×</div>
            </div>
            <div style={{ fontSize: 20, color: 'var(--rbl-text-muted)' }}>→</div>
            <div>
              <div style={{ color: 'var(--rbl-warn-strong)', fontSize: 13, fontWeight: 700 }}>After netting the draws</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--rbl-warn)' }}>{effectOnOptions.coverageAfter.toFixed(1)}×</div>
            </div>
          </div>
        </div>

        <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
          <strong style={{ color: 'var(--rbl-title)', fontSize: 14 }}>This cuts both ways</strong>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.6, lineHeight: 1.6, margin: '4px 0 0' }}>{effectOnOptions.caution}</p>
        </div>

        <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '12px 14px' }}>
          <strong style={{ color: 'var(--rbl-title)', fontSize: 14 }}>{commitmentLimits.headline}</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20, color: 'var(--rbl-text-body)', fontSize: 13.5, lineHeight: 1.6 }}>
            {commitmentLimits.points.map((pt, i) => (<li key={i} style={{ marginBottom: 5 }}>{pt}</li>))}
          </ul>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            <a href={`${base}/fiscal-impact/`} style={pillLink}>Every resolution, with its fiscal-impact answer →</a>
            <a href={`${base}/reserves/`} style={pillLink}>Reserves &amp; the fund balance policy →</a>
          </div>
        </div>
      </section>

      <section id="budget-clock" style={{ ...card, marginBottom: 16, scrollMarginTop: 16 }}>
        <h2 style={{ margin: '0 0 4px', color: 'var(--rbl-title)', fontSize: 18 }}>{calendar.headline}</h2>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.55, margin: '0 0 12px' }}>{adoptedBook ? 'Each step State law sets for a town budget, and when Riverhead took it for 2027.' : 'The projection becomes testable as the Town moves through the statutory budget calendar.'}</p>
        <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {calendar.steps.map((step) => (
            <li key={step.when} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '10px 13px' }}>
              <strong style={{ color: 'var(--rbl-title)', fontSize: 13.8 }}>{step.when}</strong>{' '}
              {step.law && <span style={{ marginLeft: 8, color: 'var(--rbl-text-muted)', fontSize: 12 }}>{step.law}</span>}{' '}
              {step.done && (
                <a href={`${base}${step.done.href}`} data-step-done style={{ ...chip, marginLeft: 8, background: 'var(--rbl-success-bg)', color: 'var(--rbl-success-strong)', textDecoration: 'none', fontSize: 11 }}>{step.done.label} →</a>
              )}
              <div style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.5, marginTop: 3 }}>{step.what}</div>
            </li>
          ))}
        </ol>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.8, lineHeight: 1.5, margin: '10px 0 0' }}>{calendar.overrideNote}</p>
      </section>

      <section id="scorecard" style={{ ...card, marginBottom: 16, scrollMarginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, color: 'var(--rbl-title)', fontSize: 18 }}>{adoptedBook ? 'Scorecard: the model, the Tentative and the adopted budget' : 'Scorecard: projection vs. what the Town actually files'}</h2>
          <span style={{ ...chip, background: release.status === 'awaiting' ? 'var(--rbl-warn-bg)' : 'var(--rbl-success-bg)', color: release.status === 'awaiting' ? 'var(--rbl-warn-strong)' : 'var(--rbl-success-strong)', border: '1px solid var(--rbl-border-subtle)' }}>
            {release.status === 'awaiting' ? `Tentative budget due ${release.dueBy}` : adoptedBook ? 'Adopted November 17, 2026' : 'Tentative budget filed'}
          </span>
        </div>
        {release.status === 'awaiting' ? (
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.55 }}>The right-hand side stays empty until the Town files its tentative budget. That prevents the model from being rewritten after the fact.</p>
        ) : (
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.55 }}>
            {adoptedBook
              ? 'The Tentative and adopted figures are read from the Town’s budget books. The projection beside them is the one made before either, unchanged, so the model is not rewritten after the fact.'
              : 'The right-hand side is read from the Tentative the Town published. The projection beside it is the one made before, unchanged, so the model is not rewritten after the fact.'} <a href={`${base}/tentative-2027/`} style={{ color: 'var(--rbl-link)', fontWeight: 800 }}>Fund by fund →</a>
          </p>
        )}
        <div style={{ overflowX: 'auto' }}>
          <table data-scorecard className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.3 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={th}>Metric</th><th style={th}>Basis</th><th style={{ ...th, textAlign: 'right' }}>September model</th>
                <th style={{ ...th, textAlign: 'right' }}>Tentative</th><th style={{ ...th, textAlign: 'right' }}>Adopted</th>
              </tr>
            </thead>
            <tbody>
              {scorecard.map((r) => (
                <tr key={r.metric} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <td style={{ ...td, fontWeight: 750, color: 'var(--rbl-title)' }}><span>{r.metric}</span></td>
                  <td data-label="Basis" style={{ ...td, color: 'var(--rbl-text-muted)' }}><span>{r.basis}</span></td>
                  <td data-label="September model" style={{ ...td, textAlign: 'right' }}><span>{r.ourEstimate !== null ? usd(r.ourEstimate) : (r.estimateLabel ?? '—')}</span></td>
                  <td data-filed data-label="Tentative" style={{ ...td, textAlign: 'right', ...(r.actual !== null || r.actualLabel ? {} : { color: 'var(--rbl-text-faint)' }) }}>
                    <span>{r.actual !== null ? usd(r.actual) : (r.actualLabel ?? 'Not yet filed')}</span>
                  </td>
                  <td data-scored data-label="Adopted" style={{ ...td, textAlign: 'right', ...(r.adopted !== null || r.adoptedLabel ? { fontWeight: 700, color: 'var(--rbl-title)' } : { color: 'var(--rbl-text-faint)' }) }}>
                    <span>{r.adopted !== null ? usd(r.adopted) : (r.adoptedLabel ?? 'Not yet adopted')}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {modelMiss && (() => {
          const { wages, debt } = modelMiss
          const gap = modelMiss.totals.model - modelMiss.totals.tentative
          return (
            <div data-model-miss style={{ marginTop: 18 }}>
              <h3 style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 16 }}>Where the September model missed</h3>
              <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: '0 0 10px' }}>
                The Tentative spends {usd(gap)} less than the model, but not because departments’ costs came in low. Salaries and wages came in{' '}
                {usd(wages.tentative - wages.model)} above it: the Tentative raises them {wages.tentativePct.toFixed(1)}%, against the model’s{' '}
                {wages.modelPct.toFixed(1)}%. The difference is debt.
                {adopted2027 && ` The six amendments then took off ${usd(modelMiss.totals.tentative - adopted2027.appropriations)} more, so the adopted budget spends ${usd(adopted2027.appropriations)}.`}
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table data-model-miss-table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.3 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                      <th style={th}>Spending</th><th style={{ ...th, textAlign: 'right' }}>2026 adopted</th><th style={{ ...th, textAlign: 'right' }}>September model</th>
                      <th style={{ ...th, textAlign: 'right' }}>2027 Tentative</th><th style={{ ...th, textAlign: 'right' }}>Tentative less model</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...modelMiss.rows, { label: 'All 19 funds', ...modelMiss.totals }].map((r) => (
                      <tr key={r.label} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', ...(r.label === 'All 19 funds' ? { fontWeight: 800 } : {}) }}>
                        <td style={{ ...td, fontWeight: 750, color: 'var(--rbl-title)' }}><span>{r.label}</span></td>
                        <td data-label="2026 adopted" style={{ ...td, textAlign: 'right' }}><span>{usd(r.y2026)}</span></td>
                        <td data-label="September model" style={{ ...td, textAlign: 'right' }}><span>{usd(r.model)}</span></td>
                        <td data-label="2027 Tentative" style={{ ...td, textAlign: 'right' }}><span>{usd(r.tentative)}</span></td>
                        <td data-label="Tentative less model" style={{ ...td, textAlign: 'right' }}><span>{signedUsd(r.tentative - r.model)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p data-model-miss-debt style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: '10px 0 0' }}>
                The Board paid down two debts in 2026 that a model built on the 2026 budget and the 2025 repayment schedule could not see. Resolution{' '}
                {debt.bonds.number} ({debt.bonds.date}) paid down the {debt.bonds.what} early, with{' '}
                {debt.bonds.cpfSavings !== null ? usd(debt.bonds.cpfSavings) : 'money'} of Community Preservation Fund savings
                {debt.bonds.saleProceeds !== null ? ` and ${usd(debt.bonds.saleProceeds)} from the sale of the Vail-Leavitt Music Hall` : ''}. Resolutions{' '}
                {debt.townSquare.numbers.join(' and ')} ({debt.townSquare.dates}) retired the Town Square note instead of renewing it
                {debt.townSquare.generalFundSavings !== null ? `, paying ${usd(debt.townSquare.generalFundSavings)} of it from General Fund savings until the sale of 127 East Main Street closes` : ''}.
                The Debt Service Fund’s 2027 budget is {usd(debt.fund.y2027)}, against {usd(debt.fund.y2026)} in 2026. The Community Preservation Fund, which sent it{' '}
                {usd(debt.cpfTransfer.y2026)} in 2026, sends {debt.cpfTransfer.y2027 === 0 ? 'nothing' : usd(debt.cpfTransfer.y2027)} in 2027 and puts{' '}
                {usd(debt.cpfToFundBalance)} into its own fund balance instead. The General Fund’s share falls from {usd(debt.gfTransfer.y2026)} to{' '}
                {usd(debt.gfTransfer.y2027)}.
              </p>
            </div>
          )
        })()}
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <h2 style={{ margin: '0 0 5px', color: 'var(--rbl-title)', fontSize: 18 }}>{adoptedBook ? 'What has changed since the September model' : 'What could still move the model'}</h2>
        <p style={{ margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6 }}>For the years after 2027, see the <a href={`${base}/three-year-outlook/`} style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>three-year outlook, 2028 to 2030</a>.</p>
        <div style={{ display: 'grid', gap: 8 }}>
          {p.watchList.map((w) => (adoptedBook && /Town Hall BAN has to become bonds/.test(w.item) ? {
            // The model's own words have the $19.25 million owed at the end of 2025; the Town renewed $18.5 million of it in February 2026.
            item: 'The Town Hall note, $18.5 million since February 2026, has to become bonds by February 2028',
            effect: 'still ahead, and not in this model',
            detail: 'State law gives a capital bond anticipation note five years from its original issue date to convert to long-term debt. This one was issued February 21, 2023. Bonds would cost roughly $1.3M–$1.6M a year on a 15-to-20-year term. The adopted 2027 budget already pays $1,557,270 on the note ($800,000 of principal and $757,270 of interest), so the bonds would mostly replace a cost the Town has now. The interest rate they will carry isn’t known.',
          } : adoptedBook && modelMiss && /bond anticipation notes matured/.test(w.item) ? {
            item: w.item,
            effect: 'lowered 2027 debt service',
            detail: w.detail.replace(/ No financial report covering 2026 has been filed.*$/, '') +
              ` The adopted 2027 budget’s Debt Service Fund is ${usd(adoptedBook.funds.V01?.appropriations ?? modelMiss.debt.fund.y2027)}, against ${usd(modelMiss.debt.fund.y2026)} in 2026.`,
          } : adoptedBook && /PBA and SOA stipulations were ratified/.test(w.item) ? {
            item: 'PBA and SOA 2027–2030 stipulations, approved November 17, 2026',
            effect: 'known now; the model keeps its placeholders',
            detail: 'Resolutions 2026-1020 and 2026-1021 raise every police step 3.75% a year, plus $500 in 2027. This September model used each unit’s trailing average raise instead and is kept as it was made.',
          } : w.id === 'tentative' && released2027 ? {
            item: adoptedBook ? 'The Town Board adopted the 2027 budget on November 17, 2026' : preliminaryIsLatest() ? 'The Town’s 2027 Tentative and Preliminary budgets are out' : 'The Town’s own 2027 Tentative Budget is out',
            effect: 'now the number to measure',
            detail: `${adopted2027 ? levySentence(adopted2027, { verb: 'sets', model: 'the September model’s levy' }) : levySentence(released2027)} This projection is left as it was, as the yardstick for it.`,
          } : w)).map((w) => (
            <div key={w.item} style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '10px 13px' }}>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap' }}><strong style={{ color: 'var(--rbl-title)' }}>{w.item}</strong><span style={{ color: 'var(--rbl-warn)', fontSize: 11.5, fontWeight: 850 }}>{w.effect}</span></div>
              <div style={{ color: 'var(--rbl-text-body)', fontSize: 13.3, lineHeight: 1.5, marginTop: 3 }}>{w.detail}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="model-detail" style={{ scrollMarginTop: 16 }}>
        <h2 style={{ margin: '24px 0 4px', color: 'var(--rbl-title)', fontSize: 19 }}>The model underneath the headline</h2>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, margin: '0 0 10px' }}>{p.method}</p>

        <Detail title="Growth assumptions by spending category">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 650, borderCollapse: 'collapse', fontSize: 13.3 }}>
              <thead><tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}><th style={th}>Category</th><th style={{ ...th, textAlign: 'right' }}>Rate used</th><th style={th}>Recent trend</th><th style={th}>Why</th></tr></thead>
              <tbody>{p.assumptions.map((a) => <tr key={a.category} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', verticalAlign: 'top' }}><td style={{ ...td, fontWeight: 750, color: 'var(--rbl-title)' }}>{a.category}</td><td style={{ ...td, textAlign: 'right', fontWeight: 750 }}>+{a.ratePct}%</td><td style={{ ...td, color: 'var(--rbl-text-muted)' }}>{a.recentTrend}</td><td style={{ ...td, color: 'var(--rbl-text-body)', lineHeight: 1.45 }}>{a.why}{adoptedBook && /PBA and SOA are between contracts/.test(a.why) ? ' (As of September. On November 17, 2026, the Board approved 2027–2030 stipulations for both: 3.75% a year plus $500 in 2027.)' : null}</td></tr>)}</tbody>
            </table>
          </div>
        </Detail>

        <Detail title="Where the modeled increase comes from">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(210px,100%),1fr))', gap: 8 }}>
            {p.byCategory.map((c) => <MiniStat key={c.category} label={c.category} value={`${usd(c.v2026)} → ${usd(c.v2027)} (${c.pct > 0 ? '+' : ''}${c.pct}%)`} />)}
          </div>
        </Detail>

        <Detail title={`Every projected line item (${t.lineItems.toLocaleString()})`}>
          <Budget2027Table />
        </Detail>
      </section>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.8, lineHeight: 1.5, marginTop: 16 }}>
        {p.source} {le.recentLevyIncreases} The tax-cap scenario table is intentionally separated from the spending forecast so a simplified levy benchmark cannot be mistaken for Riverhead’s final filed tax-cap calculation.
      </p>
    </PageShell>
  )
}

function CapRow({ label, levy, pct, gap, note, danger }: { label: string; levy: number; pct: number; gap: number; note: string; danger?: boolean }) {
  return <tr style={{ borderBottom: '1px solid var(--rbl-border-subtle)', background: danger ? 'var(--rbl-danger-bg)' : undefined }}><td style={{ ...td, fontWeight: 750, color: 'var(--rbl-title)' }}>{label}</td><td style={{ ...td, textAlign: 'right', fontWeight: 750 }}>{usd(levy)}</td><td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap' }}>{pct > 0 ? '+' : ''}{pct}%</td><td style={{ ...td, textAlign: 'right', fontWeight: 750 }}>{gap > 0 ? usd(gap) : '—'}</td><td style={{ ...td, color: 'var(--rbl-text-body)', lineHeight: 1.45 }}>{note}</td></tr>
}

function Callout({ title, text }: { title: string; text: string }) {
  return <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: '11px 13px' }}><strong style={{ color: 'var(--rbl-title)', fontSize: 13.5 }}>{title}</strong><div style={{ color: 'var(--rbl-text-body)', fontSize: 12.8, lineHeight: 1.5, marginTop: 3 }}>{text}</div></div>
}

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return <details style={{ ...card, padding: 0, marginTop: 10, overflow: 'hidden' }}><summary style={{ cursor: 'pointer', padding: '14px 16px', fontWeight: 800, color: 'var(--rbl-title)', fontSize: 14.5 }}>{title}</summary><div style={{ padding: '0 16px 16px' }}>{children}</div></details>
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return <div style={{ background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 10, padding: 10 }}><div style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>{label}</div><div style={{ color: 'var(--rbl-title)', fontSize: 13.5, fontWeight: 800, marginTop: 2 }}>{value}</div></div>
}

function Stat({ label, value, sub, accent, amber }: { label: string; value: string; sub?: string; accent?: boolean; amber?: boolean }) {
  return <div style={{ background: amber ? 'var(--rbl-warn-bg)' : accent ? 'var(--rbl-info-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}><div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div><strong style={{ fontSize: 20, color: amber ? 'var(--rbl-warn)' : 'var(--rbl-title)' }}>{value}</strong>{sub && <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3, marginTop: 2 }}>{sub}</div>}</div>
}

const pillLink = { background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 999, padding: '6px 12px', color: 'var(--rbl-link)', fontWeight: 750, fontSize: 12.8, textDecoration: 'none' } as const
