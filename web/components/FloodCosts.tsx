'use client'

import { useState } from 'react'

// What a basin at each place on the Town's list would cost, for /flash-flood-roads/, sized for one of two storms. The figures are
// worked out in lib/flash-flood-roads.ts and passed in as text, so the page's data stays out of the browser's script.

export type CostRow = { name: string; where: string; land: string; size: string; cost: string }
export type CostView = { key: string; pick: string; note: string; rows: CostRow[]; total: CostRow }

export default function FloodCosts({ views }: { views: CostView[] }) {
  const [key, setKey] = useState(views[0].key)
  const view = views.find((v) => v.key === key)!
  const cells = (r: CostRow) => <><td data-label="Land uphill">{r.land}</td><td data-label="Basin">{r.size}</td><td data-label="Cost"><strong>{r.cost}</strong></td></>
  return (
    <div>
      <fieldset className="rbl-choose">
        <legend>Size each basin to hold</legend>
        <div className="rbl-picks">
          {views.map((v) => (
            <label key={v.key} className={`rbl-pick${v.key === key ? ' is-on' : ''}`}>
              <input type="radio" name="flood-storm" checked={v.key === key} onChange={() => setKey(v.key)} />
              {v.pick}
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">
        <p className="flood-count">{view.note}</p>
        <table className="rbl-stack flood-table">
          <thead><tr><th scope="col">Place</th><th scope="col">Land that drains there</th><th scope="col">Basin</th><th scope="col">Cost</th></tr></thead>
          <tbody>{view.rows.map((r) => <tr key={r.name + r.where}><th scope="row">{r.name} <span>{r.where}</span></th>{cells(r)}</tr>)}</tbody>
          <tfoot><tr><th scope="row">{view.total.name}</th>{cells(view.total)}</tr></tfoot>
        </table>
      </div>
    </div>
  )
}
