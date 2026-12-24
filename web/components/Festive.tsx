'use client'

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { commandOf, holiday, inSeason, onNow, today, type HolidayKey } from '../lib/holidays'

// A small surprise, left out of the site's help on purpose. Type /festive in the search and press Return: the command
// disappears, and decorations for the holiday that is on go up around the search box and along the masthead. They stay
// up from page to page until the tab closes, or until /festive takes them down. Each holiday also has its own command
// (lib/holidays.ts). While one is on, an icon beside the footer's leaf does the same without any typing. And /tomcat
// flies an F-14 over the page, for the ones Grumman finished and tested at Calverton.
//
// This part is on every page, so it only listens. The drawings are fetched when they are wanted: when a reader types a
// command, or, while a holiday is on, reaches the footer.
const Decorations = lazy(() => import('./FestiveDecorations'))
const Flyby = lazy(() => import('./Flyby'))
const SAVED = 'rbl-festive'

// The iPhone app shows these pages in its own web view, and Apple's rules bar hidden features in an app. Every real
// browser on Apple's engine names Safari in its user agent, and a web view does not.
const inAppleApp = () => /AppleWebKit/.test(navigator.userAgent) && !/Safari\//.test(navigator.userAgent)

type Field = HTMLInputElement | HTMLTextAreaElement
/** Empties a search box the way typing would, so a React box forgets the command too. */
function empty(field: Field) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set?.call(field, '')
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

/** `fresh` is true when a reader has just put them up, and false when they are still up from the page before. */
type Up = { key: HolidayKey; fresh: boolean } | null

export default function Festive() {
  const [up, setUp] = useState<Up>(null)
  const [season, setSeason] = useState<HolidayKey | null>(null)
  /** Which flight of the Tomcat this is, or 0 when none is. */
  const [flight, setFlight] = useState(0)
  const now = useRef<Up>(null)
  const field = useRef<Field | null>(null)

  const put = (key: HolidayKey | null) => {
    setFlight(0) // one note at a time
    now.current = key && { key, fresh: true }
    setUp(now.current)
    try { if (key) sessionStorage.setItem(SAVED, key); else sessionStorage.removeItem(SAVED) } catch { /* no storage: they last for this page */ }
  }
  /** What /festive does next: puts up what is in season, then the next one if holidays overlap, then takes them down. */
  const next = (from: HolidayKey | null): HolidayKey | null => {
    const keys = inSeason(today()).map((h) => h.key)
    return from ? (keys.includes(from) ? keys[keys.indexOf(from) + 1] ?? null : null) : keys[0]
  }
  const festive = () => put(next(now.current?.key ?? null))
  /** Decorations that are up stay up, but their note makes way for the plane's. */
  const fly = () => { now.current = now.current && { ...now.current, fresh: false }; setUp(now.current); setFlight((n) => n + 1) }
  /** When the note closes, the keyboard goes back to the search box, or, if that is in a menu that has closed, to the footer's icon or the button that opens the menu. */
  const back = () => {
    if (matchMedia('(pointer: coarse)').matches) return // on a phone this would only bring the keyboard up
    const seen = (el: HTMLElement | null) => Boolean(el?.offsetParent)
    ;[field.current, ...['.rbl-foot-fest', '.nav-find-button', '.nav-toggle'].map((s) => document.querySelector<HTMLElement>(s))].find(seen)?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (inAppleApp()) return
    let saved: string | null = null
    try { saved = sessionStorage.getItem(SAVED) } catch { /* no storage */ }
    const kept = holiday(saved)
    if (kept) { now.current = { key: kept.key, fresh: false }; setUp(now.current) }

    /** Runs the command in a search box, if that is what is in it. */
    const run = (at: EventTarget | null) => {
      if (!(at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement)) return false
      const command = commandOf(at.value)
      if (!command) return false
      field.current = at
      empty(at)
      if (command === 'tomcat') fly(); else if (command === 'festive') festive(); else put(now.current?.key === command ? null : command)
      if (matchMedia('(pointer: coarse)').matches) at.blur() // puts a phone's keyboard away, so the lights can be seen
      return true
    }
    const stop = (e: Event) => { e.preventDefault(); e.stopPropagation() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing && run(e.target)) stop(e) }
    const onSubmit = (e: SubmitEvent) => { if (Array.from((e.target as HTMLFormElement).elements).some(run)) stop(e) }
    // On the window and before anything else, so the command never reaches the search.
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('submit', onSubmit, true)
    const on = onNow(today()).find((h) => !h.solemn), footer = document.querySelector('.rbl-foot')
    const reached = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { reached.disconnect(); setSeason(on!.key) } }, { rootMargin: '300px' })
    if (on && footer) reached.observe(footer)
    return () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('submit', onSubmit, true); reached.disconnect() }
  }, [])

  if (!up && !season && !flight) return null
  return (
    <>
      <Suspense fallback={null}>
        {(up || season) && (
          <Decorations
            up={up?.key ?? null}
            fresh={up?.fresh ?? false}
            season={season}
            next={up && next(up.key)}
            onPick={put}
            onToggle={festive}
            onDown={() => put(null)}
            onClose={back}
          />
        )}
      </Suspense>
      {/* Its own boundary, so decorations that are up don't blink out while the plane is fetched. */}
      <Suspense fallback={null}>{flight > 0 && <Flyby key={flight} onClose={() => { setFlight(0); back() }} />}</Suspense>
    </>
  )
}
