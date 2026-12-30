'use client'

import { useState } from 'react'
import type { Stretch } from '../lib/flash-flood-roads'

// Every road this site's ground check puts under six inches of water or more, for /flash-flood-roads/: the ones beside farmland
// first, or all of them, or a road the reader types. A typed name is looked for among the roads on record too, because the check
// misses some of those. The map shows the same stretches as dots on the ground drawn by components/FloodMap.tsx; the list is its
// equivalent in words. Depths are in bands, because the check is only that good.

const water = (inches: number) => (inches >= 24 ? 'Over 2 feet' : inches >= 12 ? '1 to 2 feet' : '6 to 11 inches')
const SHORT: Record<string, string> = { ave: 'avenue', av: 'avenue', rd: 'road', st: 'street', ln: 'lane', dr: 'drive', ct: 'court', pl: 'place', blvd: 'boulevard', rt: 'route', rte: 'route', tpke: 'turnpike', n: 'north' }
const words = (s: string) => s.toLowerCase().replace(/[.,’']/g, '').split(/\s+/).filter(Boolean).map((w) => SHORT[w] ?? w).join(' ')
/** Numbered routes and the street names they go by on the State's map. */
const ALSO: Record<string, string[]> = { 'route 58': ['old country road'], 'route 25': ['main road', 'main street', 'middle country road'] }
const KINDS = new Set(['avenue', 'road', 'street', 'lane', 'drive', 'court', 'place', 'boulevard', 'path', 'way', 'row', 'turnpike'])
/** "roanoke road" without its last word, for a reader who remembers the name but not what kind of road it is. */
const nameOnly = (asked: string) => (KINDS.has(asked.split(' ').pop()!) ? asked.split(' ').slice(0, -1).join(' ') : '')
const matches = (road: string, asked: string) => [asked, ...(ALSO[asked] ?? [])].some((name) => words(road).includes(name))
const FEW = 12

/** A road on record: its name, where on it, and its entry on this page. */
export type OnRecord = { road: string; where: string; href: string; says: string }
type Row = { key: string; road: string; hamlet: string; near: string | null; inches: number; spots: number }
/** One row for each road in each hamlet, deepest first. */
function rowsOf(stretches: Stretch[]): Row[] {
  const rows = new Map<string, Row>()
  for (const [road, hamlet, near, inches] of stretches) {
    const key = `${road}|${hamlet}`, row = rows.get(key)
    if (!row) rows.set(key, { key, road, hamlet, near, inches, spots: 1 })
    else {
      row.spots += 1
      if (inches > row.inches) Object.assign(row, { inches, near })
    }
  }
  return Array.from(rows.values()).sort((a, b) => b.inches - a.inches || a.road.localeCompare(b.road))
}

export default function FloodLookup({ stretches, records, view }: { stretches: Stretch[]; records: OnRecord[]; view: string }) {
  const [farms, setFarms] = useState(true)
  const [typed, setTyped] = useState('')
  const [all, setAll] = useState(false)
  const exact = words(typed), bare = nameOnly(exact)
  const listed = (name: string) => stretches.some((s) => matches(s[0], name)) || records.some((r) => matches(r.road, name))
  const loose = bare !== '' && !listed(exact) && listed(bare)
  const asked = loose ? bare : exact
  const shown = stretches.filter((s) => (asked ? matches(s[0], asked) : s[4] || !farms))
  const rows = rowsOf(shown)
  const onRecord = asked ? records.filter((r) => matches(r.road, asked)) : []
  const picks: [boolean, string, number][] = [[true, 'Beside farmland', rowsOf(stretches.filter((s) => s[4])).length], [false, 'Every road', rowsOf(stretches).length]]
  const count = `${rows.length} ${rows.length === 1 ? 'road' : 'roads'}`

  return (
    <div>
      <fieldset className="rbl-choose">
        <legend>Which roads?</legend>
        <div className="rbl-picks">
          {picks.map(([on, label, n]) => (
            <label key={label} className={`rbl-pick${!asked && farms === on ? ' is-on' : ''}`}>
              <input type="radio" name="flood-roads" checked={!asked && farms === on} onChange={() => { setFarms(on); setTyped(''); setAll(false) }} />
              {label} ({n})
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flood-ask">
        Or look up a road
        <input type="search" value={typed} onChange={(e) => { setTyped(e.target.value); setAll(false) }} placeholder="e.g., Reeves Avenue" autoComplete="off" />
      </label>

      <div className="rbl-chart">
        <div className="flood-map">
          <svg viewBox={view} aria-hidden="true" focusable="false">
            <use href="#flood-ground" />
            {stretches.map((s, i) => <circle key={i} cx={s[5]} cy={s[6]} className={shown.includes(s) ? 'is-shown' : undefined} />)}
          </svg>
        </div>
      </div>

      <div role="status">
        {loose && <p className="flood-count">Nothing here is called {typed.trim()}, so these are the roads with that name.</p>}
        {onRecord.length > 0 && (
          <>
            <p className="flood-count">On record as flooding:</p>
            <ul className="flood-rows">{onRecord.map((r) => <li key={r.href}><a href={r.href}>{r.road}</a> {r.where}<span>{r.says}</span></li>)}</ul>
          </>
        )}
        <p className="flood-count">
          {rows.length > 0
            ? asked ? 'Where our check puts six inches of water or more:' : farms ? `${count} with six inches of water or more beside farmland, deepest first:` : `${count} with six inches of water or more somewhere, deepest first:`
            : onRecord.length > 0 ? 'Our check puts less than six inches here, so it misses this one.' : 'We have no record of flooding on a road by that name, and our check puts less than six inches there. It can miss places, so tell the Town if yours floods.'}
        </p>
      </div>
      <ul className="flood-rows">
        {(all ? rows : rows.slice(0, FEW)).map((r) => (
          <li key={r.key}>
            <strong>{r.road}</strong>, {r.hamlet}
            <span>{water(r.inches)}{r.near ? ` near ${r.near}` : ''}{r.spots > 1 ? `, and ${r.spots - 1} more ${r.spots > 2 ? 'spots' : 'spot'}` : ''}</span>
          </li>
        ))}
      </ul>
      {rows.length > FEW && <button type="button" className="rbl-pick" onClick={() => setAll(!all)} aria-expanded={all}>{all ? `Show the first ${FEW} only` : `Show all ${rows.length} roads`}</button>}
    </div>
  )
}
