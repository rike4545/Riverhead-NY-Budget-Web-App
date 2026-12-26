'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { Snowflake, X } from 'lucide-react'
import { scatter } from '../lib/snow'
import { SNOW } from '../lib/snow-overtime'

// Snow for anyone who asks: type /snow in a search box (components/Festive.tsx). It falls over the whole page for twelve
// seconds, whatever the weather, takes no clicks, and stops at once when a reader says so. A note says what the Town sets
// aside to clear the real kind. Under reduced motion nothing falls, and the note has the flakes.
//
// The snow at the top of a page is another matter: that is Riverhead's weather (components/WeatherScene.tsx).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => `$${n.toLocaleString('en-US')}`

const SECONDS = 12
/** A flake's size in pixels, the seconds it takes to fall and how far it sways: far off, nearer, and close by. */
const FLAKES = [[4, 9.5, 12], [6, 7.8, 20], [8, 6.4, 28]] as const
/** Each falls once. The last ones have landed when the time is up. */
const SHOWER = Array.from({ length: 96 }, (_, i) => {
  const [x, when] = scatter(i + 1), [size, falls, sways] = FLAKES[i % 3], star = i % 6 === 5
  return { star, size: star ? 22 : size, style: { left: `${(x * 100).toFixed(1)}%`, '--size': `${star ? 22 : size}px`, '--falls': `${falls}s`, '--after': `${(when * (SECONDS - falls)).toFixed(2)}s`, '--sways': `${i % 2 ? sways : -sways}px` } as CSSProperties }
})

export default function Snowfall({ onClose }: { onClose: () => void }) {
  /** Which shower this is, or 0 when none is falling. */
  const [shower, setShower] = useState(1), [showers, setShowers] = useState(1)
  const [said, setSaid] = useState('')
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => { const wait = setTimeout(() => setSaid(`The adopted ${SNOW.adopted.year} budget sets aside ${usd(SNOW.adopted.supplies)} for salt and outside contractors and ${usd(SNOW.adopted.overtime)} for plowing overtime.`), 150); return () => clearTimeout(wait) }, [])
  useEffect(() => { if (!shower) return; const over = setTimeout(() => setShower(0), SECONDS * 1000); return () => clearTimeout(over) }, [shower])
  return (
    <>
      {shower > 0 && <div key={shower} className="snow" aria-hidden="true">{SHOWER.map(({ star, size, style }, i) => <i key={i} data-star={star || undefined} style={style}>{star && <Snowflake size={size} strokeWidth={1.6} />}</i>)}</div>}
      <section className="fest-note" aria-label="Snow">
        <p role="status"><strong>Let it snow</strong> {said}</p>
        <p className="snow-still" aria-hidden="true"><Snowflake size={26} strokeWidth={1.6} /><Snowflake size={38} strokeWidth={1.4} /><Snowflake size={26} strokeWidth={1.6} /></p>
        <p><a href={`${base}/weather/#snow`}>What snow costs the Town →</a></p>
        <div><button type="button" className="fest-down snow-again" onClick={() => { setShower(shower ? 0 : showers + 1); if (!shower) setShowers(showers + 1) }}>{shower ? 'Stop the snow' : 'Let it snow again'}</button></div>
        <button type="button" className="fest-hide" aria-label="Hide this note" onClick={onClose}><X size={18} aria-hidden="true" /></button>
      </section>
    </>
  )
}
