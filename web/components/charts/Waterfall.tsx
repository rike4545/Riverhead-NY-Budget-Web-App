import ChartFrame, { type ChartTable } from './ChartFrame'

export type WaterfallStep =
  /** A level reached, drawn from the base line. */
  | { kind: 'level'; label: string; value: number }
  /** A change, drawn from where the last step ended. */
  | { kind: 'change'; label: string; delta: number }

/**
 * Steps from one figure to another, each change hanging from the level before.
 *
 * The scale is the change from the base line, not from zero: a $62 million levy
 * that moves by half a million would otherwise be a hair on a bar 62 million
 * long. The base line is named and counted under the chart, so it is never a
 * surprise. Rises and falls take the colours the reader picked in the footer.
 */
export default function Waterfall({
  title, lede, source, baseLabel, baseValue, steps, compact, table,
}: {
  title: string
  lede?: string
  source?: string
  /** Names the base line, e.g. "the 2026 levy, $61,178,292". */
  baseLabel: string
  baseValue: number
  steps: WaterfallStep[]
  /** A short signed figure, e.g. "+$1.70M". The table has the exact one. */
  compact: (n: number) => string
  table: ChartTable
}) {
  let run = 0
  const bars = steps.map((s) => {
    const from = s.kind === 'level' ? 0 : run
    run = s.kind === 'level' ? s.value - baseValue : run + s.delta
    return { s, from, to: run, text: compact(s.kind === 'level' ? run : s.delta) }
  })
  const hi = Math.max(0, ...bars.flatMap((b) => [b.from, b.to]))
  const lo = Math.min(0, ...bars.flatMap((b) => [b.from, b.to]))
  const at = (v: number) => ((v - lo) / (hi - lo || 1)) * 100
  const color = (b: (typeof bars)[number]) => (b.s.kind === 'level' ? 'var(--rbl-series-blue)' : b.to > b.from ? 'var(--inc)' : 'var(--dec)')
  return (
    <ChartFrame title={title} lede={lede} source={source} table={table}>
      <div role="img" aria-label={`Change from ${baseLabel}. ${bars.map((b) => `${b.s.label}: ${b.text}`).join('; ')}.`}>
        <div className="rbl-cols" style={{ height: 210 }}>
          <div className="rbl-cols-plot">
            {bars.map((b, i) => (
              <div key={b.s.label} className="rbl-col is-wide" title={`${b.s.label}: ${b.text}`}>
                <span className="rbl-col-bar is-block" style={{ bottom: `${at(Math.min(b.from, b.to))}%`, height: `max(2px, ${at(Math.max(b.from, b.to)) - at(Math.min(b.from, b.to))}%)`, '--c': color(b) } as React.CSSProperties} />
                <span className="rbl-col-value is-strong" style={{ bottom: `${at(Math.max(b.from, b.to))}%` }}>{b.text}</span>
                {i < bars.length - 1 && <span className="rbl-col-join" style={{ bottom: `${at(b.to)}%` }} />}
              </div>
            ))}
            <span className="rbl-cols-zero" style={{ bottom: `${at(0)}%` }} />
          </div>
        </div>
        <div className="rbl-cols-labels is-wrapping">{bars.map((b) => <span key={b.s.label}>{b.s.label}</span>)}</div>
      </div>
      <p className="rbl-fig-base">The bottom line is {baseLabel}. The bars show the change from it, not the whole levy.</p>
    </ChartFrame>
  )
}
