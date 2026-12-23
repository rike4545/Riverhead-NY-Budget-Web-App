'use client'

import { useState } from 'react'
import { TAX } from '../lib/cannabis'

// A receipt for a purchase of any size: who gets the tax on it.

const usd = (n: number) => `$${n.toFixed(2)}`

export default function CannabisReceipt() {
  const [price, setPrice] = useState(50)
  const row = (label: string, rate: number, strong = false) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: '1px dashed var(--rbl-border)', color: strong ? 'var(--rbl-title)' : 'var(--rbl-text-body)', fontWeight: strong ? 700 : 400 }}>
      <span>{label}</span><span>{usd((price * rate) / 100)}</span>
    </div>
  )
  return (
    <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', alignItems: 'start' }}>
      <div>
        <label htmlFor="receipt" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: 'var(--rbl-text-strong)', fontSize: 15.5, fontWeight: 600 }}><span>Purchase before tax</span><span>${price}</span></label>
        <input id="receipt" type="range" min={5} max={300} step={5} value={price} aria-valuetext={`${price} dollars`} onChange={(e) => setPrice(Number(e.target.value))} style={{ width: '100%', minHeight: 28, margin: '6px 0 0', accentColor: 'var(--rbl-series-teal)' }} />
        <p style={{ margin: '4px 0 0', color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 }}>The State also taxes the shop’s own purchases at 9%, which doesn’t show on the receipt.</p>
      </div>
      <div aria-live="polite" style={{ padding: '10px 16px 14px', border: '1px solid var(--rbl-border)', borderRadius: 12, background: 'var(--rbl-surface-2)', fontSize: 15.5 }}>
        {row(`New York State, ${TAX.state}%`, TAX.state)}
        {row(`Suffolk County, ${TAX.county}%`, TAX.county)}
        {row(`Town of Riverhead, ${TAX.town}%`, TAX.town, true)}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingTop: 9, color: 'var(--rbl-title)', fontWeight: 700 }}><span>Total with tax</span><span>{usd(price * (1 + (TAX.state + TAX.local) / 100))}</span></div>
      </div>
    </div>
  )
}
