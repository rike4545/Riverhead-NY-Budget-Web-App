import type { CampaignOfficial, ElectionReportRow } from '../lib/campaign-finance'
import { supervisorRaceStands, supervisorResult2026 as result } from '../lib/election-results-2026'
import BarRows from './charts/BarRows'
import GeneralElectionReports from './GeneralElectionReports'

// The November 3, 2026 Supervisor race: what each candidate's committees raised, beside the votes. The votes are hatched
// and called unofficial until the County certifies the count (lib/election-results-2026.ts).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const lastOf = (name: string) => name.split(' ').at(-1)

export default function CampaignRace({ officials, reports }: { officials: CampaignOfficial[]; reports: { fetchedOn: string; rows: ElectionReportRow[] } }) {
  const runners = result.candidates.flatMap((c) => {
    const o = officials.find((x) => lastOf(x.name) === lastOf(c.name))
    return o?.figures ? [{ name: c.name, votes: c.votes, percent: c.percent, raised: o.figures.cycleRaised }] : []
  })
  const [most, next] = [...runners].sort((a, b) => b.raised - a.raised)
  return (
    <section className="cf-race" aria-labelledby="supervisor-race-2026" data-unofficial-result>
      <h2 id="supervisor-race-2026">The 2026 Supervisor race: money and votes</h2>
      <p>{most.name}’s committees raised {usd(most.raised)} in 2026, and {next.name}’s raised {usd(next.raised)}. {supervisorRaceStands}</p>
      <div className="cf-race-grid">
        <BarRows title="Raised in 2026" rows={runners.map((r) => ({ label: r.name, value: r.raised }))} format={usd} />
        <BarRows title="Votes, in the unofficial count" rows={runners.map((r) => ({ label: r.name, value: r.votes, display: `${r.votes.toLocaleString('en-US')} (${r.percent})`, pending: true }))} format={String} barColor="var(--rbl-series-slate)" />
      </div>
      <p className="cf-note">
        Money raised is contributions in 2026’s reports. The votes are from <a href={result.source.url}>the County’s results page</a> and are not certified.
        See <a href={`${base}/board-elections/`}>earlier races and every district</a>.
      </p>
      <details className="cf-how" id="general-2026-reports">
        <summary>The reports filed around the election, committee by committee</summary>
        <GeneralElectionReports officials={officials} rows={reports.rows} asOf={reports.fetchedOn} />
      </details>
    </section>
  )
}
