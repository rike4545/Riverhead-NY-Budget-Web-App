'use client'

import { useState } from 'react'
import LimitBars from './charts/LimitBars'
import { PURPOSES, YEARS, spentIn } from '../lib/capital-spending'

// The Capital Projects Fund's spending, one bar a year. Two property purchases
// are most of it, so a second view leaves them out and lets the road and park
// work be seen on its own scale.

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const GROUPS = [
  { label: 'Land and Town buildings', color: 'var(--rbl-series-blue)', ids: ['land'] },
  { label: 'Roads and parking lots', color: 'var(--rbl-series-gold)', ids: ['roads'] },
  { label: 'Parks', color: 'var(--rbl-series-teal)', ids: ['parks'] },
  { label: 'Everything else', color: 'var(--rbl-series-slate)', ids: ['planning', 'safety', 'economic'] },
] as const

export default function CapitalByYear() {
  const [land, setLand] = useState(true)
  const groups = GROUPS.filter((g) => land || g.label !== 'Land and Town buildings')
  const value = (y: (typeof YEARS)[number], g: (typeof GROUPS)[number]) => g.ids.reduce((n, id) => n + y.spent[id], 0)
  const total = (y: (typeof YEARS)[number]) => spentIn(y) - (land ? 0 : y.spent.land)
  return (
    <LimitBars
      title={land ? 'Two purchases tower over every other year' : 'Without land and buildings, every year is between $1 million and $3 million'}
      lede="What the Capital Projects Fund spent each year, by what it was for."
      source="Audited statements of revenues, expenditures and changes in fund balances, 2019 to 2025."
      controls={(
        <div className="rbl-toggle" role="group" aria-label="What to show">
          <button type="button" aria-pressed={land} onClick={() => setLand(true)}>All spending</button>
          <button type="button" aria-pressed={!land} onClick={() => setLand(false)}>Leave out land and buildings</button>
        </div>
      )}
      rows={YEARS.map((y) => ({ label: String(y.year), parts: groups.map((g) => ({ name: g.label, color: g.color, value: value(y, g) })), display: usd(total(y)) }))}
      legend={groups.map((g) => ({ label: g.label, color: g.color }))}
      table={{ head: ['Year', ...PURPOSES.map((p) => p.label), 'Total'], rows: YEARS.map((y) => [String(y.year), ...PURPOSES.map((p) => usd(y.spent[p.id])), usd(spentIn(y))]) }}
    />
  )
}
