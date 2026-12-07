'use client'

import { useEffect, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'

type Zoom = '100' | '115' | '130'
type ThemePreference = 'system' | 'light' | 'dark'

const THEME_OPTIONS: { value: ThemePreference; label: string; Icon: typeof Monitor }[] = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

function applyTheme(preference: ThemePreference) {
  const root = document.documentElement
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  root.setAttribute('data-theme-preference', preference)
  root.setAttribute('data-theme', preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference)
}

export default function DisplaySettings() {
  const [zoom, setZoom] = useState<Zoom>('100')
  const [theme, setTheme] = useState<ThemePreference>('system')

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
    return () => media.removeEventListener('change', onSystemThemeChange)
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

  const zoomOptions: [Zoom, string][] = [['100', 'Default'], ['115', 'Larger'], ['130', 'Largest']]

  return (
    <details style={{ position: 'relative' }}>
      <summary aria-label="Display settings" title="Display settings" className="rbl-on-dark display-settings-trigger" style={{ listStyle: 'none', cursor: 'pointer', color: 'white', border: '1px solid rgba(255,255,255,.20)', borderRadius: 8, padding: '9px 11px', fontWeight: 600, fontSize: 15, lineHeight: 1, background: 'rgba(255,255,255,.08)', userSelect: 'none' }}>Aa</summary>
      <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 9px)', width: 220, background: 'var(--rbl-surface)', color: 'var(--rbl-text)', border: '1px solid var(--rbl-border)', borderRadius: 12, boxShadow: '0 18px 44px rgba(15,35,55,.18)', padding: 10, zIndex: 60 }}>
        <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 650, padding: '2px 4px 7px' }}>Appearance</div>
        <div role="group" aria-label="Color theme" style={{ display: 'grid', gap: 3 }}>
          {THEME_OPTIONS.map(({ value, label, Icon }) => (
            <button key={value} type="button" onClick={() => chooseTheme(value)} aria-pressed={theme === value} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, textAlign: 'left', border: 0, borderRadius: 8, padding: '9px 10px', cursor: 'pointer', background: theme === value ? 'var(--rbl-info-bg)' : 'transparent', color: 'var(--rbl-text-strong)', fontWeight: theme === value ? 700 : 500 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}><Icon aria-hidden="true" size={16} />{label}</span>
              {theme === value && <Check aria-hidden="true" size={16} strokeWidth={2.25} />}
            </button>
          ))}
        </div>
        <div style={{ height: 1, background: 'var(--rbl-border-subtle)', margin: '9px 0' }} />
        <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 650, padding: '2px 4px 7px' }}>Text size</div>
        <div role="group" aria-label="Text size" style={{ display: 'grid', gap: 3 }}>
          {zoomOptions.map(([value, label]) => (
            <button key={value} type="button" onClick={() => chooseZoom(value)} aria-pressed={zoom === value} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', textAlign: 'left', border: 0, borderRadius: 8, padding: '9px 10px', cursor: 'pointer', background: zoom === value ? 'var(--rbl-info-bg)' : 'transparent', color: 'var(--rbl-text-strong)', fontWeight: zoom === value ? 700 : 500 }}>
              {label}{zoom === value && <Check aria-hidden="true" size={16} strokeWidth={2.25} />}
            </button>
          ))}
        </div>
      </div>
    </details>
  )
}
