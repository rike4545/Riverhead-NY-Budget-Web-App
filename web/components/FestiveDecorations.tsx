'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Apple, Bird, Cherry, Citrus, Clock, Compass, Flame as FlameIcon, FlameKindling, Flower, Flower2, Gift, HardHat, Lamp, Medal, PartyPopper, Scroll, Snowflake, Sparkles, Star, TreeDeciduous, Wheat, Wine, X, type LucideIcon } from 'lucide-react'
import { HOLIDAYS, holiday, today, yearOf, type HolidayKey } from '../lib/holidays'
import { GROUPS, NOTES, TONGUES, candles, datesIn, when } from '../lib/holiday-notes'
import { Candle, DECOR, Leaf, type Decor } from './festive-shapes'

// The decorations themselves (components/Festive.tsx puts them up): a string of shapes along the masthead's lower edge;
// when a reader has asked for them, the same shapes around each search box and a note that says which holiday it is and
// how to take them down; and, in season, an icon beside the leaf in the footer. The styles are in site.css, "Holiday
// decorations".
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

/** Where each set of candles stands, in the order they are lit. The middle one, 0, stands higher. */
const STANDS = {
  // Set in from the right, one more each night. The shamash in the middle lights the rest, so it is always lit.
  hanukkah: { places: [0, 4, 3, 2, 1, -1, -2, -3, -4], wood: '#d9a532', fill: (p: number) => (p === 0 || Math.abs(p) % 2 ? '#f8fafc' : '#6fa8ec'), lit: (n: number) => n + 1 },
  // The black one in the middle first, then from left to right on the days after: three red, then three green.
  kwanzaa: { places: [0, -3, -2, -1, 1, 2, 3], wood: '#8a5b3a', fill: (p: number) => (p === 0 ? '#23252b' : p < 0 ? '#d2403f' : '#2f9a5f'), lit: (n: number) => n },
}
type Kind = keyof typeof STANDS
const halfOf = (kind: Kind) => (STANDS[kind].places.length - 1) / 2
/** Hanukkah's nine candles, or Kwanzaa's seven, on their bar, with as many lit as the day calls for. */
function Candles({ kind, x, y, gap, size, bar = true }: { kind: Kind; x: number; y: number; gap: number; size: number; bar?: boolean }) {
  const { places, wood, fill, lit } = STANDS[kind], burning = lit(candles(kind, today())), end = halfOf(kind) * gap + 12
  return (
    <g transform={`translate(${x} ${y})`}>
      {bar && <path d={`M${-end} 0H${end}`} stroke={wood} strokeWidth={3.4 * size} strokeLinecap="round" />}
      <rect x={-5 * size} y={-6 * size} width={10 * size} height={6 * size} rx={1.4 * size} fill={wood} />
      {places.map((p, i) => <g key={p} transform={`translate(${p * gap} ${p ? 0 : -6 * size}) scale(${size})`}><g className="fest-item" style={order(i * 4)}><Candle fill={fill(p)} lit={i < burning} /></g></g>)}
    </g>
  )
}

