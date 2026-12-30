'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Check, Image as ImageIcon, ImageOff, Moon, Sun, SunMoon } from 'lucide-react'
import { LEVELS, chooseColors, chooseTheme, colorsNow, decorations, inAppleApp, inflation, onDisplayChange, onTurn, photosOn, showPhotos, showTheme, themeNow, turnTheme, weather, type Colors, type Theme } from '../lib/display'
import { isoOf, nextUp, onItsOwn } from '../lib/holidays'
import { TODAYS } from '../lib/inflation'
import { nextSun, sunTimes } from '../lib/sun'
import { lastSky } from '../lib/weather'

type Zoom = '100' | '115' | '130'
const zoomNow = (): Zoom => { const zoom = document.documentElement.getAttribute('data-zoom'); return zoom === '115' || zoom === '130' ? zoom : '100' }
const DARK = '(prefers-color-scheme: dark)'

/** A time of day in Riverhead. */
const clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' })

/** What Automatic goes by just now, and what changes it next. */
function themeNote() {
  if (inAppleApp()) return 'Automatic matches the app.'
  if (window.matchMedia(DARK).matches) return 'Your device is set to dark, so Automatic is too.'
  const now = Date.now(), [rise, set] = sunTimes(now), day = now >= rise && now < set
  return day ? `Automatic turns dark at sunset in Riverhead, ${clock(set)}.` : `Automatic turns light at sunrise in Riverhead, ${clock(nextSun(now))}.`
}
/** What the weather is, and who says so. */
function weatherNote() {
  const sky = lastSky()?.sky
  if (weather.level() === 'little') return `The drawing holds still. ${sky ? `${sky.words} at ${clock(sky.at)}, from the National Weather Service at ${sky.station}.` : ''}`.trim()
  return sky ? `${sky.words}${sky.degrees === null ? '' : `, ${sky.degrees}°F`} at ${clock(sky.at)}, from the National Weather Service at ${sky.station}.` : 'The National Weather Service has no recent report.'
}
/** Which holiday it is, or which is next. */
function decorationsNote() {
  const up = onItsOwn(Date.now()), few = decorations.level() === 'little' ? ' A few in the corner, holding still.' : ''
  if (up) return `Today: ${up.name}.${few}`
  const [next, day] = nextUp(Date.now())
  return `Next: ${next.name}, ${new Date(`${isoOf(day)}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' })}.${few}`
}

/** The three main colors of a scheme. */
const Swatch = ({ colors }: { colors: string[] }) => (
  <span aria-hidden="true" style={{ display: 'inline-flex' }}>
    {colors.map((c, i) => <span key={c} style={{ width: 13, height: 13, marginLeft: i ? -4 : 0, border: '1px solid var(--rbl-surface)', borderRadius: '50%', background: c }} />)}
  </span>
)

type Option<T> = { value: T; label: string; sign?: ReactNode }
const THEMES: Option<Theme>[] = [
  { value: 'auto', label: 'Automatic', sign: <SunMoon aria-hidden="true" size={16} /> },
  { value: 'light', label: 'Light', sign: <Sun aria-hidden="true" size={16} /> },
  { value: 'dark', label: 'Dark', sign: <Moon aria-hidden="true" size={16} /> },
]
const COLORS: Option<Colors>[] = [
  { value: 'standard', label: 'Standard', sign: <Swatch colors={['#1d405d', '#4a7297', '#c99a2e']} /> },
  // The Town seal's own colors, from the Town's website (scripts/verify-colors.mjs).
  { value: 'riverhead', label: 'Riverhead', sign: <Swatch colors={['#003b84', '#008b70', '#ffd300']} /> },
]
const ZOOMS: Option<Zoom>[] = [{ value: '100', label: 'Default' }, { value: '115', label: 'Larger' }, { value: '130', label: 'Largest' }]
type Switch = 'on' | 'off'
const PHOTOS: Option<Switch>[] = [
  { value: 'on', label: 'On', sign: <ImageIcon aria-hidden="true" size={16} /> },
  { value: 'off', label: 'Off', sign: <ImageOff aria-hidden="true" size={16} /> },
]
const ON_OFF: Option<Switch>[] = [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]

