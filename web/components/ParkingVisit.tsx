'use client'

import { useState } from 'react'
import { CURB, LOTS, STAYS, WHEN, paidSpaces, permitSpaces, spacesOf, visit, type WhenId } from '../lib/downtown-parking'

// What one visit downtown would cost under the draft parking plan, for
// /downtown-parking/: pick a lot on a sketch, a time and a length of stay. The
// lots are radio buttons laid over the drawing, so a keyboard or a screen reader
// can pick one too. The sketch is traced from the map on slide 13 of the draft,
// and each kind of lot has its own line as well as its own colour. The rules are
// in lib/downtown-parking.ts.

const VIEW = { x: 40, y: 10, w: 1330, h: 850 }
const at = ([x, y]: [number, number], turn = 0) => ({ left: `${((x - VIEW.x) / VIEW.w) * 100}%`, top: `${((y - VIEW.y) / VIEW.h) * 100}%`, '--turn': `${turn}deg` }) as React.CSSProperties

const STREETS = [
  'M55 392 L300 502 L372 552 L500 573 L990 571 L1370 520', // West Main Street, then East Main Street
  'M245 280 L1370 264', // Second Street
  'M200 25 L262 280 L306 500', // Griffing Avenue
  'M482 25 L505 571', // Roanoke Avenue
  'M452 575 L380 800', // Peconic Avenue
  'M800 60 L842 270 L892 568', // East Avenue
  'M1100 268 L1134 548', // Union Avenue
  'M500 149 L815 141', // Third Street
]
const NAMES: { text: string; at: [number, number]; turn?: number; wide?: boolean }[] = [
  { text: 'East Main St', at: [640, 572] },
  { text: 'Second St', at: [735, 274], wide: true },
  { text: 'Third St', at: [745, 143], wide: true },
  { text: 'Griffing Ave', at: [232, 222], turn: 76, wide: true },
  { text: 'Roanoke Ave', at: [502, 350], turn: 88, wide: true },
  { text: 'Peconic Ave', at: [416, 690], turn: -72, wide: true },
  { text: 'Union Ave', at: [1116, 380], turn: 83, wide: true },
  { text: 'Suffolk Theater', at: [735, 526], wide: true },
  { text: 'Town Hall', at: [395, 228], wide: true },
  { text: 'Peconic River', at: [660, 822] },
]

const stayName = (h: number) => (h < 1 ? '30 minutes' : `${Math.floor(h)}½ hours`)
const total = (n: number) => n.toLocaleString('en-US')

export default function ParkingVisit() {
  const [lot, setLot] = useState(1)
  const [when, setWhen] = useState<WhenId>('thufri')
  const [stay, setStay] = useState(2.5)
  const [permit, setPermit] = useState(false)
  const answer = visit({ lot, when, stay, permit })

  return (
    <div className="rbl-park">
      <fieldset>
        <legend>Pick a lot</legend>
        <div className="rbl-chart">
          <div className="rbl-park-map">
            <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true" focusable="false">
              <polygon points="180,690 300,748 450,756 560,782 660,774 760,758 865,798 925,812 1000,796 1168,772 1215,742 1370,742 1370,860 40,860 40,690" fill="var(--rbl-info-bg)" />
              {STREETS.map((d) => <path key={d} d={d} fill="none" stroke="var(--rbl-track)" strokeWidth={22} strokeLinejoin="round" />)}
              {LOTS.map((l) => <polygon key={l.n} points={l.shape} className={`is-${l.kind}`} />)}
            </svg>
            {NAMES.map((s) => <span key={s.text} aria-hidden="true" className={s.wide ? 'is-wide' : undefined} style={at(s.at, s.turn)}>{s.text}</span>)}
            {LOTS.map((l) => (
              <label key={l.n} className={`rbl-lot is-${l.kind}${lot === l.n ? ' is-on' : ''}`} style={at(l.at)}>
                <input type="radio" name="parking-lot" checked={lot === l.n} onChange={() => setLot(l.n)} aria-label={`Lot ${l.n}, ${l.name}, ${l.where}`} />
                {l.n}
              </label>
            ))}
            <label className={`rbl-lot is-curb${lot === 0 ? ' is-on' : ''}`} style={at(CURB.at)}>
              <input type="radio" name="parking-lot" checked={lot === 0} onChange={() => setLot(0)} aria-label="Main Street curb" />
              Curb
            </label>
          </div>
        </div>
        <ul className="rbl-park-key">
          <li><span aria-hidden="true" className="rbl-lot is-paid">1</span><span><strong>Would charge:</strong> {total(paidSpaces)} spaces in Lots 1, 2 and 4, with {permitSpaces} more for permits</span></li>
          <li><span aria-hidden="true" className="rbl-lot is-free">8</span><span><strong>Free:</strong> {total(spacesOf('free'))} spaces in six outer lots, and {CURB.spaces} at Main Street’s curb</span></li>
          <li><span aria-hidden="true" className="rbl-lot is-shared">10</span><span><strong>Shared:</strong> {total(spacesOf('shared'))} spaces, free in the evening, on weekends and during big events</span></li>
        </ul>
      </fieldset>

      <div className="rbl-park-ask">
        <fieldset>
          <legend>When, from April to October?</legend>
          <div className="rbl-picks">
            {WHEN.map((w) => (
              <label key={w.id} className={`rbl-pick${when === w.id ? ' is-on' : ''}`}>
                <input type="radio" name="parking-when" checked={when === w.id} onChange={() => setWhen(w.id)} />
                {w.id === 'winter' ? 'In winter instead' : w.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>For how long?</legend>
          <div className="rbl-picks">
            {STAYS.map((h) => (
              <label key={h} className={`rbl-pick${stay === h ? ' is-on' : ''}`}>
                <input type="radio" name="parking-stay" checked={stay === h} onChange={() => setStay(h)} />
                {stayName(h)}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="rbl-park-permit">
          <input type="checkbox" checked={permit} onChange={(e) => setPermit(e.target.checked)} />
          I have a State handicapped parking permit
        </label>
        <div className="rbl-park-answer" role="status">
          <span>{lot ? `Lot ${lot}` : 'Main Street curb'}, {stayName(stay)}</span>
          <strong>{answer.head}</strong>
          <p>{answer.text}</p>
        </div>
      </div>
    </div>
  )
}
