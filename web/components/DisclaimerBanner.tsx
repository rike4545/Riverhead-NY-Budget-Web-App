'use client'
import { useEffect, useState } from 'react'
import meta from '../public/data/meta.json'
import { base } from '../lib/site-menu'

// Under every page's title: that the site is unofficial, and how fresh its data
// is. The age is worked out in the browser, so a page built weeks ago says so;
// until then it says what was true when it was built.
const DAY = 86_400_000

export default function DisclaimerBanner({ dated = true }: { dated?: boolean }) {
  const [days, setDays] = useState(0)
  useEffect(() => setDays((Date.now() - new Date(meta.generatedAt).getTime()) / DAY), [])
  const [tone, late] = days < 7 ? ['success', ''] : days < 14 ? ['warn', '; the next refresh is late'] : ['danger', '; the next refresh is overdue']
  return (
    <>
      <span>Independent, unofficial project</span>
      {dated && (
        <a href={`${base}/data-quality/`} className="rbl-fresh" data-tone={tone} title="Which records are current, and when each source was updated">
          Data refreshed {meta.generatedAtDisplay}{late}
        </a>
      )}
    </>
  )
}
