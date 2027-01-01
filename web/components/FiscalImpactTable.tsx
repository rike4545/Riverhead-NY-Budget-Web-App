'use client'

import { useMemo, useState } from 'react'
import type { Meeting } from '../lib/meetings'
import type { ResolutionFunding } from '../lib/account-lookup'
import StatementAccounts from './StatementAccounts'
import StatedAmounts, { type StatedAmount } from './StatedAmounts'
import { voteLink } from '../lib/meeting-media'
import { drawsByFund, tableCorrects, type TableLine } from '../lib/fund-balance-lines'

const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 } as const
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)

export type FiscalResolution = {
  number: string | null; seq: number; title: string; category: string
  townFiscalImpact: 'Yes' | 'No'; townTreatment: string
  amount: number | null; note?: string | null
  // Section G of the Town's Fiscal Impact Statement, where the preparer filled
  // it in. Optional: meetings parsed before the sub-account join shipped have no
  // funding block, and those rows render exactly as they did before.
  funding?: ResolutionFunding | null
  // Every dollar figure the resolution's own text states, quoted and labelled,
  // and the largest that reads as the Town paying out. Optional for the same
  // reason as funding.
  statedAmounts?: StatedAmount[]
  statedCost?: number | null
  // Section G naming less than the resolution's own budget table moves.
  statementBelowTable?: { statement: number; table: number } | null
  // The 9999 rows of that table. Where one puts a different figure on a
  // fund's draw than section G, the amount is the table's: the vote is the
  // appropriation (2026-765: $280,000 voted, $150,000 in section G).
  tableFundBalance?: TableLine[] | null
  // Why a hand-curated amount differs from the statement's figure, or is left
  // blank; a blank with a note shows the note, not the stated-cost fallback.
  amountNote?: string | null
  // Whether the preparer (section J) and the Accounting Office (section M)
  // dated the statement. Absent on meetings parsed before it was read.
  signoff?: { preparerDated: boolean; accountingDated: boolean } | null
  realistic: { verdict: string; reason: string; flag: string; evidence?: 'account-code' | 'category' | 'statement-text' | 'resolution-text' | 'adopted-table' }
  vote: { adopted: boolean | null; tag: string | null; ayes: number | null; nays: number | null } | null
}

type VoteDetailState = 'available' | 'pending' | 'omitted' | 'unindexed'

const FLAG_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  understated: { bg: 'var(--rbl-danger-bg)', fg: 'var(--rbl-danger-strong)', label: 'Likely understated' },
  // Only where the Town's account codes or the adopted budget table take money out of fund balance.
  'reserve-draw': { bg: 'var(--rbl-warn-bg)', fg: 'var(--rbl-warn)', label: 'Draws on savings' },
  // The Town said yes, and nothing on its form says otherwise.
  agrees: { bg: 'var(--rbl-surface-3)', fg: 'var(--rbl-text-body)', label: 'Real, as the Town says' },
  // Levy-funded operating money. Real and recurring, but it reaches for no
  // reserve.
  recurring: { bg: 'var(--rbl-surface-3)', fg: 'var(--rbl-text-body)', label: 'Recurring cost' },
  neutral: { bg: 'var(--rbl-info-bg)', fg: 'var(--rbl-info-text)', label: 'Net-neutral' },
  saving: { bg: 'var(--rbl-success-bg)', fg: 'var(--rbl-success-strong)', label: 'Saving' },
  positive: { bg: 'var(--rbl-success-bg)', fg: 'var(--rbl-success-strong)', label: 'Revenue in' },
  fair: { bg: 'var(--rbl-surface-3)', fg: 'var(--rbl-text-body)', label: 'No direct cost' },
  // A warrant is where the cash actually leaves. It is not a correction to the
  // Town's answer — the obligations were committed earlier — so it gets its own
  // label rather than being folded into the understated count.
  disbursement: { bg: 'var(--rbl-info-bg)', fg: 'var(--rbl-info-text)', label: 'Authorizes payment' },
  'small-cost': { bg: 'var(--rbl-surface-3)', fg: 'var(--rbl-text-body)', label: 'Small real cost' },
  // Borrowing is not a draw on surplus. It is debt service on every future levy
  // until the bond matures, which a single-year form has no way to show.
  'future-debt': { bg: 'var(--rbl-warn-bg)', fg: 'var(--rbl-warn-strong)', label: 'Debt on future budgets' },
}

