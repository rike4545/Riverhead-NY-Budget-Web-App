import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { debtProfile } from '../../lib/debt-profile'
import { FSMS } from '../../lib/osc-findings'
import { appropriations, percentOfAppropriations, unassignedFundBalance } from '../../lib/reserve-policy'
import { brookhavenNarrowPercent } from '../../lib/fund-balance-policies'
import {
  riverheadCurrent,
  riverheadRatingHistory,
  riverheadRatingGap,
  brookhaven,
  brookhavenQuoteNote,
  peerRatings,
  ratingCriteria,
  levers,
  opebLevers,
  caveats,
} from '../../lib/credit-rating'
import retireeHealthComparison from '../../public/data/retiree-health-comparison.json'
import { ended } from '../../lib/ended'

const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const pct = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`

export const metadata = {
  title: "Credit rating: Riverhead's Aa2 vs. Brookhaven's AAA",
  description:
    "Riverhead carries a Moody's Aa2 rating; Brookhaven carries Moody's Aaa and S&P's AAA. What separates them, how Riverhead compares to other Suffolk towns, and concrete steps that map to the rating agencies' own stated criteria.",
}

const riverheadPct = percentOfAppropriations(unassignedFundBalance, appropriations)
const riverheadOpebPerResident = retireeHealthComparison.towns.find((t: any) => t.isRiverhead)?.perResident ?? 0
const opebRankOfTen = retireeHealthComparison.towns
  .slice()
  .sort((a: any, b: any) => b.perResident - a.perResident)
  .findIndex((t: any) => t.isRiverhead) + 1

const confidenceBadge = (c: 'VERIFIED' | 'REPORTED') => (
  <span
    style={{
      marginLeft: 8,
      fontSize: 10.5,
      fontWeight: 900,
      letterSpacing: 0.3,
      padding: '2px 7px',
      borderRadius: 999,
      background: c === 'VERIFIED' ? 'var(--rbl-success-bg)' : 'var(--rbl-warn-bg)',
      color: c === 'VERIFIED' ? 'var(--rbl-success-strong)' : 'var(--rbl-warn)',
    }}
  >
    {c}
  </span>
)

export default function CreditRatingPage() {
  return (
    <PageShell contents
      title="Credit rating: Aa2 vs. Brookhaven's AAA"
      subtitle="Riverhead borrows at Moody's Aa2. Brookhaven borrows at Moody's Aaa and S&P's AAA: the top of both scales. Here's what the rating agencies said about each town, how Riverhead stacks up against its other Suffolk neighbors, and concrete steps that map to the agencies' own published criteria."
    >
      <PlainCallout
        tips={[
          { label: 'What a rating is', text: 'it is an independent agency\'s opinion of how likely a town is to repay its debt on time: a higher rating usually means lower interest costs when the Town borrows.' },
          { label: 'Aa2 vs. AAA', text: 'both are "investment grade," but AAA is the top of the scale; Aa2 sits two notches below it on Moody\'s ladder.' },
          { label: 'Sourcing here', text: 'primary rating-agency documents were not directly reachable while building this page: every reported quote and figure below is flagged VERIFIED (from an audited Town filing already used elsewhere on this site) or REPORTED (from news coverage, not independently confirmed).' },
        ]}
      >
        A credit rating is not a report card on how a town feels about its finances: it&apos;s a specific, published
        opinion an independent agency sells to bond buyers. Riverhead and Brookhaven are both rated by Moody&apos;s, which
        makes them directly comparable on the same scale. Brookhaven adds a second rating from S&amp;P, at the top of
        that scale too.
      </PlainCallout>

      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12, marginBottom: 16 }}>
        <Stat label="Riverhead: Moody's" value={riverheadCurrent.rating} sub={`affirmed ${riverheadCurrent.affirmedDate}`} />
        <Stat label="Brookhaven: Moody's" value={brookhaven.moodyRating} sub={`${brookhaven.consecutiveMoodyAaaYears}th consecutive year`} accent />
        <Stat label="Brookhaven: S&P" value={brookhaven.spRating} sub={`outlook: ${brookhaven.outlook}`} accent />
        <Stat label="Riverhead reserve strength" value={pct(riverheadPct)} sub={`of 2026 General Fund budget: above Brookhaven's ${pct(brookhavenNarrowPercent)}`} />
        <Stat label="Riverhead OPEB rank" value={`${opebRankOfTen} of 10`} sub="highest per-resident retiree-health liability, Suffolk towns" />
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>The puzzle this page is about</h3>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 15, lineHeight: 1.65, margin: 0 }}>
          Riverhead&apos;s reserve cushion, {pct(riverheadPct)} of its General Fund budget, is already{' '}
          <strong>above</strong> Brookhaven&apos;s {pct(brookhavenNarrowPercent)} on the same measure, and its debt burden is minimal: just{' '}
          <strong>{debtProfile.debtLimit.debtLimitExhaustedPct}%</strong> of its legal debt limit used. On paper, the two
          headline numbers rating agencies talk about most, reserves and debt, both favor Riverhead. So why does
          Brookhaven sit at the top of the scale while Riverhead sits two notches below it? The rating criteria section
          below breaks out where the two towns most likely diverge, and it isn&apos;t reserves or bonded debt.
        </p>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>Riverhead&apos;s rating history</h2>
      <section style={{ ...card, marginBottom: 16 }}>
        <div style={{ display: 'grid', gap: 14 }}>
          {riverheadRatingHistory.map((e) => (
            <div key={e.date} style={{ borderTop: '1px solid var(--rbl-border-subtle)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ color: 'var(--rbl-title)', fontSize: 14.5 }}>{e.date}: {e.action}: {e.rating}</strong>
                {confidenceBadge(e.confidence)}
              </div>
              {e.quote && (
                <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: '6px 0 0', fontStyle: 'italic' }}>
                  &ldquo;{ended(e.quote)}&rdquo;
                  <span style={{ display: 'block', color: 'var(--rbl-text-faint)', fontSize: 12.5, fontStyle: 'normal', marginTop: 3 }}>— {e.quoteAttribution}</span>
                </p>
              )}
            </div>
          ))}
        </div>
        <p style={{ color: 'var(--rbl-warn)', fontSize: 13, lineHeight: 1.55, marginTop: 14, marginBottom: 0, background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderRadius: 10, padding: '10px 12px' }}>
          {riverheadRatingGap}
        </p>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>The State Comptroller&apos;s fiscal stress score</h2>
      <section style={{ ...card, marginBottom: 16 }}>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65, marginTop: 0 }}>
          Each year the State Comptroller scores every town on its Fiscal Stress Monitoring System, from 0 to 100, using
          the annual financial report the town files. For fiscal year {FSMS.fiscalYear} Riverhead scored{' '}
          <strong>{FSMS.fiscalScores[0].score}</strong>, with the designation <strong>{FSMS.designation}</strong>. It also
          scored {FSMS.fiscalScores.slice(1).map((s) => `${s.score} in ${s.year}`).join(' and ')}. Its separate
          environmental score was {FSMS.environmentalScore}.
        </p>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          A higher score means more signs of stress. The Comptroller designates a town only at these scores:
        </p>
        <ul style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65, paddingLeft: 20 }}>
          {FSMS.thresholds.map((t) => <li key={t.label}>{t.quote}.</li>)}
        </ul>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.65 }}>
          A score of zero says the Town&apos;s filed results set off none of the Comptroller&apos;s warning signs. It does
          not settle the questions on this page: the score looks at the Town&apos;s own finances, while a credit rating
          also weighs the economy, management and debt.
        </p>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, lineHeight: 1.55, marginBottom: 0 }}>
          Source: the <a href={FSMS.url} style={{ color: 'var(--rbl-link)', fontWeight: 600 }}>Comptroller&apos;s fiscal stress scores</a>,
          data file updated {FSMS.fileUpdated}, with data as of {FSMS.dataAsOf}. {FSMS.basis}
        </p>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>Brookhaven&apos;s AAA</h2>
      <section style={{ ...card, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
          <strong style={{ color: 'var(--rbl-title)', fontSize: 14.5 }}>
            Moody&apos;s Aaa ({brookhaven.consecutiveMoodyAaaYears} consecutive years) and S&amp;P AAA, {brookhaven.asOf}
          </strong>
          {confidenceBadge(brookhaven.confidence)}
        </div>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: '0 0 10px', fontStyle: 'italic' }}>
          &ldquo;{ended(brookhaven.spRationale)}&rdquo;
          <span style={{ display: 'block', color: 'var(--rbl-text-faint)', fontSize: 12.5, fontStyle: 'normal', marginTop: 3 }}>
            S&amp;P rating rationale, as reported {confidenceBadge(brookhaven.spRationaleConfidence)}
          </span>
        </p>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{brookhaven.history}</p>

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--rbl-border-subtle)' }}>
          <strong style={{ color: 'var(--rbl-warn)', fontSize: 13.5 }}>About the quote you sent us</strong>
          <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.5, lineHeight: 1.6, margin: '4px 0 0' }}>
            &ldquo;{brookhavenQuoteNote.suppliedQuote}&rdquo;: this exact line could not be located in any source
            checked for this page, so it isn&apos;t published above as an attributed quote. The closest confirmed,
            adjacent statement found was about a different announcement: {brookhavenQuoteNote.closestConfirmedAdjacent}
          </p>
        </div>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>How Riverhead compares to its Suffolk neighbors</h2>
      <section style={{ ...card, marginBottom: 16 }}>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, marginTop: 0 }}>
          Moody&apos;s scale only, so every bar is the same agency&apos;s opinion. Towns with a separate S&amp;P or
          Fitch AAA are labeled but not placed on this bar: those are different agencies&apos; scales and this site
          won&apos;t invent an equivalence between them.
        </p>
        <div style={{ display: 'grid', gap: 8 }}>
          {peerRatings
            .slice()
            .sort((a, b) => a.moodyNotchesBelowAaa - b.moodyNotchesBelowAaa)
            .map((t) => {
              const barPct = Math.max(6, (1 - t.moodyNotchesBelowAaa / 10) * 100)
              return (
                <div key={t.town} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 118, fontSize: 13.5, fontWeight: t.isRiverhead ? 900 : 600, color: t.isRiverhead ? 'var(--rbl-title)' : 'var(--rbl-text-body)' }}>
                    {t.town}
                  </span>
                  <div style={{ flex: '1 1 140px', background: 'var(--rbl-surface-3)', borderRadius: 6, height: 24, overflow: 'hidden', position: 'relative' }}>
                    {t.moodyRating && (
                      <div style={{ width: `${barPct}%`, background: t.isRiverhead ? 'var(--rbl-fill-warn)' : 'var(--rbl-text-faint)', height: '100%', borderRadius: 6 }} />
                    )}
                  </div>
                  <span style={{ width: 130, fontSize: 12.5, color: t.isRiverhead ? 'var(--rbl-warn)' : 'var(--rbl-text-strong)', fontWeight: t.isRiverhead ? 900 : 700 }}>
                    {t.moodyRating ?? '—'}{t.otherAgencyRating ? ` · ${t.otherAgencyRating}` : ''}
                  </span>
                  <span style={{ width: 170, textAlign: 'right', fontSize: 11.5, color: 'var(--rbl-text-faint)' }}>{t.asOf}</span>
                </div>
              )
            })}
        </div>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--rbl-border-subtle)' }}>
          Ratings dated 2015 or 2020 are the newest found for that town in this pass and may no longer be current, so
          treat those rows as directional, not as today&apos;s confirmed rating.
        </p>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>What the rating criteria weigh</h2>
      <section style={{ ...card, marginBottom: 16 }}>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, marginTop: 0 }}>
          Approximate weights synthesized from secondary summaries of Moody&apos;s and S&amp;P&apos;s published
          municipal-rating methodologies: treat the percentages as illustrative, not exact.
        </p>
        <div style={{ display: 'grid', gap: 14 }}>
          {ratingCriteria.map((c) => (
            <div key={c.factor} style={{ borderTop: '1px solid var(--rbl-border-subtle)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <strong style={{ color: 'var(--rbl-title)', fontSize: 14.5 }}>{c.factor}</strong>
                <span style={{ color: 'var(--rbl-badge)', fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap' }}>{c.approxWeight}</span>
              </div>
              <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, margin: '3px 0 6px' }}>{c.whatItMeans}</p>
              <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.5, lineHeight: 1.55, margin: 0 }}>{c.riverheadRead}</p>
            </div>
          ))}
        </div>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>Five concrete ways to move the needle</h2>
      <section style={{ ...card, marginBottom: 16 }}>
        <div style={{ display: 'grid', gap: 16 }}>
          {levers.map((l, i) => (
            <div key={l.title} style={{ display: 'flex', gap: 12 }}>
              <div
                style={{
                  width: 26, height: 26, borderRadius: '50%', background: '#0f766e22', color: 'var(--rbl-teal)',
                  display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800, flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div>
                <strong style={{ fontSize: 14.5, color: 'var(--rbl-title)' }}>{l.title}</strong>
                <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.5, lineHeight: 1.6, margin: '4px 0 6px' }}>{l.detail}</p>
                <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12, margin: 0, fontStyle: 'italic' }}>{l.evidence}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>OPEB in context: where Riverhead's per-resident liability ranks</h3>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, marginTop: 0 }}>
          Riverhead&apos;s retiree-health liability is <strong>{usd(riverheadOpebPerResident)} per resident</strong>: the{' '}
          {opebRankOfTen}th-highest of the 10 Suffolk towns in the Empire Center&apos;s comparison, and well above
          Brookhaven&apos;s {usd(retireeHealthComparison.towns.find((t: any) => t.name === 'Brookhaven')?.perResident ?? 0)}.
          Brookhaven&apos;s much larger population spreads a bigger total liability into a smaller per-resident number,
          but its rating rationale also explicitly credits &ldquo;manageable pension and OPEB costs&rdquo;: this is a
          named factor, not incidental context.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5, minWidth: 420 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={{ padding: '7px 9px' }}>Town</th>
                <th style={{ padding: '7px 9px', textAlign: 'right' }}>OPEB per resident</th>
              </tr>
            </thead>
            <tbody>
              {retireeHealthComparison.towns
                .slice()
                .sort((a: any, b: any) => b.perResident - a.perResident)
                .map((t: any) => (
                  <tr key={t.name} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', background: t.isRiverhead ? 'var(--rbl-teal-bg)' : undefined, fontWeight: t.isRiverhead ? 800 : 400 }}>
                    <td style={{ padding: '6px 9px', color: t.isRiverhead ? 'var(--rbl-teal)' : 'var(--rbl-title)' }}>{t.name}{t.isRiverhead ? ' ← this site' : ''}</td>
                    <td style={{ padding: '6px 9px', textAlign: 'right', color: t.isRiverhead ? 'var(--rbl-teal)' : 'var(--rbl-text-strong)' }}>{usd(t.perResident)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12, marginTop: 10, marginBottom: 0 }}>
          Source: Empire Center for Public Policy OPEB Liabilities Tool (Dec. 2020): see the{' '}
          2026 Buyout page for the fuller breakdown and methodology note.
        </p>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>How to reduce or fund the OPEB liability</h2>
      <section style={{ ...card, marginBottom: 16 }}>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, marginTop: 0 }}>
          Two different things: <strong>funding</strong> the liability (how it gets paid for) versus{' '}
          <strong>shrinking</strong> it (how big it gets in the first place). Current retirees&apos; and current
          employees&apos; accrued benefits are generally vested and can&apos;t be clawed back: the plan-design moves
          below apply to future hires and to funding mechanics, not to cutting what&apos;s already been promised.
        </p>
        <div style={{ display: 'grid', gap: 16 }}>
          {opebLevers.map((l, i) => (
            <div key={l.title} style={{ display: 'flex', gap: 12, borderTop: i > 0 ? '1px solid var(--rbl-border-subtle)' : undefined, paddingTop: i > 0 ? 14 : 0 }}>
              <div
                style={{
                  width: 26, height: 26, borderRadius: '50%', background: '#9333ea22', color: 'var(--rbl-violet)',
                  display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800, flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div>
                <strong style={{ fontSize: 14.5, color: 'var(--rbl-title)' }}>{l.title}</strong>
                <p style={{ color: 'var(--rbl-text-strong)', fontSize: 13.5, lineHeight: 1.6, margin: '4px 0 6px' }}>{l.detail}</p>
                <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12, margin: 0, fontStyle: 'italic' }}>{l.evidence}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)' }}>Limits of this page</h3>
        <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 9 }}>
          {caveats.map((c) => (
            <li key={c} style={{ display: 'flex', gap: 9, alignItems: 'baseline', color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6 }}>
              <span aria-hidden style={{ color: 'var(--rbl-text-faint)', fontWeight: 900 }}>›</span>
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </section>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.55 }}>
        Sources: Town of Riverhead 2025 Annual Financial Report and 2023 Audited Basic Financial Statements (debt
        limit, OPEB liability); RiverheadLOCAL reporting on Moody&apos;s rating actions (2015, 2021, 2024); Town of
        Brookhaven press releases and The Bond Buyer on Brookhaven&apos;s AAA history; Empire Center for Public Policy
        OPEB Liabilities Tool. Independent public-information project: verify rating-agency quotes against the
        agencies&apos; own published rating letters before relying on them.
      </p>
    </PageShell>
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
