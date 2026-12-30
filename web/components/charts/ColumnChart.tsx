import ChartFrame from './ChartFrame'
import { realChange, said, titled, withLater, yearsToAdjust, type ChartView, type RealChange } from './today'
import { TODAYS, adjust } from '../../lib/inflation'

export type Column = {
  label: string
  value: number
  color?: string
  /** Printed above the bar instead of the formatted value. */
  display?: string
  /** Bolds the value and keeps it on a phone where others are thinned out. */
  emphasis?: boolean
  /** A second line under the label, such as who won. */
  sub?: string
  /** Hatched instead of solid: a count that is not final. */
  provisional?: boolean
}

/**
 * Vertical columns over a category axis, with an optional reference line.
 *
 * Drawn with HTML, not SVG, so every label keeps its stated size at any width:
 * an SVG's text shrinks and grows with the drawing. When the columns are too
 * many for a narrow chart, some labels are left out there rather than shrunk;
 * the table under the chart has every figure.
 */
type Props = {
  title: string
  lede?: string
  source?: string
  columns: Column[]
  format: (n: number) => string
  threshold?: { value: number; label: string }
  legend?: { label: string; color: string; pattern?: boolean }[]
  height?: number
  yMax?: number
  /** What the categories are, for the table's first heading. */
  xLabel?: string
  valueLabel?: string
  /** False when the page prints the same figures right beside the chart. */
  table?: boolean
}

export default function ColumnChart(props: Props) {
  const { columns, format, title, lede, threshold } = props
  // A limit in dollars is a different limit in each year's dollars, so a chart with one keeps to the figures as published.
  const years = threshold ? null : yearsToAdjust(columns.map((c) => c.label), format)
  if (!years) return <Columns {...props} />
  const now = columns.map((c, i) => ({ ...c, value: adjust(c.value, years[i]), display: said(c.display, years[i]) }))
  return (
    <>
      <Columns {...props} view="published" />
      <Columns {...props} view="today" title={titled(title)} columns={now} was={columns} yMax={undefined}
               change={realChange([{ values: columns.map((c) => c.value) }], years)} lede={withLater(lede, years)} />
    </>
  )
}

function Columns({
  title, lede, source, columns, was, format, threshold, legend, height = 210, yMax, xLabel = 'Year', valueLabel = 'Value', table = true, view, change,
}: Props & { view?: ChartView; change?: RealChange; /** The columns as published, for the table of a chart that isn't. */ was?: Column[] }) {
  // Zero baseline, always: a column chart that starts anywhere else misstates
  // every ratio the reader takes from the bar heights. When a series dips below
  // zero the axis extends downward instead of clamping the decline to nothing.
  const top = yMax ?? Math.max(...columns.map((c) => c.value), threshold?.value ?? 0, 0)
  const bottom = Math.min(...columns.map((c) => c.value), 0)
  const span = top - bottom || 1
  const at = (v: number) => ((v - bottom) / span) * 100
  const text = (c: Column) => c.display ?? format(c.value)

  // On a chart about 300px wide, keep every nth label, counting back from the
  // last, so the newest is always named. About 6.4px a character at 12px.
  const every = (longest: number) => Math.max(1, Math.ceil(((longest * 6.4 + 5) * columns.length) / 300))
  const labelStep = every(Math.max(...columns.map((c) => c.label.length)))
  const valueStep = every(Math.max(...columns.map((c) => text(c).length)))
  const last = columns.length - 1
  const peak = columns.reduce((best, c, i) => (c.value > columns[best].value ? i : best), 0)
  const thin = (i: number, step: number) => (last - i) % step !== 0
  const thinValue = (c: Column, i: number) => valueStep > 1 && !(i === last || i === peak || c.emphasis)

  return (
    <ChartFrame
      title={title} lede={lede} source={source} legend={legend} view={view} change={change}
      table={table ? { head: [xLabel, ...(was ? ['As published', `In ${TODAYS}`] : [valueLabel])], rows: [...columns.map((c, i) => [c.sub ? `${c.label}, ${c.sub}` : c.label, ...(was ? [text(was[i])] : []), text(c)]), ...(threshold ? [[threshold.label, format(threshold.value)]] : [])] } : undefined}
    >
      <div role="img" aria-label={`${title}. ${columns.map((c) => `${c.label}${c.sub ? `, ${c.sub}` : ''}: ${text(c)}`).join('; ')}.`}>
        <div className="rbl-cols" style={{ height }}>
          <div className="rbl-cols-plot">
            {columns.map((c, i) => {
              const neg = c.value < 0
              return (
                <div key={c.label} className="rbl-col" title={`${c.label}: ${text(c)}`}>
                  <span className={`rbl-col-bar${neg ? ' is-negative' : ''}${c.provisional ? ' is-hatched' : ''}`}
                        style={{ bottom: `${at(Math.min(c.value, 0))}%`, height: `max(1px, ${(Math.abs(c.value) / span) * 100}%)`, '--c': c.color ?? 'var(--rbl-series-blue)' } as React.CSSProperties} />
                  <span className={`rbl-col-value${c.emphasis ? ' is-strong' : ''}${thinValue(c, i) ? ' is-thinned' : ''}`} style={{ bottom: `${at(Math.max(c.value, 0))}%` }}>{text(c)}</span>
                </div>
              )
            })}
            <span className="rbl-cols-zero" style={{ bottom: `${at(0)}%` }} />
            {threshold && <span className="rbl-ref-line" style={{ bottom: `${at(threshold.value)}%` }} />}
          </div>
        </div>
        <div className="rbl-cols-labels">
          {columns.map((c, i) => (
            <span key={c.label} className={thin(i, labelStep) ? 'is-thinned' : undefined}>{c.label}{c.sub && <small>{c.sub}</small>}</span>
          ))}
        </div>
        {threshold && <div className="rbl-ref-key"><span className="rbl-ref-dash" />{threshold.label}</div>}
      </div>
    </ChartFrame>
  )
}
