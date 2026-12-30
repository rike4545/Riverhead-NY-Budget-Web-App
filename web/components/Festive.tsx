'use client'

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { decorations, inAppleApp, onDisplayChange, onTurn, question } from '../lib/display'
import { commandOf, holiday, inSeason, onItsOwn, onNow, today, type HolidayKey } from '../lib/holidays'

// Holiday decorations. On a holiday's own days a string of shapes goes up along the masthead by itself (onItsOwn in
// lib/holidays.ts), with no note, unless a reader has turned that off in Display settings. "A little" there hangs only a
// few, in the corner, and nothing moves. While a holiday is on, an icon beside the footer's leaf takes them down or puts
// them up. The first time a reader sees any, a card asks how much they want (AskEffects.tsx). It asks once.
//
// The rest is a small surprise, left out of the site's help on purpose. Type /festive in the search and press Return: the
// command disappears, the decorations go around the search box too, and a note says what they are. Those stay up from page
// to page until the tab closes, or until /festive takes them down. Each holiday also has its own command. Two more put on a
// short show: /tomcat flies an F-14 over the page, for the ones Grumman finished and tested at Calverton, and /snow lets it snow.
//
// This part is on every page, so it only listens and looks at the calendar. The drawings are fetched when they are wanted:
// once the page is idle on a holiday, when a reader types a command, or when they reach the footer in a holiday's season.
//
// None of it happens in the iPhone app, which shows these pages in its own web view: Apple's rules bar hidden features.
const Decorations = lazy(() => import('./FestiveDecorations')), AskEffects = lazy(() => import('./AskEffects'))
/** How long the decorations have been up before the question comes: most have settled. */
const PAUSE = 1500
const SHOWS = { tomcat: lazy(() => import('./Flyby')), snow: lazy(() => import('./Snowfall')) }

// What lasts until the tab closes: the holiday a reader put up, or "none" once they have taken one down, and the last one
// the calendar put up, so it moves into place only once.
const ASKED = 'rbl-festive', SEEN = 'rbl-festive-seen'
const recall = (name: string) => { try { return sessionStorage.getItem(name) } catch { return null } }
const remember = (name: string, value: string | null) => { try { if (value === null) sessionStorage.removeItem(name); else sessionStorage.setItem(name, value) } catch { /* no storage: it lasts for this page */ } }

type Field = HTMLInputElement | HTMLTextAreaElement
/** Empties a search box the way typing would, so a React box forgets the command too. */
function empty(field: Field) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set?.call(field, '')
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

/** `asked` is true when a reader put them up, and false when the calendar did. `fresh` is true when they are new, and false when they are still up from the page before. `little` hangs only a few. */
type Up = { key: HolidayKey; asked: boolean; fresh: boolean; little?: boolean } | null

