import ColumnChart from '../charts/ColumnChart'
import DivergingBars from '../charts/DivergingBars'
import elections from '../../public/data/board-elections.json'
import { supervisorResult2026 as r } from '../../lib/election-results-2026'
import { countWord } from '../../lib/fund-balance-policies'
import { pct1 } from './format'

// Winning margins in Supervisor races, and how each election district voted in
// the unofficial 2026 count. The margins are worked out from the County totals
// in board-elections.json that the rest of /board-elections shows. Blue is the
// Democratic line and gold the Republican in both charts.
type Person = { name: string; party: string; votes: number }
type Race = { office: string; winners: Person[]; runnersUp: Person[] }
const surname = (name: string) => name.replace(/,? Jr\.?$/, '').split(' ').pop() as string
const races = (elections.priorElections as { year: number; status?: string; races: Race[] }[])
  .flatMap((e) => {
    const s = e.races.find((x) => x.office === 'Supervisor')
    if (!s?.winners[0] || !s.runnersUp[0]) return []
    const democrat = s.winners[0].party.startsWith('D')
    return [{ year: e.year, margin: s.winners[0].votes - s.runnersUp[0].votes, who: surname(s.winners[0].name), democrat, unofficial: !!e.status?.startsWith('Unofficial') }]
  })
  .sort((a, b) => a.year - b.year)

const BLUE = 'var(--rbl-series-blue)'
const GOLD = 'var(--rbl-series-gold)'

export default function ElectionPictures() {
  const rows = r.districts
    .map((d) => ({ ed: d.ed, m: d.halpinDem + d.halpinTpf - d.rothwellRep - d.rothwellCon }))
    .sort((a, b) => b.m - a.m)
  const halpinWins = rows.filter((d) => d.m > 0).length
  if (races[races.length - 1]?.year === 2026 && races[races.length - 1].margin !== r.margin) throw new Error('ElectionPictures: the 2026 margin differs between board-elections.json and election-results-2026.ts')
  const recent = races.slice(-2)
  const closest = Math.max(...recent.map((x) => x.margin)) < Math.min(...races.slice(0, -2).map((x) => x.margin))
  const unofficial = races.some((x) => x.unofficial)
  return (
    <div className="rbl-fig-pair">
      <ColumnChart
        title={closest ? `The last two Supervisor races were the closest of ${countWord(races.length).toLowerCase()}` : 'Winning margin in Supervisor races'}
        lede={`Votes between the winner and the runner-up.${unofficial ? ' The 2026 margin is the unofficial election-night count and could still change.' : ''}`}
        source="Source: Suffolk County Board of Elections, as listed on this page; 2026 from its election-night results page."
        columns={races.map((m) => ({ label: String(m.year), sub: m.who, value: m.margin, color: m.democrat ? BLUE : GOLD, provisional: m.unofficial }))}
        format={(n) => n.toLocaleString('en-US')}
        legend={[{ label: 'Democratic winner', color: BLUE }, { label: 'Republican winner', color: GOLD }, ...(unofficial ? [{ label: 'Unofficial', color: 'var(--rbl-series-slate)', pattern: true }] : [])]}
        height={200}
        valueLabel="Winning margin"
      />
      <DivergingBars
        title={`Halpin led in ${halpinWins} of ${rows.length} election districts in 2026`}
        lede={`Unofficial. Each bar is the vote margin in that district. Halpin has ${pct1((r.candidates[0].votes / r.total) * 100)} of the votes counted.`}
        source={`Source: Suffolk County Board of Elections, election-night results, ${r.asOf}. Margin is Halpin’s party-line votes minus Rothwell’s. Districts sorted by margin.`}
        rows={rows.map((d) => ({ label: `ED ${Number(d.ed)}`, value: d.m, display: `${d.m >= 0 ? 'Halpin' : 'Rothwell'} +${Math.abs(d.m)}` }))}
        positive={{ label: 'Halpin ahead', color: BLUE }}
        negative={{ label: 'Rothwell ahead', color: GOLD }}
      />
    </div>
  )
}
