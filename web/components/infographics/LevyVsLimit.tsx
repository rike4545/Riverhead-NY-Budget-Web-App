import LimitBars from '../charts/LimitBars'
import { adoptedAsPreliminary, stageDoc } from '../../lib/budget-stages'
import { statedLimitPct } from '../../lib/tentative-2027'
import { money, pct2 } from './format'

// Town-wide levy growth at each 2027 stage against the limit the Supervisor's
// Tentative letter states. The limit is the Town's own statement, not this
// site's calculation of the statutory formula, and the chart says so.
export default function LevyVsLimit() {
  const tent = stageDoc(2027, 'tentative')?.townWide
  const prelim = stageDoc(2027, 'preliminary')?.townWide
  if (!tent || statedLimitPct === null) return null
  const limit: number = statedLimitPct
  const growth = (t: { levy: number; priorLevy: number }) => (t.levy / t.priorLevy - 1) * 100
  const unchanged = adoptedAsPreliminary(2027)
  const adopted = stageDoc(2027, 'adopted')?.townWide
  const stages = [
    { label: 'Tentative', t: tent },
    ...(prelim ? [{ label: unchanged ? 'Preliminary and Adopted' : 'Preliminary', t: prelim }] : []),
    ...(adopted && !unchanged ? [{ label: 'Adopted', t: adopted }] : []),
  ]
  const last = stages[stages.length - 1]
  const g = growth(last.t)
  const room = ((limit - g) / 100) * tent.priorLevy
  const who = adopted ? 'adopted' : last.label
  return (
    <LimitBars
      title={`The ${who} levy grows ${pct2(g)}, ${g <= limit ? 'under' : 'over'} the stated ${limit}% limit`}
      lede={room > 0
        ? `That leaves about ${money(room)} of room under the limit the Supervisor’s Tentative letter states. The room is calculated here from the stated figure, not published by the Town.`
        : `The Supervisor’s Tentative letter states a limit of ${limit}%.`}
      source={`Source: Town of Riverhead 2027 Tentative Budget (Supervisor’s letter) and Summary pages, 2027 Preliminary${adopted ? ' and Adopted' : ''} Budget Summary. Growth is the “Total Town Wide” levy against the year before.`}
      rows={stages.map((s) => ({ label: s.label, parts: [{ value: growth(s.t), color: 'var(--rbl-series-blue)' }], display: `+${pct2(growth(s.t))}`, note: `${money(s.t.levy)}, up ${money(s.t.levy - s.t.priorLevy)} from 2026` }))}
      limit={{ value: limit, label: `Limit stated in the Supervisor’s letter: ${limit}%` }}
      max={Math.max(limit, ...stages.map((s) => growth(s.t))) * 1.08}
    />
  )
}