/** One setting. `across` puts its choices side by side, for short labels. */
function Choices<T extends string>({ title, note, options, value, onPick, across }: { title: string; note?: string; options: Option<T>[]; value: T; onPick: (value: T) => void; across?: boolean }) {
  return (
    <div className="display-group">
      <p>{title}</p>
      <div role="group" aria-label={title} data-across={across || undefined}>
        {options.map((o) => (
          <button key={o.value} type="button" onClick={() => onPick(o.value)} aria-pressed={value === o.value}>
            <span>{o.sign}{o.label}</span>
            {value === o.value && !across && <Check aria-hidden="true" size={16} strokeWidth={2.25} />}
          </button>
        ))}
      </div>
      {note && <small>{note}</small>}
    </div>
  )
}

export default function DisplaySettings() {
  // 0 in the built page, which knows nothing of the reader's device, choices or time of day. Adding one reads them again.
  const [reads, setReads] = useState(0), loaded = reads > 0
  const read = () => setReads((n) => n + 1)

  useEffect(() => {
    showTheme(); read()
    const device = window.matchMedia(DARK), onDevice = () => { showTheme(); read() }
    device.addEventListener('change', onDevice)
    const stopTurn = onTurn(() => { turnTheme(); read() }), stopChange = onDisplayChange(read)
    return () => { device.removeEventListener('change', onDevice); stopTurn(); stopChange() }
  }, [])

  function chooseZoom(next: Zoom) {
    document.documentElement.setAttribute('data-zoom', next)
    try { localStorage.setItem('rbl-zoom', next) } catch { /* it lasts for this page */ }
  }
  /** Makes a choice and shows it. */
  const pick = <T,>(choose: (value: T) => void) => (value: T) => { choose(value); read() }

  return (
    <details style={{ position: 'relative' }}>
      <summary aria-label="Display settings" title="Display settings" className="rbl-on-dark display-settings-trigger" style={{ listStyle: 'none', cursor: 'pointer', color: 'white', border: '1px solid rgba(255,255,255,.20)', borderRadius: 8, padding: '9px 11px', fontWeight: 600, fontSize: 15, lineHeight: 1, background: 'rgba(255,255,255,.08)', userSelect: 'none' }}>Aa</summary>
      <div className="display-panel">
        <Choices title="Appearance" note={loaded ? themeNote() : undefined} options={THEMES} value={loaded ? themeNow() : 'auto'} onPick={pick(chooseTheme)} />
        <Choices title="Colors" note="Riverhead’s are the Town seal’s navy, green and gold." options={COLORS} value={loaded ? colorsNow() : 'standard'} onPick={pick(chooseColors)} />
        <Choices across title="Text size" options={ZOOMS} value={loaded ? zoomNow() : '100'} onPick={pick(chooseZoom)} />
        <Choices across title="Adjust for inflation" note={`On adds what earlier years’ amounts come to in ${TODAYS}.`} options={ON_OFF} value={loaded && inflation.on() ? 'on' : 'off'} onPick={(next) => inflation.set(next === 'on')} />
        <Choices across title="Home page photos" options={PHOTOS} value={!loaded || photosOn() ? 'on' : 'off'} onPick={(next) => showPhotos(next === 'on')} />
        {/* The iPhone app has neither (components/Festive.tsx, components/Weather.tsx). */}
        {!(loaded && inAppleApp()) && (
          <>
            <Choices across title="Riverhead’s weather" note={loaded && weather.on() ? weatherNote() : undefined} options={LEVELS} value={loaded ? weather.level() : 'on'} onPick={weather.set} />
            <Choices across title="Holiday decorations" note={loaded && decorations.on() ? decorationsNote() : undefined} options={LEVELS} value={loaded ? decorations.level() : 'on'} onPick={decorations.set} />
          </>
        )}
      </div>
    </details>
  )
}