type Hung = { show: HolidayKey; still: boolean }
/** The string along the masthead. `little` is only its right-hand end, or only the candles, for a reader who asked for less. */
function Garland({ show, still, little }: Hung & { little: boolean }) {
  const [ref, [width]] = useSize<HTMLDivElement>()
  const phone = width < 1000, size = phone ? 0.72 : 1, sag = phone ? 5 : 11 // a tablet's page titles start as high as a phone's
  const decor = DECOR[show], kind = decor?.candles
  const gap = phone ? (little ? 17 : 24) : little ? 24 : 32, bar = kind ? halfOf(kind) * gap + 4 : 0, drop = phone ? 25 : 33
  const middle = little ? width - bar - (phone ? 14 : 28) : width / 2 // candles hang in the middle, or the corner
  // The rest hangs on either side of the candles, or right across when there are none.
  const end = Math.min(width, phone ? 122 : 230), spans = little ? (kind ? [] : [[width - end, end]]) : kind ? [[0, middle - bar], [middle + bar, middle - bar]] : [[0, width]]
  return (
    <div ref={ref} className="fest-garland" data-holiday={show} data-still={still || undefined} aria-hidden="true">
      {width > 0 && (
        <svg width={width} height="48">
          {decor && spans.map(([x, across]) => {
            const exactly = little ? undefined : decor.exactly
            const { path, spots, leaves } = hang(across, sag, phone ? 27 : 40, exactly)
            return (
              <g key={x} transform={`translate(${x} 0)`}>
                <path d={path} fill="none" stroke={decor.string[0]} strokeWidth={decor.string[1] * size} />
                {decor.leaves && leaves.map((s, i) => <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) scale(${size})`}><g className="fest-item" style={order(i / 2)}><Leaf turn={i % 2 ? 38 : -30} fill={decor.leaves![i % decor.leaves!.length]} /></g></g>)}
                <Items decor={decor} spots={spots} size={exactly ? Math.min(size, across / exactly / 15) : size} turned={false} />
              </g>
            )
          })}
          {kind && (
            <>
              <path d={`M${middle - bar} 0V${drop}M${middle + bar} 0V${drop}`} stroke={STANDS[kind].wood} strokeWidth="1.4" />
              <Candles kind={kind} x={middle} y={drop} gap={gap} size={phone ? 0.78 : 1} />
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
          {decor?.candles ? <Candles kind={decor.candles} x={w / 2} y={1} gap={Math.min(46, (w - 60) / 8)} size={0.72} bar={false} />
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
  greetings: Gift, 'polish-town': Star, navidad: Sparkles, ukrainian: Wheat, kwanzaa: FlameIcon, diwali: Lamp,
  'new-year': Clock, 'mlk-day': Bird, 'presidents-day': Cherry, 'memorial-day': Flower, juneteenth: Star, 'independence-day': Sparkles,
  'labor-day': HardHat, 'columbus-day': Compass, 'veterans-day': Medal, thanksgiving: Wheat, christmas: Snowflake,
  'tu-bishvat': TreeDeciduous, purim: PartyPopper, passover: Wine, 'lag-baomer': FlameKindling, shavuot: Flower2,
  'rosh-hashanah': Apple, 'yom-kippur': FlameIcon, sukkot: Citrus, 'simchat-torah': Scroll, hanukkah: FlameIcon,
}

type Places = { masthead: Element | null; boxes: Element[]; footer: Element | null }
const NOWHERE: Places = { masthead: null, boxes: [], footer: null }
const look = (): Places => ({ masthead: document.querySelector('.rbl-mast'), boxes: Array.from(document.querySelectorAll('.nav-field, .home-search, .rbl-search-field')), footer: document.querySelector('.rbl-foot-links') })

export default function FestiveDecorations({ up, asked, fresh, little, season, next, onPick, onToggle, onDown, onClose }: {
  up: HolidayKey | null
  /** Whether a reader put them up. The calendar's are only the string: no note, and nothing that would move the page. */
  asked: boolean
  fresh: boolean
  /** Only a few, in the corner. */
  little: boolean
  season: HolidayKey | null
  /** What typing /festive again would put up, when holidays overlap. */
  next: HolidayKey | null
  onPick: (key: HolidayKey) => void
  /** The footer's icon. */
  onToggle: () => void
  /** The note's button. */
  onDown: () => void
  /** After a button in the note has closed it. */
  onClose: () => void
}) {
  const [note, setNote] = useState(false)
  const [says, setSays] = useState(['', ''])
  const [places, setPlaces] = useState(NOWHERE)
  const shown = holiday(up), year = yearOf(today()), about = shown && NOTES[shown.key]

  // The search page swaps one box for another, so what is decorated follows what is there.
  useEffect(() => {
    const find = () => setPlaces((was) => { const is = look(); return is.masthead === was.masthead && is.footer === was.footer && is.boxes.length === was.boxes.length && is.boxes.every((b, i) => b === was.boxes[i]) ? was : is })
    find()
    if (!up || !asked) return
    const watch = new MutationObserver(find)
    watch.observe(document.body, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [up, asked])
  useEffect(() => { setNote(Boolean(up) && asked && fresh) }, [up, asked, fresh])
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => {
    const wait = setTimeout(() => setSays(shown && asked && fresh ? [NOTES[shown.key].greeting, when(shown, today())] : ['', '']), 150)
    return () => clearTimeout(wait)
  }, [shown, asked, fresh])

  const Icon = ICON[up ?? season ?? 'christmas']
  const label = `${holiday(up ?? season)?.name} decorations`
  const one = up === 'yom-kippur' // a single candle
  const still = !fresh || Boolean(shown?.solemn), away = one ? 'Put it away' : 'Take them down'
  return (
    <>
      {up && places.masthead && createPortal(<Garland key={`${up}${asked}${little}`} show={up} still={still} little={little} />, places.masthead)}
      {up && asked && places.boxes.map((box, i) => createPortal(<Wrap key={`${up}${i}`} show={up} still={still} />, box))}
      {(up || season) && places.footer && createPortal(
        <button type="button" className="rbl-foot-fest" aria-pressed={Boolean(up)} aria-label={label} title={label} onClick={onToggle}><Icon size={16} aria-hidden="true" /></button>, places.footer)}
      <section className="fest-note" aria-label="Holiday decorations" hidden={!note}>
        <p role="status"><strong lang={about?.lang}>{says[0]}</strong> {says[1]}</p>
        {up === 'greetings' && <ul className="fest-tongues" aria-label="Happy holidays, in the languages of Riverhead’s families">{TONGUES.map((t) => <li key={t.lang} lang={t.lang} dir={t.lang === 'he' ? 'rtl' : undefined}>{t.words}</li>)}</ul>}
        {about?.about && <p>{about.about}{about.source && <> <a href={about.source[1]}>{about.source[0]}</a></>}</p>}
        <p>{one ? 'It stays' : 'They stay up'} while you look around. Type <kbd>/festive</kbd> again {next ? `for ${holiday(next)?.name}` : `to ${away.toLowerCase()}`}.</p>
        <div>
          <label>Holiday
            <select value={up ?? ''} onChange={(e) => onPick(e.target.value as HolidayKey)}>
              {GROUPS.map(([group, title]) => (
                <optgroup key={group} label={title(year)}>
                  {HOLIDAYS.filter((h) => h.group === group).map((h) => <option key={h.key} value={h.key}>{h.name}: {datesIn(h, year)}</option>)}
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
