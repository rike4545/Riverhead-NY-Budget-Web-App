import PageShell from '../../components/PageShell'
import ProvenanceLine from '../../components/ProvenanceLine'
import ProposalLineStageNotice from '../../components/ProposalLineStageNotice'
import LineChart from '../../components/charts/LineChart'
import PlainCallout from '../../components/PlainCallout'
import CapitalDebtCalculator from '../../components/CapitalDebtCalculator'
import BorrowingCost from '../../components/BorrowingCost'
import {
  debtIssueTotals, debtIssues, debtProfile, debtProfileTotals, longTermObligations,
  longTermObligationsTotal, opebLiability, sinceBalanceSheet, conduitDebt,
  type DebtIssue,
} from '../../lib/debt-profile'
import { debtPlan2027, principalBelowSchedule } from '../../lib/debt-2027-plan'
import { EARLIER, NOT_BORROWED, PACKET, TIES, UNISSUED, UNISSUED_TOTAL, byUse, packetUrl, type Use } from '../../lib/unissued-debt'
import { LAST_NOTE, TOWN_HALL_INTEREST, TOWN_HALL_NOTES, TOWN_HALL_PREMIUM, cost, type Kind } from '../../lib/borrowing-costs'
import { isDecided, statusWithVerb, watched } from '../../lib/watched-resolutions'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20 } as const
const prose = { color: 'var(--rbl-text-body)', fontSize: 15.5, lineHeight: 1.65, margin: '0 0 12px', maxWidth: '78ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 700 } as const
const cellHead = { textAlign: 'right', padding: '7px 10px', borderBottom: '1px solid var(--rbl-border)', color: 'var(--rbl-text-strong)', fontWeight: 700, verticalAlign: 'bottom' } as const
const cell = { textAlign: 'right', padding: '9px 10px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top', fontVariantNumeric: 'tabular-nums' } as const
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

// "2023-02-21" → "Feb 21, 2023". Parsed at noon UTC so the date never slips a
// day backwards in a western timezone.
const day = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

const longDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

const votes = { counsel: watched('bond-counsel-2027'), ambulance: watched('ambulance-bond-2027') }
const townHallNote = byUse('townHall')

/** The list of approved borrowing, by what it is for. */
const WAITING: { use: Use; what: string; detail: string }[] = [
  { use: 'biosolids', what: 'Sewer plant: shrinking its sludge', detail: 'Approved in three steps, in 2022, 2024 and 2026. In May 2026 the Board put a $2,000,000 federal grant and $800,000 of sewer savings in place of some of these bonds.' },
  { use: 'townHall', what: 'Town Hall, bought in 2023', detail: `Borrowed already, on a note due ${longDay(LAST_NOTE.due)}.` },
  { use: 'water', what: 'Water district: wells, plants and tanks', detail: 'Ten lines, approved from 2019 to 2025.' },
  { use: 'ambulance', what: 'Ambulance building', detail: 'Approved September 1, 2026. The bond resolution itself is on the January 5, 2027 agenda. See below.' },
  { use: 'court', what: 'Justice Court at 200 Howell Avenue', detail: 'Approved October 7, 2025.' },
  { use: 'highway', what: 'Highway barn in Wading River', detail: 'Approved April 7, 2026.' },
  { use: 'parking', what: 'Parking district lots', detail: 'Left from a 2021 approval.' },
]

/** What a few borrowings would cost. The bond rate is the highest on the Town's newest bonds, sold in December 2024. */
const BOND_RATE = 0.04
const EXAMPLES: { what: string; kind: Kind; amount: number; rate: number; length: number }[] = [
  { what: `Renew the ${usd(townHallNote)} Town Hall note for a year`, kind: 'ban', amount: townHallNote, rate: LAST_NOTE.rate, length: 12 },
  { what: `Turn that note into 20-year bonds`, kind: 'bond', amount: townHallNote, rate: BOND_RATE, length: 20 },
  { what: `Sell ${usd(byUse('ambulance'))} of 25-year bonds for the ambulance building`, kind: 'bond', amount: byUse('ambulance'), rate: BOND_RATE, length: 25 },
  { what: `Sell ${usd(byUse('highway'))} of 15-year bonds for the highway barn to one buyer`, kind: 'smallBond', amount: byUse('highway'), rate: BOND_RATE, length: 15 },
  { what: 'Borrow $10,000,000 for six months until taxes come in', kind: 'tan', amount: 10_000_000, rate: LAST_NOTE.rate, length: 6 },
]
const examples = EXAMPLES.map((e) => ({ ...e, ...cost(e.kind, e.amount, e.rate, e.length) }))
const ratios = examples.map((e) => e.orrick / e.hawkins)

const ACTIVITY_LABEL: Record<DebtIssue['activity'], string> = {
  governmental: 'Governmental: counts against the debt limit',
  'business-type': 'Water/sewer: excluded from the debt limit by statute',
  split: 'Split between governmental and water/sewer purposes',
}

export const metadata = {
  title: 'Capital & Debt: every bond and note Riverhead owes',
  description:
    "Every general obligation bond, EFC bond, and Bond Anticipation Note the Town of Riverhead had outstanding at the close of 2025 (itemised with interest rates, issue and maturity dates, and balances) plus the full repayment schedule through 2053.",
}

export default function CapitalDebtPage() {
  const bonds = debtIssues.filter((d) => d.kind === 'bond')
  const bans = debtIssues.filter((d) => d.kind === 'ban')
  const maxOutstanding = Math.max(...debtIssues.map((d) => d.outstanding))
  const nearTermAmort = debtProfile.amortization.filter((r) => r.year <= 2039)

  return (
    <PageShell contents
      title="Capital & Debt"
      subtitle={`This page lists every bond and note the Town owes, itemized: ${usd(debtIssueTotals.all)} outstanding across ${debtIssues.length} issues as of ${debtProfile.asOf}, plus the repayment schedule through 2053 and a calculator for the two ways a town finances a capital project.`}
    >
      <ProposalLineStageNotice />
      <PlainCallout
        tips={[
          { label: 'BAN', text: 'it is a Bond Anticipation Note, the short-term borrowing a town uses while a project is underway, later paid off or replaced with a long-term bond once the final cost is known.' },
          { label: 'Serial bond', text: 'this is the long-term borrowing that eventually replaces a BAN. Its principal is repaid in installments over the bond’s term, with interest on the declining balance.' },
          { label: 'EFC bond', text: 'these bonds are sold through the NYS Environmental Facilities Corporation for clean-water work. They carry subsidized rates, and one of Riverhead’s is interest-free.' },
          { label: 'Why the debt limit ignores water and sewer', text: 'those districts charge their own users, so State law leaves their debt out of the constitutional limit on town borrowing.' },
        ]}
      >
        As of {debtProfile.asOf}, Riverhead owed <strong>{usd(debtProfile.totalBondedDebt)}</strong> on{' '}
        <strong>{bonds.length} bonds</strong> and <strong>{usd(debtProfile.bondAnticipationNotes)}</strong> on{' '}
        <strong>{bans.length} bond anticipation notes</strong>: {usd(debtIssueTotals.all)} in all. The Town issued
        no new debt during 2025 and retired {usd(debtProfile.principalPaid2025.bonds + debtProfile.principalPaid2025.bans)}{' '}
        of principal. Every issue is listed below.
      </PlainCallout>

      <ProvenanceLine
        claimId="capital-debt-outstanding"
        status="official"
        source={debtProfile.source.title}
        asOf={debtProfile.asOf}
        calculation="Statement of Indebtedness and bond repayment schedule; governmental debt is distinguished from water and sewer activity."
        sourceHref={debtProfile.source.url}
        evidenceHref="/sources/"
        evidenceLabel="Review the source library"
      />

      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12, marginBottom: 16 }}>
        <Stat label="Bonds outstanding" value={usd(debtProfile.totalBondedDebt)} sub={`${bonds.length} issues`} />
        <Stat label="Bond Anticipation Notes" value={usd(debtProfile.bondAnticipationNotes)} sub={`${bans.length} notes. In 2026 the Town paid one off and renewed the other.`} accent />
        <Stat label="Approved, not yet in bonds" value={usd(UNISSUED_TOTAL)} sub={`${usd(townHallNote)} of it is the Town Hall note. As of December 31, 2026`} />
        <Stat label="Debt limit used" value={`${debtProfile.debtLimit.debtLimitExhaustedPct}%`} sub={`of ${debtProfile.debtLimit.limitStated ? '' : '~'}${usd(debtProfile.debtLimit.constitutionalDebtLimit)}, as of ${debtProfile.debtLimit.asOf}`} />
        <Stat label="Credit rating" value={debtProfile.moodyRating} sub={`Moody's, ${debtProfile.moodyRatingAsOf}`} />
      </section>

      {/* The itemised list — the heart of the page. */}
      <h2 style={{ color: 'var(--rbl-title)' }}>Every bond and note, one by one</h2>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, marginTop: 0, maxWidth: 900 }}>
        Balances are as of {debtProfile.asOf}, from the Town&apos;s Statement of Indebtedness. It doesn&apos;t print interest
        rates or formal issue names. The two notes&apos; rates are from the 2025 audit, and the bonds&apos; are from the one a year
        earlier. Sorted largest balance first. For what the money bought, see{' '}
        <a href={`${base}/capital-spending/`} style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>capital spending, 2019 to 2025</a>.
      </p>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, marginTop: 0, maxWidth: 900 }}>
        Bonds and notes the Town sells to investors are also recorded on{' '}
        <a href={debtProfile.emma.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>
          EMMA ↗
        </a>
        , the public record the Municipal Securities Rulemaking Board keeps for investors: the official statement for
        each sale, with every maturity, its interest rate and CUSIP number; the reports the Town files for bondholders
        each year; and recent trade prices. The Environmental Facilities Corporation bonds are the State agency&apos;s
        own, so they are listed under it, not the Town.
      </p>

      <section style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
        {debtIssues.map((d) => {
          const isBan = d.kind === 'ban'
          return (
            <article key={`${d.purpose}-${d.issued}`} style={{
              ...card, padding: 18,
              borderColor: isBan ? 'var(--rbl-warn-border)' : 'var(--rbl-accent-border)',
            }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap', marginBottom: 4 }}>
                <span style={{
                  fontSize: 13, fontWeight: 700, 
                  padding: '2px 7px', borderRadius: 5,
                  background: isBan ? 'var(--rbl-warn-bg)' : 'var(--rbl-info-bg)',
                  color: isBan ? 'var(--rbl-warn-strong)' : 'var(--rbl-info-text)',
                  border: `1px solid ${isBan ? 'var(--rbl-warn-border)' : 'var(--rbl-info-border)'}`,
                }}>
                  {isBan ? 'Bond Anticipation Note' : 'Bond'}
                </span>
                <strong style={{ color: 'var(--rbl-title)', fontSize: 17 }}>{d.purpose}</strong>
                <span style={{ marginLeft: 'auto', color: 'var(--rbl-title)', fontSize: 21, fontWeight: 900 }}>{usd(d.outstanding)}</span>
              </div>

              {d.issueName && (
                <div style={{ color: 'var(--rbl-text-sub)', fontSize: 13.2, marginBottom: 6 }}>{d.issueName}</div>
              )}

              {/* Share-of-total bar: one glance tells you which issues dominate. */}
              <div style={{ height: 7, borderRadius: 4, background: 'var(--rbl-track)', overflow: 'hidden', margin: '8px 0 10px' }}>
                <div style={{
                  width: `${(d.outstanding / maxOutstanding) * 100}%`, height: '100%',
                  background: isBan ? 'var(--rbl-fill-warn)' : 'var(--rbl-fill-accent)',
                }} />
              </div>

              <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(126px,1fr))', gap: 10, margin: 0 }}>
                <Field term="Interest rate" value={d.rate ?? 'Not disclosed'} />
                <Field term="Issued" value={day(d.issued)} />
                <Field term={isBan ? 'Matured' : 'Final maturity'} value={day(d.matures)} />
                <Field term="Paid during 2025" value={d.principalPaid2025 === 0 ? 'None' : usd(d.principalPaid2025)} />
                <Field term="Balance a year earlier" value={usd(d.beginning2025)} />
              </dl>

              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.4, marginTop: 10 }}>
                {ACTIVITY_LABEL[d.activity]}
                {d.split && `: ${usd(d.split.governmental)} governmental, ${usd(d.split.businessType)} water/sewer at ${debtProfile.splitAsOf}.`}
              </div>

              {d.note && (
                <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.55, margin: '8px 0 0' }}>{d.note}</p>
              )}
            </article>
          )
        })}
      </section>

      {/* Both notes matured during 2026 — the balance sheet alone would hide that. */}
      <section style={{ ...card, marginBottom: 18, background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)' }}>
        <h2 style={{ marginTop: 0, marginBottom: 4, color: 'var(--rbl-note-text)', fontSize: 22 }}>What has happened since</h2>
        <p style={{ color: 'var(--rbl-note-text)', fontSize: 14.8, lineHeight: 1.6, marginTop: 0 }}>
          The balances above are a photograph taken on {debtProfile.asOf}. Both bond anticipation notes reached their
          maturity dates during 2026, the Board has voted to pay debt down, and it has authorized new borrowing, so
          here is what the Town&apos;s own record shows after the shutter closed, as of {sinceBalanceSheet.asOf}.
        </p>
        <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
          {sinceBalanceSheet.events.map((e) => (
            <li key={`${e.date}-${e.what}`} style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-warn-border)', borderRadius: 10, padding: '11px 14px' }}>
              <div style={{ color: 'var(--rbl-badge)', fontSize: 13.5, fontWeight: 700 }}>{e.date}</div>
              <strong style={{ color: 'var(--rbl-title)', fontSize: 14.8, display: 'block', margin: '2px 0 3px' }}>{e.what}</strong>
              <div style={{ color: 'var(--rbl-text-body)', fontSize: 13.5, lineHeight: 1.55 }}>{e.why}</div>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12, marginTop: 4 }}>{e.source}</div>
            </li>
          ))}
        </ol>
        <p style={{ color: 'var(--rbl-note-text)', fontSize: 13.4, lineHeight: 1.6, marginBottom: 0, marginTop: 12, fontWeight: 600 }}>
          {sinceBalanceSheet.caveat}
        </p>
      </section>

      <section id="plan-2027" data-debt-plan-2027 style={{ ...card, marginBottom: 18, scrollMarginTop: 16 }}>
        <h2 style={{ marginTop: 0, marginBottom: 4, color: 'var(--rbl-title)', fontSize: 21 }}>What the 2027 budget plans to pay</h2>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, marginTop: 0 }}>
          The repayment schedule below was printed as of {debtProfile.asOf}, before the 2026 pay-downs. The 2027
          budget is the newer record (the Board’s amendments left debt service unchanged, so the Tentative, the Preliminary and the adopted budget agree): it budgets {usd(debtPlan2027.bonds.principal.tentative2027)} of bond principal, against{' '}
          {usd(debtPlan2027.schedule[2027].principal)} on the schedule, {usd(principalBelowSchedule)} less. That is the size of
          change the July pay-down of the 2018 refunding bonds would make; the budget does not itemise it by issue.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={{ padding: '8px 10px' }}>Payment</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>2026 adopted</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>2027 Tentative</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>2027 on the AFR schedule</th>
              </tr>
            </thead>
            <tbody>
              {[
                { label: 'Bond principal', a: debtPlan2027.bonds.principal.adopted2026, t: debtPlan2027.bonds.principal.tentative2027, s: usd(debtPlan2027.schedule[2027].principal) },
                { label: 'Bond interest', a: debtPlan2027.bonds.interest.adopted2026, t: debtPlan2027.bonds.interest.tentative2027, s: usd(debtPlan2027.schedule[2027].interest) },
                { label: 'Note principal', a: debtPlan2027.notes.principal.adopted2026, t: debtPlan2027.notes.principal.tentative2027, s: 'Not scheduled' },
                { label: 'Note interest', a: debtPlan2027.notes.interest.adopted2026, t: debtPlan2027.notes.interest.tentative2027, s: 'Not scheduled' },
              ].map((r) => (
                <tr key={r.label} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--rbl-title)' }}><span>{r.label}</span></td>
                  <td data-label="2026 adopted" style={{ padding: '8px 10px', textAlign: 'right' }}><span>{usd(r.a)}</span></td>
                  <td data-label="2027 Tentative" style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }}><span>{usd(r.t)}</span></td>
                  <td data-label="2027 on the AFR schedule" style={{ padding: '8px 10px', textAlign: 'right' }}><span>{r.s}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.8, lineHeight: 1.6, marginBottom: 0 }}>
          Bond principal by fund in the Tentative:{' '}
          {debtPlan2027.bonds.principal.byFund.filter((f) => f.tentative > 0).map((f) => `${f.fund} ${usd(f.tentative)}`).join(', ')}. The
          notes have no schedule because they are renewed year to year. The Town Hall note was renewed at {usd(LAST_NOTE.amount)} on{' '}
          {longDay(LAST_NOTE.sold)}, at {(LAST_NOTE.rate * 100).toFixed(2)}%, and is due on {longDay(LAST_NOTE.due)}, with about{' '}
          {usd(LAST_NOTE.amount * LAST_NOTE.rate)} of interest. The 2027 budget has {usd(debtPlan2027.notes.interest.tentative2027)} for note
          interest and {usd(debtPlan2027.notes.principal.tentative2027)} for principal, so it expects to renew the other{' '}
          {usd(LAST_NOTE.amount - debtPlan2027.notes.principal.tentative2027)}. Bonds must replace the note by February 2028. Figures are the 2027 Budget Supplement&apos;s lines, which add up to the Tentative to the dollar.
        </p>
      </section>

      <section id="unissued" data-unissued data-dollars="none" style={{ ...card, marginBottom: 18, scrollMarginTop: 16 }}>
        <h2 style={{ marginTop: 0, marginBottom: 6, color: 'var(--rbl-title)', fontSize: 21 }}>Approved, but not yet in bonds</h2>
        <p style={prose}>
          The Board approves a borrowing first. The bonds are sold later, sometimes years later. The Town’s own list of what is still waiting is in
          the <a href={packetUrl} target="_blank" rel="noopener noreferrer" style={link}>draft agenda for January 5, 2027 ↗</a> (page {PACKET.schedulePage}). It has {UNISSUED.length} lines
          for December 31, 2026. The Town prints no total. They add up to <strong>{usd(UNISSUED_TOTAL)}</strong>.
        </p>
        <p style={prose}>
          The list marks one line as borrowed already: {usd(townHallNote)} for Town Hall, on a short-term note. The other <strong>{usd(NOT_BORROWED)}</strong> is
          permission, not debt.
        </p>
        <table className="rbl-stack" style={{ width: '100%', maxWidth: 820, borderCollapse: 'collapse', fontSize: 14.5 }}>
          <caption className="rbl-sr-only">Borrowing the Board has approved that is not in bonds, by what it is for, December 31, 2026</caption>
          <thead>
            <tr>
              <th scope="col" style={{ ...cellHead, textAlign: 'left' }}>What it is for</th>
              <th scope="col" style={cellHead}>Not yet in bonds</th>
            </tr>
          </thead>
          <tbody>
            {WAITING.map((w) => (
              <tr key={w.use}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 400 }}>
                  <strong style={{ color: 'var(--rbl-title)' }}>{w.what}</strong>
                  <span style={{ display: 'block', color: 'var(--rbl-text-muted)', fontSize: 13.5, lineHeight: 1.5, maxWidth: '64ch' }}>{w.detail}</span>
                </th>
                <td data-label="Not yet in bonds" style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}>{usd(byUse(w.use))}</td>
              </tr>
            ))}
            <tr>
              <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 800, color: 'var(--rbl-title)' }}>In all</th>
              <td data-label="Not yet in bonds" style={{ ...cell, fontWeight: 800, color: 'var(--rbl-title)' }}>{usd(UNISSUED_TOTAL)}</td>
            </tr>
          </tbody>
        </table>
        <details className="rbl-more" style={{ margin: '12px 0' }}>
          <summary>All {UNISSUED.length} lines, in the Town’s words</summary>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, marginTop: 8 }}>
            <thead>
              <tr>
                <th scope="col" style={{ ...cellHead, textAlign: 'left' }}>Purpose</th>
                <th scope="col" style={cellHead}>Approved</th>
                <th scope="col" style={cellHead}>Resolution</th>
                <th scope="col" style={cellHead}>Expires</th>
                <th scope="col" style={cellHead}>Bond counsel</th>
                <th scope="col" style={cellHead}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {UNISSUED.map((u) => (
                <tr key={`${u.resolution}-${u.purpose}`}>
                  <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 600, color: 'var(--rbl-title)' }}>{u.purpose}</th>
                  <td data-label="Approved" style={cell}>{day(u.authorized)}</td>
                  <td data-label="Resolution" style={cell}>{u.resolution}</td>
                  <td data-label="Expires" style={cell}>{u.expires}</td>
                  <td data-label="Bond counsel" style={cell}>{u.counsel}</td>
                  <td data-label="Amount" style={{ ...cell, fontWeight: 700 }}>{usd(u.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <p style={prose}>
          <strong>It ties to the audit, to the dollar.</strong> The 2025 audit counted {usd(TIES.audited)}. The Board approved {usd(TIES.approved2026)} more in 2026, and
          the Town paid {usd(TIES.paid2026.townHall + TIES.paid2026.townSquare)} on its two notes. At the end of {EARLIER[0].year} the balance was {usd(EARLIER[0].amount)}.
        </p>
        <h3 style={{ margin: '18px 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>Who is expected to pay for the ambulance building</h3>
        <p style={prose}>
          The Board’s order of September 1, 2026 (Resolution 2026-833) put up to {usd(byUse('ambulance'))} of bonds toward a $14,100,000 building. Charges on property
          in the ambulance district back them. But the order said “it is expected that funds received by the Town from the Lessee pursuant to the
          Lease Agreement shall be sufficient to pay debt service.” The lessee is the ambulance corps, which was also to bring the other
          $6,000,000 from private funding.
        </p>
        <p style={{ ...prose, marginBottom: 0 }}>
          The bond resolution for the same amounts {statusWithVerb(votes.ambulance)}. The draft names the charges on property. It doesn’t mention
          the lease payments, and it calls the $6,000,000 “available funds.” This site can’t tell whether the plan has changed or only the wording.
          Residents can ask the Board to say who is expected to pay. More on the{' '}
          <a href={`${base}/rvac-funding/`} style={link}>ambulance corps’ funding</a>.
        </p>
      </section>

      <section data-conduit-debt style={{ ...card, marginBottom: 18 }}>
        <h3 style={{ marginTop: 0, marginBottom: 6, color: 'var(--rbl-title)', fontSize: 17 }}>Bonds with Riverhead’s name on them that the Town does not owe</h3>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
          The Riverhead Industrial Development Agency had {conduitDebt.ida.bonds} industrial revenue bond outstanding ({usd(conduitDebt.ida.principal)})
          and its local development corporation {conduitDebt.ldc.bonds} ({usd(conduitDebt.ldc.principal)}) at {conduitDebt.asOf}. They finance private
          facilities and are repaid by the businesses. The audit: “{conduitDebt.quote}” None of it is in the totals on this page.{' '}
          <a href={conduitDebt.source.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>
            {conduitDebt.source.title}, {conduitDebt.source.detail} ↗
          </a>
        </p>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>Bonds and notes are less than a third of it</h2>
      <section style={{ ...card, marginBottom: 18 }}>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 15, lineHeight: 1.65, marginTop: 0 }}>
          Everything above this point is money the Town borrowed. It is the part that gets talked about, and at{' '}
          {usd(debtIssueTotals.all)} it is also the part the Town has been paying down. But borrowing is not the
          largest promise on the books. The Comptroller&apos;s Schedule of Non-Current Government Liabilities adds up
          everything the Town owes beyond this year, and the total is{' '}
          <strong>{usd(longTermObligationsTotal[2025])}</strong>, with retiree health insurance alone larger than all
          the bonds, notes, pension and accrued leave put together.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 560 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', fontSize: 13.5 }}>
                <th style={{ padding: '8px 10px' }}>What the Town owes</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>Dec 31, 2025</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>Dec 31, 2024</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>Dec 31, 2023</th>
              </tr>
            </thead>
            <tbody>
              {longTermObligations.map((o) => (
                <tr key={o.account} style={{ borderTop: '1px solid var(--rbl-border-subtle)' }}>
                  <td style={{ padding: '9px 10px' }}>
                    <strong style={{ color: 'var(--rbl-title)' }}>{o.label}</strong>
                    {o.note && (
                      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.6, lineHeight: 1.5, marginTop: 3 }}>{o.note}</div>
                    )}
                  </td>
                  <td style={{ padding: '9px 10px', textAlign: 'right', fontWeight: 800, color: 'var(--rbl-title)', whiteSpace: 'nowrap' }}>{usd(o.values[2025])}</td>
                  <td style={{ padding: '9px 10px', textAlign: 'right', color: 'var(--rbl-text-muted)', whiteSpace: 'nowrap' }}>{usd(o.values[2024])}</td>
                  <td style={{ padding: '9px 10px', textAlign: 'right', color: 'var(--rbl-text-muted)', whiteSpace: 'nowrap' }}>{usd(o.values[2023])}</td>
                </tr>
              ))}
              <tr style={{ borderTop: '2px solid var(--rbl-border-subtle)' }}>
                <td style={{ padding: '10px', fontWeight: 900, color: 'var(--rbl-title)' }}>Total long-term obligations</td>
                <td style={{ padding: '10px', textAlign: 'right', fontWeight: 900, color: 'var(--rbl-title)', whiteSpace: 'nowrap' }}>{usd(longTermObligationsTotal[2025])}</td>
                <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700, color: 'var(--rbl-text-muted)', whiteSpace: 'nowrap' }}>{usd(longTermObligationsTotal[2024])}</td>
                <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700, color: 'var(--rbl-text-muted)', whiteSpace: 'nowrap' }}>{usd(longTermObligationsTotal[2023])}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.6, marginBottom: 0, marginTop: 12 }}>
          Governmental activities only: the water and sewer enterprises carry their own share, which is why the bond
          line here ({usd(longTermObligations.find((o) => o.account === '628')!.values[2025])}) is smaller than the{' '}
          {usd(debtProfile.totalBondedDebt)} of bonds itemised above. Source: {debtProfile.source.title}, Schedule W.
        </p>
      </section>

      <section style={{ ...card, marginBottom: 18 }}>
        <h3 style={{ marginTop: 0, marginBottom: 6, color: 'var(--rbl-title)', fontSize: 18 }}>
          Why the retiree-health number jumps around
        </h3>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 14.6, lineHeight: 1.65, marginTop: 0 }}>
          {opebLiability.whyItMoves}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10, marginTop: 12 }}>
          {opebLiability.series.map((y) => (
            <div key={y.asOf} style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ color: 'var(--rbl-badge)', fontSize: 13.5, fontWeight: 700 }}>{y.asOf}</div>
              <div style={{ color: 'var(--rbl-title)', fontSize: 19, fontWeight: 900, marginTop: 3 }}>{usd(y.governmental)}</div>
              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.4, lineHeight: 1.5, marginTop: 2 }}>
                {y.discountRate != null ? `Discount rate ${y.discountRate.toFixed(2)}%` : 'Discount rate not yet published'}
                {y.total != null && <> · {usd(y.total)} including water &amp; sewer</>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>What&apos;s already on the books</h2>
      <LineChart
        title="Debt service per year, as currently scheduled"
        lede="Principal and interest on the bonds already issued, year by year through final maturity. The cliff after 2039 is the interest-free EFC sewer bond running on alone at $111,040 a year until 2053."
        categories={debtProfile.amortization.map((r) => String(r.year))}
        series={[
          { label: 'Principal', color: 'var(--rbl-series-blue)', values: debtProfile.amortization.map((r) => r.principal) },
          { label: 'Interest', color: 'var(--rbl-series-gold)', values: debtProfile.amortization.map((r) => r.interest) },
        ]}
        format={(n) => `$${(n / 1e6).toFixed(1)}M`}
        source={`${debtProfile.source.title}: ${debtProfile.source.detail}.`}
      />

      <section style={{ ...card, marginBottom: 18 }}>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, marginTop: 0 }}>
          Future principal and interest on all of the Town&apos;s bonds, governmental and business-type combined. Bars
          show principal (dark) and interest (gold). Years through 2039 are shown; the flat $111,040-a-year tail
          continues to 2053 and is folded into the total.
        </p>
        <div style={{ display: 'grid', gap: 8 }}>
          {(() => {
            const maxAmort = Math.max(...nearTermAmort.map((r) => r.principal + r.interest))
            return nearTermAmort.map((r) => {
              const total = r.principal + r.interest
              return (
                <div key={r.year} style={{ display: 'grid', gridTemplateColumns: '58px 1fr auto', gap: 10, alignItems: 'center' }}>
                  <span style={{ color: 'var(--rbl-text-body)', fontWeight: 700, fontSize: 13 }}>{r.year}</span>
                  <div style={{ display: 'flex', height: 16, borderRadius: 5, overflow: 'hidden', background: 'var(--rbl-surface-3)', width: `${(total / maxAmort) * 100}%`, minWidth: 40 }}>
                    <div style={{ width: `${(r.principal / total) * 100}%`, background: 'var(--rbl-fill-accent)' }} title={`Principal: ${usd(r.principal)}`} />
                    <div style={{ width: `${(r.interest / total) * 100}%`, background: 'var(--rbl-fill-gold)' }} title={`Interest: ${usd(r.interest)}`} />
                  </div>
                  <span style={{ fontWeight: 800, color: 'var(--rbl-title)', fontSize: 13, textAlign: 'right' }}>{usd(total)}</span>
                </div>
              )
            })
          })()}
          <div style={{ display: 'grid', gridTemplateColumns: '58px 1fr auto', gap: 10, alignItems: 'center', color: 'var(--rbl-text-muted)', fontSize: 12.6 }}>
            <span style={{ fontWeight: 700 }}>2040–53</span>
            <span>fourteen equal payments of {usd(111_040)}, interest-free</span>
            <span style={{ fontWeight: 800, textAlign: 'right' }}>{usd(111_040 * 14)}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '58px 1fr auto', gap: 10, borderTop: '2px solid var(--rbl-border-subtle)', paddingTop: 8, marginTop: 2 }}>
            <span style={{ fontWeight: 900, color: 'var(--rbl-title)', fontSize: 13 }}>Total</span>
            <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12.6 }}>
              {usd(debtProfileTotals.principal)} principal + {usd(debtProfileTotals.interest)} interest
            </span>
            <span style={{ fontWeight: 900, color: 'var(--rbl-title)', fontSize: 13, textAlign: 'right' }}>{usd(debtProfileTotals.principal + debtProfileTotals.interest)}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 14, marginTop: 12, fontSize: 12, color: 'var(--rbl-text-muted)' }}>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--rbl-fill-accent)', marginRight: 5 }} />Principal</span>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--rbl-fill-gold)', marginRight: 5 }} />Interest</span>
        </div>
      </section>

      <section id="cost-of-borrowing" data-borrowing-cost data-dollars="none" style={{ ...card, marginBottom: 18, scrollMarginTop: 16 }}>
        <h2 style={{ marginTop: 0, marginBottom: 6, color: 'var(--rbl-title)', fontSize: 21 }}>What it costs the Town to borrow</h2>
        <p style={prose}>
          Each time the Town borrows, it pays interest, and it pays two firms. Bond counsel is the law firm that vouches for the borrowing. The
          financial advisor helps the Town plan the sale. The <a href={packetUrl} target="_blank" rel="noopener noreferrer" style={link}>January 5, 2027 draft agenda ↗</a> prints
          prices for both (pages 153 and 229 to 232).
        </p>
        <p style={prose}>
          {!isDecided(votes.counsel) && 'The Town’s law firm may change. '}Hiring Orrick, Herrington &amp; Sutcliffe for 2027 to 2029 {statusWithVerb(votes.counsel)}. Hawkins Delafield
          &amp; Wood, the firm for 2025 and 2026, would finish the five projects it already has. The draft doesn’t compare their prices, so here they
          are side by side.
        </p>
        <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14.5 }}>
          <caption className="rbl-sr-only">What five borrowings would cost, at each law firm’s prices</caption>
          <thead>
            <tr>
              <th scope="col" style={{ ...cellHead, textAlign: 'left' }}>The borrowing</th>
              <th scope="col" style={cellHead}>Interest</th>
              <th scope="col" style={cellHead}>Orrick, 2027–2029 prices</th>
              <th scope="col" style={cellHead}>Hawkins, 2026 prices</th>
              <th scope="col" style={cellHead}>Financial advisor, at most</th>
            </tr>
          </thead>
          <tbody>
            {examples.map((e) => (
              <tr key={e.what}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 600, color: 'var(--rbl-title)' }}>{e.what}, at {(e.rate * 100).toFixed(2)}%</th>
                <td data-label="Interest" style={cell}>{usd(e.interest)}</td>
                <td data-label="Orrick" style={cell}>{usd(e.orrick)}</td>
                <td data-label="Hawkins" style={cell}>{usd(e.hawkins)}</td>
                <td data-label="Financial advisor, at most" style={cell}>{e.advisor === null ? 'No price listed' : usd(e.advisor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ ...prose, marginTop: 14 }}>
          <strong>Interest is nearly all of the cost.</strong> Orrick’s prices are {Math.min(...ratios).toFixed(1)} to {Math.max(...ratios).toFixed(1)} times Hawkins’s
          in these examples. Hawkins’s fee stops at $10,000 for a public bond sale and $5,000 for a note or a private sale, however much is
          borrowed. Orrick’s keeps rising with the amount. Orrick’s list rules out hourly charges, and Hawkins’s allows $215 an hour for unusual
          matters. For scale, a tenth of a percentage point of interest on the Town Hall note is {usd(townHallNote / 1000)} a year.
        </p>

        <h3 style={{ margin: '18px 0 8px', color: 'var(--rbl-title)', fontSize: 17 }}>Work out a borrowing</h3>
        <BorrowingCost
          noteRate={LAST_NOTE.rate}
          bondRate={BOND_RATE}
          bondYears={20}
          presets={[
            { name: 'Town Hall note', amount: townHallNote, kind: 'ban' },
            { name: 'Sewer plant', amount: byUse('biosolids'), kind: 'bond' },
            { name: 'Ambulance building', amount: byUse('ambulance'), kind: 'bond' },
            { name: 'Justice Court', amount: byUse('court'), kind: 'bond' },
          ]}
        />

        <h3 style={{ margin: '22px 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>What the Town Hall note has cost so far</h3>
        <p style={prose}>
          The Town bought its Town Hall in 2023 with a one-year note, and has sold a new note each February since. The interest comes to
          about {usd(TOWN_HALL_INTEREST)}. Buyers paid {usd(TOWN_HALL_PREMIUM)} more than the notes’ face value, which the Town keeps, so the
          net cost is about <strong>{usd(TOWN_HALL_INTEREST - TOWN_HALL_PREMIUM)}</strong>, plus the fees. The latest note is due {longDay(LAST_NOTE.due)}.
        </p>
        <table className="rbl-stack" style={{ width: '100%', maxWidth: 720, borderCollapse: 'collapse', fontSize: 14.5 }}>
          <caption className="rbl-sr-only">Each Town Hall note, with its interest rate and a year’s interest</caption>
          <thead>
            <tr>
              <th scope="col" style={{ ...cellHead, textAlign: 'left' }}>Sold</th>
              <th scope="col" style={cellHead}>Amount</th>
              <th scope="col" style={cellHead}>Rate</th>
              <th scope="col" style={cellHead}>A year’s interest</th>
              <th scope="col" style={cellHead}>Paid above face value</th>
            </tr>
          </thead>
          <tbody>
            {TOWN_HALL_NOTES.map((n) => (
              <tr key={n.sold}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 600, color: 'var(--rbl-title)' }}>{longDay(n.sold)}</th>
                <td data-label="Amount" style={cell}>{usd(n.amount)}</td>
                <td data-label="Rate" style={cell}>{(n.rate * 100).toFixed(2)}%</td>
                <td data-label="A year’s interest" style={cell}>{usd(n.amount * n.rate)}</td>
                <td data-label="Paid above face value" style={cell}>{usd(n.premium)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <details className="rbl-more" style={{ marginTop: 14 }}>
          <summary>What these figures count, and what they leave out</summary>
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, color: 'var(--rbl-text-body)', fontSize: 14.5, lineHeight: 1.6, maxWidth: '78ch' }}>
            <li><strong>Rates.</strong> Notes use the Town Hall note’s rate from {longDay(LAST_NOTE.sold)}. Bonds use {(BOND_RATE * 100).toFixed(0)}%, the highest rate on the Town’s newest bonds, sold in December 2024. The next sale’s rate isn’t known until it happens.</li>
            <li><strong>Bonds.</strong> Interest assumes even yearly payments.</li>
            <li><strong>Bond counsel.</strong> A public sale includes the firm’s charges for reviewing the official statement, the disclosure papers and, at Orrick, the tax papers. A private sale includes only Orrick’s tax review.</li>
            <li><strong>Hawkins’s maximum.</strong> Its list says “the above calculation” is limited, which is read here as the whole fee. If the limit covers only the part that grows with the amount, add up to $3,000 for bonds or $700 for a note.</li>
            <li><strong>Left out.</strong> These figures leave out the rating agency’s fee, printing and legal notices, and a one-time charge for writing each bond resolution ($260 at Orrick, $300 at Hawkins).</li>
            <li><strong>Cash-flow notes.</strong> The Town’s audits for 2019, 2020 and 2022 to 2025 show no tax, revenue or budget notes, so those prices are only a what-if. The 2021 audit is a scan, and only parts of it could be read.</li>
            <li><strong>Sources.</strong> Orrick’s list is on pages 229 to 232 of the January 5, 2027 draft packet, and the advisor’s, Munistat Services, on page 153. Hawkins’s was adopted January 6, 2026 (Resolution 2026-37, pages 118 and 119 of that packet). The Town Hall notes are in the “subsequent events” note of the 2022, 2023, 2024 and 2025 audits.</li>
          </ul>
        </details>
      </section>

      <h2 style={{ color: 'var(--rbl-title)' }}>Bond now, or a note first?</h2>
      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, marginTop: 0, marginBottom: 12 }}>
        The rate fields below are assumptions you set, not a quoted Town borrowing rate. Nobody, including the Town,
        knows what a future bond or BAN would price at until it&apos;s actually sold; this shows the mechanics of the
        tradeoff, not a prediction.
      </p>
      <CapitalDebtCalculator />

      <section style={{ ...card, marginTop: 18 }}>
        <h3 style={{ marginTop: 0, color: 'var(--rbl-title)', fontSize: 16 }}>Where these figures come from</h3>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.6, marginTop: 0 }}>
          Balances, issue and maturity dates, and the repayment schedule: <strong>{debtProfile.source.title}</strong>,{' '}
          {debtProfile.source.detail}. Interest rates, formal issue names and the governmental/water-sewer split:{' '}
          <strong>{debtProfile.auditSource.title}</strong>, {debtProfile.auditSource.detail}, one year older than the
          balances. The approved borrowing that isn’t in bonds yet: the January 5, 2027 draft agenda. The debt limit:{' '}
          <a href={debtProfile.debtLimit.source.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>
            {debtProfile.debtLimit.source.title}
          </a>
          , {debtProfile.debtLimit.source.detail}. The 2025 audit also confirms the bond and note totals above.
          Official statements, the Town&apos;s filings for bondholders, and trades:{' '}
          <a href={debtProfile.emma.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>
            {debtProfile.emma.title}
          </a>
          . It is linked, not copied: EMMA&apos;s terms of use forbid systematically copying it, and no figure on this page comes from it.
        </p>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.4, lineHeight: 1.6 }}>
          Only governmental debt counts toward the constitutional limit; water and sewer district debt is excluded by
          statute. The audit reports {usd(debtProfile.debtLimit.debtSubjectToLimit)} subject to the limit at{' '}
          {debtProfile.debtLimit.asOf}: {debtProfile.debtLimit.debtLimitExhaustedPct}% of a{' '}
          {usd(debtProfile.debtLimit.constitutionalDebtLimit)} limit. A year earlier it was{' '}
          {debtProfile.debtLimit.priorYear.debtLimitExhaustedPct}% ({usd(debtProfile.debtLimit.priorYear.debtSubjectToLimit)}),
          counted the same way, so the decline is real: less debt, against a limit that grows with property values. The
          2024 figure&apos;s own jump from {debtProfile.debtLimit.basisChange.debtLimitExhaustedPct}% at{' '}
          {debtProfile.debtLimit.basisChange.asOf}, was not new borrowing: the earlier audit counted bonds only, the
          later one the two BANs as well.
        </p>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginBottom: 0 }}>
          Verify against the official filings before relying on any of it. Read the source:{' '}
          <a href={debtProfile.source.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>
            2025 Annual Financial Report ↗
          </a>
        </p>
      </section>
    </PageShell>
  )
}

function Field({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt style={{ color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 700 }}>{term}</dt>
      <dd style={{ margin: '1px 0 0', color: 'var(--rbl-text-strong)', fontSize: 13.4, fontWeight: 700 }}>{value}</dd>
    </div>
  )
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, fontWeight: 700 }}>{label}</div>
      <div style={{ color: accent ? 'var(--rbl-warn)' : 'var(--rbl-title)', fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>{value}</div>
      {sub && <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5 }}>{sub}</div>}
    </div>
  )
}
