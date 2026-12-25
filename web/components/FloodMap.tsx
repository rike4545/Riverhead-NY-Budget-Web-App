import type { CSSProperties } from 'react'
import outline from '../public/data/geo/riverhead-outline.json'
import { LISTED, MAP, MAPPED, OTHERS } from '../lib/flash-flood-roads'

// The two maps on /flash-flood-roads/: the Town, its farm parcels and its main roads, on the same drawing as TownShape. This one
// carries the Town's own list. Its numbers are links to the entries under it, so the map needs no script, and the list is its
// equivalent in words. The second map (components/FloodLookup.tsx) reuses the ground drawn here.

const VIEW = { x: -10, y: -14, w: 1046, h: 536 }
export const floodView = `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`
const place = ([x, y]: readonly number[]) => ({ left: `${((x - VIEW.x) / VIEW.w) * 100}%`, top: `${((y - VIEW.y) / VIEW.h) * 100}%` }) as CSSProperties

/** Where each number stands: clear of the others, with a line to its road. */
const NUMBERS: Record<string, [number, number]> = {
  'sound-hulse': [212, 92], 'sound-edwards': [322, 66], 'reeves-horton-roanoke': [470, 44], edwards: [330, 332], manor: [418, 404],
  'horton-reeves': [456, 318], 'roanoke-joyce': [560, 404], doctors: [692, 384], 'peconic-bay': [890, 330],
}
const NAMES: { text: string; at: [number, number] }[] = [
  { text: 'Long Island Sound', at: [660, 10] }, { text: 'Peconic Bay', at: [890, 420] }, { text: 'Wading River', at: [84, 72] }, { text: 'Calverton', at: [206, 404] },
]

export default function FloodMap() {
  return (
    <div className="rbl-chart">
      <div className="flood-map" role="group" aria-label="Map of the places on the Town’s list. Each number goes to its entry below the map.">
        <svg viewBox={floodView} aria-hidden="true" focusable="false">
          <g id="flood-ground">
            <path d={outline.path} className="flood-town" />
            <path d={MAP.farms} className="flood-farm" fillRule="evenodd" />
            <path d={MAP.roads} className="flood-road" />
          </g>
          {MAPPED.map((s) => <line key={s.id} x1={NUMBERS[s.id][0]} y1={NUMBERS[s.id][1]} x2={s.found.at[0]} y2={s.found.at[1]} className="is-lead" />)}
          {MAPPED.map((s) => <path key={s.id} d={s.found.line} className="is-listed" />)}
        </svg>
        {NAMES.map((n) => <span key={n.text} aria-hidden="true" className="flood-name" style={place(n.at)}>{n.text}</span>)}
        {OTHERS.map((s) => s.found && <span key={s.id} aria-hidden="true" className="flood-dot" style={place(s.found.at)} />)}
        {LISTED.map((s, i) => s.found && <a key={s.id} href={`#place-${i + 1}`} className="flood-no" style={place(NUMBERS[s.id])} aria-label={`${i + 1}: ${s.road}, ${s.where}`}>{i + 1}</a>)}
      </div>
      <ul className="flood-key">
        <li><span aria-hidden="true" className="flood-no">1</span>On the Town’s list</li>
        <li><span aria-hidden="true" className="flood-dot" />Also reported flooded</li>
        <li><span aria-hidden="true" className="flood-patch" />Farm parcels</li>
      </ul>
    </div>
  )
}
