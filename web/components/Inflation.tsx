'use client'

import { useEffect, useState } from 'react'
import { Check, CircleDollarSign } from 'lucide-react'
import { inflation, onDisplayChange } from '../lib/display'
import { BASE_YEAR, PRICE_INDEX, TODAYS, inTodays } from '../lib/inflation'

// "Adjust for inflation", in the title band of every page with dollars from an earlier year. The build works out which
// pages those are and marks them (scripts/mark-inflation.mjs), and site.css shows the button and the note only there. The
// amounts themselves are added by components/InflationNotes.tsx, and the charts carry a second version of their own.

/** Whether the switch is on, for a tool that redraws itself. Off until the page is in the browser. */
export function useInflation() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const read = () => setOn(inflation.on())
    read()
    return onDisplayChange(read)
  }, [])
  return on
}

export function InflationButton() {
  const on = useInflation()
  return (
    <button type="button" className="rbl-inflation-button" aria-pressed={on} onClick={() => inflation.set(!on)}>
      {on ? <Check aria-hidden="true" size={16} strokeWidth={2.5} /> : <CircleDollarSign aria-hidden="true" size={16} strokeWidth={2.25} />} Adjust for inflation
    </button>
  )
}

/** What the switch did, and how. In the page from the start, so that it is there without a script and moves nothing when it loads. */
export function InflationNote() {
  return (
    <div className="rbl-inflation-note">
      <div><strong>Earlier amounts are also shown in {TODAYS}.</strong> Look for the ≈ beside each one. The published figures haven’t changed, and charts by year are redrawn.</div>
      <details>
        <summary>How it’s worked out</summary>
        <div>
          Each amount is multiplied by the rise in prices in the New York area, which includes Suffolk County, from its own year
          to {BASE_YEAR}. So $100 in 2019 comes to about {inTodays('$100', 2019)}. The prices are the Consumer Price Index for all
          urban consumers, from the <a href={PRICE_INDEX.url} rel="noopener">{PRICE_INDEX.source} (series {PRICE_INDEX.series})</a>,
          as a yearly average. {BASE_YEAR} is {PRICE_INDEX.base}. Results are rounded to four figures: they are estimates, not records.
        </div>
        <div>
          Amounts for {BASE_YEAR} and later stay as they are, because nobody knows {BASE_YEAR + 1}’s prices yet. So do changes from
          one year to another, percentages, tax rates and assessed values, and any amount whose year the page doesn’t make plain.
        </div>
      </details>
    </div>
  )
}
