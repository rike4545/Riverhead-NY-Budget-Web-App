'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react'
import { TODAYS, adjust, canAdjust } from '../lib/inflation'
import type { SpendingRow, SpendingView, SpendingYear } from '../lib/spending-by-year'
import { base } from '../lib/site-menu'
import { useInflation } from './Inflation'

// Every year's spending as one chart. Pick a year, choose how to sort the money, open a row to see its history, and break
// it down into its parts. The address keeps the choices, so a link opens the same view.

const dollars = (n: number) => {
  const a = Math.abs(n), sign = n < 0 ? '−' : ''
  if (a >= 999_500) return `${sign}$${(a / 1e6).toFixed(1)} million`
  return `${sign}$${Math.round(a).toLocaleString('en-US')}`
}
const short = (n: number) => { const a = Math.abs(n), sign = n < 0 ? '−' : ''; return a >= 999_500 ? `${sign}$${(a / 1e6).toFixed(1)}M` : a >= 1000 ? `${sign}$${Math.round(a / 1000)}K` : `${sign}$${Math.round(a)}` }
/** "up 4.6%", "down 1.2%", "about the same", or null when a percent would mean nothing. */
const moved = (from: number, to: number) => {
  if (from <= 0 || to < 0) return null
  const pct = (to / from - 1) * 100
  if (Math.abs(pct) < 0.05) return 'about the same as'
  return `${pct > 0 ? 'up' : 'down'} ${Math.abs(pct) >= 1000 ? 'more than 1,000' : Math.abs(pct).toFixed(1)}% from`
}

type Shared = { years: SpendingYear[]; lastSpent: number }

/** An amount, with what it comes to in today's dollars under it while the switch is on. It is worked out from the exact figure, so that it matches the bars. */
const Amount = ({ value, year }: { value: number; year: number }) => (
  <>{dollars(value)}{canAdjust(year) && value !== 0 && <span className="rbl-now"><span aria-hidden="true">≈ </span><span className="rbl-sr-only">about </span>{dollars(adjust(value, year))}<span className="rbl-sr-only"> in {TODAYS}</span></span>}</>
)

/** One bar for each year. As a chart its bars are buttons that pick the year; as a picture in a row it only shows the shape. */
function Bars({ years, values, at, onPick, name, real }: { years: SpendingYear[]; values: number[]; at: number; onPick?: (i: number) => void; name: string; real: boolean }) {
  const shown = values.map((v, i) => (real ? adjust(v, years[i].year) : v))
  const top = Math.max(...shown, 1)
  const word = (y: SpendingYear) => (y.kind === 'spent' ? 'spent' : 'budgeted')
  const bar = (i: number) => <span className={`sy-bar${years[i].kind === 'budget' ? ' is-hatched' : ''}`} style={{ height: `${(Math.max(0, shown[i]) / top) * 100}%` }} />
  if (!onPick) {
    return (
      <div className="sy-mini" role="img" aria-label={`${name}${real ? `, in ${TODAYS}` : ''}. ${years.map((y, i) => `${y.year}: ${dollars(shown[i])} ${word(y)}`).join('; ')}.`}>
        <div>{years.map((y, i) => <span key={y.year} data-on={i === at || undefined}>{bar(i)}</span>)}</div>
        <p><span>{years[0].year}</span><span>{years[years.length - 1].year}</span></p>
      </div>
    )
  }
  return (
    <div className="sy-chart" role="group" aria-label="Choose a year">
      {years.map((y, i) => (
        <button key={y.year} type="button" aria-pressed={i === at} onClick={() => onPick(i)}>
          {/* The year comes first, so that it is read first. The style sheet draws it under its bar. */}
          <span className="sy-year">{y.year}</span><span className="rbl-sr-only">: </span>
          <span className="sy-plot">{bar(i)}<span className="sy-value" style={{ bottom: `${(Math.max(0, shown[i]) / top) * 100}%` }}>{short(shown[i])}</span></span>
          <span className="rbl-sr-only"> {word(y)}{real && `, in ${TODAYS}`}</span>
        </button>
      ))}
    </div>
  )
}

/** How a figure moved from the year before, as published and, when the switch is on, after inflation. */
function Change({ values, years, at, real }: { values: number[]; years: SpendingYear[]; at: number; real: boolean }) {
  if (at === 0) return <>the first year on record</>
  const was = moved(values[at - 1], values[at]), now = moved(adjust(values[at - 1], years[at - 1].year), adjust(values[at], years[at].year))
  if (!was) return <>{dollars(values[at - 1])} in {years[at - 1].year}</>
  return <>{was} {years[at - 1].year}{real && now && canAdjust(years[at - 1].year) && <>, and <strong>{now} {years[at - 1].year}</strong> after inflation</>}</>
}

