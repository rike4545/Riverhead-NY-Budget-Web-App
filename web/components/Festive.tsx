'use client'

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { decorations, inAppleApp, onDisplayChange, onTurn, question } from '../lib/display'
import { commandOf, holiday, inSeason, isExtra, onItsOwn, onNow, today, type HolidayKey } from '../lib/holidays'
import { comingYear, startOf } from '../lib/new-year'
import type { HatKey } from './HatTip'

// Holiday decorations. On a holiday's own days a string of shapes goes up along the masthead by itself (onItsOwn in
// lib/holidays.ts), with no note, unless a reader has turned that off in Display settings. "A little" there hangs only a
// few, in the corner, and nothing moves. While a holiday is on, an icon beside the footer's leaf takes them down or puts
// them up. The first time a reader sees any, a card asks how much they want (AskEffects.tsx). It asks once.
//
// The rest is a small surprise, left out of the site's help on purpose. Type /festive in the search and press Return: the
// command disappears, the decorations go around the search box too, and a note says what they are. Those stay up from page
// to page until the tab closes, or until /festive takes them down. Each holiday also has its own command.
//
// The others put on a short show, and close the menu so that it can be seen. /tomcat flies an F-14 over the page, for the
// ones Grumman finished and tested at Calverton; /snow lets it snow; /midnight drops the New Year's ball; /duck sends the
// Big Duck by. Each Town Board member has one too, by last name (BoardShow.tsx). /history and /chamber put a hat on the
// "RB" at the top, for two Riverhead groups, and it stays on until the tab closes. The ball also drops by itself, for five
// seconds and with no note, at midnight on New Year's Eve.
//
// This part is on every page, so it only listens and looks at the calendar. The drawings are fetched when they are wanted:
// once the page is idle on a holiday, when a reader types a command, or when they reach the footer in a holiday's season.
//
// None of it happens in the iPhone app, which shows these pages in its own web view: Apple's rules bar hidden features.
const Decorations = lazy(() => import('./FestiveDecorations')), AskEffects = lazy(() => import('./AskEffects'))
/** How long the decorations have been up before the question comes: most have settled. */
const PAUSE = 1500
const Board = lazy(() => import('./BoardShow'))
const SHOWS = { tomcat: lazy(() => import('./Flyby')), snow: lazy(() => import('./Snowfall')), midnight: lazy(() => import('./Midnight')), duck: lazy(() => import('./BigDuck')), halpin: Board, kern: Board, merrifield: Board, rothwell: Board, waski: Board }
const HatTip = lazy(() => import('./HatTip'))

