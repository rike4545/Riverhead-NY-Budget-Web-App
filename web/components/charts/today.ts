// A chart's second version, for when "Adjust for inflation" is on: the same chart with each earlier year's dollars put in
// today's (lib/inflation.ts). Both versions are in the page, and site.css shows one of them, so the switch works before
// any script has run and nothing has to be redrawn.
import { BASE_YEAR, TODAYS, adjust, canAdjust, inTodays, yearOfRow } from '../../lib/inflation'
import type { ChartTable } from './ChartFrame'

/** Which version a chart is. A chart with nothing to adjust has only the one, and no mark. */
export type ChartView = 'published' | 'today'

/** Whether a chart is in dollars, told from how it writes a figure. */
const inDollars = (format: (n: number) => string) => format(1_234_567).includes('$')

/** The year each category stands for, or null when the chart has no second version: it isn't in dollars, or no year of it can be adjusted. */
export function yearsToAdjust(labels: string[], format: (n: number) => string): (number | null)[] | null {
  const years = labels.map((l) => yearOfRow(l))
  return inDollars(format) && years.some(canAdjust) ? years : null
}

export const titled = (title: string) => `${title}, in ${TODAYS}`
/** Words with their amounts adjusted, or as they were. */
export const said = <T extends string | undefined>(text: T, year: number | null): T => (text ? ((inTodays(text, year) ?? text) as T) : text)
/** A table whose rows are years, with each row's amounts adjusted. */
export const tableToday = (table: ChartTable): ChartTable => ({ head: table.head, rows: table.rows.map(([name, ...cells]) => [name, ...cells.map((c) => said(c, yearOfRow(name)))]) })

const percent = (from: number, to: number) => {
  const change = Math.round((to / from - 1) * 100)
  return change === 0 ? 'about the same' : `${change > 0 ? 'up' : 'down'} ${Math.abs(change).toLocaleString('en-US')}%`
}
/** How far each series has moved in today's dollars, and as published: up 32%, not up 124%. */
export type RealChange = { from: number; to: number; rows: { label?: string; real: string; was: string }[] }
/** Each series' change from its first year to its last. Years to come are left out: their prices aren't known. */
export function realChange(series: { label?: string; values: (number | null)[] }[], years: (number | null)[]): RealChange | undefined {
  const parts = series.flatMap(({ label, values }) => {
    const points = values.flatMap((value, i) => { const year = years[i]; return value !== null && year !== null && year <= BASE_YEAR ? [{ year, value }] : [] })
    const [first, last] = [points[0], points[points.length - 1]]
    // A balance that goes below zero in between has no change in percent that means anything.
    if (!first || last.year - first.year < 2 || points.some((q) => q.value <= 0)) return []
    return [{ label, from: first.year, to: last.year, was: percent(first.value, last.value), real: percent(adjust(first.value, first.year), adjust(last.value, last.year)) }]
  })
  const [p] = parts
  return p && parts.every((x) => x.from === p.from && x.to === p.to) ? { from: p.from, to: p.to, rows: parts } : undefined
}
/** A chart's words, with what its second version leaves alone. */
export const withLater = (lede: string | undefined, years: (number | null)[]) =>
  [lede, years.some((y) => y !== null && y > BASE_YEAR) && `Years after ${BASE_YEAR} are as published, because their prices aren’t known yet.`].filter(Boolean).join(' ') || undefined
