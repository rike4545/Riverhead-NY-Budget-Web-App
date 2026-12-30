'use client'

import { useMemo, useState } from 'react'
import type { LineRow, QueueItem, QueueKind } from '../lib/budget-reconciliation'

const dollars = (n: number | null) => (n === null ? '—' : `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`)
const signed = (n: number) => (n === 0 ? '$0' : `${n > 0 ? '+' : '−'}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`)
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}` }
const meetingHref = (base: string, date: string, number: string) =>
  `${base}/meetings/?meeting=${encodeURIComponent(date)}${number ? `&q=${encodeURIComponent(number)}` : ''}`

const chip = (on: boolean) => ({
  minHeight: 32, padding: '4px 12px', borderRadius: 999, cursor: 'pointer', fontSize: 14, fontWeight: 600,
  border: `1px solid ${on ? 'var(--rbl-link)' : 'var(--rbl-border)'}`,
  background: on ? 'var(--rbl-info-bg)' : 'var(--rbl-surface)', color: on ? 'var(--rbl-title)' : 'var(--rbl-text-body)',
}) as const
const muted = { color: 'var(--rbl-text-muted)', fontSize: 13 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const input = { minHeight: 36, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-body)', fontSize: 15 } as const
const th = { textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--rbl-border)', color: 'var(--rbl-text-strong)', fontWeight: 700, verticalAlign: 'bottom' } as const
const td = { padding: '8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const

export function ReviewQueue({ items, kinds, base }: { items: QueueItem[]; kinds: { kind: QueueKind; label: string; plain: string }[]; base: string }) {
  const present = kinds.filter((k) => items.some((i) => i.kind === k.kind))
  const [kind, setKind] = useState<QueueKind | 'all'>('all')
  const shown = kind === 'all' ? items : items.filter((i) => i.kind === kind)
  const about = kinds.find((k) => k.kind === kind)
  return (
    <div>
      <div role="group" aria-label="Show items of one kind" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <button type="button" aria-pressed={kind === 'all'} onClick={() => setKind('all')} style={chip(kind === 'all')}>All ({items.length})</button>
        {present.map((k) => {
          const n = items.filter((i) => i.kind === k.kind).length
          return <button key={k.kind} type="button" aria-pressed={kind === k.kind} onClick={() => setKind(k.kind)} style={chip(kind === k.kind)}>{k.label} ({n})</button>
        })}
      </div>
      {about && <p style={{ margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 15, lineHeight: 1.5, maxWidth: '75ch' }}>{about.plain}</p>}
      <ul aria-live="polite" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {shown.map((i, n) => (
          <li key={`${i.kind}-${i.number}-${n}`} style={{ borderTop: '1px solid var(--rbl-border-subtle)', padding: '10px 2px' }}>
            <div style={muted}>{kinds.find((k) => k.kind === i.kind)?.label}{i.date ? ` · ${longDate(i.date)}` : ''}{i.number ? ` · Resolution ${i.number}` : ''}</div>
            {i.date
              ? <a href={meetingHref(base, i.date, i.number)} style={{ ...link, display: 'inline-block', fontSize: 15, lineHeight: 1.4, marginTop: 2 }}>{i.title}</a>
              : <div style={{ fontWeight: 600, fontSize: 15 }}>{i.title}</div>}
            <div style={{ color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.5, marginTop: 2 }}>{i.detail}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}

const PAGE = 25

export function LineTable({ lines, funds, base }: { lines: LineRow[]; funds: { code: string; name: string }[]; base: string }) {
  const [q, setQ] = useState('')
  const [fund, setFund] = useState('all')
  const [scope, setScope] = useState<'operating' | 'all'>('operating')
  const [limit, setLimit] = useState(PAGE)
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    return lines
      // A fund picked by name is shown whole, whichever scope button is on.
      .filter((l) => (fund === 'all' ? scope === 'all' || l.operating : l.fund === fund))
      .filter((l) => !t || l.code.toLowerCase().includes(t) || l.name.toLowerCase().includes(t) || l.changes.some((c) => c.number.includes(t)))
      .sort((a, b) => Math.abs(b.netChange) - Math.abs(a.netChange))
  }, [lines, q, fund, scope])
  const shown = filtered.slice(0, limit)
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'end', marginBottom: 12 }}>
        <label style={{ display: 'grid', gap: 4, fontSize: 14, fontWeight: 600, color: 'var(--rbl-text-strong)' }}>
          Search an account, name or resolution
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} placeholder="e.g., Police, A01-3-3120, 2026-765" style={{ ...input, width: 'min(100%, 300px)' }} />
        </label>
        <label style={{ display: 'grid', gap: 4, fontSize: 14, fontWeight: 600, color: 'var(--rbl-text-strong)', minWidth: 0, maxWidth: '100%', gridTemplateColumns: 'minmax(0, 1fr)' }}>
          Fund
          <select value={fund} onChange={(e) => { setFund(e.target.value); setLimit(PAGE) }} style={{ ...input, width: '100%' }}>
            <option value="all">All funds</option>
            {funds.map((f) => <option key={f.code} value={f.code}>{f.code} {f.name}</option>)}
          </select>
        </label>
        <div role="group" aria-label="Which funds" style={{ display: 'flex', gap: 8 }}>
          <button type="button" aria-pressed={scope === 'operating'} onClick={() => { setScope('operating'); setLimit(PAGE) }} style={chip(scope === 'operating')}>Operating budget</button>
          <button type="button" aria-pressed={scope === 'all'} onClick={() => { setScope('all'); setLimit(PAGE) }} style={chip(scope === 'all')}>Include capital funds</button>
        </div>
      </div>
      <p aria-live="polite" style={{ ...muted, margin: '0 0 8px' }}>{filtered.length} budget line{filtered.length === 1 ? '' : 's'} changed, largest change first.</p>
      <div data-scroll-region role="region" tabIndex={0} aria-label="Budget lines changed in 2026" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 720 }}>
          <thead>
            <tr>
              <th scope="col" style={th}>Budget line</th>
              <th scope="col" style={{ ...th, textAlign: 'right' }}>Adopted</th>
              <th scope="col" style={{ ...th, textAlign: 'right' }}>Change</th>
              <th scope="col" style={{ ...th, textAlign: 'right' }}>Amended</th>
              <th scope="col" style={th}>Resolutions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.code}>
                <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 400 }}>
                  <span style={{ fontWeight: 600 }}>{l.name || l.code}</span>
                  <div style={muted}>{l.code} · {l.kind === 'revenue' ? 'revenue' : 'spending'}{l.inAdopted ? '' : ' · not in the adopted budget'}</div>
                </th>
                <td style={num}>{l.inAdopted ? dollars(l.adopted) : '—'}</td>
                <td style={num}>{signed(l.netChange)}</td>
                <td style={num}>{l.inAdopted ? dollars(l.amended) : '—'}</td>
                <td style={{ ...td, fontSize: 13 }}>
                  {l.changes.map((c, i) => (
                    <span key={`${c.number}-${i}`}>{i ? ', ' : ''}<a href={meetingHref(base, c.date, c.number)} style={link}>{c.number}</a> <span style={muted}>({signed(c.delta)})</span></span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > limit && (
        <button type="button" onClick={() => setLimit(filtered.length)} style={{ ...chip(false), marginTop: 12 }}>
          Show all {filtered.length} lines
        </button>
      )}
    </div>
  )
}
