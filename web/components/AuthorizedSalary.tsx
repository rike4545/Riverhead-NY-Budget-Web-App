'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { SortHeader, SortSelect, compareValues, useSort, type Sort } from './TableSort'
import { useFetchJson, LoadingCard } from './useFetchJson'
import { authorizedSalaryUrl, actualYearFor, matchedCountFor, type AuthorizedSalary as AuthorizedSalaryData, type SalaryRecord } from '../lib/salary'
import type { PayrollLink } from '../lib/payroll-link'

const usd = (n: number | null | undefined) =>
  n == null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 } as const
const sel = { padding: '9px 11px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 14, fontWeight: 700 } as const

type SortKey = 'name' | 'group' | 'annual' | 'actualGross' | 'gap'
const TEXT_KEYS: readonly SortKey[] = ['name', 'group']
const SORT_LABELS: Record<SortKey, string> = { name: 'Employee', group: 'Group', annual: 'Authorized salary', actualGross: 'Actual pay', gap: 'Actual over authorized' }
const SORT_PRESETS: { label: string; sort: Sort<SortKey> }[] = [
  { label: 'Sort: Authorized salary', sort: { key: 'annual', dir: 'desc' } },
  { label: 'Sort: Actual pay', sort: { key: 'actualGross', dir: 'desc' } },
  { label: 'Sort: Actual over authorized', sort: { key: 'gap', dir: 'desc' } },
  { label: 'Sort: Name (A–Z)', sort: { key: 'name', dir: 'asc' } },
]

export default function AuthorizedSalary({ link }: { link?: PayrollLink }) {
  const [year, setYear] = useState<2025 | 2026>(2025)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [sort, sortBy, setSort] = useSort<SortKey>({ key: 'annual', dir: 'desc' }, TEXT_KEYS)
  const [limit, setLimit] = useState(100)
  const yq = q.trim().toLowerCase()

  // Fetched at runtime (not bundled); cached across year switches.
  const { data: fetched, error: loadError } = useFetchJson<AuthorizedSalaryData>(authorizedSalaryUrl(year))
  const data: AuthorizedSalaryData = fetched ?? {
    source: { title: '', url: '' }, year, note: '', count: 0, totalAuthorized: 0, byGroup: [], records: [],
  }
  const groups = data.byGroup
  const actualYear = actualYearFor(data)
  const matchedCount = matchedCountFor(data)

  const rows = useMemo(() => {
    const list = data.records.filter((r) => {
      if (group !== 'all' && r.group !== group) return false
      if (yq && !(`${r.name} ${r.title}`.toLowerCase().includes(yq))) return false
      return true
    })
    // No actual pay on record (someone new) sorts last, whichever way.
    const value = (r: SalaryRecord) => (sort.key === 'gap' ? (r.actualGross != null ? r.actualGross - r.annual : null) : r[sort.key])
    list.sort((a, b) => compareValues(value(a), value(b), sort.dir) || a.name.localeCompare(b.name))
    return list
  }, [data, group, yq, sort])

  // A link from search fills in its year and name, then scrolls the search box
  // into sight once that year's salaries have loaded and the page stops moving.
  const controls = useRef<HTMLElement>(null)
  const [arriving, setArriving] = useState(false)
  useEffect(() => {
    if (!link) return
    if (link.year === 2025 || link.year === 2026) setYear(link.year)
    setQ(link.q ?? '')
    setGroup('all')
    setLimit(100)
    setArriving(true)
  }, [link])
  useEffect(() => {
    if (!arriving || !fetched) return
    setArriving(false)
    requestAnimationFrame(() => controls.current?.scrollIntoView({ block: 'start' }))
  }, [arriving, fetched])

  const totalAuth = useMemo(() => rows.filter((r) => !r.isStipend).reduce((s, r) => s + r.annual, 0), [rows])

  return (
    <div data-dollars={year} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
      <section style={{ ...card, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 800, color: 'var(--rbl-text-strong)' }}>Salary year:</span>
        {([2025, 2026] as const).map((y) => (
          <button key={y} aria-pressed={year === y} onClick={() => { setYear(y); setGroup('all'); setLimit(100) }} style={{
            padding: '8px 16px', borderRadius: 9, border: '1px solid', cursor: 'pointer', fontWeight: 800, fontSize: 14,
            borderColor: year === y ? 'var(--rbl-accent-border)' : 'var(--rbl-border-strong)', background: year === y ? 'var(--rbl-fill-accent)' : 'var(--rbl-surface)', color: year === y ? 'white' : 'var(--rbl-text-strong)',
          }}>{y}</button>
        ))}
        <span style={{ color: 'var(--rbl-text-muted)', fontSize: 13 }}>Board-authorized base salaries for {year}.</span>
      </section>

      {!fetched && !loadError && <LoadingCard label={`Loading the ${year} salary schedule…`} />}
      {loadError && <LoadingCard label="Could not load the salary data: check your connection and reload." />}

      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12 }}>
        <Stat label={`Positions (${year})`} value={data.count.toLocaleString('en-US')} />
        <Stat label="Total authorized base" value={usd(data.totalAuthorized)} accent />
        <Stat label="Matched to actual pay" value={`${matchedCount} of ${data.count}`} />
        <Stat label="Actual pay year" value={actualYear ? String(actualYear) : '—'} />
      </section>

      {/* group bars */}
      <section style={card}>
        <h3 style={{ marginTop: 0, marginBottom: 10 }}>Authorized salary by group</h3>
        {(() => {
          const max = Math.max(...groups.map((g) => g.authorized), 1)
          return (
            <div style={{ display: 'grid', gap: 8 }}>
              {groups.map((g) => (
                <button key={g.group} type="button" aria-pressed={group === g.group} onClick={() => setGroup(group === g.group ? 'all' : g.group)}
                  style={{ background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', padding: 0 }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                    <span style={{ fontWeight: group === g.group ? 900 : 700, color: 'var(--rbl-title)' }}>{g.group} <span style={{ color: 'var(--rbl-text-muted)', fontWeight: 600 }}>({g.headcount})</span></span>
                    <strong>{usd(g.authorized)}</strong>
                  </span>
                  <span style={{ display: 'block', height: 8, background: 'var(--rbl-surface-3)', borderRadius: 8, marginTop: 3 }}>
                    <span style={{ display: 'block', width: `${(g.authorized / max) * 100}%`, height: '100%', borderRadius: 8, background: group === g.group ? 'var(--rbl-fill-gold)' : 'var(--rbl-fill-accent)' }} />
                  </span>
                </button>
              ))}
            </div>
          )
        })()}
      </section>

      {/* controls */}
      <section ref={controls} style={{ ...card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', scrollMarginTop: 18 }}>
        <select aria-label="Salary group" value={group} onChange={(e) => { setGroup(e.target.value); setLimit(100) }} style={sel}>
          <option value="all">All groups</option>
          {groups.map((g) => <option key={g.group} value={g.group}>{g.group}</option>)}
        </select>
        <SortSelect sort={sort} presets={SORT_PRESETS} labels={SORT_LABELS} textKeys={TEXT_KEYS} onChange={setSort} style={sel} />
        <input aria-label="Search name or title" value={q} onChange={(e) => { setQ(e.target.value); setLimit(100) }} placeholder="Search name or title…"
          style={{ flex: 1, minWidth: 220, padding: '10px 13px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 15 }} />
      </section>

      {/* table */}
      <section style={card}>
        <div role="status" style={{ color: 'var(--rbl-text-body)', fontWeight: 700, marginBottom: 10, fontSize: 14 }}>
          Showing {Math.min(limit, rows.length).toLocaleString('en-US')} of {rows.length.toLocaleString('en-US')} positions · authorized base in view: {usd(totalAuth)}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                <SortHeader label="Employee / Position" column="name" sort={sort} onSort={sortBy} text />
                <SortHeader label="Group" column="group" sort={sort} onSort={sortBy} text />
                <SortHeader label={`Authorized ${year}`} column="annual" sort={sort} onSort={sortBy} align="right" />
                <SortHeader label={`Actual ${actualYear ?? ''}`} column="actualGross" sort={sort} onSort={sortBy} align="right" />
                <SortHeader label="Actual − Authorized" column="gap" sort={sort} onSort={sortBy} align="right" />
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((r, i) => {
                const gap = r.actualGross != null ? r.actualGross - r.annual : null
                return (
                  <tr key={`${r.name}-${r.title}-${i}`} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                    <td style={td}>
                      <strong style={{ color: 'var(--rbl-title)' }}>{r.name}</strong>
                      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5 }}>{r.title}{r.isStipend ? ' (stipend)' : ''}{r.grade ? ` · ${r.grade}` : ''}</div>
                    </td>
                    <td style={{ ...td, color: 'var(--rbl-text-body)' }}>{r.group}</td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{usd(r.annual)}</td>
                    <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-body)' }}>
                      {r.actualGross != null ? usd(r.actualGross) : <span style={{ color: 'var(--rbl-text-faint)' }}>no match</span>}
                      {r.actualOvertime ? <div style={{ fontSize: 11.5, color: 'var(--rbl-warn)' }}>incl. {usd(r.actualOvertime)} OT</div> : null}
                    </td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: gap == null ? 'var(--rbl-text-faint)' : gap >= 0 ? 'var(--inc)' : 'var(--dec)' }}>
                      {gap == null ? '—' : `${gap >= 0 ? '+' : '−'}${usd(Math.abs(gap))}`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {limit < rows.length && (
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button onClick={() => setLimit((l) => l + 200)} style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid var(--rbl-accent-border)', background: 'var(--rbl-fill-accent)', color: 'white', fontWeight: 800, cursor: 'pointer' }}>Show more</button>
          </div>
        )}
      </section>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5 }}>
        Source: {data.source.title}. {data.note}{' '}
        {actualYear === year
          ? `The "Actual ${actualYear}" column is the same-year actual gross pay for direct comparison.`
          : `"Actual ${actualYear}" is the most recent year of actual gross pay available, so it is one year behind the authorized figure.`}
        {' '}Actual pay includes overtime, longevity, and buy-outs on top of base salary, which is why it often exceeds
        the authorized base. Positions with &quot;no match&quot; could not be linked to an actual-pay record (new hires or
        name differences).
      </p>
    </div>
  )
}

const th = { padding: '8px 9px' } as const
const td = { padding: '7px 9px' } as const

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div style={{ background: accent ? 'var(--rbl-info-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ fontSize: 19, color: 'var(--rbl-title)' }}>{value}</strong>
    </div>
  )
}
