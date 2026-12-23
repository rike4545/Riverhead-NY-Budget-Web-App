'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Apple, Citrus, Flame as FlameIcon, FlameKindling, Flower2, PartyPopper, Scroll, Snowflake, TreeDeciduous, Wine, X, type LucideIcon } from 'lucide-react'
import { HOLIDAYS, candles, datesIn, holiday, today, when, type HolidayKey } from '../lib/holidays'
import { Candle, DECOR, Leaf, type Decor } from './festive-shapes'

// The decorations themselves (components/Festive.tsx puts them up): a string of shapes along the masthead's lower
// edge, the same shapes around each search box, a note that says which holiday it is and how to take them down, and,
// in season, an icon beside the leaf in the footer. The styles are in site.css, "Holiday decorations".
//
// Everything drawn is hidden from screen readers and lets clicks through. It moves for less than five seconds and
// then holds still, so nothing keeps blinking beside the text, and it does not move at all under reduced motion.

type Spot = { x: number; y: number; turn: number }

/** A string hung in even swags across a width, and the spots along it. */
function hang(width: number, sag: number, gap: number, exactly?: number) {
  const swags = Math.max(1, Math.round(width / 230)), w = width / swags
  const at = (x: number): Spot => { const t = (x % w) / w; return { x, y: 4 * sag * t * (1 - t), turn: (Math.atan((4 * sag * (1 - 2 * t)) / w) * 180) / Math.PI } }
  const evenly = (count: number) => Array.from({ length: count }, (_, i) => at(((i + 0.5) * width) / count))
  return {
    path: `M0 0${Array.from({ length: swags }, (_, i) => `Q${(i + 0.5) * w} ${2 * sag} ${(i + 1) * w} 0`).join('')}`,
    spots: evenly(exactly ?? swags * Math.max(2, Math.round(w / gap))),
    leaves: evenly(Math.round(width / 15)),
  }
}

/** Even spots around a rounded box, clockwise from its top left, each turned to point away from it. */
function around(w: number, h: number, r: number, gap: number): Spot[] {
  const [across, down, arc] = [w - 2 * r, h - 2 * r, (Math.PI * r) / 2]
  const corner = (cx: number, cy: number, deg: number): Spot => ({ x: cx + r * Math.cos((deg * Math.PI) / 180), y: cy + r * Math.sin((deg * Math.PI) / 180), turn: deg - 90 })
  const sides: [number, (d: number) => Spot][] = [
    [across, (d) => ({ x: r + d, y: 0, turn: 180 })],
    [arc, (d) => corner(w - r, r, -90 + (d / arc) * 90)],
    [down, (d) => ({ x: w, y: r + d, turn: -90 })],
    [arc, (d) => corner(w - r, h - r, (d / arc) * 90)],
    [across, (d) => ({ x: w - r - d, y: h, turn: 0 })],
    [arc, (d) => corner(r, h - r, 90 + (d / arc) * 90)],
    [down, (d) => ({ x: 0, y: h - r - d, turn: 90 })],
    [arc, (d) => corner(r, r, 180 + (d / arc) * 90)],
  ]
  const length = sides.reduce((n, [l]) => n + l, 0), count = Math.round(length / gap)
  return Array.from({ length: count }, (_, i) => {
    let d = (i * length) / count
    for (const [l, spot] of sides) { if (d < l) return spot(d); d -= l }
    return sides[0][1](0)
  })
}

