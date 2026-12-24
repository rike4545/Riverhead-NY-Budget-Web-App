// The choices in Display settings that change how every page looks. Each is an attribute on <html>, which site.css and
// app/layout.tsx read, and is saved on the reader's device. PREFS_INIT in app/layout.tsx puts them back before the
// first paint. The photos can be turned off from the home page too, so a change is announced to whatever shows it.

const CHANGED = 'rbl-display'
const html = () => document.documentElement
/** Saves a choice, or forgets it when it is back to the usual one. */
function keep(name: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(name); else localStorage.setItem(name, value) } catch { /* no storage: it lasts for this page */ }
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
  window.dispatchEvent(new Event(CHANGED))
}
/** Calls back when the photos are turned on or off anywhere on the page. Returns how to stop. */
export function onPhotosChange(told: () => void) {
  window.addEventListener(CHANGED, told)
  return () => window.removeEventListener(CHANGED, told)
}