export default function SpendingByYear({ years, lastSpent, totals, views }: Shared & { totals: number[]; views: SpendingView[] }) {
  const [by, setBy] = useState<SpendingView['id']>(views[0].id)
  const [inside, setInside] = useState<string | null>(null)
  const [at, setAt] = useState(years.findIndex((y) => y.year === lastSpent))
  const real = useInflation(), title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const view = views.find((v) => v.id === p.get('by')) ?? views[0], year = years.findIndex((y) => String(y.year) === p.get('year'))
    setBy(view.id)
    if (view.rows.some((r) => r.id === p.get('in') && r.parts)) setInside(p.get('in'))
    if (year >= 0) setAt(year)
  }, [views, years])
  /** Makes a choice, and keeps it in the address. */
  function go(next: { by?: SpendingView['id']; inside?: string | null; at?: number }) {
    const to = { by, inside, at, ...next }
    setBy(to.by); setInside(to.inside); setAt(to.at)
    const address = new URL(window.location.href), p = address.searchParams
    p.set('by', to.by); p.set('year', String(years[to.at].year))
    if (to.inside) p.set('in', to.inside); else p.delete('in')
    window.history.replaceState(null, '', address)
    if (next.inside !== undefined) title.current?.focus()
  }

  const view = views.find((v) => v.id === by)!, row = view.rows.find((r) => r.id === inside) ?? null
  const rows = (row?.parts ?? view.rows).filter((r) => r.values[at] !== 0).sort((a, b) => b.values[at] - a.values[at])
  const values = row?.values ?? totals, year = years[at], top = Math.max(...rows.map((r) => r.values[at]), 1)
  const verb = year.kind === 'spent' ? 'spent' : 'budgeted'

  return (
    <section className="sy" data-dollars="none" aria-labelledby="sy-title">
      <nav aria-label="Where you are" className="sy-path">
        {row ? <><button type="button" onClick={() => go({ inside: null })}>All spending</button> <ChevronRight aria-hidden="true" size={15} /> <span aria-current="true">{row.name}</span></> : <span aria-current="true">All spending</span>}
      </nav>
      <h2 id="sy-title" ref={title} tabIndex={-1}>{row ? row.name : year.kind === 'spent' ? 'Everything the Town spent' : 'Everything the Town budgeted'}, {year.year}</h2>
      <p className="sy-total" aria-live="polite"><strong><Amount value={values[at]} year={year.year} /></strong> <span>{verb}, <Change values={values} years={years} at={at} real={real} /></span></p>
      <Bars years={years} values={values} at={at} onPick={(i) => go({ at: i })} name={row?.name ?? 'All spending'} real={real} />
      <ul className="sy-key">
        <li><span className="rbl-swatch" style={{ '--c': 'var(--rbl-series-blue)' } as React.CSSProperties} aria-hidden="true" />Spent</li>
        <li><span className="rbl-swatch is-hatched" style={{ '--c': 'var(--rbl-series-blue)' } as React.CSSProperties} aria-hidden="true" />Budgeted, not spent yet</li>
        {real && <li>The bars are in {TODAYS}</li>}
      </ul>

      {!row && (
        <div className="sy-by" role="group" aria-label="Sort the money">
          {views.map((v) => <button key={v.id} type="button" aria-pressed={v.id === by} onClick={() => go({ by: v.id, inside: null })}>{v.label}</button>)}
        </div>
      )}
      <ul className="sy-rows" aria-label={`${row ? row.name : 'All spending'} in ${year.year}, largest first`}>
        {rows.map((r) => <Row key={`${by}-${inside}-${r.id}`} r={r} years={years} lastSpent={lastSpent} at={at} total={values[at]} top={top} real={real} onOpen={r.parts && r.parts.length > 1 ? () => go({ inside: r.id }) : undefined} />)}
      </ul>
    </section>
  )
}

function Row({ r, years, lastSpent, at, total, top, real, onOpen }: Shared & { r: SpendingRow; at: number; total: number; top: number; real: boolean; onOpen?: () => void }) {
  const value = r.values[at], share = total > 0 ? (value / total) * 100 : 0
  const last = years.findIndex((y) => y.year === lastSpent), first = 0
  const whole = r.values.slice(first, last + 1).every((v) => v > 0)
  const span = (a: number, b: number) => { const pct = Math.round((b / a - 1) * 100); return pct === 0 ? 'about the same' : `${pct > 0 ? 'up' : 'down'} ${Math.abs(pct).toLocaleString('en-US')}%` }
  return (
    <li>
      <details>
        <summary>
          <span className="sy-name">{r.name}<ChevronDown aria-hidden="true" size={16} strokeWidth={2.25} /></span>
          <strong className="sy-amount"><Amount value={value} year={years[at].year} /></strong>
          <span className="sy-share" aria-hidden="true"><i style={{ width: `${(Math.max(0, value) / top) * 100}%` }} /></span>
          <span className="sy-percent">{share > 0 && share < 1 ? 'under 1%' : `${Math.round(share)}%`}<span className="rbl-sr-only"> of the total</span></span>
        </summary>
        <div className="sy-open">
          <div>
            {r.about && <p>{r.about}</p>}
            <p><Change values={r.values} years={years} at={at} real={real} />.</p>
            {whole && (
              <p>
                From {years[first].year} to {lastSpent}: {span(r.values[first], r.values[last])}
                {real && <>, or <strong>{span(adjust(r.values[first], years[first].year), adjust(r.values[last], lastSpent))}</strong> after inflation</>}.
              </p>
            )}
            {(onOpen || r.href) && (
              <p className="sy-more">
                {onOpen && <button type="button" onClick={onOpen}>See what it’s made of<ArrowRight aria-hidden="true" size={16} /></button>}
                {r.href && <a href={`${base}${r.href}`}>More about {r.name.replace(/, .*/, '')} →</a>}
              </p>
            )}
          </div>
          <Bars years={years} values={r.values} at={at} name={r.name} real={real} />
        </div>
      </details>
    </li>
  )
}