/** An element's own width and height, kept up to date. Its own pixels, so the text-size setting's zoom doesn't matter. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize([el.offsetWidth, el.offsetHeight])
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return [ref, size] as const
}

/** Its turn to appear. Capped, so the last one on a very wide screen has still settled within five seconds. */
const order = (i: number) => ({ '--i': Math.min(i, 60) }) as CSSProperties
const Items = ({ decor, spots, size, turned }: { decor: Decor; spots: Spot[]; size: number; turned: boolean }) => (
  <>{spots.map((s, i) => (
    <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${turned ? s.turn.toFixed(1) : 0}) scale(${size})`}>
      <g className="fest-item" style={order(i)}>{decor.shapes[i % decor.shapes.length]}</g>
    </g>
  ))}</>
)

/** The nine Hanukkah candles on their bar. They are set in from the right, one more each night, and the middle one, raised, lights the rest. */
function Menorah({ x, y, gap, size, lit, bar = true }: { x: number; y: number; gap: number; size: number; lit: number; bar?: boolean }) {
  const nights = [4, 3, 2, 1, -1, -2, -3, -4]
  return (
    <g transform={`translate(${x} ${y})`}>
      {bar && <path d={`M${-4 * gap - 12} 0H${4 * gap + 12}`} stroke="#d9a532" strokeWidth={3.4 * size} strokeLinecap="round" />}
      <rect x={-5 * size} y={-6 * size} width={10 * size} height={6 * size} rx={1.4 * size} fill="#d9a532" />
      <g transform={`translate(0 ${-6 * size}) scale(${size})`}><g className="fest-item" style={order(0)}><Candle fill="#f8fafc" /></g></g>
      {nights.map((p, i) => <g key={p} transform={`translate(${p * gap} 0) scale(${size})`}><g className="fest-item" style={order(3 + i * 4)}><Candle fill={i % 2 ? '#f8fafc' : '#6fa8ec'} lit={i < lit} /></g></g>)}
    </g>
  )
}

type Hung = { show: HolidayKey; still: boolean }
function Garland({ show, still }: Hung) {
  const [ref, [width]] = useSize<HTMLDivElement>()
  const phone = width < 600, size = phone ? 0.72 : 1, sag = phone ? 5 : 11, middle = width / 2
  const decor = DECOR[show]
  const gap = phone ? 24 : 32, bar = 4 * gap + 4, drop = phone ? 25 : 33 // the Hanukkah candles, which hang in the middle
  // The lights hang on either side of the candles, and everything else right across.
  const spans = show === 'hanukkah' ? [[0, middle - bar], [middle + bar, middle - bar]] : [[0, width]]
  return (
    <div ref={ref} className="fest-garland" data-still={still || undefined} aria-hidden="true">
      {width > 0 && (
        <svg width={width} height="48">
          {decor && spans.map(([x, across]) => {
            const { path, spots, leaves } = hang(across, sag, phone ? 27 : 40, decor.exactly)
            return (
              <g key={x} transform={`translate(${x} 0)`}>
                <path d={path} fill="none" stroke={decor.string[0]} strokeWidth={decor.string[1] * size} />
                {decor.leaves && leaves.map((s, i) => <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) scale(${size})`}><g className="fest-item" style={order(i / 2)}><Leaf turn={i % 2 ? 38 : -30} fill={decor.leaves![i % decor.leaves!.length]} /></g></g>)}
                <Items decor={decor} spots={spots} size={decor.exactly ? Math.min(size, across / decor.exactly / 15) : size} turned={false} />
              </g>
            )
          })}
          {show === 'hanukkah' && (
            <>
              <path d={`M${middle - bar} 0V${drop}M${middle + bar} 0V${drop}`} stroke="#d9a532" strokeWidth="1.4" />
              <Menorah x={middle} y={drop} gap={gap} size={phone ? 0.78 : 1} lit={candles(today())} />
            </>
          )}
          {show === 'yom-kippur' && <g transform={`translate(${middle} ${phone ? 25 : 34}) scale(${phone ? 0.95 : 1.25})`}><path d="M-9 0H9" stroke="#aebccb" strokeWidth="2.6" strokeLinecap="round" /><Candle /></g>}
        </svg>
      )}
    </div>
  )
}

