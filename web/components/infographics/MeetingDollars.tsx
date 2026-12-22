'use client'

import { useState } from 'react'
import ChartFrame from '../charts/ChartFrame'
import { money, shortMoney } from './format'

export type MeetingBar = {
  slug: string
  short: string
  long: string
  dollars: number
  priced: number
  total: number
  markedNo: number
  markedYes: number
  understated: number
  top: { number: string | null; title: string; amount: number } | null
}

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const n = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`

/** Columns that are buttons: the one picked is explained underneath. It opens on the newest meeting. */
export default function MeetingDollars({ bars, title, lede, source }: { bars: MeetingBar[]; title: string; lede: string; source: string }) {
  const [slug, setSlug] = useState(bars[bars.length - 1].slug)
  const m = bars.find((b) => b.slug === slug) ?? bars[bars.length - 1]
  const max = Math.max(...bars.map((b) => b.dollars), 1)
  return (
    <ChartFrame
      title={title} lede={lede} source={source}
      table={{ head: ['Meeting', 'Dollars', 'Resolutions', 'Marked yes'], rows: bars.map((b) => [b.long, money(b.dollars), String(b.total), String(b.markedYes)]) }}
    >
      <div className="rbl-picks" role="group" aria-label="Pick a meeting">
        {bars.map((b) => (
          <button key={b.slug} type="button" aria-pressed={b.slug === m.slug} aria-label={`${b.long}: ${money(b.dollars)}`} onClick={() => setSlug(b.slug)}>
            <span className="rbl-picks-plot">
              <span className="rbl-col-value" style={{ bottom: `${(b.dollars / max) * 100}%` }}>{shortMoney(b.dollars)}</span>
              <span className="rbl-col-bar" style={{ bottom: 0, height: `max(2px, ${(b.dollars / max) * 100}%)`, '--c': 'var(--rbl-series-blue)' } as React.CSSProperties} />
            </span>
            <span className="rbl-picks-label">{b.short.split(' ').map((w, i) => <span key={w}>{i > 0 && ' '}{w}</span>)}</span>
          </button>
        ))}
      </div>
      <div className="rbl-picked" aria-live="polite">
        <strong>{m.long}: {money(m.dollars)}</strong>
        {m.top && (
          <p>{m.priced === 1 ? 'All of it is' : 'The largest is'} {m.top.number ? `Resolution ${m.top.number}` : 'one resolution'}{m.priced === 1 ? '' : `, ${money(m.top.amount)}`}: {m.top.title}.</p>
        )}
        <p>
          Of {n(m.total, 'resolution')}, the Town marked {m.markedNo} as having no fiscal impact and {m.markedYes} as having one.
          {m.understated > 0 && <> This site reads {m.understated} as possibly understating the cost: a likely concern, not a finding.</>}
        </p>
        <a href={`${base}/meetings/?meeting=${m.slug}`}>See this meeting’s resolutions →</a>
      </div>
    </ChartFrame>
  )
}
