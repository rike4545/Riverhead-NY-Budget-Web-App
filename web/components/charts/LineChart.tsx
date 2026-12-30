import ChartFrame from './ChartFrame'
import { realChange, titled, withLater, yearsToAdjust, type ChartView, type RealChange } from './today'
import { adjust } from '../../lib/inflation'

export type LineSeries = {
  label: string
  color: string
  /** One value per category, in the same order as `categories`. null = gap. */
  values: (number | null)[]
  /** Fill under the line. Only sensible for a single-series chart. */
  area?: boolean
}

/**
 * Multi-series line chart over an ordered category axis.
 *
 * Categories rather than a numeric x-scale, because this site's series are
 * labeled periods — "2019", "2031–2035" — not evenly spaced numbers. Points
 * are placed by index, so an irregular band sits beside a single year without
 * distorting the spacing.
 *
 * Only the lines are SVG, stretched to the plot with strokes that keep their
 * width. The labels and points are HTML placed by percentage, so they stay the
 * same size on a phone, in a half-width column and on a desktop. Pointing at a
 * year shows every series' figure for it; the table under the chart has them all.
 */
type Props = {
  title: string
  lede?: string
  source?: string
  categories: string[]
  series: LineSeries[]
  format: (n: number) => string
  height?: number
  /** Money series should start at zero; an indexed or rate series need not. */
  zeroBaseline?: boolean
  /** A level to measure the lines against, drawn across the plot with its name: "Keeping up with prices" at 100. */
  mark?: { value: number; label: string }
  yTicks?: number
  /** What the categories are, for the table's first heading. */
  xLabel?: string
}

export default function LineChart(props: Props) {
  const { categories, series, format, title, lede } = props
  const years = yearsToAdjust(categories, format)
  if (!years) return <Lines {...props} />
  const now = series.map((s) => ({ ...s, values: s.values.map((v, i) => (v === null ? null : adjust(v, years[i]))) }))
  return (
    <>
      <Lines {...props} view="published" />
      <Lines {...props} view="today" title={titled(title)} series={now}
             change={realChange(series.map((s) => ({ label: series.length > 1 ? s.label : undefined, values: s.values })), years)} lede={withLater(lede, years)} />
    </>
  )
}

