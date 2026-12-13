'use client'

import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

// A small control that lets a reader choose how increases are colored.
// Accountants read red as an increase (a cost going up); many people read
// green as "up." This flips a global CSS variable so every up/down number
// on the site follows the reader's choice.
export default function TrendColors() {
  const [mode, setMode] = useState<'red-up' | 'green-up'>('red-up')

  useEffect(() => {
    setMode(document.documentElement.getAttribute('data-tc') === 'green-up' ? 'green-up' : 'red-up')
  }, [])

  function choose(next: 'red-up' | 'green-up') {
    setMode(next)
    document.documentElement.setAttribute('data-tc', next)
    try { localStorage.setItem('tc', next) } catch { /* ignore */ }
  }

  // A pressed swatch takes --rbl-on-fill for its text: white in light mode, navy in dark,
  // where the red and green fills are light enough that white text fails contrast.
  const swatch = (m: 'red-up' | 'green-up', color: string) => {
    const active = mode === m
    return (
      <button
        onClick={() => choose(m)}
        aria-pressed={active}
        title={m === 'red-up' ? 'Show increases in red (accountant view)' : 'Show increases in green (up = green)'}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer',
          border: `1.5px solid ${active ? color : 'var(--rbl-text-faint)'}`, background: active ? color : 'var(--rbl-surface)',
          color: active ? 'var(--rbl-on-fill)' : 'var(--rbl-text-body)', fontWeight: 600, fontSize: 14,
          padding: '5px 10px', borderRadius: 8,
        }}
      >
        <ArrowUp aria-hidden="true" size={14} strokeWidth={2.5} /> {m === 'red-up' ? 'Red' : 'Green'}
      </button>
    )
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <span style={{ color: 'var(--rbl-text-muted)', fontSize: 14, fontWeight: 600 }}>Color an increase:</span>
      <div style={{ display: 'inline-flex', gap: 6 }}>
        {swatch('red-up', 'var(--rbl-fill-danger)')}
        {swatch('green-up', 'var(--rbl-fill-success)')}
      </div>
    </div>
  )
}
