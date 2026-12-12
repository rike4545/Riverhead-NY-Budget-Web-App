// The adopted 2026 budget reconciled with the budget resolutions the Town Board
// adopted during the year, for /budget-reconciliation/.
//
// Everything here is read from public/data/budget-ledger-2026.json, which
// etl/build_budget_ledger.py builds from each meeting's fiscal companion: it
// starts from the adopted column of the 2027 Budget Supplement (the 2026
// adopted budget, line by line) and applies each adopted resolution's own
// FROM/TO table, signed. This file only groups the ledger for the page and
// sorts the items a person should check into a review queue. It adds no figure
// of its own.

import ledger from '../public/data/budget-ledger-2026.json'
import { allOperatingFunds2026 } from './all-funds'
import { NON_OPERATING_FUNDS } from './account-lookup'

export type Ledger = typeof ledger
export type LedgerAccount = Ledger['accounts'][number]

export const LEDGER = ledger

export const fundName = (code: string): string =>
  allOperatingFunds2026.find((f) => f.code === code)?.name ?? NON_OPERATING_FUNDS[code] ?? `Fund ${code}`

/** One operating fund: adopted, the year's change and the amended figure, both sides. */
export type FundRow = {
  fund: string
  name: string
  operating: boolean
  adoptedAppropriations: number
  appropriationChange: number
  amendedAppropriations: number
  adoptedRevenues: number
  revenueChange: number
  amendedRevenues: number
  /** Revenue added minus spending added. Not zero when money moved to or from another fund. */
  gap: number
}

export const FUNDS: FundRow[] = ledger.funds.map((f) => ({
  ...f,
  name: fundName(f.fund),
  gap: Math.round((f.revenueChange - f.appropriationChange) * 100) / 100,
}))

export const OPERATING = FUNDS.filter((f) => f.operating)
export const CHANGED_OPERATING = OPERATING.filter((f) => f.appropriationChange !== 0 || f.revenueChange !== 0)
export const OTHER_FUNDS = FUNDS.filter((f) => !f.operating)

const sum = (xs: number[]) => Math.round(xs.reduce((s, x) => s + x, 0) * 100) / 100
export const TOTALS = {
  adopted: sum(OPERATING.map((f) => f.adoptedAppropriations)),
  change: sum(OPERATING.map((f) => f.appropriationChange)),
  amended: sum(OPERATING.map((f) => f.amendedAppropriations)),
  otherFundsChange: sum(OTHER_FUNDS.map((f) => f.appropriationChange)),
}

/** The kinds of item a reader should check, from most to least likely to need a correction. */
export type QueueKind = 'unread' | 'mismatch' | 'misprint' | 'replaced' | 'amends' | 'below-zero' | 'other-year' | 'between-funds'
export const QUEUE_KINDS: { kind: QueueKind; label: string; plain: string }[] = [
  { kind: 'below-zero', label: 'Line below zero', plain: 'More was moved out of a line than the adopted budget gave it.' },
  { kind: 'unread', label: 'Could not be applied', plain: 'The resolution changes a budget, but its record gives no table or accounts that can be applied with confidence.' },
  { kind: 'mismatch', label: 'Statement and resolution disagree', plain: 'The fiscal impact statement (section G) names a different amount or account from the table the Board voted on. The ledger follows the voted table.' },
  { kind: 'misprint', label: 'Account printed differently', plain: 'The resolution prints an account number that is not in the budget as written; the ledger matched it to the nearest budget line.' },
  { kind: 'replaced', label: 'Replaced by a later resolution', plain: 'A later resolution replaced this one’s budget adjustments, so only the later one is counted.' },
  { kind: 'amends', label: 'Amends an earlier resolution', plain: 'The resolution amends an earlier one, which may be from a prior year. Check that the same money is not counted twice.' },
  { kind: 'other-year', label: 'Changes another year’s budget', plain: 'Adopted in 2026 but changes the 2025 budget or the 2027 Preliminary budget, so it is kept out of the 2026 figures.' },
  { kind: 'between-funds', label: 'Moves money between funds', plain: 'One fund pays another. The paying fund’s budget should show a transfer out; where the resolution prints none, that fund’s two sides no longer match.' },
]

export type QueueItem = { kind: QueueKind; number: string; date: string; title: string; detail: string }

function queue(): QueueItem[] {
  const items: QueueItem[] = []
  for (const r of ledger.needsReview) items.push({ kind: 'unread', number: r.number, date: r.date, title: r.title, detail: r.reasons.join(' ') })
  for (const r of ledger.superseded) items.push({ kind: 'replaced', number: r.number, date: r.date, title: r.title, detail: `Replaced by resolution ${r.replacedBy}.` })
  for (const r of ledger.otherBudgets) items.push({ kind: 'other-year', number: r.number, date: r.date, title: r.title, detail: `Changes the ${r.changesBudget} budget.` })
  for (const i of ledger.issues as { code: string; issue: string }[]) items.push({ kind: 'below-zero', number: '', date: '', title: i.code, detail: i.issue })
  for (const r of ledger.resolutions) {
    for (const n of (r as { notes?: string[] }).notes ?? []) {
      const kind: QueueKind | null = n.startsWith('Section G') ? 'mismatch'
        : n.startsWith('It prints') ? 'misprint'
        : n.startsWith('It amends') ? 'amends'
        : n.startsWith('It moves money between funds') ? 'between-funds'
        : null
      if (kind) items.push({ kind, number: r.number, date: r.date, title: r.title, detail: n })
    }
  }
  const order = new Map(QUEUE_KINDS.map((k, i) => [k.kind, i]))
  return items.sort((a, b) => (order.get(a.kind)! - order.get(b.kind)!) || a.date.localeCompare(b.date))
}

export const QUEUE = queue()
export const queueCount = (k: QueueKind) => QUEUE.filter((q) => q.kind === k).length
/** Items that may need a correction, as opposed to ones listed so a reader knows how they were handled. */
export const TO_CHECK = QUEUE.filter((q) => ['below-zero', 'unread', 'mismatch', 'misprint', 'amends'].includes(q.kind)).length

/** Accounts for the line table, trimmed to what the page shows. */
export type LineRow = {
  code: string; fund: string; kind: string; name: string; adopted: number | null; netChange: number; amended: number
  operating: boolean; inAdopted: boolean; changes: { number: string; date: string; delta: number }[]
}
export const LINES: LineRow[] = ledger.accounts.map((a) => ({
  code: a.code, fund: a.fund, kind: a.kind, name: (a.name ?? '').trim(), adopted: a.adopted, netChange: a.netChange,
  amended: a.amended, operating: a.operatingFund, inAdopted: a.inAdoptedBudget, changes: a.changes,
}))
