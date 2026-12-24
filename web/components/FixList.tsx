'use client'

import { useState } from 'react'
import { FINDINGS, SOURCES, ruleUrl, type Fixer } from '../lib/town-website'

// What to fix on the Town's website, for /town-website/. Each finding has its fix beside it. A reader can narrow the list to
// what Town staff can do in the site's own settings, or to what takes the company that built the page.

const VIEWS: { key: Fixer | 'all'; label: string }[] = [{ key: 'all', label: 'Everything' }, { key: 'staff', label: 'What Town staff can fix' }, { key: 'company', label: 'What the companies must fix' }]
const WHO: Record<string, string> = { staff: 'Town staff', company: 'The company that runs it', 'staff,company': 'Town staff and the company' }

export default function FixList() {
  const [view, setView] = useState<Fixer | 'all'>('all')
  const shown = FINDINGS.filter((f) => view === 'all' || f.by.includes(view))
  return (
    <div>
      <div className="fix-picks" role="group" aria-label="Show">
        {VIEWS.map((v) => <button key={v.key} type="button" className={`rbl-pick${view === v.key ? ' is-on' : ''}`} aria-pressed={view === v.key} onClick={() => setView(v.key)}>{v.label}</button>)}
      </div>
      <p role="status" className="fix-count">{view === 'all' ? `${shown.length} things to fix, the ones that shut people out first` : `${shown.length} of ${FINDINGS.length}`}</p>
      <ul className="fix-list">
        {shown.map((f) => (
          <li key={f.title}>
            <h3>{f.title}</h3>
            <div>
              <h4>What we found</h4>
              <p>{f.found}</p>
            </div>
            <div>
              <h4>How to fix it</h4>
              <p>{f.fix}</p>
            </div>
            <p className="fix-foot">
              <span>Who can fix it: {WHO[f.by.join()]}</span>
              <span>Standard: {f.rules.map(([n, name, page], i) => <span key={n}>{i > 0 && ', '}<a href={ruleUrl(page)}>{n} {name}</a></span>)}</span>
              {f.from && <span>See {f.from.map((k, i) => <span key={k}>{i > 0 && ', '}<a href={SOURCES[k].url}>{SOURCES[k].short}</a></span>)}</span>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