export default function Festive() {
  const [up, setUp] = useState<Up>(null)
  const [season, setSeason] = useState<HolidayKey | null>(null)
  /** Whether the card is asking how much a reader wants. */
  const [asking, setAsking] = useState(false)
  /** The show that is on, if one is, and how many there have been. */
  const [stage, setStage] = useState<{ on: keyof typeof SHOWS | null; count: number }>({ on: null, count: 0 })
  const now = useRef<Up>(null)
  /** Whether a reader has taken some down in this tab, so the calendar leaves it alone. */
  const down = useRef(false)
  const field = useRef<Field | null>(null)
  const soon = useRef(0)

  const show = (next: Up) => { now.current = next; setUp(next); if (!next || next.asked) { clearTimeout(soon.current); setAsking(false) } }
  /** Ends the show, if one is on. */
  const curtain = () => setStage((s) => ({ ...s, on: null }))
  /** What a reader puts up, or takes down. */
  const put = (key: HolidayKey | null) => {
    curtain() // one note at a time
    down.current = !key
    show(key && { key, asked: true, fresh: true })
    remember(ASKED, key ?? 'none')
  }
  /** What the calendar puts up, or takes down when its day is over. It leaves alone what a reader has chosen. */
  const look = () => {
    if (now.current?.asked || down.current) return
    const key = (decorations.on() && onItsOwn(Date.now())?.key) || null, little = decorations.level() === 'little'
    if (key === (now.current?.key ?? null) && (!key || little === now.current?.little)) return
    show(key && { key, asked: false, fresh: !little && recall(SEEN) !== key, little })
    if (!key) return
    remember(SEEN, key)
    clearTimeout(soon.current)
    soon.current = window.setTimeout(() => { if (now.current && !now.current.asked && question.due()) setAsking(true) }, PAUSE)
  }
  /** What /festive does next: puts up what is in season, then the next one if holidays overlap, then takes them down. */
  const next = (from: HolidayKey | null): HolidayKey | null => {
    const keys = inSeason(today()).map((h) => h.key)
    return from ? (keys.includes(from) ? keys[keys.indexOf(from) + 1] ?? null : null) : keys[0]
  }
  const festive = () => put(next(now.current?.asked ? now.current.key : null))
  /** The footer's icon. Taking down what the calendar put up turns that off for good, or they would be back on the next page. */
  const toggle = () => {
    if (now.current?.asked) put(null)
    else if (now.current) decorations.set('off')
    else { if (!decorations.on()) decorations.set('on'); festive() }
  }
  /** Decorations that are up stay up, but their note makes way for the show's. */
  const start = (on: keyof typeof SHOWS) => { show(now.current && { ...now.current, fresh: false }); setStage((s) => ({ on, count: s.count + 1 })) }
  /** When the note closes, the keyboard goes back to the search box, or, if that is in a menu that has closed, to the footer's icon or the button that opens the menu. */
  const back = () => {
    if (matchMedia('(pointer: coarse)').matches) return // on a phone this would only bring the keyboard up
    const seen = (el: HTMLElement | null) => Boolean(el?.offsetParent)
    ;[field.current, ...['.rbl-foot-fest', '.nav-find-button', '.nav-toggle'].map((s) => document.querySelector<HTMLElement>(s))].find(seen)?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (inAppleApp()) return
    const asked = recall(ASKED), kept = holiday(asked)
    down.current = asked === 'none'
    if (kept) show({ key: kept.key, asked: true, fresh: false })
    // The calendar waits until the page has finished its own work, so a holiday never slows one down.
    let gone = false
    const begin = () => { if (!gone) look() }
    if (window.requestIdleCallback) window.requestIdleCallback(begin, { timeout: 2000 }); else setTimeout(begin, 200)
    const stopTurn = onTurn(look)
    const stopChange = onDisplayChange((what) => {
      if (what !== 'decorations') return
      setAsking(false) // they have said, here or in Display settings
      if (!decorations.on()) show(null) // turned off, everything comes down
      if (!now.current) remember(ASKED, null)
      down.current = false // and turned on, the calendar starts again
      look()
    })

    /** Runs the command in a search box, if that is what is in it. */
    const run = (at: EventTarget | null) => {
      if (!(at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement)) return false
      const command = commandOf(at.value)
      if (!command) return false
      field.current = at
      empty(at)
      if (command === 'tomcat' || command === 'snow') start(command); else if (command === 'festive') festive(); else put(now.current?.asked && now.current.key === command ? null : command)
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
    return () => { gone = true; clearTimeout(soon.current); stopTurn(); stopChange(); window.removeEventListener('keydown', onKey, true); window.removeEventListener('submit', onSubmit, true); reached.disconnect() }
  }, [])

  const Show = stage.on && SHOWS[stage.on]
  if (!up && !season && !Show) return null
  return (
    <>
      <Suspense fallback={null}>
        {(up || season) && (
          <Decorations
            up={up?.key ?? null}
            asked={up?.asked ?? false}
            fresh={up?.fresh ?? false}
            little={up?.little ?? false}
            season={season}
            next={up && next(up.key)}
            onPick={put}
            onToggle={toggle}
            onDown={() => put(null)}
            onClose={back}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>{asking && up && <AskEffects holiday={up.key} onClose={() => setAsking(false)} />}</Suspense>
      {/* Its own boundary, so decorations that are up don't blink out while the show is fetched. */}
      <Suspense fallback={null}>{Show && <Show key={stage.count} onClose={() => { curtain(); back() }} />}</Suspense>
    </>
  )
}
