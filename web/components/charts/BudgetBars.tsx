import LimitBars from './LimitBars'

export type BudgetRow = { label: string; budget: number; spent: number | null; note?: string }

/**
 * What each line or year cost, on one zero-based scale, with a tick at its own
 * budget. Spending past the tick is gold, so an overrun is seen without
 * comparing two bars. A row with no spending figure says so.
 */
export default function BudgetBars({
  title, lede, source, rows, format, rowLabel = 'Year', spentLabel = 'Spent',
}: {
  title: string
  lede?: string
  source?: string
  rows: BudgetRow[]
  format: (n: number) => string
  /** What the rows are, for the table's first heading. */
  rowLabel?: string
  spentLabel?: string
}) {
  const spent = (r: BudgetRow) => (r.spent === null ? 'not reported' : format(r.spent))
  return (
    <LimitBars
      title={title} lede={lede} source={source}
      rows={rows.map((r) => ({
        label: r.note ? `${r.label}, ${r.note}` : r.label,
        parts: [
          { value: Math.min(r.spent ?? 0, r.budget), color: 'var(--rbl-series-blue)', name: `${spentLabel} within the budget` },
          { value: Math.max((r.spent ?? 0) - r.budget, 0), color: 'var(--rbl-series-gold)', name: `${spentLabel} beyond the budget` },
        ],
        mark: r.budget,
        display: spent(r),
        note: `Budget ${format(r.budget)}`,
      }))}
      markLabel="Adopted budget"
      legend={[{ label: `${spentLabel} within the budget`, color: 'var(--rbl-series-blue)' }, { label: `${spentLabel} beyond it`, color: 'var(--rbl-series-gold)' }]}
      table={{ head: [rowLabel, 'Budget', spentLabel], rows: rows.map((r) => [r.note ? `${r.label}, ${r.note}` : r.label, format(r.budget), spent(r)]) }}
    />
  )
}
