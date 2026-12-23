import TentativeReleased from './TentativeReleased'
import { SeptemberModel, StageTable, adoption2027 } from './PreliminaryUpdate'
import { stageDoc } from '../lib/budget-stages'
import TopicIcon from './TopicIcon'

// The home page's 2027 budget box, cut to what can be taken in at a glance: one
// sentence with the adopted figures, the town-wide levy and tax rate against
// 2026 as bars from zero, and everything else (the three stages, this site's
// September model, the sources) behind one disclosure. Every figure is from
// the Adopted Budget's own Summary page (budget-stages.json), as in the full box
// (PreliminaryUpdate.tsx) the other pages keep. Until a 2027 budget is adopted
// it shows that full box instead.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
const change = (to: number, from: number) => {
  const p = (to / from - 1) * 100
  return `${p >= 0 ? 'up' : 'down'} ${Math.abs(p).toFixed(2)}%`
}

export default function Budget2027Glance() {
  const a = stageDoc(2027, 'adopted')
  if (!a?.townWide) return <TentativeReleased />
  const w = a.townWide
  const rows = [
    { label: 'Town-wide levy', before: w.priorLevy, after: w.levy, show: usd },
    { label: 'Town-wide tax rate, per $1,000 of assessed value', before: w.priorRate, after: w.rate, show: (v: number) => `$${v.toFixed(3)}` },
  ]

  return (
    <section aria-labelledby="glance-title" data-topic="budget" className="home-card home-glance">
      <h2 id="glance-title"><TopicIcon topic="budget" size={22} /> The 2027 budget at a glance</h2>
      <p className="home-card-lead">
        <strong>{usd(a.totals.appropriations)}</strong> across all funds.{' '}
        {adoption2027?.date
          ? <>The Town Board adopted it on {longDate(adoption2027.date)}{adoption2027.resolution ? <> (<span style={{ whiteSpace: 'nowrap' }}>Resolution {adoption2027.resolution.replace('#', '')}</span>, <span style={{ whiteSpace: 'nowrap' }}>{adoption2027.vote}</span>)</> : null}.</>
          : <>The Town has published its 2027 Adopted Budget.</>}{' '}
        The town-wide levy, the part raised from property taxes on every bill, is {usd(w.levy)}, {change(w.levy, w.priorLevy)} from 2026.
      </p>
      <div className="home-glance-bars">
        {rows.map((r) => {
          const max = Math.max(r.before, r.after)
          return (
            <figure key={r.label}>
              <figcaption>{r.label}, {change(r.after, r.before)}</figcaption>
              {([['2026', r.before], ['2027', r.after]] as const).map(([year, v]) => (
                <div key={year} className="home-glance-row">
                  <span className="home-glance-year">{year}</span>
                  <span className="home-glance-track" aria-hidden="true"><span className={year === '2027' ? 'is-2027' : undefined} style={{ width: `${(v / max) * 100}%` }} /></span>
                  <span className="home-glance-value">{r.show(v)}</span>
                </div>
              ))}
            </figure>
          )
        })}
      </div>
      <details className="home-more">
        <summary>More: the three stages, this site&apos;s September model and the sources</summary>
        <StageTable bare />
        <SeptemberModel />
        <p className="home-more-links">
          <a href={`${base}/budget-amendments-2027/`}>The six amendments that shaped it →</a>
          <a href={`${base}/tentative-2027/`}>The 2027 budget, fund by fund →</a>
          <a href={`${base}/budget-adoption/`}>How it compares with every budget since 2005 →</a>
          {a.source?.url && <a href={a.source.url} target="_blank" rel="noreferrer">2027 Adopted Budget (PDF) ↗</a>}
        </p>
      </details>
    </section>
  )
}