// A read that rests on more than the resolution's category says what it rests on.
const EVIDENCE_BADGE: Record<string, { label: string; title: string }> = {
  'account-code': { label: 'from the account code', title: "Read from the account code the Town wrote in section G, not inferred from the resolution's title." },
  'resolution-text': { label: 'from the resolution', title: 'Read from the resolution’s own words, not inferred from its title.' },
  'adopted-table': { label: 'from the adopted budget table', title: 'Read from the budget table the Board adopted in the resolution, which moves money out of fund balance; section G of the statement names no fund-balance account.' },
}

/** Either kind of correction to the Town's own fiscal-impact answer. */
export function isCorrection(r: { realistic: { flag: string }; townFiscalImpact: string }) {
  return (
    (r.realistic.flag === 'understated' && r.townFiscalImpact === 'No') ||
    r.realistic.flag === 'reserve-draw' ||
    (r.realistic.flag === 'recurring' && r.townFiscalImpact === 'No')
  )
}

function voteLabel(r: FiscalResolution, state: VoteDetailState) {
  if (r.vote) {
    if (r.vote.tag === 'tabled') return 'tabled'
    if (r.vote.adopted === false) return r.vote.ayes != null ? `failed ${r.vote.ayes}-${r.vote.nays ?? 0}` : 'failed'
    if (r.vote.adopted === true) return r.vote.ayes != null ? `adopted ${r.vote.ayes}-${r.vote.nays ?? 0}` : 'adopted'
  }
  if (state === 'omitted') return 'vote detail omitted'
  if (state === 'pending') return 'vote record not yet available'
  if (state === 'unindexed') return 'vote record not indexed'
  return 'vote result unavailable'
}

