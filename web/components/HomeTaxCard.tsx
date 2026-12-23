'use client'

import { useId, useState } from 'react'
import { FUND_COLORS } from '../lib/fund-colors'
import TopicIcon from './TopicIcon'
import { assessedFromMarketValue, estimateTaxBill, type TaxRates } from '../lib/tax-bill'

// The home page's one tool: the Town part of a home's 2027 tax bill, with the
// change from 2026 and how it divides among the three funds on the bill. It is
// the /tax-bill/ estimator cut down to one input (lib/tax-bill.ts does the
// arithmetic for both); exemptions and the whole bill stay on that page.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const group = (n: number) => Math.round(n).toLocaleString('en-US')
const parse = (s: string) => {
  const n = Number(s.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

// The three funds on the bill, each in its own colour wherever a chart names it (lib/fund-colors.ts).
const FUNDS: { key: Exclude<keyof TaxRates, 'totalTownWide'>; label: string; color: string }[] = [
  { key: 'generalFund', label: 'General Fund', color: FUND_COLORS.A01 },
  { key: 'highway', label: 'Highway Fund', color: FUND_COLORS.DA1 },
  { key: 'streetLighting', label: 'Street Lighting', color: FUND_COLORS.SL1 },
]

export default function HomeTaxCard({
  rates2026,
  rates2027,
  adopted,
  residentialAssessmentRatio,
  medianAssessed,
}: {
  rates2026: TaxRates
  rates2027: TaxRates
  /** Whether rates2027 is the adopted rate (otherwise a proposal, and the card says so). */
  adopted: boolean
  residentialAssessmentRatio: number
  /** The median one-family home's assessed value on the roll the 2027 taxes are levied on. */
  medianAssessed: number
}) {
  const id = useId()
  const [mode, setMode] = useState<'assessed' | 'market'>('assessed')
  const [assessedText, setAssessedText] = useState(group(medianAssessed))
  const [marketText, setMarketText] = useState('600,000')

  const assessed = mode === 'assessed' ? parse(assessedText) : assessedFromMarketValue(parse(marketText), residentialAssessmentRatio)
  const e2026 = estimateTaxBill(assessed, 0, rates2026)
  const e2027 = estimateTaxBill(assessed, 0, rates2027)
  const change = e2027.total - e2026.total
  const typical = mode === 'assessed' && parse(assessedText) === medianAssessed
  const field = `${id}-value`

  const text = mode === 'assessed' ? assessedText : marketText
  const setText = mode === 'assessed' ? setAssessedText : setMarketText
  // The slider covers most homes; a value outside it can still be typed.
  const [from, to, step] = mode === 'assessed' ? [10_000, 150_000, 100] : [100_000, 2_000_000, 5_000]

  return (
    <section id="your-town-tax" aria-labelledby={`${id}-title`} data-topic="taxes" className="home-card home-tax">
      <h2 id={`${id}-title`}><TopicIcon topic="taxes" size={22} /> Your Town tax in 2027</h2>
      <p className="home-card-lead">Try a home&apos;s value to see the Town part of its 2027 property-tax bill.</p>

      <div className="home-tax-grid">
        <div>
          <div role="group" aria-label="What you know about the home" className="home-seg">
            <button type="button" aria-pressed={mode === 'assessed'} onClick={() => setMode('assessed')}>Assessed value</button>
            <button type="button" aria-pressed={mode === 'market'} onClick={() => setMode('market')}>Market value</button>
          </div>

          <label htmlFor={field} className="home-field-label">{mode === 'assessed' ? 'Assessed value, from your tax bill' : 'Market value'}</label>
          <div className="home-money">
            <span aria-hidden="true">$</span>
            <input
              id={field}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={text}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^0-9]/g, '')
                setText(digits ? group(Number(digits)) : '')
              }}
              aria-describedby={`${field}-hint`}
            />
          </div>
          <input
            type="range"
            className="home-slider"
            min={from}
            max={to}
            step={step}
            value={Math.min(Math.max(parse(text), from), to)}
            onChange={(e) => setText(group(Number(e.target.value)))}
            aria-label={mode === 'assessed' ? 'Slide to change the assessed value' : 'Slide to change the market value'}
            aria-valuetext={`$${text}`}
          />
          {mode === 'assessed' ? (
            <p id={`${field}-hint`} className="home-hint">
              Riverhead assesses homes at a small fraction of market value, so this is a small number.{' '}
              <button type="button" className="home-chip" onClick={() => setAssessedText(group(medianAssessed))}>
                Use a typical home: {usd(medianAssessed)}
              </button>
            </p>
          ) : (
            <p id={`${field}-hint`} className="home-hint">
              About {usd(assessed)} assessed, at the Town&apos;s {residentialAssessmentRatio}% residential assessment ratio. An approximation: the assessed
              value on your bill gives the exact figure.
            </p>
          )}
        </div>

        <div className="home-tax-answer">
          <div aria-live="polite">
            {assessed > 0 ? (
              <>
                <p className="home-tax-figure"><strong>{usd(e2027.total)}</strong> {typical ? 'for a typical home' : 'a year'}</p>
                <p className="home-tax-change">
                  {change >= 0 ? 'Up' : 'Down'} {usd(Math.abs(change))}
                  {e2026.total > 0 ? ` (${((Math.abs(change) / e2026.total) * 100).toFixed(1)}%)` : ''} from 2026, or about {usd(e2027.total / 12)} a month.
                </p>
              </>
            ) : (
              <p className="home-tax-change">Enter a value to see the estimate.</p>
            )}
          </div>

          {assessed > 0 && (
            <figure className="home-split">
              <figcaption>Where it goes</figcaption>
              <div className="home-split-bar" aria-hidden="true">
                {FUNDS.map((f) => <span key={f.key} style={{ width: `${(e2027[f.key] / e2027.total) * 100}%`, background: f.color }} />)}
              </div>
              <ul className="home-split-legend">
                {FUNDS.map((f) => (
                  <li key={f.key}><span className="home-swatch" style={{ background: f.color }} aria-hidden="true" />{f.label} <strong>{usd(e2027[f.key])}</strong></li>
                ))}
              </ul>
            </figure>
          )}
        </div>
      </div>

      <p className="home-card-note">
        Town taxes only, at the {adopted ? 'adopted' : 'proposed'} 2027 rate. School, County, fire and library taxes are separate lines on your bill.
        An estimate, not a bill. <a href={`${base}/tax-bill/`}>Add exemptions or your whole bill →</a>
      </p>
    </section>
  )
}
