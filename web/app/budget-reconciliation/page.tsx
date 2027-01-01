import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { LineTable, ReviewQueue } from '../../components/BudgetReconciliation'
import {
  CHANGED_OPERATING, FUNDS, LEDGER, LINES, OTHER_FUNDS, QUEUE, QUEUE_KINDS, TO_CHECK, TOTALS, fundName, queueCount,
} from '../../lib/budget-reconciliation'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const th = { textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--rbl-border)', color: 'var(--rbl-text-strong)', fontWeight: 700, verticalAlign: 'bottom' } as const
const td = { padding: '8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const

const dollars = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`
const signed = (n: number) => (Math.round(n) === 0 ? '$0' : `${n > 0 ? '+' : '−'}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`)
const millions = (n: number) => `$${(n / 1e6).toFixed(1)} million`
const pct = (part: number, whole: number) => `${part >= 0 ? '+' : '−'}${Math.abs((part / whole) * 100).toFixed(1)}%`
const toCheckParts = [
  ['unread', 'resolution could not be applied', 'resolutions could not be applied'],
  ['mismatch', 'disagrees with its own fiscal impact statement', 'disagree with their own fiscal impact statement'],
  ['misprint', 'prints an account number differently from the budget', 'print an account number differently from the budget'],
  ['amends', 'amends an earlier resolution', 'amend an earlier resolution'],
  ['below-zero', 'budget line is below zero', 'budget lines are below zero'],
] as const
const listWords = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const checkList = listWords(toCheckParts.filter(([k]) => queueCount(k) > 0).map(([k, one, many]) => `${queueCount(k)} ${queueCount(k) === 1 ? one : many}`))
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

const c = LEDGER.counts
const general = FUNDS.find((f) => f.fund === 'A01')!
const biggestOther = [...OTHER_FUNDS].sort((a, b) => Math.abs(b.appropriationChange) - Math.abs(a.appropriationChange))[0]
const maxShare = Math.max(...CHANGED_OPERATING.map((f) => Math.abs(f.appropriationChange / f.adoptedAppropriations)))

export const metadata = {
  title: 'Budget Reconciliation',
  description: `The 2026 adopted budget beside the same budget with every resolution the Town Board adopted to change it applied, fund by fund and line by line, with a list of resolutions that may need a second look.`,
}

function Tile({ value, label, note }: { value: string; label: string; note: string }) {
  return (
    <div style={{ border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14, background: 'var(--rbl-surface)' }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--rbl-title)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>{value}</div>
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--rbl-text-strong)', marginTop: 4 }}>{label}</div>
      <div style={{ ...help, marginTop: 4 }}>{note}</div>
    </div>
  )
}

export default function BudgetReconciliationPage() {
  return (
    <PageShell contents
      title="Budget reconciliation"
      subtitle={`Compare the ${LEDGER.year} adopted budget with the same budget once every resolution the Town Board adopted to change it is applied, through the ${longDate(LEDGER.through!)} meeting.`}
    >
      <PlainCallout
        tips={[
          { label: 'Adopted budget', text: `this is the spending plan the Board adopted for ${LEDGER.year}, line by line, as the Town’s 2027 Budget Supplement prints it.` },
          { label: 'Amended budget', text: 'it is the adopted budget plus every change the Board has voted on since. It is this site’s running total, not a Town document.' },
          { label: 'Reconcile', text: 'to reconcile is to check that the two agree once every change is counted, and to find the changes that do not add up.' },
        ]}
      >
        During the year the Board changes the budget by resolution: it accepts a grant, uses savings, borrows for a project or moves
        money between lines. Each of those resolutions prints a table of accounts, “from” and “to”. This page applies every adopted
        table to the adopted budget, so you can see where each fund stands now and which resolutions may need a second look. The
        figures are this site’s reading of the Town’s records, not an official amended budget; check a figure against its resolution
        before relying on it.
      </PlainCallout>

      <section aria-labelledby="summary" style={{ marginBottom: 16 }}>
        <h2 id="summary" style={{ ...h2, position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Summary</h2>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))' }}>
          <Tile value={String(c.applied)} label="Resolutions applied" note={`${c.accountsChanged} budget lines changed.`} />
          <Tile value={signed(TOTALS.change)} label="Added to operating budgets" note={`${pct(TOTALS.change, TOTALS.adopted)} on the ${millions(TOTALS.adopted)} adopted across ${CHANGED_OPERATING.length} funds.`} />
          <Tile value={signed(general.appropriationChange)} label="General Fund spending" note={`${dollars(general.adoptedAppropriations)} adopted, ${dollars(general.amendedAppropriations)} amended.`} />
          <Tile value={String(TO_CHECK)} label="Items to check" note="Resolutions the ledger could not apply, or that disagree with their own statement." />
        </div>
      </section>

      <section style={card} aria-labelledby="funds">
        <h2 id="funds" style={h2}>Fund by fund</h2>
        <p style={prose}>
          Spending is each fund’s appropriations; revenue is what pays for them, including savings the Board puts to use. When a
          resolution moves money from one fund to another, the paying fund’s added revenue is not matched by added spending in the
          same fund, so the last column is not zero. Those funds are listed in the review queue below.
        </p>
        <div data-scroll-region role="region" tabIndex={0} aria-label="Operating funds, adopted and amended" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 700 }}>
            <thead>
              <tr>
                <th scope="col" style={th}>Fund</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Adopted spending</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Change</th>
                <th scope="col" style={{ ...th, width: 130 }}>Share of adopted</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Amended spending</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Revenue minus spending added</th>
              </tr>
            </thead>
            <tbody>
              {CHANGED_OPERATING.map((f) => {
                const share = f.appropriationChange / f.adoptedAppropriations
                return (
                  <tr key={f.fund}>
                    <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{f.name} <span style={{ ...help, fontWeight: 400 }}>{f.fund}</span></th>
                    <td style={num}>{dollars(f.adoptedAppropriations)}</td>
                    <td style={num}>{signed(f.appropriationChange)}</td>
                    <td style={{ ...td, verticalAlign: 'middle' }}>
                      <div title={pct(f.appropriationChange, f.adoptedAppropriations)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div aria-hidden="true" style={{ flex: '0 0 70px', height: 8, background: 'var(--rbl-border-subtle)', borderRadius: 4 }}>
                          <div style={{ width: `${Math.max(2, (Math.abs(share) / maxShare) * 100)}%`, height: 8, borderRadius: 4, background: 'var(--rbl-series-blue)' }} />
                        </div>
                        <span style={{ ...help, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{pct(f.appropriationChange, f.adoptedAppropriations)}</span>
                      </div>
                    </td>
                    <td style={num}>{dollars(f.amendedAppropriations)}</td>
                    <td style={num}>{signed(f.gap)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p style={{ ...help, margin: '10px 0 0' }}>
          Funds not shown had no change. Capital and other funds outside the operating budget ({OTHER_FUNDS.map((f) => f.fund).join(', ')}) are not in the
          adopted budget, so this page shows only what {LEDGER.year} resolutions added to them: {signed(TOTALS.otherFundsChange)} in spending, the
          largest part in the {fundName(biggestOther.fund)} ({signed(biggestOther.appropriationChange)}). Some of those projects were
          created this year, so their whole budget is in that figure. They appear in the line table below with “include capital funds”, or by
          picking the fund.
        </p>
      </section>

      <section style={card} aria-labelledby="queue">
        <h2 id="queue" style={h2}>Resolutions to check</h2>
        <p style={prose}>
          These are the places where the record does not reconcile on its own. {TO_CHECK} items may need a correction or a closer
          reading: {checkList}. The rest are listed so you can see how the ledger handled them. A listing here is not a finding that anything
          is wrong.
        </p>
        <ReviewQueue items={QUEUE} kinds={QUEUE_KINDS} base={base} />
      </section>

      <section style={card} aria-labelledby="lines">
        <h2 id="lines" style={h2}>Every line that changed</h2>
        <p style={prose}>Each budget line the year’s resolutions touched, with the adopted figure, the change and the resolutions that made it.</p>
        <LineTable lines={LINES} funds={FUNDS.map((f) => ({ code: f.fund, name: f.name }))} base={base} />
      </section>

      <section style={card} aria-labelledby="how">
        <h2 id="how" style={h2}>How this is built</h2>
        <ul style={{ ...prose, paddingLeft: 20, display: 'grid', gap: 8 }}>
          <li>The starting point is the adopted column of the <a href={LEDGER.baseline.url} style={link}>{LEDGER.baseline.title}</a>: {LEDGER.baseline.lines.toLocaleString('en-US')} lines.
            Each operating fund’s adopted total matches the Town’s 2026 Adopted Budget Summary.</li>
          <li>Each adopted resolution is read from its agenda packet. Where the resolution’s own table and its fiscal impact statement
            differ, the table the Board voted on is used, and the difference is listed above.</li>
          <li>A resolution that replaces an earlier one’s budget adjustments is counted in place of it, never as well.</li>
          <li>Resolutions that change the 2025 budget or the 2027 Preliminary budget are kept out of the {LEDGER.year} figures.</li>
          <li>The ledger is rebuilt each time the site downloads new meeting records. The data is in <a href={`${base}/data/budget-ledger-2026.json`} style={link}>budget-ledger-2026.json</a>.</li>
        </ul>
        <p style={{ ...help, margin: 0 }}>
          Where the money came from (savings, borrowing, grants, fees) is charted on <a href={`${base}/budget-changes/`} style={link}>Budget Changes, Live</a>,
          and savings in detail on <a href={`${base}/fund-balance-draws/`} style={link}>Where the Surplus Went</a>.
        </p>
      </section>
    </PageShell>
  )
}

