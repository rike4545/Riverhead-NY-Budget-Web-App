import LimitBars from '../charts/LimitBars'
import { fundBalanceTiers, fundBalanceYears, policyMinimumPercent } from '../../lib/reserve-policy'
import generalFund from '../../public/data/history/general-fund.json'
import { money, pct1 } from './format'

// General Fund balance as a share of that year's adopted General Fund budget.
// The Town's policy (Resolution 2011-918) is written against the total balance;
// the site's own, stricter test is the Unassigned tier alone. Unassigned is part
// of the total, so it is drawn inside it, against the policy's 15% floor.
export default function ReserveCushion() {
  const budgetBy = new Map((generalFund.rows as { year: number; appropriations: number }[]).map((r) => [String(r.year), r.appropriations]))
  const years = fundBalanceYears.filter((y) => budgetBy.has(y))
  if (years.length < 2) return null
  const rows = years.map((y) => {
    const budget = budgetBy.get(y) as number
    const total = fundBalanceTiers.reduce((n, t) => n + (t.values[y] ?? 0), 0)
    const free = fundBalanceTiers.find((t) => t.name === 'Unassigned')?.values[y] ?? 0
    return { y, total, free, totalPct: (total / budget) * 100, freePct: (free / budget) * 100 }
  })
  const floor = policyMinimumPercent * 100
  const now = rows[rows.length - 1]
  return (
    <LimitBars
      title={`General Fund savings equal ${pct1(now.totalPct)} of the budget; the policy floor is ${floor}%`}
      lede={`The balance at each year-end, as a share of that year’s General Fund budget. Counting only money free for any use, a stricter test than the Town’s policy, ${now.y} is still ${pct1(now.freePct)}.`}
      source="Source: the audited General Fund statements, and the Town’s unaudited Annual Financial Report for a year with no audit yet, each year-end divided by that same year’s adopted General Fund appropriations, calculated here. The reserve figures elsewhere on this site measure the 2025 year-end against the 2026 budget, so their percentages are lower."
      rows={rows.map((r) => ({
        label: r.y,
        parts: [
          { value: r.freePct, color: 'var(--rbl-series-blue)', name: `Unassigned: ${pct1(r.freePct)}` },
          { value: r.totalPct - r.freePct, color: 'var(--rbl-series-gold)', name: `Set aside or committed: ${pct1(r.totalPct - r.freePct)}` },
        ],
        display: pct1(r.totalPct),
      }))}
      limit={{ value: floor, label: `The Town’s policy floor: ${floor}% of the budget, all balances counted` }}
      max={Math.max(...rows.map((r) => r.totalPct)) * 1.04}
      legend={[{ label: 'Unassigned: free for any use', color: 'var(--rbl-series-blue)' }, { label: 'Set aside or committed', color: 'var(--rbl-series-gold)' }]}
      table={{ head: ['Year-end', 'Unassigned', 'Whole balance', 'Dollars'], rows: rows.map((r) => [r.y, pct1(r.freePct), pct1(r.totalPct), money(r.total)]) }}
    />
  )
}
