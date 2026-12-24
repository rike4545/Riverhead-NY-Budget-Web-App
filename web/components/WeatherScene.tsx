'use client'

import { useId, type CSSProperties } from 'react'
import { sunTimes } from '../lib/sun'
import type { Sky } from '../lib/weather'

// The sky at the top of a page (components/Weather.tsx). It is drawn flat, in the page's own colors, and never over a word;
// site.css, "Riverhead's weather", keeps it pale enough to read what is in front of it. It moves for less than five seconds,
// slowing until it holds still, and does not move at all for a reader who asks for less motion. Lightning is a drawing that
// never flashes. Screen readers are told the weather in Display settings instead.

const CLOUD = 'M30 60C13 60 4 50 4 39 4 28 13 20 24 20 28 8 40 0 54 0 69 0 81 9 85 22 89 19 94 18 99 18 111 18 121 27 122 39 132 40 138 46 138 53 138 58 134 60 128 60Z'
/** Where clouds stand: how far across, how far down in pixels, and how large. The more there are, the more of the sky they fill. */
const CLOUDS: [across: number, down: number, size: number][][] = [
  [],
  [[60, 16, 0.75], [88, 70, 0.5]],
  [[46, 14, 0.8], [68, 48, 0.55], [90, 14, 0.95]],
  [[14, -14, 0.9], [38, 18, 0.75], [56, -8, 1.1], [76, 44, 0.7], [92, 2, 1]],
  [[-3, -20, 1.1], [9, -4, 0.9], [22, -22, 1.2], [35, -2, 0.95], [48, -20, 1.15], [61, 0, 1], [73, -22, 1.2], [86, -6, 1.05], [97, -20, 1.1]],
]
const STARS = [[6, 22, 1.3], [13, 64, 1], [19, 14, 1.6], [27, 48, 1.1], [34, 20, 1], [41, 74, 1.4], [47, 30, 1.2], [53, 12, 1], [58, 58, 1.5], [64, 26, 1], [70, 84, 1.2], [76, 14, 1.3], [81, 50, 1], [96, 78, 1.4]]
/** One tile of what falls, repeated to fill the page's width. Each drop is a place across, a place down and a size. */
const DROPS = [[12, 18, 16], [47, 62, 20], [88, 8, 15], [126, 96, 18], [30, 128, 19], [71, 160, 14], [108, 196, 20], [146, 38, 15], [9, 214, 17]]
const FLAKES = [[14, 22, 2.4], [58, 70, 1.6], [102, 12, 2], [148, 54, 2.8], [196, 98, 1.7], [36, 128, 2], [84, 168, 3], [130, 142, 1.5], [178, 190, 2.3], [22, 232, 1.8], [66, 284, 2.6], [116, 246, 1.9], [160, 300, 2.1], [206, 262, 1.5]]

/** A sheet of rain or snow, one tile taller than the page's top, so it can fall by a tile and end where it is drawn. */
function Falling({ kind, near }: { kind: 'rain' | 'snow'; near: number }) {
  const id = useId(), [width, height] = kind === 'rain' ? [160, 240] : [220, 320], size = [1, 0.8, 1.25][near]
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

export default function WeatherScene({ sky }: { sky: Sky }) {
  const now = Date.now(), [rise, set] = sunTimes(now), night = now < rise || now >= set
  const lean = Math.max(-26, Math.min(26, -sky.wind * 0.9)) // rain falls the way the wind blows it, on a map with north at the top
  const kinds = sky.falls === 'both' ? (['rain', 'snow'] as const) : sky.falls ? [sky.falls] : []
  return (
    <div className="wx" data-sky={sky.falls ?? (sky.fog ? 'fog' : sky.clouds > 2 ? 'cloud' : night ? 'night' : 'sun')} data-night={night || undefined} aria-hidden="true" style={{ '--wx-lean': `${lean}deg`, '--wx-drift': `${sky.wind < 0 ? 46 : -46}px` } as CSSProperties}>
      <svg className="wx-sky">
        {sky.clouds < 4 && night && STARS.slice(0, [14, 11, 8, 4][sky.clouds]).map(([x, y, r], i) => <circle key={x} className="wx-star" cx={`${x}%`} cy={y} r={r} style={{ '--i': i } as CSSProperties} />)}
        {sky.clouds < 4 && (
          <svg x="100%" y="0" overflow="visible">
            <g transform="translate(-58 56)">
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
          {kinds.map((kind, k) => Array.from({ length: kinds.length > 1 ? 1 : sky.amount }, (_, i) => <Falling key={`${kind}${i}`} kind={kind} near={(i + k) % 3} />))}
        </div>
      )}
      {sky.fog && <div className="wx-fog"><i /><i /><i /><i /><i /></div>}
    </div>
  )
}
