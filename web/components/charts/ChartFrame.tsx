import type { ReactNode } from 'react'
import type { ChartView, RealChange } from './today'

/** The chart's figures as a table: the first column names the row, the rest are figures. */
export type ChartTable = { head: string[]; rows: string[][] }

// Shared chrome for every chart on the site: a heading, optional lede, the plot,
// an optional legend, the figures as a table a reader can open, and the source
// line. Keeping this in one place is what makes the charts read as one system
// rather than so many one-off drawings. In an infographic card with room for it,
// the words sit beside the plot instead of above it (site.css).
export default function ChartFrame({
  title, lede, source, legend, table, view, change, children,
}: {
  title: string
  lede?: string
  source?: string
  legend?: { label: string; color: string; pattern?: boolean }[]
  /** Any chart whose figures are not all printed as text must pass one: a screen reader has no other way to them. */
  table?: ChartTable
  /** Which of a chart's two versions this is: as published, or adjusted for inflation (site.css shows one). */
  view?: ChartView
  /** What inflation makes of the chart's figures, for its adjusted version. */
  change?: RealChange
  children: ReactNode
}) {
  return (
    <figure className="rbl-fig" data-view={view}>
      <figcaption>
        <div className="rbl-fig-title">{title}</div>
        {change && (
          <div className="rbl-fig-real">
            <p>After inflation, {change.from} to {change.to}:</p>
            <ul>{change.rows.map((r) => <li key={r.label ?? ''}>{r.label && `${r.label}: `}<strong>{r.real}</strong> ({r.was} as published)</li>)}</ul>
          </div>
        )}
        {lede && <p className="rbl-fig-lede">{lede}</p>}
      </figcaption>

      <div className="rbl-fig-plot">
        {/* rbl-chart is a size container: a chart thins its crowded labels by its own width, not the screen's (site.css). */}
        <div className="rbl-chart">{children}</div>
        {legend && legend.length > 0 && (
          <ul className="rbl-fig-legend">
            {legend.map((l) => (
              <li key={l.label}>
                <span aria-hidden="true" className={l.pattern ? 'rbl-swatch is-hatched' : 'rbl-swatch'} style={{ '--c': l.color } as React.CSSProperties} />
                {l.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      {(table || source) && (
        <div className="rbl-fig-foot">
          {table && (
            <details className={`rbl-fig-table${table.head.length > 5 ? ' is-widest' : table.head.length > 3 ? ' is-wide' : ''}`}>
              <summary>Show the numbers</summary>
              <table>
                <caption className="rbl-sr-only">{title}</caption>
                <thead><tr>{table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
                <tbody>
                  {table.rows.map((r) => (
                    <tr key={r[0]}><th scope="row">{r[0]}</th>{r.slice(1).map((c, i) => <td key={table.head[i + 1]} data-label={table.head[i + 1]}>{c}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          {source && <p className="rbl-fig-source">{source}</p>}
        </div>
      )}
    </figure>
  )
}
