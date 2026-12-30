// The choices in Display settings that change how every page looks. Each is an attribute on <html>, which site.css and
// app/layout.tsx read, and is saved on the reader's device. PREFS_INIT in app/layout.tsx puts them back before the
// first paint. The photos and the holiday decorations can be turned off from the page too, so a change is announced to
// whatever shows it.
import { isDark, nextSun, sunTimes } from './sun'

const CHANGED = 'rbl-display'
const html = () => document.documentElement
const kept = (name: string) => { try { return localStorage.getItem(name) } catch { return null } }
/** Saves a choice, or forgets it when it is back to the usual one. */
function keep(name: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(name); else localStorage.setItem(name, value) } catch { /* no storage: it lasts for this page */ }
}

type Change = 'photos' | 'decorations' | 'weather' | 'sky' | 'inflation'
/** Calls back when the photos, the decorations, the weather or the inflation switch are turned on or off anywhere on the page, or a new report of the sky comes. Returns how to stop. */
export function onDisplayChange(told: (what: Change) => void) {
  const hear = (e: Event) => told((e as CustomEvent).detail)
  window.addEventListener(CHANGED, hear)
  return () => window.removeEventListener(CHANGED, hear)
}
export const announce = (what: Change) => window.dispatchEvent(new CustomEvent(CHANGED, { detail: what }))

/**
 * Calls back when the light changes in Riverhead (sunrise, sunset), once an hour in case a new day has begun, and when a
 * reader comes back to the page, because a sleeping computer's timers sleep too. Returns how to stop.
 */
export function onTurn(told: () => void) {
  let timer = 0
  const wait = () => { timer = window.setTimeout(turn, Math.min(nextSun(Date.now()) - Date.now() + 1000, 3_600_000)) }
  const turn = () => { clearTimeout(timer); told(); wait() }
  const seen = () => { if (!document.hidden) turn() }
  const restored = (e: PageTransitionEvent) => { if (e.persisted) turn() } // by the browser's Back button
  wait()
  document.addEventListener('visibilitychange', seen)
  window.addEventListener('pageshow', restored)
  return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', seen); window.removeEventListener('pageshow', restored) }
}

/** The iPhone app shows these pages in its own web view (see isDark in lib/sun.ts for how to tell). */
export const inAppleApp = () => /AppleWebKit/.test(navigator.userAgent) && !/Safari\//.test(navigator.userAgent)

/** Automatic is dark from sunset to sunrise in Riverhead, and whenever the device is (isDark in lib/sun.ts). */
export type Theme = 'auto' | 'light' | 'dark'
export const themeNow = (): Theme => { const theme = html().getAttribute('data-theme-preference'); return theme === 'light' || theme === 'dark' ? theme : 'auto' }
export const showTheme = () => html().setAttribute('data-theme', isDark(themeNow(), Date.now(), sunTimes) ? 'dark' : 'light')
export function chooseTheme(theme: Theme) {
  html().setAttribute('data-theme-preference', theme)
  keep('rbl-theme', theme === 'auto' ? null : theme)
  showTheme()
}
/** The change that comes with the sun while someone is reading. It fades, unless they have asked for less motion. */
export function turnTheme() {
  if ((html().getAttribute('data-theme') === 'dark') === isDark(themeNow(), Date.now(), sunTimes)) return
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(showTheme).ready.catch(() => {}) // skipped, in a tab that is hidden: the change is made all the same
  else showTheme()
}

export type Colors = 'standard' | 'riverhead'
export const colorsNow = (): Colors => (html().getAttribute('data-colors') === 'riverhead' ? 'riverhead' : 'standard')
export function chooseColors(colors: Colors) {
  if (colors === 'riverhead') html().setAttribute('data-colors', colors); else html().removeAttribute('data-colors')
  keep('rbl-colors', colors === 'riverhead' ? colors : null)
}

/** The photos behind the top of the home page. They are on unless a reader turns them off, or asks to save data. */
export const photosOn = () => html().getAttribute('data-photos') !== 'off'
export function showPhotos(on: boolean) {
  if (on) html().removeAttribute('data-photos'); else html().setAttribute('data-photos', 'off')
  keep('rbl-photos', on ? 'on' : 'off')
  announce('photos')
}

/**
 * Whether earlier years' dollars are shown in today's as well (lib/inflation.ts). It starts off. The address carries it,
 * so a link someone copies opens the page the way they saw it.
 */
export const inflation = {
  on: () => html().hasAttribute('data-inflation'),
  set(on: boolean) {
    if (on) html().setAttribute('data-inflation', 'on'); else html().removeAttribute('data-inflation')
    keep('rbl-inflation', on ? 'on' : null)
    const address = new URL(window.location.href)
    if (on) address.searchParams.set('inflation', 'on'); else address.searchParams.delete('inflation')
    window.history.replaceState(null, '', address)
    announce('inflation')
  },
}

/** How much of an effect a reader wants: all of it, a little of it that never moves, or none. */
export type Level = 'on' | 'little' | 'off'
/** What a reader sees them called, in Display settings and in the question. */
export const LEVELS: { value: Level; label: string }[] = [{ value: 'on', label: 'Full' }, { value: 'little', label: 'A little' }, { value: 'off', label: 'Off' }]
/** Something that only decorates a page, and that a reader can turn down or off. It starts off for anyone who asks to save data or for more contrast. */
const extra = (name: 'decorations' | 'weather') => {
  const chosen = () => { const choice = html().getAttribute(`data-${name}`) ?? kept(`rbl-${name}`); return LEVELS.find((l) => l.value === choice)?.value ?? null }
  const level = (): Level => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
    return chosen() ?? (connection?.saveData || window.matchMedia('(prefers-contrast: more)').matches ? 'off' : 'on')
  }
  return {
    level,
    on: () => level() !== 'off',
    /** Whether a reader has said how much they want. */
    said: () => chosen() !== null,
    set(to: Level) {
      html().setAttribute(`data-${name}`, to) // for this page, if there is no storage
      keep(`rbl-${name}`, to)
      announce(name)
    },
  }
}
/** Whether holiday decorations may go up by themselves (components/Festive.tsx), and how many. */
export const decorations = extra('decorations')
/** Whether Riverhead's weather is drawn behind the top of the page (components/Weather.tsx), and whether it may move. */
export const weather = extra('weather')

const ASKED = 'rbl-effects-asked'
/** The question a reader gets on the first holiday they see: how much of both they want (components/AskEffects.tsx). */
export const question = {
  /** Whether to ask it now, which can be true only once on a device. Without storage it never is, or every page would ask. */
  due() {
    if (decorations.said() || kept(ASKED)) return false
    keep(ASKED, 'yes')
    return kept(ASKED) !== null
  },
  /** The answer goes for the weather drawing too, unless a reader has already said how much of that they want. */
  answer(to: Level) { decorations.set(to); if (!weather.said()) weather.set(to) },
}