export default function FiscalImpactTable({ resolutions, meetingRecord, voteDetailState = 'unindexed' }: { resolutions: FiscalResolution[]; meetingRecord?: Meeting | null; voteDetailState?: VoteDetailState }) {
  const [q, setQ] = useState('')
  const [view, setView] = useState<'all' | 'corrections' | 'money' | 'stated' | 'accounts'>('all')
  const query = q.trim().toLowerCase()

  const officialByNumber = useMemo(() => {
    const map = new Map<string, { verified: boolean; sourceUrl?: string }>()
    if (!meetingRecord) return map
    const sources = meetingRecord.officialRecord?.resolutionSources ?? []
    const items = [...(meetingRecord.resolutions ?? []), ...(meetingRecord.docket ?? [])]
    for (const item of items) {
      if (!item.number) continue
      const firstId = item.officialDocumentFileIds?.[0]
      const sourceUrl = firstId == null ? undefined : sources.find((source) => String(source.fileId) === String(firstId))?.sourceUrl
      map.set(item.number, { verified: !!item.officialDocumentVerified, sourceUrl })
    }
    return map
  }, [meetingRecord])

  const rows = useMemo(() => resolutions.filter((r) => {
    if (view === 'corrections' && !isCorrection(r)) return false
    if (view === 'money' && !r.amount) return false
    if (view === 'stated' && !r.statedCost) return false
    if (view === 'accounts' && !r.funding?.accounts?.length) return false
    if (query && !(`${r.number} ${r.title} ${r.category}`.toLowerCase().includes(query))) return false
    return true
  }), [resolutions, view, query])

  const correctionCount = resolutions.filter(isCorrection).length
  const moneyCount = resolutions.filter((r) => r.amount).length
  const statedCount = resolutions.filter((r) => r.statedCost).length
  const accountCount = resolutions.filter((r) => r.funding?.accounts?.length).length

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 12 }}>
      <section style={{ ...card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {([['all', `All ${resolutions.length}`], ['corrections', `Corrections (${correctionCount})`], ...(moneyCount > 0 ? [['money', `Has a dollar figure (${moneyCount})`] as const] : []), ...(statedCount > 0 ? [['stated', `Resolution states a cost (${statedCount})`] as const] : []), ...(accountCount > 0 ? [['accounts', `Names a budget account (${accountCount})`] as const] : [])] as const).map(([v, label]) => (
            <button key={v} aria-pressed={view === v} onClick={() => setView(v)} style={{
              padding: '8px 13px', borderRadius: 9, border: '1px solid', cursor: 'pointer', fontWeight: 800, fontSize: 13.5,
              borderColor: view === v ? 'var(--rbl-accent-border)' : 'var(--rbl-border-strong)', background: view === v ? 'var(--rbl-fill-accent)' : 'var(--rbl-surface)', color: view === v ? 'white' : 'var(--rbl-text-strong)',
            }}>{label}</button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search resolutions" placeholder="Search a resolution # or title…"
          style={{ flex: 1, minWidth: 200, padding: '10px 13px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 15 }} />
      </section>

      <section style={card}>
        <div role="status" style={{ color: 'var(--rbl-text-body)', fontWeight: 700, marginBottom: 8, fontSize: 14 }}>{rows.length} resolutions</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <th style={th}>Res # / decision</th>
                <th style={th}>What it does</th>
                <th style={{ ...th, textAlign: 'center' }}>Town says</th>
                <th style={{ ...th, textAlign: 'right' }}>Amount</th>
                <th style={th}>Realistic read</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const fs = FLAG_STYLE[r.realistic.flag] || FLAG_STYLE.fair
                const eb = r.realistic.evidence ? EVIDENCE_BADGE[r.realistic.evidence] : undefined
                const townNo = r.townFiscalImpact === 'No'
                const official = r.number ? officialByNumber.get(r.number) : undefined
                const watch = meetingRecord ? voteLink(meetingRecord.slug, r.number) : null
                const voted = drawsByFund(r.funding, r.tableFundBalance).filter(tableCorrects)
                // A 9999 line section G priced differently from the table, and
                // one it left blank, which the table prices.
                const votedPriced = voted.filter((d) => d.statement !== null)
                const votedBlank = voted.filter((d) => d.statement === null)
                const statedSum = votedPriced.reduce((n, d) => n + (d.statement as number), 0)
                const blankSum = votedBlank.reduce((n, d) => n + (d.table as number), 0)
                return (
                  <tr key={r.number ?? r.seq} style={{ borderBottom: '1px solid var(--rbl-border-subtle)', verticalAlign: 'top' }}>
                    <td style={{ ...td, whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 800, color: 'var(--rbl-title)' }}>{r.number ?? '—'}</div>
                      <div style={{ fontSize: 11, color: r.vote?.tag === 'tabled' || voteDetailState === 'omitted' ? 'var(--rbl-warn)' : 'var(--rbl-text-muted)', marginTop: 2 }}>{voteLabel(r, voteDetailState)}</div>
                      {official?.verified && <div style={{ marginTop: 4 }}><span style={{ display: 'inline-block', background: 'var(--rbl-success-bg)', color: 'var(--rbl-success-strong)', border: '1px solid var(--rbl-success-border)', borderRadius: 999, padding: '2px 7px', fontWeight: 900, fontSize: 10.5 }}>Adopted resolution verified</span></div>}
                      {official?.sourceUrl && <a href={official.sourceUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-block', color: 'var(--rbl-link)', fontWeight: 800, fontSize: 10.8, marginTop: 4, textDecoration: 'none' }}>Official document ↗</a>}
                      {watch && <div><a href={watch.href} target="_blank" rel="noreferrer" title={watch.title} style={{ display: 'inline-block', color: 'var(--rbl-link)', fontWeight: 800, fontSize: 10.8, marginTop: 4, textDecoration: 'none' }}>{watch.label}</a></div>}
                    </td>
                    <td style={{ ...td, maxWidth: 360 }}>
                      <div style={{ color: 'var(--rbl-text-strong)', lineHeight: 1.4 }}>{r.title}</div>
                      <span style={{ display: 'inline-block', marginTop: 3, background: 'var(--rbl-surface-2)', color: 'var(--rbl-text-body)', fontSize: 10.5, fontWeight: 800, padding: '1px 7px', borderRadius: 999, textTransform: 'capitalize' }}>{r.category.replace('-', ' ')}</span>
                      <StatementAccounts funding={r.funding} />
                      <StatedAmounts amounts={r.statedAmounts} />
                    </td>
                    <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <span style={{ background: townNo ? 'var(--rbl-surface-3)' : 'var(--rbl-info-bg)', color: townNo ? 'var(--rbl-text-body)' : 'var(--rbl-info-text)', fontWeight: 800, fontSize: 11.5, padding: '2px 9px', borderRadius: 999 }}>
                        {townNo ? 'No impact' : 'Impact'}
                      </span>
                      <div style={{ fontSize: 10.5, color: 'var(--rbl-text-muted)', marginTop: 2 }}>{r.townTreatment === 'absorbed' ? 'absorbed' : ''}</div>
                      {townNo && !!r.statedCost && (
                        <div title="The statement answers no fiscal impact; the resolution's own text names a cost." style={{ marginTop: 4, fontSize: 10.5, fontWeight: 800, color: 'var(--rbl-danger-strong)', whiteSpace: 'normal', maxWidth: 120 }}>
                          but the resolution states a {usd(r.statedCost)} cost
                        </div>
                      )}
                    </td>
                    <td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700, color: 'var(--rbl-title)' }}>
                      {r.amount ? usd(r.amount) : r.statedCost && !r.amountNote ? (
                        <span title="No figure on the statement; this is the cost the resolution's own text states.">
                          {usd(r.statedCost)}<span style={{ display: 'block', fontSize: 10.5, fontWeight: 600, color: 'var(--rbl-text-muted)' }}>stated in resolution</span>
                        </span>
                      ) : <span style={{ color: 'var(--rbl-text-faint)', fontWeight: 500 }}>—</span>}
                      {r.amountNote && <div style={{ marginTop: 3, fontSize: 10.5, fontWeight: 600, color: 'var(--rbl-text-muted)', whiteSpace: 'normal', maxWidth: 160, marginLeft: 'auto' }}>{r.amountNote}</div>}
                      {voted.length > 0 ? (
                        <div data-table-corrects={r.number ?? ''} title={`The budget table the Board adopted moves ${voted.map((d) => d.rows.join('; ')).join('; ')}. ${votedPriced.length ? `Section G of the statement names ${usd(statedSum)} for that fund balance. ` : ''}${votedBlank.length ? 'Section G names the fund-balance account without an amount. ' : ''}The vote is the appropriation, so the amount follows the table.`} style={{ marginTop: 3, fontSize: 10.5, fontWeight: 800, color: 'var(--rbl-danger-strong)', whiteSpace: 'normal', maxWidth: 130, marginLeft: 'auto' }}>
                          {votedPriced.length > 0 && <>as adopted; the statement says {usd(statedSum)}</>}
                          {votedPriced.length > 0 && votedBlank.length > 0 && '; '}
                          {votedBlank.length > 0 && <>the statement leaves the fund-balance line blank; the adopted table gives {usd(blankSum)}</>}
                        </div>
                      ) : r.statementBelowTable && (
                        <div title={`Section G of the statement names ${usd(r.statementBelowTable.statement)}; the budget adjustment the resolution orders moves ${usd(r.statementBelowTable.table)}.`} style={{ marginTop: 3, fontSize: 10.5, fontWeight: 800, color: 'var(--rbl-danger-strong)', whiteSpace: 'normal', maxWidth: 130, marginLeft: 'auto' }}>
                          but the resolution’s table moves {usd(r.statementBelowTable.table)}
                        </div>
                      )}
                    </td>
                    <td style={{ ...td, maxWidth: 340 }}>
                      <span style={{ background: fs.bg, color: fs.fg, fontWeight: 800, fontSize: 11, padding: '2px 9px', borderRadius: 999, whiteSpace: 'nowrap' }}>{fs.label}</span>{' '}
                      {eb && (
                        <span title={eb.title} style={{ marginLeft: 5, background: 'var(--rbl-surface-3)', color: 'var(--rbl-text-body)', fontWeight: 800, fontSize: 10, padding: '2px 7px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                          {eb.label}
                        </span>
                      )}
                      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.3, lineHeight: 1.4, marginTop: 4 }}>{r.realistic.reason}</div>
                    </td>
                  </tr>
                )
              })}
              {rows.length === 0 && <tr><td style={td} colSpan={5}>No matching resolutions.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

const th = { padding: '8px 9px' } as const
const td = { padding: '9px 9px' } as const