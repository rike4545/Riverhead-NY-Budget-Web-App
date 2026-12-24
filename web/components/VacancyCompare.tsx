'use client'

import { useState } from 'react'
import { BEFORE, COUNT, HAMLETS, KINDS, NOW, PRINTED, SUFFOLK, TOWNS, YEARS, type Place } from '../lib/housing-vacancy'
import ChartFrame from './charts/ChartFrame'

// Vacant homes as a share of all homes, split by why they are vacant: Riverhead beside the county and the State, the other
// towns, its own hamlets or earlier years. The reader picks what to compare it with; every figure is also in the table under
// the bars.

const here = (name: string, place: Omit<Place, 'name'> = NOW): Place => ({ ...place, name })
const SURVEY = 'U.S. Census Bureau, American Community Survey, 2020–2024'
const VIEWS = [
  {
    key: 'region', pick: 'The county and State', title: 'Riverhead has a larger share of vacant homes than Suffolk or the State',
    lede: 'Vacant homes as a share of all homes, 2020–2024', us: 'Riverhead', rows: [here('Riverhead'), SUFFOLK, ...PRINTED],
    source: `Source: ${SURVEY}, grouped as in the State Comptroller’s December 2026 report. The Long Island and State rows are the report’s own.`,
  },
  {
    key: 'towns', pick: 'Other Suffolk towns', title: 'Riverhead sits between the second-home towns to its east and the rest of Suffolk',
    lede: 'Vacant homes as a share of all homes in Suffolk’s ten towns, 2020–2024', us: 'Riverhead', rows: TOWNS, source: `Source: ${SURVEY}.`,
  },
  {
    key: 'hamlets', pick: 'Its own hamlets', title: 'Second homes are most common in Jamesport, Baiting Hollow and Northville, along the water',
    lede: 'Vacant homes as a share of all homes on April 1, 2020', us: 'All of Riverhead', rows: [here('All of Riverhead', COUNT.riverhead), ...HAMLETS.map((h) => (h.name === 'Riverhead' ? { ...h, name: 'Riverhead hamlet' } : h))],
    source: 'Source: 2020 Census, a count of every home. The Census Bureau’s hamlet lines are not the Town’s: added up, they hold slightly more homes than the Town has.',
  },
  {
    key: 'years', pick: 'Earlier years', title: `The share of vacant homes fell from ${BEFORE.percent.vacant}% to ${NOW.percent.vacant}%, and the drop was in second homes`,
    lede: 'Vacant homes in Riverhead as a share of all homes, over three five-year periods', us: NOW.years, rows: YEARS.map((y) => here(y.years, y)),
    source: 'Source: U.S. Census Bureau, American Community Survey, three five-year sets.',
  },
]

const pct = (n: number) => `${n.toFixed(1)}%`

export default function VacancyCompare() {
  const [key, setKey] = useState(VIEWS[0].key)
  const view = VIEWS.find((v) => v.key === key)!
  const most = Math.max(...view.rows.map((r) => r.percent.vacant))
  return (
    <div>
      <fieldset className="rbl-choose">
        <legend>Compare Riverhead with</legend>
        <div className="rbl-picks">
          {VIEWS.map((v) => (
            <label key={v.key} className={`rbl-pick${v.key === key ? ' is-on' : ''}`}>
              <input type="radio" name="vacancy-view" checked={v.key === key} onChange={() => setKey(v.key)} />
              {v.pick}
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">
        <ChartFrame
          title={view.title} lede={view.lede} source={view.source}
          legend={KINDS.map(({ label, color }) => ({ label, color }))}
          table={{
            head: ['', 'All vacant', ...KINDS.map((k) => k.label), 'All homes'],
            rows: view.rows.map((r) => [r.name, `${r.vacant.toLocaleString('en-US')} (${pct(r.percent.vacant)})`, ...KINDS.map((k) => `${r[k.key].toLocaleString('en-US')} (${pct(r.percent[k.key])})`), r.homes.toLocaleString('en-US')]),
          }}
        >
          <div className="rbl-vacant">
            {view.rows.map((r) => (
              <div key={r.name} className={r.name === view.us ? 'is-us' : undefined}>
                <span>{r.name}</span>
                <strong>{pct(r.percent.vacant)}</strong>
                <div role="img" aria-label={`${r.name}: ${KINDS.map((k) => `${k.label.toLowerCase()} ${pct(r.percent[k.key])}`).join(', ')}`}>
                  {KINDS.map((k) => <i key={k.key} style={{ width: `${(r.percent[k.key] / most) * 100}%`, background: k.color }} />)}
                </div>
              </div>
            ))}
          </div>
        </ChartFrame>
      </div>
    </div>
  )
}
