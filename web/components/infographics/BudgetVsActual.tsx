import { curatedFlags, flagYears } from '../../lib/budget-accuracy'
import { countWord } from '../../lib/fund-balance-policies'
import BudgetVsSpent from './BudgetVsSpent'

// The researched flags on /budget-accuracy, drawn as what was spent against the
// line's budget in the latest year with actual spending. Only flags that have
// both a budget and an actual for that year are shown; the rest stay in the
// table below.
export default function BudgetVsActual({ limit = 8 }: { limit?: number }) {
  const year = flagYears.second
  const rows = curatedFlags
    .map((f) => ({ f, y: f.years.find((v) => v.year === year) }))
    .filter((r): r is { f: typeof r.f; y: NonNullable<typeof r.y> } => !!r.y && !!r.y.budget && r.y.actual !== null)
    .slice(0, limit)
    .map(({ f, y }) => ({ label: f.title, budget: y.budget as number, spent: y.actual as number }))
  if (rows.length === 0) return null
  const over = rows.filter((r) => r.spent > r.budget).length
  return (
    <BudgetVsSpent
      rows={rows}
      title={`${countWord(over)} of these ${countWord(rows.length).toLowerCase()} lines spent more than their ${year} budget`}
      lede={`The first ${countWord(rows.length).toLowerCase()} flagged lines that have both a ${year} budget and ${year} spending. The tick on each bar is the adopted budget; gold is what was spent beyond it.`}
      source={`Source: Town of Riverhead Budget Supplements (adopted budget and actual columns). The ${rows.length} lines shown are the highest-ranked flags on this page with both figures.`}
    />
  )
}