function Lines({
  title, lede, source, categories, series, format,
  height = 300, zeroBaseline = true, mark, yTicks = 4, xLabel = 'Year', view, change,
}: Props & { view?: ChartView; change?: RealChange }) {
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null))
  const rawMax = Math.max(...all, zeroBaseline ? 1 : -Infinity)
  const rawMin = Math.min(...all, zeroBaseline ? 0 : Infinity)
  // Round the axis to a human step (1, 2, 2.5 or 5 x a power of ten) so the
  // gridline labels read $2.5M rather than $2.6M.
  const niceStep = (rough: number) => {
    const mag = Math.pow(10, Math.floor(Math.log10(Math.abs(rough) || 1)))
    const n = rough / mag
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag
  }
  const least = zeroBaseline ? Math.min(0, rawMin) : rawMin
  const step = niceStep((rawMax * 1.02 - least) / yTicks)
  // An axis that doesn't start at zero starts at the round number below the data.
  const bottom = zeroBaseline ? least : Math.floor(least / step) * step
  // Stop at the first gridline above the data, so no empty band sits over it.
  const count = Math.max(2, Math.ceil((rawMax * 1.02 - bottom) / step))
  const span = step * count || 1
  const ticks = Array.from({ length: count + 1 }, (_, i) => bottom + step * i)
  const n = categories.length
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100)
  const y = (v: number) => ((v - bottom) / span) * 100

  // End labels are placed once for the whole chart, so converging lines (debt
  // principal and interest both trending to zero) get pushed apart instead of
  // printing on top of each other. The gap is 16px at the phone height, where
  // the labels are closest together.
  const narrowHeight = Math.round(height * 0.8)
  const gap = (16 / narrowHeight) * 100
  const ends = series
    .map((s) => { const i = s.values.reduce<number>((a, v, k) => (v == null ? a : k), -1); return i < 0 ? null : { s, i, v: s.values[i] as number, at: y(s.values[i] as number) } })
    .filter((e): e is NonNullable<typeof e> => e != null)
    .sort((a, b) => a.at - b.at)
  for (let k = 1; k < ends.length; k++) ends[k].at = Math.max(ends[k].at, ends[k - 1].at + gap)
  const over = ends.length ? ends[ends.length - 1].at - 100 : 0
  if (over > 0) for (const e of ends) e.at -= over

  // Crowded axes get thinned labels rather than overlapping text, always at an
  // even step counted back from the last. A slightly wider step is taken when it
  // lands on the first category as well.
  const chars = (t: string[]) => Math.max(0, ...t.map((s) => s.length))
  const gutterL = chars(ticks.map(format)) * 6.6 + 10
  const gutterR = chars(ends.map((e) => format(e.v))) * 7 + 24
  const labelW = chars(categories) * 6.4 + 12
  const keep = (plotW: number) => {
    const fit = Math.max(2, Math.floor(plotW / labelW) + 1)
    const need = Math.max(1, Math.ceil((n - 1) / (fit - 1)))
    const whole = Array.from({ length: Math.ceil(need * 0.6) + 1 }, (_, k) => need + k).find((s) => (n - 1) % s === 0)
    const every = whole ?? need
    return new Set(categories.map((_, i) => i).filter((i) => (n - 1 - i) % every === 0))
  }
  const narrowKeep = keep(300 - gutterL - gutterR)
  const wideKeep = keep(540 - gutterL - gutterR)
  // Points closer than 12px read as a dotted line, not as points.
  const crowded = (300 - gutterL - gutterR) / Math.max(1, n - 1) < 12

  const points = (s: LineSeries) => s.values.map((v, i) => (v == null ? null : [x(i), 100 - y(v)])).filter((p): p is number[] => p != null)
  const path = (p: number[][]) => p.map(([px, py], k) => `${k ? 'L' : 'M'}${px.toFixed(3)} ${py.toFixed(3)}`).join('')
  const summary = series.map((s) => { const e = ends.find((d) => d.s === s); return e ? `${s.label}, ${format(e.v)} in ${categories[e.i]}` : s.label }).join('; ')

  return (
    <ChartFrame
      title={title} lede={lede} source={source} view={view} change={change}
      legend={series.length > 1 ? series.map((s) => ({ label: s.label, color: s.color })) : undefined}
      table={{ head: [xLabel, ...series.map((s) => s.label)], rows: categories.map((c, i) => [c, ...series.map((s) => (s.values[i] == null ? 'none' : format(s.values[i] as number)))]) }}
    >
      <div className="rbl-lines" role="img" aria-label={`${title}, ${categories[0]} to ${categories[n - 1]}. ${summary}. The table below has every figure.`}
           style={{ '--gl': `${gutterL}px`, '--gr': `${gutterR}px`, '--h': `${height}px`, '--hn': `${narrowHeight}px` } as React.CSSProperties}>
        <div className="rbl-lines-plot">
          {ticks.map((t) => <span key={t} className="rbl-lines-tick" style={{ bottom: `${y(t)}%` }}><i>{format(t)}</i></span>)}
          {mark && <span className="rbl-lines-mark" style={{ bottom: `${y(mark.value)}%` }}><i>{mark.label}</i></span>}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {series.map((s) => {
              const p = points(s)
              if (!p.length) return null
              const floor = 100 - y(Math.max(0, bottom))
              return (
                <g key={s.label}>
                  {s.area && <path d={`${path(p)}L${p[p.length - 1][0]} ${floor}L${p[0][0]} ${floor}Z`} style={{ fill: s.color, opacity: 0.12 }} />}
                  <path d={path(p)} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" style={{ stroke: s.color }} />
                </g>
              )
            })}
          </svg>
          {series.map((s) => s.values.map((v, i) => v == null ? null : (
            <span key={`${s.label}-${i}`} className={`rbl-lines-dot${crowded && i !== n - 1 ? ' is-thinned' : ''}`} style={{ left: `${x(i)}%`, bottom: `${y(v)}%`, background: s.color }} />
          )))}
          {ends.map((e) => (
            <span key={e.s.label} className="rbl-lines-end" style={{ bottom: `${e.at}%`, left: `${x(e.i)}%` }}><i style={{ background: e.s.color }} />{format(e.v)}</span>
          ))}
          {/* One hover strip per category, halfway to its neighbours and never past the plot, where it would widen the page. The figures it shows are all in the table too. */}
          {categories.map((c, i) => {
            const half = 50 / Math.max(1, n - 1), from = Math.max(0, x(i) - half), to = Math.min(100, x(i) + half)
            return (
            <div key={c} className={`rbl-lines-hit${x(i) > 55 ? ' is-right' : ''}`} style={{ left: `${from}%`, width: `${to - from}%`, '--at': `${((x(i) - from) / (to - from)) * 100}%` } as React.CSSProperties}>
              <div className="rbl-tip">
                <strong>{c}</strong>
                {series.map((s) => s.values[i] == null ? null : <span key={s.label}><i style={{ background: s.color }} /><b>{format(s.values[i] as number)}</b> {s.label}</span>)}
              </div>
            </div>
            )
          })}
        </div>
        <div className="rbl-lines-labels">
          {categories.map((c, i) => (narrowKeep.has(i) || wideKeep.has(i)) && (
            <span key={c} className={narrowKeep.has(i) ? (wideKeep.has(i) ? undefined : 'is-narrow') : 'is-thinned'} style={{ left: `${x(i)}%` }}>{c}</span>
          ))}
        </div>
      </div>
    </ChartFrame>
  )
}
