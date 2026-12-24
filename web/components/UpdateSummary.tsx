'use client'

import { useEffect, useState } from 'react'
import metaJson from '../public/data/meta.json'

const STORAGE_KEY = 'rbl-last-data-snapshot'

type Meta = {
  generatedAt: string
  generatedAtDisplay: string
  dataVersion?: string
  datasets: {
    latestMeeting?: string | null
    votes?: number
    payrollYears?: number[]
    searchEntries?: number
  }
}

const meta = metaJson as unknown as Meta

export default function UpdateSummary() {
  const [state, setState] = useState<'first' | 'same' | 'updated'>('first')

  useEffect(() => {
    try {
      const version = meta.dataVersion || meta.generatedAt
      const previous = localStorage.getItem(STORAGE_KEY)
      setState(previous && previous !== version ? 'updated' : previous === version ? 'same' : 'first')
      localStorage.setItem(STORAGE_KEY, version)
    } catch {
      setState('first')
    }
  }, [])

  const payroll = meta.datasets.payrollYears?.length ? Math.max(...meta.datasets.payrollYears) : null
  const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
  const headline = state === 'updated' ? 'New data since your last visit' : state === 'same' ? 'No new data since your last visit' : 'Latest available data snapshot'

  return (
    <section aria-label="Data update summary" className="home-updates">
      <p>
        <strong>{headline}</strong>
        Site data last refreshed {meta.generatedAtDisplay}
        {meta.datasets.latestMeeting ? ` · Board records through ${meta.datasets.latestMeeting}` : ''}
        {payroll ? ` · payroll through ${payroll}` : ''}
        {meta.datasets.searchEntries ? ` · ${meta.datasets.searchEntries.toLocaleString('en-US')} searchable public records` : ''}
      </p>
      <a href={`${base}/data-quality/`} title="See the update date and source status for each dataset">See data update details →</a>
    </section>
  )
}
