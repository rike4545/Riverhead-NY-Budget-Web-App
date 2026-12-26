'use client'

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { scatter } from '../lib/snow'
import { sunTimes } from '../lib/sun'
import type { Sky } from '../lib/weather'

// The sky at the top of a page (components/Weather.tsx). It is there to be noticed once and then forgotten: a few pale shapes on
// the right, drawn flat in the page's own colors, away from most of the words; site.css, "Riverhead's weather", keeps them pale.
// It moves only on the first page of a visit, for less than three seconds, or five for snow, which also falls on the first
// page after it begins. It never moves for a reader who asks for less motion. Lightning is a drawing that never flashes. The
// words under it (components/WeatherLink.tsx) say what it is.

const CLOUD = 'M30 60C13 60 4 50 4 39 4 28 13 20 24 20 28 8 40 0 54 0 69 0 81 9 85 22 89 19 94 18 99 18 111 18 121 27 122 39 132 40 138 46 138 53 138 58 134 60 128 60Z'
/** Where clouds stand: how far across, how far down in pixels, and how large. The more there are, the more of the sky they fill. */
const CLOUDS: [across: number, down: number, size: number][][] = [
  [],
  [[86, 62, 0.5]],
  [[66, 20, 0.5], [87, 60, 0.6]],
  [[60, 12, 0.6], [75, 40, 0.5], [90, 10, 0.7]],
  [[57, 4, 0.65], [71, 18, 0.6], [84, 0, 0.75], [95, 26, 0.6]],
]
const STARS = [[58, 30, 1.1], [64, 64, 1.3], [70, 18, 1], [75, 46, 1.2], [81, 82, 1], [85, 20, 1.3], [90, 96, 1.1], [98, 90, 1.2]]
/** One tile of rain, repeated to fill the page's width. Each drop is a place across, a place down and a length. */
const DROPS = [[18, 20, 14], [74, 74, 16], [132, 26, 13], [170, 128, 15], [44, 156, 15], [104, 204, 14]]

/** A sheet of rain, one tile taller than the page's top, so it can fall by a tile and end where it is drawn. */
function Rain({ near }: { near: number }) {
  const id = useId(), size = [1, 0.8][near]
  return (
    <svg className="wx-rain" style={{ '--wx-tile': `${-260 * size}px` } as CSSProperties}>
      <pattern id={id} width={190 * size} height={260 * size} patternUnits="userSpaceOnUse" patternTransform={`translate(${near * 57} 0)`}>
        <g transform={`scale(${size})`}>{DROPS.map(([x, y, l]) => <path key={x} d={`M${x} ${y}v${l}`} />)}</g>
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

/** A flake's size and how far it falls, in pixels: far off, small and slow, or close by. */
const FLAKES = [[3, 130], [4, 190], [6, 260]] as const
type Flake = { n: number; left: number; top: number; late: boolean }
/**
 * Snow, a flake at a time, so many to each 10,000 square pixels. Each falls to its own place and rests there. They fall behind
 * the words, but one that would come to rest behind them is left out. That is worked out again when the words move: when the
 * page changes size, and when the typeface arrives. A flake that joins them then is late, and is simply there.
 */
function Snow({ thick, wind }: { thick: number; wind: number }) {
  const ref = useRef<HTMLDivElement>(null), [flakes, setFlakes] = useState<Flake[]>([])
  useEffect(() => {
    const snow = ref.current!, top = snow.closest('.wx')!.parentElement!
    const place = () => {
      const box = snow.getBoundingClientRect(), walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT), line = document.createRange(), words: DOMRect[] = []
      while (walk.nextNode()) { line.selectNodeContents(walk.currentNode); words.push(...Array.from(line.getClientRects())) }
      const many = Math.round((snow.offsetWidth * snow.offsetHeight * thick) / 10_000)
      const clear = Array.from({ length: many }, (_, i) => i + 1).flatMap((n) => {
        const [x, y] = scatter(n), [across, down] = [box.left + x * box.width, box.top + y * box.height]
        const behind = words.some((w) => across > w.left - 10 && across < w.right + 2 && down > w.top - 10 && down < w.bottom + 2)
        return behind ? [] : [{ n, left: Math.round(x * snow.offsetWidth), top: Math.round(y * snow.offsetHeight) }]
      })
      setFlakes((was) => clear.map((f) => ({ ...f, late: was.length > 0 && !was.some((w) => w.n === f.n && !w.late) })))
    }
    const watch = new ResizeObserver(place)
    watch.observe(snow)
    document.fonts.addEventListener('loadingdone', place)
    return () => { watch.disconnect(); document.fonts.removeEventListener('loadingdone', place) }
  }, [thick])
  return (
    <div ref={ref} className="wx-snow">
      {flakes.map(({ n, left, top, late }) => {
        const [size, falls] = FLAKES[n % 3]
        return <i key={n} data-late={late || undefined} style={{ left, top, width: size, height: size, '--from': `${Math.round(-wind * falls)}px ${-falls}px`, '--sway': `${n % 2 ? 8 : -8}px` } as CSSProperties} />
      })}
    </div>
  )
}

export default function WeatherScene({ sky, moves }: { sky: Sky; moves: boolean }) {
  const now = Date.now(), [rise, set] = sunTimes(now), night = now < rise || now >= set
  const lean = Math.max(-22, Math.min(22, -sky.wind * 0.7)) // rain falls the way the wind blows it, on a map with north at the top
  const rains = sky.falls === 'rain' ? (sky.amount === 3 ? [0, 1] : [0]) : sky.falls === 'both' ? [0] : []
  const thick = sky.falls === 'snow' ? [0, 1.4, 2.2, 3.2][sky.amount] : sky.falls === 'both' ? 1 : 0
  return (
    <div className="wx" data-sky={sky.falls ?? (sky.fog ? 'fog' : sky.clouds > 2 ? 'cloud' : night ? 'night' : 'sun')} data-night={night || undefined} data-moves={moves || undefined} aria-hidden="true" style={{ '--wx-lean': `${lean}deg`, '--wx-drift': `${sky.wind < 0 ? 22 : -22}px` } as CSSProperties}>
      <svg className="wx-sky">
        {sky.clouds < 3 && night && STARS.slice(0, [8, 6, 4][sky.clouds]).map(([x, y, r]) => <circle key={x} className="wx-star" cx={`${x}%`} cy={y} r={r} />)}
        {sky.clouds < 4 && (
          <svg x="100%" y="0" overflow="visible">
            <g transform="translate(-52 50) scale(.8)">
              {night ? <path className="wx-moon" d="M10-24A25 25 0 1 0 24 10 20 20 0 0 1 10-24Z" /> : (
                <g className="wx-sun"><circle r="23" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M0-33V-43" transform={`rotate(${i * 30})`} />)}</g>
              )}
            </g>
          </svg>
        )}
        <g className="wx-clouds">
          {CLOUDS[sky.clouds].map(([x, y, size]) => <svg key={x} x={`${x}%`} y={y} overflow="visible"><path d={CLOUD} transform={`scale(${size})`} /></svg>)}
        </g>
        {sky.thunder && <svg x="82%" y="46" overflow="visible"><path className="wx-bolt" d="M20 0 2 30H14L8 56 32 20H19L27 0Z" /></svg>}
      </svg>
      {rains.length > 0 && <div className="wx-lean">{rains.map((near) => <Rain key={near} near={near} />)}</div>}
      {thick > 0 && <Snow thick={thick} wind={Math.tan((-lean * Math.PI) / 180)} />}
      {sky.fog && !sky.falls && <div className="wx-fog"><i /><i /></div>}
    </div>
  )
}
