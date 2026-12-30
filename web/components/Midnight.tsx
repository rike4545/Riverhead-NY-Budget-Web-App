'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { X } from 'lucide-react'
import { decorations } from '../lib/display'
import { BUDGET, comingYear, daysUntil } from '../lib/new-year'
import { useNoteHeight } from '../lib/note-height'

// The ball drop. Type /midnight in a search box (components/Festive.tsx) and a ball comes down a pole while the last ten
// seconds are counted, then the new year and a few fireworks. It takes no clicks and stops when a reader says so.
//
// At midnight on New Year's Eve in Riverhead it drops by itself (`live`), for a reader who has a page open and the full
// decorations on. Then it is the last three seconds, with no note, and all of it is over within five: nothing here moves for
// longer than that unless a reader asks. Under reduced motion no ball drops at all, and the note has one that holds still.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
/** Seconds counted down, then seconds of fireworks and how many go off, asked for and by itself. */
const ASKED = [10, 3.6, 9], LIVE = [3, 1.8, 5]
/** Where each one goes off: how far across the window, and how far down the pole. They keep clear of the ball and the year. */
const SKY = [[18, 0.2], [82, 0.1], [31, 0.62], [70, 0.55], [9, 0.8], [91, 0.78], [27, 0.02], [77, 0.95], [16, 0.5]]
const COLORS = ['#dba62c', '#d15a44', '#26968a', '#9660a9', '#8fa3b5']
/** The seconds one lasts. */
const BURST = 1

/** A firework: streaks with a spark at the end of each. It spreads once and fades, so nothing flashes. */
const Firework = ({ color }: { color: string }) => (
  <svg viewBox="-60 -60 120 120" aria-hidden="true">
    {Array.from({ length: 14 }, (_, i) => { const far = i % 2 === 0; return <g key={i} transform={`rotate(${(i * 360) / 14})`}><path d={far ? 'M0-24V-46' : 'M0-14V-29'} stroke={color} strokeWidth="2.6" strokeLinecap="round" /><circle cy={far ? -54 : -36} r={far ? 2.6 : 2} fill={color} /></g> })}
  </svg>
)

/** The ball, a globe of glass panels. */
function Ball({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-34 -40 68 74" aria-hidden="true">
      <path d="M-5-38H5V-29H-5Z" fill="#7a5a17" />
      <circle r="30" fill="#e8bb48" /><path d="M21.2-21.2A30 30 0 1 1-21.2 21.2A38 38 0 0 0 21.2-21.2Z" fill="#cd9a2b" />
      <g fill="none" stroke="#7a5a17" strokeWidth="1" opacity=".5">
        <path d="M-30 0H30M-26-15H26M-26 15H26M-15.5-25.6H15.5M-15.5 25.6H15.5" />
        <ellipse rx="10" ry="30" /><ellipse rx="21" ry="30" /><path d="M0-30V30" />
      </g>
      <circle r="30" fill="none" stroke="#7a5a17" strokeWidth="1.6" />
      <path d="M-14-20L-10-14L-16-9L-20-15Z M4-13L9-8L4-3L-1-8Z M12 4L17 8L12 13L7 8Z" fill="#fff6d8" />
    </svg>
  )
}

export default function Midnight({ live, onClose }: { live?: boolean; onClose: () => void }) {
  const [seconds, party, fireworks] = live ? LIVE : ASKED
  /** Which drop this is, or 0 when none is on, and the seconds left in it. */
  const [drop, setDrop] = useState(1), [drops, setDrops] = useState(1), [left, setLeft] = useState(seconds)
  const [said, setSaid] = useState(''), { ref, above } = useNoteHeight()
  const [{ year, days }] = useState(() => { const now = Date.now(), year = comingYear(now + 60_000 * 5); return { year, days: daysUntil(year, now) } })

  useEffect(() => {
    if (!drop) return
    setLeft(seconds)
    const tick = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    const over = setTimeout(() => { setDrop(0); if (live) onClose() }, (seconds + party) * 1000)
    return () => { clearInterval(tick); clearTimeout(over) }
  }, [drop]) // eslint-disable-line react-hooks/exhaustive-deps
  // Screen readers announce a change to a status line that is already there, so its words arrive a moment after it does.
  useEffect(() => {
    if (live) return
    const tonight = decorations.level() === 'on' && !matchMedia('(prefers-reduced-motion: reduce)').matches
    const wait = setTimeout(() => setSaid(days === 1 ? `${year} begins at midnight.${tonight ? ' Keep a page open tonight and the ball drops here too.' : ''}` : days ? `${year} is ${days} days away.` : `Happy New Year.`), 150)
    return () => clearTimeout(wait)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const show = drop > 0 && (
    <div key={drop} className="midnight" style={{ ...above, '--for': `${seconds}s` } as CSSProperties} aria-hidden="true">
      <div className="midnight-pole"><div className="midnight-ball"><Ball />{left > 0 && <b>{left}</b>}</div></div>
      {left === 0 && <strong className="midnight-year">{year}</strong>}
      {left === 0 && SKY.slice(0, fireworks).map(([across, down], i) => <i key={i} style={{ '--x': `${across}%`, '--y': down, '--after': `${((i * (party - BURST)) / (fireworks - 1)).toFixed(2)}s` } as CSSProperties}><Firework color={COLORS[i % COLORS.length]} /></i>)}
    </div>
  )
  if (live) return show || null
  return (
    <>
      {show}
      <section ref={ref} className="fest-note" aria-label="New Year’s Eve">
        <p role="status"><strong>The ball drop</strong> {said}</p>
        <Ball className="midnight-still" />
        {year === BUDGET.year && <p>The Town’s {year} budget begins with the year: ${BUDGET.total.toLocaleString('en-US')} across all its funds. <a href={`${base}/budget-flow/`}>Where it goes →</a></p>}
        <div><button type="button" className="fest-down midnight-again" onClick={() => { setDrop(drop ? 0 : drops + 1); if (!drop) setDrops(drops + 1) }}>{drop ? 'Stop the ball' : 'Drop it again'}</button></div>
        <button type="button" className="fest-hide" aria-label="Hide this note" onClick={onClose}><X size={18} aria-hidden="true" /></button>
      </section>
    </>
  )
}
