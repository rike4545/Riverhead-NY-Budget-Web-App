import ChartFrame, { type ChartTable } from './ChartFrame'
import { said, tableToday, titled, withLater, type ChartView } from './today'
import { AMOUNT, adjust, canAdjust, yearOfRow } from '../../lib/inflation'

export type LimitRow = {
  label: string
  /** Drawn end to end from zero. */
  parts: { value: number; color: string; name?: string }[]
  /** The figure at the end of the bar. */
  display: string
  /** This row's own mark, such as a line's budget. */
  mark?: number
  /** A second figure or a short note under the label. */
  note?: string
}

/**
 * Horizontal bars measured against a tick: the same one in every row (a limit, a
 * policy floor), or each row's own (that line's budget). The tick is
 * neutral ink, never a series or a status colour, and its name and figure are
 * printed beside the chart.
 */
type Props = {
  title: string
  lede?: string
  source?: string
  rows: LimitRow[]
  limit?: { value: number; label: string }
  max?: number
  legend?: { label: string; color: string }[]
  table?: ChartTable
  /** What each row's own tick stands for. */
  markLabel?: string
  controls?: React.ReactNode
}

export default function LimitBars(props: Props) {
  const { rows, title, lede, limit, table, controls } = props
  // One limit for every row is a different one in each year's dollars, and a chart with its own controls redraws itself.
  const years = rows.map((r) => yearOfRow(r.label.split(',')[0]))
  if (limit || controls || !years.some(canAdjust) || !rows.some((r) => r.display.search(AMOUNT) >= 0)) return <Limits {...props} />
  const now = rows.map((r, i) => ({
    ...r, parts: r.parts.map((p) => ({ ...p, value: adjust(p.value, years[i]) })), mark: r.mark === undefined ? undefined : adjust(r.mark, years[i]),
    display: said(r.display, years[i]), note: said(r.note, years[i]),
  }))
  return (
    <>
      <Limits {...props} view="published" />
      <Limits {...props} view="today" title={titled(title)} rows={now} max={undefined} table={table && tableToday(table)} lede={withLater(lede, years)} />
    </>
  )
}

function Limits({
  title, lede, source, rows, limit, max, legend, table, markLabel, controls, view,
}: Props & { view?: ChartView }) {
  const total = (r: LimitRow) => r.parts.reduce((n, p) => n + p.value, 0)
  const top = max ?? Math.max(...rows.map(total), ...rows.map((r) => r.mark ?? 0), limit?.value ?? 0, 0.0001)
  const pct = (v: number) => `${Math.min(100, (v / top) * 100)}%`
  return (
    <ChartFrame title={title} lede={lede} source={source} legend={legend} table={table} view={view}>
      {controls}
      <ul className="rbl-limits">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="rbl-limits-text">
              <span>{r.label}</span>
              <strong>{r.display}</strong>
            </div>
            <div className="rbl-limits-track" role="img" aria-label={`${r.label}: ${r.display}${r.note ? `, ${r.note}` : ''}`}>
              {r.parts.filter((p) => p.value > 0).map((p, i) => <span key={p.name ?? i} title={p.name} style={{ width: pct(p.value), background: p.color }} />)}
              {r.mark !== undefined && <i className="rbl-limits-mark" style={{ left: pct(r.mark) }} />}
              {limit && <i className="rbl-limits-mark" style={{ left: pct(limit.value) }} />}
            </div>
            {r.note && <small>{r.note}</small>}
          </li>
        ))}
      </ul>
      {(limit || markLabel) && <div className="rbl-ref-key"><span className="rbl-limits-key" />{limit?.label ?? markLabel}</div>}
    </ChartFrame>
  )
}
