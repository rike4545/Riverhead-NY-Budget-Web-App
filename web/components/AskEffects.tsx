'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { LEVELS, question, weather, type Level } from '../lib/display'
import { holiday, type HolidayKey } from '../lib/holidays'

// Asks a reader, once, how much decoration they want. Festive.tsx puts it up a moment after the first holiday string a reader
// sees. It is a card in the corner that blocks nothing, takes no focus and never leaves by itself. Closing it keeps things as
// they are. Its three answers are the levels in Display settings, and go for the holiday decorations and the drawing of
// Riverhead's weather alike, except that a reader who has already chosen how much weather they want keeps that. The decorations are hidden from screen readers, so the question isn't announced to them either.

/** Where the choice can be changed later, and so where the keyboard goes when the card it was in closes. */
const home = () => document.querySelector<HTMLElement>('.display-settings-trigger')

export default function AskEffects({ holiday: key, onClose }: { holiday: HolidayKey; onClose: () => void }) {
  const card = useRef<HTMLElement>(null)
  const close = () => { if (card.current?.contains(document.activeElement)) home()?.focus({ preventScroll: true }); onClose() }
  const pick = (level: Level) => { close(); question.answer(level) }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && card.current?.contains(document.activeElement)) { e.stopPropagation(); close() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })
  return (
    <section ref={card} className="fest-ask" aria-labelledby="fest-ask-title">
      <p id="fest-ask-title"><strong>How much decoration would you like?</strong></p>
      <p>Today’s decorations are for {key === 'greetings' ? 'the holiday season' : holiday(key)?.name}. <b>A little</b> leaves a few in the corner, and nothing moves. <b>Off</b> hides them{weather.said() ? '' : ' and the weather drawing'}.</p>
      <div>{LEVELS.map((l) => <button key={l.value} type="button" onClick={() => pick(l.value)}>{l.label}</button>)}</div>
      <p><small>Change it any time under Aa, at the top.</small></p>
      <button type="button" className="fest-hide" aria-label="Close, and keep it as it is" onClick={close}><X size={18} aria-hidden="true" /></button>
    </section>
  )
}