// What lasts until the tab closes: the holiday a reader put up, or "none" once they have taken one down, the last one the
// calendar put up, so it moves into place only once, and the hat that is on.
const ASKED = 'rbl-festive', SEEN = 'rbl-festive-seen', HAT = 'rbl-hat'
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
  /** The show that is on, if one is, whether the clock put it on rather than a reader, and how many there have been. */
  const [stage, setStage] = useState<{ on: keyof typeof SHOWS | null; live: boolean; count: number }>({ on: null, live: false, count: 0 })
  /** The hat that is on, if one is, whether it was put on just now, and whether its note is open. */
  const [hat, setHat] = useState<{ key: HatKey; fresh: boolean; note: boolean; count: number } | null>(null)
  const now = useRef<Up>(null)
  /** Whether a reader has taken some down in this tab, so the calendar leaves it alone. */
  const down = useRef(false)
  const field = useRef<Field | null>(null)
  const soon = useRef(0), clock = useRef(0), worn = useRef<HatKey | null>(null)
  /** The ball for midnight, once it is here. The others can take a moment to appear, and it can't be late. */
  const ball = useRef<typeof import('./Midnight').default | null>(null)

  const show = (next: Up) => { now.current = next; setUp(next); if (!next || next.asked) { clearTimeout(soon.current); setAsking(false) } }
  /** Ends the show, if one is on. */
  const curtain = () => setStage((s) => ({ ...s, on: null }))
  /** A hat stays on, but its note makes way for another. */
  const hatNote = (note: boolean) => setHat((h) => h && { ...h, note, fresh: false })
  /** What a reader puts up, or takes down. */
  const put = (key: HolidayKey | null) => {
    curtain(); hatNote(false) // one note at a time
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
  /** Whatever is up stays up, but its note, or the question, makes way for the next one. */
  const hush = () => { curtain(); hatNote(false); show(now.current && { ...now.current, fresh: false }); clearTimeout(soon.current); setAsking(false) }
  const start = (on: keyof typeof SHOWS) => { hush(); setStage((s) => ({ on, live: false, count: s.count + 1 })) }
  const wear = (key: HatKey | null) => { if (key) hush(); worn.current = key; remember(HAT, key); setHat((h) => key && { key, fresh: true, note: true, count: (h?.count ?? 0) + 1 }) }
  /** Whether the ball may drop by itself for this reader: not on "A little" or "Off", not once they have taken decorations down in this tab, and not if they ask for less motion. */
  const mayDrop = () => !down.current && decorations.level() === 'on' && !matchMedia('(prefers-reduced-motion: reduce)').matches
  /** On New Year's Eve the ball drops here at midnight in Riverhead, for a reader who has a page open and the full decorations on. The timer is set in the last hour of the year. */
  const watchClock = () => {
    clearTimeout(clock.current)
    const due = startOf(comingYear(Date.now())) - 3000, left = due - Date.now()
    if (left < 0 || left > 3_700_000) return
    import('./Midnight').then((m) => { ball.current = m.default }, () => { /* no connection, so no ball */ })
    clock.current = window.setTimeout(() => {
      if (!ball.current || Date.now() - due > 2000) return // the second is a computer that was asleep at midnight
      if (document.hidden || !mayDrop()) return
      setStage((s) => (s.on ? s : { on: 'midnight', live: true, count: s.count + 1 }))
    }, left)
  }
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
    const wore = recall(HAT)
    if (wore === 'history' || wore === 'chamber') { worn.current = wore; setHat({ key: wore, fresh: false, note: false, count: 0 }) }
    // The calendar waits until the page has finished its own work, so a holiday never slows one down.
    let gone = false
    const begin = () => { if (!gone) { look(); watchClock() } }
    if (window.requestIdleCallback) window.requestIdleCallback(begin, { timeout: 2000 }); else setTimeout(begin, 200)
    const stopTurn = onTurn(() => { look(); watchClock() })
    const stopChange = onDisplayChange((what) => {
      if (what !== 'decorations') return
      setAsking(false) // they have said, here or in Display settings
      if (!decorations.on()) { show(null); curtain(); wear(null) } // turned off, everything comes down, a hat too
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
      if (command === 'history' || command === 'chamber') wear(worn.current === command ? null : command)
      else if (isExtra(command)) start(command)
      else if (command === 'festive') festive(); else put(now.current?.asked && now.current.key === command ? null : command)
      if (isExtra(command)) at.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) // closes the menu, if that is where the box is: a show plays on the page
      if (matchMedia('(pointer: coarse)').matches) (document.activeElement as HTMLElement | null)?.blur() // puts a phone's keyboard away, so the lights can be seen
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
    return () => { gone = true; clearTimeout(soon.current); clearTimeout(clock.current); stopTurn(); stopChange(); window.removeEventListener('keydown', onKey, true); window.removeEventListener('submit', onSubmit, true); reached.disconnect() }
  }, [])

  const Show = stage.on && ((stage.live && ball.current) || SHOWS[stage.on])
  if (!up && !season && !Show && !hat) return null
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
      <Suspense fallback={null}>{Show && <Show key={stage.count} on={stage.on ?? undefined} live={stage.live} tonight={mayDrop()} onClose={() => { curtain(); if (!stage.live) back() }} />}</Suspense>
      <Suspense fallback={null}>{hat && <HatTip key={hat.count} hat={hat.key} fresh={hat.fresh} note={hat.note} onOff={() => { wear(null); back() }} onClose={() => { hatNote(false); back() }} />}</Suspense>
    </>
  )
}
