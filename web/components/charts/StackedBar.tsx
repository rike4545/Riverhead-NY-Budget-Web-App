import ChartFrame, { type ChartTable } from './ChartFrame'

export type StackSegment = { label: string; value: number; color: string; note?: string }

/**
 * One bar split into shares of a whole, with each share named and counted in a
 * list underneath. The list is the legend and the figures at once: nobody has
 * to match a colour to read a number.
 */
export default function StackedBar({
  title, lede, source, segments, format, table,
}: {
  title: string
  lede?: string
  source?: string
  segments: StackSegment[]
  format: (n: number) => string
  /** Finer detail than the list gives, such as the funds inside a group. */
  table?: ChartTable
}) {
  const rows = segments.filter((s) => s.value > 0)
  const total = rows.reduce((n, r) => n + r.value, 0) || 1
  const share = (v: number) => `${((v / total) * 100).toFixed(1)}%`
  return (
    <ChartFrame title={title} lede={lede} source={source} table={table}>
      <div className="rbl-stackbar" role="img" aria-label={`${rows.map((r) => `${r.label} ${share(r.value)}`).join('; ')}.`}>
        {rows.map((r) => (
          <span key={r.label} title={`${r.label}: ${share(r.value)}, ${format(r.value)}`} style={{ width: `${(r.value / total) * 100}%`, background: r.color }} />
        ))}
      </div>
      <ul className="rbl-stacklist">
        {rows.map((r) => (
          <li key={r.label}>
            <span aria-hidden="true" className="rbl-swatch" style={{ '--c': r.color } as React.CSSProperties} />
            <span className="rbl-stacklist-name">{r.label}</span>
            <strong>{share(r.value)}</strong>
            <span className="rbl-stacklist-value">{format(r.value)}</span>
            {r.note && <small>{r.note}</small>}
          </li>
        ))}
      </ul>
    </ChartFrame>
  )
}
