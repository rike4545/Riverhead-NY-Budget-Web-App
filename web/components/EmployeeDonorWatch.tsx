'use client'

import { useState } from 'react'
import { fetchEmployeeDonorMatches, type EmployeeDonorMatch } from '../lib/employee-donors'
import type { CampaignOfficial } from '../lib/campaign-finance'
import LoadError from './LoadError'

const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const th = { padding: '8px 10px', fontWeight: 800, fontSize: 13 } as const
const td = { padding: '8px 10px' } as const

export default function EmployeeDonorWatch({ officials, startYear, endYear }: { officials: CampaignOfficial[]; startYear: number; endYear: number }) {
  const [matches, setMatches] = useState<EmployeeDonorMatch[] | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [failure, setFailure] = useState<unknown>(null)

  async function check() {
    setStatus('loading')
    setFailure(null)
    try {
      const result = await fetchEmployeeDonorMatches(officials, startYear, endYear)
      setMatches(result)
      setStatus('idle')
    } catch (err) {
      setStatus('error')
      setFailure(err)
    }
  }

  const total = matches?.reduce((s, m) => s + m.amount, 0) ?? 0
  const distinctEmployees = matches ? new Set(matches.map((m) => m.employeeName)).size : 0

  const byOfficial = new Map<string, EmployeeDonorMatch[]>()
  for (const m of matches ?? []) {
    const list = byOfficial.get(m.officialName)
    if (list) list.push(m)
    else byOfficial.set(m.officialName, [m])
  }

  const found = officials.filter((o) => byOfficial.has(o.name)), none = officials.filter((o) => o.filerIDs.length > 0 && !byOfficial.has(o.name))
  const nameOf = (o: CampaignOfficial) => o.name.replace(/^Honorable /, '')

  return (
    <>
      <p>
        This checks the names on the Town&rsquo;s payroll against the people who gave to the committees on this page. It goes by name alone, so a
        match is a lead to check and not proof of who gave. Town employees may give to campaigns, and modest gifts are common.
      </p>
      <button type="button" className="cf-button" onClick={check} disabled={status === 'loading'}>
        {status === 'loading' ? 'Checking…' : matches ? 'Check again' : 'Check for employee donors'}
      </button>

      {status === 'error' && (
        <LoadError
          what="We couldn’t finish the employee-donor check."
          still={matches ? 'The matches below are from your last successful check.' : 'No matches are shown until a check finishes.'}
          error={failure}
          onRetry={check}
          retryLabel="Run the check again"
        />
      )}

      {matches && (
        <div role="status">
          <p>
            <strong>{matches.length.toLocaleString('en-US')} gifts</strong> match the names of {distinctEmployees.toLocaleString('en-US')} employees, {usd(total)} in all.
            {none.length > 0 && ` No matches for ${none.map(nameOf).join(', ')}.`}
          </p>
          <div style={{ display: 'grid', gap: 8 }}>
            {found.map((official) => <OfficialSection key={official.name} official={official} matches={byOfficial.get(official.name)!} />)}
          </div>
        </div>
      )}
    </>
  )
}

function OfficialSection({ official, matches }: { official: CampaignOfficial; matches: EmployeeDonorMatch[] }) {
  const total = matches.reduce((s, m) => s + m.amount, 0)
  const distinctEmployees = new Set(matches.map((m) => m.employeeName)).size

  const byYear = new Map<string, EmployeeDonorMatch[]>()
  for (const m of matches) {
    const key = m.electionYear || 'Unlabeled year'
    const list = byYear.get(key)
    if (list) list.push(m)
    else byYear.set(key, [m])
  }
  const years = Array.from(byYear.keys()).sort((a, b) => b.localeCompare(a))

  return (
    <details className="cf-how">
      <summary>{official.name.replace(/^Honorable /, '')}: {matches.length} {matches.length === 1 ? 'gift' : 'gifts'} from {distinctEmployees} employee{distinctEmployees === 1 ? '' : 's'}, {usd(total)}</summary>
        <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
          {years.map((year) => {
            const yearMatches = byYear.get(year)!
            const yearTotal = yearMatches.reduce((s, m) => s + m.amount, 0)
            const yearDistinctEmployees = new Set(yearMatches.map((m) => m.employeeName)).size
            return (
              <details key={year} open={years.length === 1}>
                <summary style={{ cursor: 'pointer', listStyle: 'none', padding: '8px 10px', background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <strong style={{ color: 'var(--rbl-title)', fontSize: 13 }}>{year}</strong>
                  <span style={{ color: 'var(--rbl-text-muted)', fontSize: 13 }}>
                    {yearMatches.length} {yearMatches.length === 1 ? 'contribution' : 'contributions'} · {yearDistinctEmployees} employee{yearDistinctEmployees === 1 ? '' : 's'} · <strong style={{ color: 'var(--rbl-badge)' }}>{usd(yearTotal)}</strong>
                  </span>
                </summary>
                <div style={{ overflowX: 'auto', marginTop: 6 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                        <th scope="col" style={th}>Employee</th>
                        <th scope="col" style={th}>Filing</th>
                        <th scope="col" style={{ ...th, textAlign: 'right' }}>Amount</th>
                        <th scope="col" style={th}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {yearMatches.map((m, i) => (
                        <tr key={`${m.employeeName}-${m.electionYear}-${m.filingDesc}-${i}`} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                          <td style={{ ...td, fontWeight: 700, color: 'var(--rbl-title)' }}>
                            {m.employeeName}
                            {(m.department || m.title) && (
                              <div style={{ fontWeight: 500, color: 'var(--rbl-text-muted)', fontSize: 13 }}>
                                {[m.title, m.department].filter(Boolean).join(', ')} ({m.mostRecentPayrollYear})
                              </div>
                            )}
                          </td>
                          <td style={td}>
                            {year} {m.filingDesc}
                            {official.filerIDs.length > 1 && (
                              <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13 }}>{m.committeeName}</div>
                            )}
                          </td>
                          <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{usd(m.amount)}</td>
                          <td style={td}>{m.date ? m.date.slice(0, 10) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )
          })}
        </div>
    </details>
  )
}
