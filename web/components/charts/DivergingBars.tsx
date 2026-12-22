import ChartFrame from './ChartFrame'

export type DivergingRow = { label: string; value: number; display: string }

/**
 * Bars that run left or right from a centre line, for a margin between two
 * sides. The side each bar leans to is also written in the figure ("Halpin +60"),
 * so a reader who cannot tell the two colours apart loses nothing. With room, a
 * long list runs in two columns.
 */
export default function DivergingBars({
  title, lede, source, rows, positive, negative,
}: {
  title: string
  lede?: string
  source?: string
  rows: DivergingRow[]
  positive: { label: string; color: string }
  negative: { label: string; color: string }
}) {
  // The centre line sits where the two sides' longest bars meet, so one lopsided
  // district does not leave half of every row empty.
  const right = Math.max(...rows.map((r) => r.value), 0)
  const left = Math.max(...rows.map((r) => -r.value), 0)
  const zero = (left / (left + right || 1)) * 100
  return (
    <ChartFrame title={title} lede={lede} source={source} legend={[positive, negative]}>
      <ul className={`rbl-diverging${rows.length > 10 ? ' is-long' : ''}`}>
        {rows.map((r) => {
          const w = Math.max((Math.abs(r.value) / (left + right || 1)) * 100, 0.8)
          const pos = r.value >= 0
          return (
            <li key={r.label}>
              <span>{r.label}</span>
              <span className="rbl-diverging-plot" role="img" aria-label={`${r.label}: ${r.display}`} style={{ '--zero': `${zero}%` } as React.CSSProperties}>
                <i className={pos ? undefined : 'is-left'} style={{ left: `${pos ? zero : zero - w}%`, width: `${w}%`, background: pos ? positive.color : negative.color }} />
              </span>
              <strong>{r.display}</strong>
            </li>
          )
        })}
      </ul>
    </ChartFrame>
  )
}
