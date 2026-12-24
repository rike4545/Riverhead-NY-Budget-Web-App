'use client'

import { useId, type CSSProperties } from 'react'
import { sunTimes } from '../lib/sun'
import type { Sky } from '../lib/weather'

// The sky at the top of a page (components/Weather.tsx). It is there to be noticed once and then forgotten: a few pale shapes on
// the right, drawn flat in the page's own colors, away from most of the words; site.css, "Riverhead's weather", keeps them pale.
// It moves only on the first page of a visit, for less than three seconds, and never for a reader who asks for less motion.
// Lightning is a drawing that never flashes. The words under it (components/WeatherLink.tsx) say what it is.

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
/** One tile of what falls, repeated to fill the page's width. Each drop is a place across, a place down and a size. */
const DROPS = [[18, 20, 14], [74, 74, 16], [132, 26, 13], [170, 128, 15], [44, 156, 15], [104, 204, 14]]
const FLAKES = [[20, 24, 2.2], [92, 62, 1.6], [168, 30, 2], [218, 118, 1.7], [58, 142, 2.4], [140, 176, 1.8], [30, 246, 1.7], [112, 280, 2.2], [198, 258, 1.9]]

/** A sheet of rain or snow, one tile taller than the page's top, so it can fall by a tile and end where it is drawn. */
function Falling({ kind, near }: { kind: 'rain' | 'snow'; near: number }) {
  const id = useId(), [width, height] = kind === 'rain' ? [190, 260] : [240, 320], size = [1, 0.8][near]
  return (
    <svg className={`wx-${kind}`} data-near={near} style={{ '--wx-tile': `${-height * size}px` } as CSSProperties}>
      <pattern id={id} width={width * size} height={height * size} patternUnits="userSpaceOnUse" patternTransform={`translate(${near * 57} 0)`}>
        <g transform={`scale(${size})`}>
          {kind === 'rain' ? DROPS.map(([x, y, l]) => <path key={x} d={`M${x} ${y}v${l}`} />) : FLAKES.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}
        </g>
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

export default function WeatherScene({ sky, moves }: { sky: Sky; moves: boolean }) {
  const now = Date.now(), [rise, set] = sunTimes(now), night = now < rise || now >= set
  const lean = Math.max(-22, Math.min(22, -sky.wind * 0.7)) // rain falls the way the wind blows it, on a map with north at the top
  const kinds = sky.falls === 'both' ? (['rain', 'snow'] as const) : sky.falls ? [sky.falls] : []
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
      {kinds.length > 0 && (
        <div className="wx-lean">
          {kinds.map((kind, k) => Array.from({ length: kinds.length === 1 && sky.amount === 3 ? 2 : 1 }, (_, i) => <Falling key={`${kind}${i}`} kind={kind} near={(i + k) % 2} />))}
        </div>
      )}
      {sky.fog && !kinds.length && <div className="wx-fog"><i /><i /></div>}
    </div>
  )
}