function Wrap({ show, still }: Hung) {
  const [ref, [w, h]] = useSize<HTMLDivElement>()
  const decor = DECOR[show], size = 0.56
  return (
    <div ref={ref} className="fest-wrap" data-still={still || undefined} aria-hidden="true">
      {w > 0 && (
        <svg width={w} height={h}>
          {show === 'hanukkah' ? <Menorah x={w / 2} y={1} gap={Math.min(46, (w - 60) / 8)} size={0.72} lit={candles(today())} bar={false} />
            : decor ? (
              <>
                <rect width={w} height={h} rx="16" fill="none" stroke={decor.string[0]} strokeWidth={decor.string[1] * 0.8} />
                {decor.leaves && around(w, h, 16, 13).map((s, i) => <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) scale(${size * 0.85})`}><g className="fest-item" style={order(i / 3)}><Leaf turn={s.turn + (i % 2 ? 130 : 40)} fill={decor.leaves![i % decor.leaves!.length]} /></g></g>)}
                <Items decor={decor} spots={around(w, h, 16, 29).map((s) => (decor.outward ? s : { ...s, y: s.y - 6 }))} size={size} turned={Boolean(decor.outward)} />
              </>
            ) : <g transform={`translate(${w / 2} 1) scale(.95)`}><Candle /></g>}
        </svg>
      )}
    </div>
  )
}

const ICON: Record<HolidayKey, LucideIcon> = {
  christmas: Snowflake, 'tu-bishvat': TreeDeciduous, purim: PartyPopper, passover: Wine, 'lag-baomer': FlameKindling, shavuot: Flower2,
  'rosh-hashanah': Apple, 'yom-kippur': FlameIcon, sukkot: Citrus, 'simchat-torah': Scroll, hanukkah: FlameIcon,
}

type Places = { masthead: Element | null; boxes: Element[]; footer: Element | null }
const NOWHERE: Places = { masthead: null, boxes: [], footer: null }
const look = (): Places => ({ masthead: document.querySelector('.rbl-mast'), boxes: Array.from(document.querySelectorAll('.nav-field, .home-search, .rbl-search-field')), footer: document.querySelector('.rbl-foot-links') })

export default function FestiveDecorations({ up, fresh, season, next, onPick, onToggle, onDown, onClose }: {
  up: HolidayKey | null
  fresh: boolean
  season: HolidayKey | null
  /** What typing /festive again would put up, when two holidays overlap. */
  next: HolidayKey | null
  onPick: (key: HolidayKey) => void
  onToggle: () => void
  onDown: () => void
  /** After a button in the note has closed it. */
  onClose: () => void
}) {
  const [note, setNote] = useState(false)
  const [says, setSays] = useState(['', ''])
  const [places, setPlaces] = useState(NOWHERE)
  const shown = holiday(up), day = today(), year = new Date(day * 86_400_000).getUTCFullYear()

  // The search page swaps one box for another, so what is decorated follows what is there.
  useEffect(() => {
    const find = () => setPlaces((was) => { const is = look(); return is.masthead === was.masthead && is.footer === was.footer && is.boxes.length === was.boxes.length && is.boxes.every((b, i) => b === was.boxes[i]) ? was : is })
    find()
    if (!up) return
    const watch = new MutationObserver(find)
    watch.observe(document.body, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [up])
  useEffect(() => { setNote(Boolean(up) && fresh) }, [up, fresh])
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => {
    const wait = setTimeout(() => setSays(shown && fresh ? [shown.greeting, when(shown, today())] : ['', '']), 150)
    return () => clearTimeout(wait)
  }, [shown, fresh])

  const Icon = ICON[up ?? season ?? 'christmas']
  const label = `${holiday(up ?? season)?.name} decorations`
  const one = up === 'yom-kippur' // a single candle, and nothing about it moves
  const still = !fresh || one, away = one ? 'Put it away' : 'Take them down'
  return (
    <>
      {up && places.masthead && createPortal(<Garland key={up} show={up} still={still} />, places.masthead)}
      {up && places.boxes.map((box, i) => createPortal(<Wrap key={`${up}${i}`} show={up} still={still} />, box))}
      {(up || season) && places.footer && createPortal(
        <button type="button" className="rbl-foot-fest" aria-pressed={Boolean(up)} aria-label={label} title={label} onClick={up ? onDown : onToggle}><Icon size={16} aria-hidden="true" /></button>, places.footer)}
      <section className="fest-note" aria-label="Holiday decorations" hidden={!note}>
        <p role="status"><strong>{says[0]}</strong> {says[1]}</p>
        <p>{one ? 'It stays' : 'They stay up'} while you look around. Type <kbd>/festive</kbd> again {next ? `for ${holiday(next)?.name}` : `to ${away.toLowerCase()}`}.</p>
        <div>
          <label>Holiday
            <select value={up ?? ''} onChange={(e) => onPick(e.target.value as HolidayKey)}>
              {[false, true].map((jewish) => (
                <optgroup key={String(jewish)} label={jewish ? `Jewish holidays, ${year}` : `${year}`}>
                  {HOLIDAYS.filter((h) => h.jewish === jewish).map((h) => <option key={h.key} value={h.key}>{h.name}: {datesIn(h, year)}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <button type="button" className="fest-down" onClick={() => { onDown(); onClose() }}>{away}</button>
        </div>
        <button type="button" className="fest-hide" aria-label="Hide this note" onClick={() => { setNote(false); onClose() }}><X size={18} aria-hidden="true" /></button>
      </section>
    </>
  )
}
