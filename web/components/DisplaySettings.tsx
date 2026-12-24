'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Check, Image as ImageIcon, ImageOff, Monitor, Moon, Sun } from 'lucide-react'
import { chooseColors, colorsNow, onPhotosChange, photosOn, showPhotos, type Colors } from '../lib/display'

type Zoom = '100' | '115' | '130'
type ThemePreference = 'system' | 'light' | 'dark'

function applyTheme(preference: ThemePreference) {
  const root = document.documentElement
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  root.setAttribute('data-theme-preference', preference)
  root.setAttribute('data-theme', preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference)
}

/** The three main colors of a scheme. */
const Swatch = ({ colors }: { colors: string[] }) => (
  <span aria-hidden="true" style={{ display: 'inline-flex' }}>
    {colors.map((c, i) => <span key={c} style={{ width: 13, height: 13, marginLeft: i ? -4 : 0, border: '1px solid var(--rbl-surface)', borderRadius: '50%', background: c }} />)}
  </span>
)

type Option<T> = { value: T; label: string; sign?: ReactNode }
const THEMES: Option<ThemePreference>[] = [
  { value: 'system', label: 'System', sign: <Monitor aria-hidden="true" size={16} /> },
  { value: 'light', label: 'Light', sign: <Sun aria-hidden="true" size={16} /> },
  { value: 'dark', label: 'Dark', sign: <Moon aria-hidden="true" size={16} /> },
]
const COLORS: Option<Colors>[] = [
  { value: 'standard', label: 'Standard', sign: <Swatch colors={['#1d405d', '#4a7297', '#c99a2e']} /> },
  // The Town seal's own colors, from the Town's website (scripts/verify-colors.mjs).
  { value: 'riverhead', label: 'Riverhead', sign: <Swatch colors={['#003b84', '#008b70', '#ffd300']} /> },
]
const ZOOMS: Option<Zoom>[] = [{ value: '100', label: 'Default' }, { value: '115', label: 'Larger' }, { value: '130', label: 'Largest' }]
const PHOTOS: Option<'on' | 'off'>[] = [
  { value: 'on', label: 'On', sign: <ImageIcon aria-hidden="true" size={16} /> },
  { value: 'off', label: 'Off', sign: <ImageOff aria-hidden="true" size={16} /> },
]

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
  const [zoom, setZoom] = useState<Zoom>('100')
  const [theme, setTheme] = useState<ThemePreference>('system')
  const [colors, setColors] = useState<Colors>('standard')
  const [photos, setPhotos] = useState(true)

  useEffect(() => {
    const root = document.documentElement
    let stored: string | null = null
    try { stored = localStorage.getItem('rbl-theme') } catch { /* system remains the fallback */ }
    const preference: ThemePreference = stored === 'light' || stored === 'dark' ? stored : 'system'
    setTheme(preference)
    applyTheme(preference)

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemThemeChange = () => {
      if ((root.getAttribute('data-theme-preference') || 'system') === 'system') {
        root.setAttribute('data-theme', media.matches ? 'dark' : 'light')
      }
    }
    media.addEventListener('change', onSystemThemeChange)

    const z = root.getAttribute('data-zoom')
    setZoom(z === '115' || z === '130' ? z : '100')
    setColors(colorsNow())
    setPhotos(photosOn())
    const stop = onPhotosChange(() => setPhotos(photosOn()))
    return () => { media.removeEventListener('change', onSystemThemeChange); stop() }
  }, [])

  function chooseTheme(next: ThemePreference) {
    setTheme(next)
    try { localStorage.setItem('rbl-theme', next) } catch { /* preference remains active for this page */ }
    applyTheme(next)
  }

  function chooseZoom(next: Zoom) {
    setZoom(next)
    document.documentElement.setAttribute('data-zoom', next)
    try { localStorage.setItem('rbl-zoom', next) } catch { /* ignore */ }
  }

  return (
    <details style={{ position: 'relative' }}>
      <summary aria-label="Display settings" title="Display settings" className="rbl-on-dark display-settings-trigger" style={{ listStyle: 'none', cursor: 'pointer', color: 'white', border: '1px solid rgba(255,255,255,.20)', borderRadius: 8, padding: '9px 11px', fontWeight: 600, fontSize: 15, lineHeight: 1, background: 'rgba(255,255,255,.08)', userSelect: 'none' }}>Aa</summary>
      <div className="display-panel">
        <Choices title="Appearance" options={THEMES} value={theme} onPick={chooseTheme} />
        <Choices title="Colors" note="Riverhead’s are the Town seal’s navy, green and gold." options={COLORS} value={colors} onPick={(next) => { setColors(next); chooseColors(next) }} />
        <Choices across title="Text size" options={ZOOMS} value={zoom} onPick={chooseZoom} />
        <Choices across title="Home page photos" options={PHOTOS} value={photos ? 'on' : 'off'} onPick={(next) => showPhotos(next === 'on')} />
      </div>
    </details>
  )
}
