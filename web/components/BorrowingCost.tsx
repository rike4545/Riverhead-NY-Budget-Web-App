'use client'

import { useId, useState } from 'react'
import { KINDS, cost, hawkins, orrick, type Kind } from '../lib/borrowing-costs'

// "Work out a borrowing" (/capital-debt/): what one borrowing would cost the Town, at both law firms' printed prices. The reader picks the
// kind, the amount, the interest rate and how long it is for. The fees are worked out in lib/borrowing-costs.ts, from the price lists.

const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const field = { minHeight: 44, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontSize: 16, fontFamily: 'inherit', width: '100%' } as const
const label = { fontWeight: 700, color: 'var(--rbl-text-strong)', fontSize: 15 } as const
const chip = { minHeight: 36, padding: '5px 12px', borderRadius: 999, border: '1px solid var(--rbl-border)', background: 'var(--rbl-surface)', color: 'var(--rbl-text-strong)', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' } as const
const th = { textAlign: 'right', padding: '6px 8px', borderBottom: '1px solid var(--rbl-border)', fontWeight: 700, color: 'var(--rbl-text-strong)', verticalAlign: 'bottom' } as const
const td = { textAlign: 'right', padding: '9px 8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const LEAST = 10_000, MOST = 100_000_000
const MONTHS = [3, 6, 9, 12]
const LENGTHS = [1, 3, 5, 10, 15, 20, 25, 30]

/** `presets` are amounts the Town has approved, to start from. The two rates and the bond length are where the boxes begin. */
export default function BorrowingCost({ presets, noteRate, bondRate, bondYears }: { presets: { name: string; amount: number; kind: Kind }[]; noteRate: number; bondRate: number; bondYears: number }) {
  const id = useId()
  const [kind, setKind] = useState<Kind>(presets[0].kind)
  const [typed, setTyped] = useState(presets[0].amount.toLocaleString('en-US'))
  const [rates, setRates] = useState({ months: String(noteRate * 100), years: String(bondRate * 100) })
  const [months, setMonths] = useState(12)
  const [years, setYears] = useState(bondYears)

  const { term, what } = KINDS[kind]
  const amount = Number(typed.replace(/[^\d.]/g, ''))
  const rate = Number(rates[term])
  const length = term === 'months' ? months : years
  const wrong = !(amount >= LEAST && amount <= MOST) ? `Enter an amount from ${usd(LEAST)} to ${usd(MOST)}.`
    : kind === 'smallBond' && amount >= 5_000_000 ? 'The private sale price is for less than $5,000,000. Enter a smaller amount, or choose a public sale.'
    : null
  const badRate = rates[term].trim() === '' || !(rate >= 0 && rate <= 15) ? 'Enter a rate from 0 to 15.' : null
  const c = wrong || badRate ? null : cost(kind, amount, rate / 100, length)
  const reviews = c && { orrick: orrick(kind, amount).reviews, hawkins: hawkins(kind, amount).reviews }
  const span = `${length} ${term === 'months' ? 'months' : length === 1 ? 'year' : 'years'}`

  return (
    <div>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(min(220px,100%),1fr))' }}>
        <div style={{ display: 'grid', gap: 4, alignContent: 'start' }}>
          <label htmlFor={`${id}-kind`} style={label}>Kind of borrowing</label>
          <select id={`${id}-kind`} value={kind} onChange={(e) => setKind(e.target.value as Kind)} aria-describedby={`${id}-what`} style={field}>
            {(Object.keys(KINDS) as Kind[]).map((k) => <option key={k} value={k}>{KINDS[k].name}</option>)}
          </select>
          <span id={`${id}-what`} style={help}>{what}</span>
        </div>
        <div style={{ display: 'grid', gap: 4, alignContent: 'start' }}>
          <label htmlFor={`${id}-amount`} style={label}>Amount, in dollars</label>
          <input id={`${id}-amount`} inputMode="numeric" autoComplete="off" value={typed} aria-invalid={wrong ? true : undefined} aria-describedby={wrong ? `${id}-wrong` : undefined}
            onChange={(e) => setTyped(e.target.value)} onBlur={() => { if (amount > 0) setTyped(Math.round(amount).toLocaleString('en-US')) }} style={field} />
          {wrong && <span id={`${id}-wrong`} style={{ ...help, color: 'var(--rbl-danger)', fontWeight: 600 }}>{wrong}</span>}
        </div>
        <div style={{ display: 'grid', gap: 4, alignContent: 'start' }}>
          <label htmlFor={`${id}-rate`} style={label}>Interest rate, in percent</label>
          <input id={`${id}-rate`} type="number" min={0} max={15} step={0.05} value={rates[term]} aria-invalid={badRate ? true : undefined} aria-describedby={badRate ? `${id}-badrate` : undefined}
            onChange={(e) => setRates({ ...rates, [term]: e.target.value })} style={field} />
          {badRate && <span id={`${id}-badrate`} style={{ ...help, color: 'var(--rbl-danger)', fontWeight: 600 }}>{badRate}</span>}
        </div>
        <div style={{ display: 'grid', gap: 4, alignContent: 'start' }}>
          <label htmlFor={`${id}-length`} style={label}>For how long</label>
          {term === 'months'
            ? <select id={`${id}-length`} value={months} onChange={(e) => setMonths(Number(e.target.value))} style={field}>{MONTHS.map((m) => <option key={m} value={m}>{m} months</option>)}</select>
            : <select id={`${id}-length`} value={years} onChange={(e) => setYears(Number(e.target.value))} style={field}>{LENGTHS.map((y) => <option key={y} value={y}>{y} {y === 1 ? 'year' : 'years'}</option>)}</select>}
        </div>
      </div>
      <div role="group" aria-label="Start from a project the Board has approved" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '12px 0 18px' }}>
        {presets.map((p) => <button key={p.name} type="button" onClick={() => { setKind(p.kind); setTyped(p.amount.toLocaleString('en-US')) }} style={chip}>{p.name}, {usd(p.amount)}</button>)}
      </div>

      <p role="status" style={{ margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' }}>
        {c ? (
          <>
            Borrowing {usd(amount)} for {span} at {rate}% would cost about <strong>{usd(c.total)}</strong> at Orrick’s prices, or {usd(c.total - c.orrick + c.hawkins)} at Hawkins’s.{' '}
            {c.yearly === null ? `The fees are paid at the sale. The interest is due at the end, with the ${usd(amount)}.` : `Paid back evenly, that is about ${usd(c.yearly)} a year, plus the fees at the sale.`}
          </>
        ) : 'Fix the box marked above to see the cost.'}
      </p>
      {c && reviews && (
        <>
          <table style={{ width: '100%', maxWidth: 620, borderCollapse: 'collapse', fontSize: 15 }}>
            <caption className="rbl-sr-only">What the borrowing would cost at each law firm’s prices</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>Cost</th>
                <th scope="col" style={th}>Orrick, 2027–2029</th>
                <th scope="col" style={th}>Hawkins, 2026</th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: 'Interest', a: usd(c.interest), b: usd(c.interest) },
                { name: 'Bond counsel', a: usd(c.orrick), b: usd(c.hawkins) },
                { name: 'Financial advisor, at most', a: c.advisor === null ? 'No price' : usd(c.advisor), b: c.advisor === null ? 'No price' : usd(c.advisor) },
              ].map((r) => (
                <tr key={r.name}>
                  <th scope="row" style={{ ...td, textAlign: 'left', whiteSpace: 'normal', fontWeight: 400 }}>{r.name}</th>
                  <td style={td}>{r.a}</td>
                  <td style={td}>{r.b}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 800, color: 'var(--rbl-text-strong)' }}>In all</th>
                <td style={{ ...td, fontWeight: 800, color: 'var(--rbl-text-strong)' }}>{usd(c.total)}</td>
                <td style={{ ...td, fontWeight: 800, color: 'var(--rbl-text-strong)' }}>{usd(c.total - c.orrick + c.hawkins)}</td>
              </tr>
            </tbody>
          </table>
          <p style={{ ...help, margin: '8px 0 0', maxWidth: '75ch' }}>
            {reviews.orrick > 0 && `Bond counsel includes reviews: ${usd(reviews.orrick)} at Orrick, ${reviews.hawkins > 0 ? usd(reviews.hawkins) : 'none'} at Hawkins. `}
            {c.capped && 'Hawkins’s fee is at its maximum. '}
            {c.advisor === null && 'The advisor’s price list leaves this kind out.'}
          </p>
        </>
      )}
    </div>
  )
}
