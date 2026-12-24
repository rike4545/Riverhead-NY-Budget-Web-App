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

/** Calls back when the photos or the decorations are turned on or off anywhere on the page. Returns how to stop. */
export function onDisplayChange(told: (what: 'photos' | 'decorations') => void) {
  const hear = (e: Event) => told((e as CustomEvent).detail)
  window.addEventListener(CHANGED, hear)
  return () => window.removeEventListener(CHANGED, hear)
}
const announce = (what: 'photos' | 'decorations') => window.dispatchEvent(new CustomEvent(CHANGED, { detail: what }))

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
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(showTheme)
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

/** Whether holiday decorations may go up by themselves (components/Festive.tsx): unless a reader turns them off, or asks to save data or for more contrast. */
export function decorationsOn() {
  const choice = html().getAttribute('data-decorations') ?? kept('rbl-decorations'), { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  return choice ? choice === 'on' : !connection?.saveData && !window.matchMedia('(prefers-contrast: more)').matches
}
export function allowDecorations(on: boolean) {
  html().setAttribute('data-decorations', on ? 'on' : 'off') // for this page, if there is no storage
  keep('rbl-decorations', on ? 'on' : 'off')
  announce('decorations')
}
