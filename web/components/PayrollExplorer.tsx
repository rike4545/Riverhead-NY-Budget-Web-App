'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import Sparkline from './Sparkline'
import { SortHeader, SortSelect, compareValues, useSort, type Sort } from './TableSort'
import { ColumnGuide } from './PlainCallout'
import { useFetchJson } from './useFetchJson'
import {
  formatHireDate,
  PAYROLL_RECORDS_URL, mapRawRecords, payrollYears, yearSummaries, yearSummary, unionLabel, payrollSource, payrollNote, RESOLUTION_INDEXES,
  type PayrollRecordRaw, type PayrollRecord,
} from '../lib/payroll'
import type { PayrollLink } from '../lib/payroll-link'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 } as const
const sel = { maxWidth: '100%', padding: '9px 11px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 14, fontWeight: 700 } as const

type SortKey = 'year' | 'name' | 'title' | 'department' | 'union' | 'regular' | 'overtime' | 'other' | 'gross'
const TEXT_KEYS: readonly SortKey[] = ['name', 'title', 'department', 'union']
const SORT_LABELS: Record<SortKey, string> = {
  year: 'Year', name: 'Employee', title: 'Title', department: 'Department', union: 'Group',
  regular: 'Regular pay', overtime: 'Overtime', other: 'Other pay', gross: 'Gross pay',
}
const SORT_PRESETS: { label: string; sort: Sort<SortKey> }[] = [
  { label: 'Sort: Gross pay', sort: { key: 'gross', dir: 'desc' } },
  { label: 'Sort: Overtime', sort: { key: 'overtime', dir: 'desc' } },
  { label: 'Sort: Regular pay', sort: { key: 'regular', dir: 'desc' } },
  { label: 'Sort: Name (A–Z)', sort: { key: 'name', dir: 'asc' } },
]

const rowKey = (r: PayrollRecord, i: number) => `${r.name}-${r.year}-${i}`

const FILE_NUMBER = /^\s*(?:file\s*(?:no\.?|number)?\s*)?#?\s*(?:gfz\s*[-#]?\s*)?(\d{1,6})\s*$/i

export default function PayrollExplorer({ link }: { link?: PayrollLink }) {
  const latest = payrollYears[payrollYears.length - 1]
  const [year, setYear] = useState<number | 'all'>(latest)
  const [q, setQ] = useState('')
  const [union, setUnion] = useState('all')
  const [dept, setDept] = useState('all')
  const [sort, sortBy, setSort] = useSort<SortKey>({ key: 'gross', dir: 'desc' }, TEXT_KEYS)
  const [limit, setLimit] = useState(100)
  const [expanded, setExpanded] = useState<string | null>(null)

  const yq = q.trim().toLowerCase()
  const summary = year === 'all' ? undefined : yearSummary(year)

  // The full per-employee dataset is fetched at runtime, not bundled.
  const { data: rawData, error: loadError } = useFetchJson<{ records: PayrollRecordRaw[] }>(PAYROLL_RECORDS_URL)
  const payrollRecords = useMemo(() => (rawData ? mapRawRecords(rawData.records) : []), [rawData])
  const loading = !rawData && !loadError

  const unions = useMemo(() => {
    const set = new Set<string>()
    payrollRecords.forEach((r) => { if (year === 'all' || r.year === year) set.add(r.union || '') })
    return Array.from(set).sort()
  }, [payrollRecords, year])

  const departments = useMemo(() => {
    const set = new Set<string>()
    payrollRecords.forEach((r) => { if ((year === 'all' || r.year === year) && r.department) set.add(r.department) })
    return Array.from(set).sort()
  }, [payrollRecords, year])

  const filtered = useMemo(() => {
    const rows = payrollRecords.filter((r) => {
      if (year !== 'all' && r.year !== year) return false
      if (union !== 'all' && (r.union || '') !== union) return false
      if (dept !== 'all' && r.department !== dept) return false
      if (yq) {
        const hay = `${r.name} ${r.title} ${r.department}`.toLowerCase()
        // Also match the payroll file number, with or without leading zeros,
        // when the search is one: "000980", "980", "GFZ 000980", "File #980".
        // Digits pulled from any search used to match too, so "police 2024"
        // found whoever holds file 002024.
        const fn = r.fileNumber
        const digits = FILE_NUMBER.exec(yq)?.[1] ?? ''
        const fnMatch = !!fn && !!digits && (fn === digits || fn === digits.padStart(fn.length, '0') || fn.replace(/^0+/, '') === digits.replace(/^0+/, ''))
        if (!hay.includes(yq) && !fnMatch) return false
      }
      return true
    })
    rows.sort((a, b) => compareValues(a[sort.key], b[sort.key], sort.dir) || a.name.localeCompare(b.name) || b.year - a.year)
    return rows
  }, [payrollRecords, year, union, dept, yq, sort])

  const totals = useMemo(() => {
    // filtered has one row per employee PER YEAR. "Current" headcount means people
    // actually paid in the latest year on record — someone who left in 2021 shouldn't
    // count toward how many people the Town employs today. allTimeCount (distinct names
    // across every year) is kept only as context in the sub-label, not as the headline.
    const allTimeCount = new Set(filtered.map((r) => r.name)).size
    const currentCount = new Set(filtered.filter((r) => r.year === latest).map((r) => r.name)).size
    return {
      headcount: year === 'all' ? currentCount : filtered.length,
      formerCount: allTimeCount - currentCount,
      allTimeCount,
      recordCount: filtered.length,
      gross: filtered.reduce((s, r) => s + r.gross, 0),
      overtime: filtered.reduce((s, r) => s + r.overtime, 0),
    }
  }, [filtered, year, latest])

  // A link from search opens one view: its search, year, department and sort
  // now, then -- once the records have loaded -- the row it names, with the
  // search box scrolled into sight above it.
  const controls = useRef<HTMLElement>(null)
  const [arriving, setArriving] = useState<PayrollLink | null>(null)
  useEffect(() => {
    if (!link) return
    setQ(link.q ?? '')
    if (link.year === 'all' || (typeof link.year === 'number' && payrollYears.includes(link.year))) setYear(link.year)
    if (link.dept) setDept(link.dept)
    if (link.sort) setSort({ key: link.sort, dir: link.sort === 'name' ? 'asc' : 'desc' })
    setLimit(100)
    setArriving(link)
  }, [link, setSort])
  useEffect(() => {
    if (!arriving || !rawData) return
    const i = arriving.open == null ? -1 : filtered.findIndex((r) => r.year === arriving.open)
    setExpanded(i >= 0 && i < limit ? rowKey(filtered[i], i) : null)
    setArriving(null)
    requestAnimationFrame(() => controls.current?.scrollIntoView({ block: 'start' }))
  }, [arriving, rawData, filtered, limit])

  const grossTrend = payrollYears.map((y) => yearSummary(y)?.totalGross ?? null)
  const otTrend = payrollYears.map((y) => yearSummary(y)?.totalOvertime ?? null)

  return (
    <div data-dollars={year === 'all' ? undefined : year} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
      {/* Controls */}
      <section ref={controls} style={{ ...card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', scrollMarginTop: 18 }}>
        <label style={{ flex: '1 1 100%', display: 'grid', gap: 5, fontWeight: 700, fontSize: 15, color: 'var(--rbl-text-strong)' }}>
          Find an employee
          <input
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setLimit(100) }}
            placeholder="Name, title, department or file number"
            autoComplete="off"
            style={{ minWidth: 0, padding: '10px 13px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 16, fontWeight: 400 }}
          />
        </label>
        <select aria-label="Year" value={String(year)} onChange={(e) => { setYear(e.target.value === 'all' ? 'all' : Number(e.target.value)); setLimit(100) }} style={sel}>
          <option value="all">All years</option>
          {[...payrollYears].reverse().map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select aria-label="Union or group" value={union} onChange={(e) => { setUnion(e.target.value); setLimit(100) }} style={sel}>
          <option value="all">All unions / groups</option>
          {unions.map((u) => <option key={u} value={u}>{unionLabel(u)}</option>)}
        </select>
        {departments.length > 0 && (
          <select aria-label="Department" value={dept} onChange={(e) => { setDept(e.target.value); setLimit(100) }} style={sel}>
            <option value="all">All departments</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        )}
        <SortSelect sort={sort} presets={SORT_PRESETS} labels={SORT_LABELS} textKeys={TEXT_KEYS} onChange={setSort} style={sel} />
      </section>

      {/* Table */}
      <section style={card}>
        <ColumnGuide items={[
          { term: 'Regular', plain: 'Base salary or wages: the normal pay, not counting overtime.' },
          { term: 'Overtime', plain: 'Extra pay for hours worked beyond the normal schedule.' },
          { term: 'Other pay', plain: 'Everything on top of base and overtime: longevity, holiday and shift differentials, stipends, retroactive pay, and leave/termination buy-outs. That last group mixes sick and vacation buy-backs with severance and health-insurance opt-out buy-backs: only the buy-backs are accrued leave. Hover the column heading, or click a row, for the breakdown.' },
          { term: 'Gross Pay', plain: 'Base pay + overtime + other pay, all added together: the total actually paid for the year.' },
          { term: 'Group', plain: 'The union or bargaining group the employee belongs to (for example PBA for police, CSEA for many town workers). Elected, appointed, management and part-time staff are not union-covered.' },
          { term: 'Title', plain: 'The job the person held that year. Someone who changed jobs during the year has each one, in order. The Town’s payroll report has no titles before 2022, and since then it gives the job held when the report was made, which can be a later one. So a title comes from the Town Board’s records of the year where they name the person, and is marked to say so. A title with no mark is the report’s.' },
          { term: 'Titles marked “·Jan. list”', plain: 'From the salary list the Town Board adopts each January, which names everyone with a set salary or hourly rate. The list’s shorthand is spelled out, so “A.E.O.” reads Automotive Equipment Operator. For 2018 to 2021 its pay group also fills in the department where the group is one (Police, Highway, Water, Sewer, Street Lighting).' },
          { term: 'Titles marked “·Res. 2018-522”', plain: 'From the Town Board resolution with that number: one that appointed or promoted the person, set their pay or accepted their resignation. A few are from the year just before or after, such as a December vote on a job that began in January. A title marked with both the list and a resolution is part from each.' },
          { term: 'Titles and departments marked “·carried”', plain: 'No record of that year names the person, so the title is from another year. It is used only where the person’s other years agree on the job, where a later appointment shows when it changed, or where the Town was still paying someone who had left. Where the record doesn’t settle it, the title is blank. A department marked this way is from the person’s other years, and only where they all agree.' },
          { term: 'Department', plain: 'From 2022 on, the one on file when the Town made the payroll report, and so is the group. Someone promoted since then can show a later department or union beside the title they held that year.' },
          { term: 'Hired', plain: 'When the Town’s payroll report says the person was hired. The 2024 and 2025 reports on file give only the year, so for those years the full date comes from the person’s earlier report and is marked “·carried”. People hired in 2024 or 2025 show just the year. Someone who left and came back may show their first hire date.' },
        ]} />
        <div style={{ color: 'var(--rbl-text-body)', fontSize: 13, marginBottom: 8, lineHeight: 1.5 }}>
          <strong>Tip:</strong> click any employee row to expand a full breakdown of how their gross pay is built:
          base + overtime + each addition (longevity, holiday, stipends, buy-outs, retro) adds up to the total.
        </div>
        <div role="status" style={{ color: 'var(--rbl-text-body)', fontWeight: 700, marginBottom: 10, fontSize: 14 }}>
          {loading
            ? 'Loading employee records…'
            : loadError
              ? 'Could not load the employee records: check your connection and reload.'
              : `Showing ${Math.min(limit, filtered.length).toLocaleString('en-US')} of ${filtered.length.toLocaleString('en-US')} employees`}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', borderBottom: '2px solid var(--rbl-border-subtle)' }}>
                {year === 'all' && <SortHeader label="Yr" column="year" sort={sort} onSort={sortBy} />}
                <SortHeader label="Employee" column="name" sort={sort} onSort={sortBy} text />
                <SortHeader label="Title" column="title" sort={sort} onSort={sortBy} text />
                <SortHeader label="Department" column="department" sort={sort} onSort={sortBy} text />
                <SortHeader label="Group" column="union" sort={sort} onSort={sortBy} text />
                <SortHeader
                  label="Regular" column="regular" sort={sort} onSort={sortBy} align="right"
                  tip={{ heading: 'Regular (base pay)', body: 'Base salary or wages for normal scheduled hours: before overtime and before any of the additions in “Other pay.”' }}
                />
                <SortHeader
                  label="Overtime" column="overtime" sort={sort} onSort={sortBy} align="right"
                  tip={{ heading: 'Overtime', body: 'Pay for hours worked beyond the normal schedule, at the contractual premium rate (generally 1.5× the straight-time rate).' }}
                />
                <SortHeader
                  label="Other pay" column="other" sort={sort} onSort={sortBy} align="right"
                  tip={{ heading: 'Other pay: what’s in it', body: <OtherPayTip rows={filtered} /> }}
                />
                <SortHeader
                  label="Gross Pay" column="gross" sort={sort} onSort={sortBy} align="right"
                  tip={{ heading: 'Gross Pay', body: 'Base pay + overtime + other pay: the total actually paid out for the year, before taxes and deductions. This is what the Town spent on that person, not their take-home.' }}
                />
                <th style={th}><span className="rbl-sr-only">Details</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, limit).map((r, i) => {
                const key = rowKey(r, i)
                const open = expanded === key
                const cols = (year === 'all' ? 6 : 5) + 4
                return (
                  <Fragment key={key}>
                    <tr data-dollars={r.year} onClick={() => setExpanded(open ? null : key)} style={{ borderBottom: open ? 'none' : '1px solid var(--rbl-border-subtle)', cursor: 'pointer', background: open ? 'var(--rbl-surface-2)' : undefined }}>
                      {year === 'all' && <td style={{ ...td, color: 'var(--rbl-text-muted)' }}>{r.year}</td>}
                      <td style={{ ...td, fontWeight: 700, color: 'var(--rbl-title)' }}>
                        <button onClick={(e) => { e.stopPropagation(); setQ(r.name); setYear('all'); setLimit(100) }} style={nameBtn} title="Show this employee across all years">{r.name}</button>
                        {r.fileNumber && <div style={{ fontSize: 11, color: 'var(--rbl-text-muted)', fontWeight: 600 }}>File #{r.fileNumber}</div>}
                        {r.hireDate && <div style={{ fontSize: 11, color: 'var(--rbl-text-muted)', fontWeight: 600 }} title={r.inferredHireDate ? 'From this person’s earlier payroll report' : undefined}>Hired {formatHireDate(r.hireDate)}{r.inferredHireDate ? ' ·carried' : ''}</div>}
                      </td>
                      <td style={{ ...td, minWidth: 170 }}><Inferred value={r.title} inferred={r.inferredTitle} resolution={r.titleResolution} title={r} /></td>
                      <td style={td}><Inferred value={r.department} inferred={r.inferredDepartment} /></td>
                      <td style={{ ...td, color: 'var(--rbl-text-body)' }}>{r.union || '—'}</td>
                      <td style={{ ...td, textAlign: 'right', color: 'var(--rbl-text-muted)' }}>{usd(r.regular)}</td>
                      <td style={{ ...td, textAlign: 'right', color: r.overtime > 0 ? 'var(--rbl-warn)' : 'var(--rbl-text-muted)', fontWeight: r.overtime > 0 ? 700 : 400 }}>{usd(r.overtime)}</td>
                      <td style={{ ...td, textAlign: 'right', color: r.other > 0 ? 'var(--rbl-link)' : 'var(--rbl-text-muted)', fontWeight: r.other > 0 ? 700 : 400 }}>{usd(r.other)}</td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 800 }}>{usd(r.gross)}</td>
                      <td style={{ ...td, textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setExpanded(open ? null : key) }}
                          aria-expanded={open}
                          aria-label={`${open ? 'Hide' : 'Show'} pay details for ${r.name}`}
                          style={{ minWidth: 32, minHeight: 32, border: 0, background: 'transparent', color: 'var(--rbl-accent)', fontWeight: 800, cursor: 'pointer' }}
                        >
                          <span aria-hidden="true">{open ? '▾' : '▸'}</span>
                        </button>
                      </td>
                    </tr>
                    {open && (
                      <tr style={{ borderBottom: '1px solid var(--rbl-border-subtle)', background: 'var(--rbl-surface-2)' }}>
                        <td colSpan={cols} style={{ padding: '4px 14px 16px' }}>
                          <PayBreakdown record={r} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
        {limit < filtered.length && (
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button onClick={() => setLimit((l) => l + 200)} style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid var(--rbl-accent-border)', background: 'var(--rbl-fill-accent)', color: 'white', fontWeight: 800, cursor: 'pointer' }}>
              Show more
            </button>
          </div>
        )}
      </section>

      {/* Summary cards */}
      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12 }}>
        <Stat
          label={year === 'all' ? `Current Employees (${latest})` : `Employees ${year}`}
          value={totals.headcount.toLocaleString('en-US')}
          sub={year === 'all' ? `of ${totals.allTimeCount.toLocaleString('en-US')} people paid since ${payrollYears[0]}` : 'actually paid that year'}
        />
        {year === 'all' && (
          <Stat
            label={`Former Employees (before ${latest})`}
            value={totals.formerCount.toLocaleString('en-US')}
            sub={`left, retired, or otherwise stopped appearing before ${latest} · ${totals.recordCount.toLocaleString('en-US')} employee-year records total`}
          />
        )}
        <Stat label="Total Gross Pay" value={usd(totals.gross)} accent />
        <Stat label="Total Overtime" value={usd(totals.overtime)} />
        {summary && <Stat label="Average Salary" value={usd(summary.avgGross)} />}
        {summary && <Stat label="Median Salary" value={usd(summary.medianGross)} />}
        {summary?.avgTenureYears != null && <Stat label="Average Tenure" value={`${summary.avgTenureYears} yrs`} />}
        {summary?.turnover && (
          <Stat
            label={`Turnover vs. ${year !== 'all' ? year - 1 : ''}`}
            value={summary.turnover.ratePct != null ? `${summary.turnover.ratePct}%` : '—'}
            sub={`${summary.turnover.separations} left · ${summary.turnover.newHires} hired`}
            amber
          />
        )}
      </section>

      {/* Multi-year trend */}
      <section style={{ ...card, display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <TrendBlock label={`Total gross pay ${payrollYears[0]}–${payrollYears[payrollYears.length - 1]}`} values={grossTrend} years={payrollYears} stroke="var(--rbl-series-blue)" />
        <TrendBlock label="Total overtime" values={otTrend} years={payrollYears} stroke="var(--rbl-series-gold)" />
      </section>

      {/* Leaders for a specific year */}
      {summary && (
        <section data-dollars={summary.year} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', gap: 14 }}>
          <LeaderCard title={`Top Earners (${summary.year})`} rows={summary.topEarners.map((e) => ({ name: e.name, sub: e.title || e.department, value: e.gross }))} onPick={(n) => { setQ(n); setYear('all') }} />
          <LeaderCard title={`Overtime Leaders (${summary.year})`} rows={summary.overtimeLeaders.map((e) => ({ name: e.name, sub: e.title || e.department, value: e.overtime }))} onPick={(n) => { setQ(n); setYear('all') }} amber />
        </section>
      )}

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5 }}>
        Source: {payrollSource.title}. {payrollNote} Overtime is summed from the detailed overtime pay codes, and each
        gross is broken into base pay, overtime, and the additions on top (longevity, holiday &amp; shift differentials,
        stipends, buy-outs, retroactive pay, and smaller adjustments): click any row to see the parts add up to the
        total. The report gives departments and pay classes from 2022 onward. A title from anywhere but the report is marked with where it came
        from, and <a href={`${base}/job-history/`} style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>titles and promotions</a> has every job
        since 2009 with the vote behind it. For 2018 to 2021, the Town Clerk’s index of each year’s resolutions says whom each one named:{' '}
        {RESOLUTION_INDEXES.map(({ year, url }, i) => (
          <Fragment key={year}>{i > 0 && (i === RESOLUTION_INDEXES.length - 1 ? ' and ' : ', ')}<a href={url} target="_blank" rel="noreferrer" style={{ color: 'var(--rbl-link)', fontWeight: 700 }}>{year}</a></Fragment>
        ))}. Verify against the official records before relying on them.
      </p>
    </div>
  )
}

const COMP_COLOR: Record<string, string> = {
  regular: 'var(--rbl-series-blue)', overtime: 'var(--rbl-series-gold)', longevity: '#0e7490', holiday: 'var(--rbl-series-violet)',
  stipend: '#0891b2', buyout: 'var(--rbl-danger)', retro: '#65a30d', misc: 'var(--rbl-series-slate)',
}

function PayBreakdown({ record }: { record: PayrollRecord }) {
  const parts = record.components.filter((c) => c.amount !== 0)
  const total = record.gross || 1
  const positive = parts.filter((c) => c.amount > 0)
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 720 }}>
      <div style={{ color: 'var(--rbl-text-strong)', fontSize: 13.5, fontWeight: 700 }}>
        Why {record.name}&apos;s {record.year} gross pay is {usd(record.gross)}:
      </div>
      {/* stacked bar */}
      <div style={{ display: 'flex', height: 22, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--rbl-border-subtle)' }}>
        {positive.map((c) => (
          <div key={c.key} title={`${c.label}: ${usd(c.amount)}`} style={{ width: `${(c.amount / total) * 100}%`, background: COMP_COLOR[c.key] || 'var(--rbl-text-muted)' }} />
        ))}
      </div>
      {/* component list */}
      <div style={{ display: 'grid', gap: 5 }}>
        {parts.map((c) => (
          <div key={c.key} style={{ display: 'grid', gridTemplateColumns: '14px 1fr auto auto', gap: 10, alignItems: 'center', fontSize: 13.5 }}>
            <span style={{ width: 11, height: 11, borderRadius: 3, background: COMP_COLOR[c.key] || 'var(--rbl-text-muted)' }} />
            <span style={{ color: 'var(--rbl-text-strong)', fontWeight: c.key === 'regular' ? 700 : 500 }}>{c.label}</span>
            <span style={{ color: 'var(--rbl-text-muted)', fontSize: 12, minWidth: 44, textAlign: 'right' }}>{((c.amount / total) * 100).toFixed(0)}%</span>
            <strong style={{ color: c.amount < 0 ? 'var(--rbl-danger)' : 'var(--rbl-title)', minWidth: 92, textAlign: 'right' }}>{usd(c.amount)}</strong>
          </div>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '14px 1fr auto auto', gap: 10, alignItems: 'center', fontSize: 14, borderTop: '2px solid var(--rbl-border-subtle)', paddingTop: 6, marginTop: 2 }}>
          <span />
          <span style={{ color: 'var(--rbl-title)', fontWeight: 900 }}>Gross pay</span>
          <span />
          <strong style={{ color: 'var(--rbl-title)', minWidth: 92, textAlign: 'right' }}>{usd(record.gross)}</strong>
        </div>
      </div>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12, lineHeight: 1.5 }}>
        &quot;Other pay &amp; adjustments&quot; groups the report&apos;s remaining codes (call-back, standby, comp time, night differential and others).
        It isn&apos;t always small: in a year someone retires it can be much of their pay.
        Figures are the actual amounts paid under each code in the Town&apos;s Gross Earnings export; the parts add up to gross pay.
      </div>
      {(record.reportedTitle || record.hasHistory) && (
        <div style={{ color: 'var(--rbl-text-body)', fontSize: 13.5, lineHeight: 1.5 }}>
          {record.reportedTitle && <>The payroll report has another title, &ldquo;{record.reportedTitle.replace(/\s+/g, ' ')}&rdquo;, the one on file when it was made. </>}
          {record.hasHistory && (
            <a href={`${base}/job-history/?q=${encodeURIComponent(record.name)}`} style={{ display: 'inline-block', padding: '3px 0', color: 'var(--rbl-link)', fontWeight: 700 }}>
              Every job {record.name.split(', ').reverse().join(' ')} has held since 2009
            </a>
          )}
        </div>
      )}
    </div>
  )
}

function TrendBlock({ label, values, years, stroke }: { label: string; values: (number | null)[]; years: number[]; stroke: string }) {
  const first = values.find((v) => v != null) ?? 0
  const last = [...values].reverse().find((v) => v != null) ?? 0
  const pct = first ? ((last - first) / first) * 100 : 0
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
      <div style={{ flex: '1 1 150px' }}>
        <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
        <strong style={{ fontSize: 18, color: 'var(--rbl-title)' }}>{usd(last)}</strong>
        <span style={{ marginLeft: 8, fontWeight: 800, fontSize: 13, color: pct >= 0 ? 'var(--inc)' : 'var(--dec)' }}>
          {pct >= 0 ? '▲' : '▼'} {Math.abs(pct).toFixed(0)}% since {years[0]}
        </span>
      </div>
      <Sparkline values={values} width={150} height={42} stroke={stroke} fill="rgba(31,95,143,0.10)" />
    </div>
  )
}

function LeaderCard({ title, rows, onPick, amber }: { title: string; rows: { name: string; sub: string; value: number }[]; onPick: (n: string) => void; amber?: boolean }) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <div style={card}>
      <h3 style={{ marginTop: 0, marginBottom: 12 }}>{title}</h3>
      <div style={{ display: 'grid', gap: 7 }}>
        {rows.slice(0, 12).map((r, i) => (
          <button key={r.name + i} onClick={() => onPick(r.name)} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', padding: '3px 0' }}>
            <span style={{ display: 'block', minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 700, color: 'var(--rbl-title)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
              <span style={{ display: 'block', height: 6, background: 'var(--rbl-surface-3)', borderRadius: 6, marginTop: 3 }}>
                <span style={{ display: 'block', width: `${(r.value / max) * 100}%`, height: '100%', borderRadius: 6, background: amber ? 'var(--rbl-fill-gold)' : 'var(--rbl-fill-accent)' }} />
              </span>
            </span>
            <strong style={{ color: amber ? 'var(--rbl-warn)' : 'var(--rbl-title)' }}>{usd(r.value)}</strong>
          </button>
        ))}
      </div>
    </div>
  )
}

// Live composition of "Other pay" across whatever rows are currently filtered,
// so the tooltip describes the year/union the reader is actually looking at.
function OtherPayTip({ rows }: { rows: PayrollRecord[] }) {
  const totals: Record<string, { label: string; amount: number }> = {}
  let total = 0
  for (const r of rows) {
    for (const c of r.components) {
      if (c.key === 'regular' || c.key === 'overtime') continue
      totals[c.key] = { label: c.label, amount: (totals[c.key]?.amount ?? 0) + c.amount }
      total += c.amount
    }
  }
  const parts = Object.keys(totals)
    .map((k) => totals[k])
    .filter((p) => p.amount > 0)
    .sort((a, b) => b.amount - a.amount)

  return (
    <>
      Everything paid on top of base salary and overtime. For the rows shown, it breaks down as:
      {parts.length > 0 && (
        <span style={{ display: 'block', margin: '7px 0 0' }}>
          {parts.map((p) => (
            <span key={p.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '1.5px 0' }}>
              <span style={{ color: '#b9cbdc' }}>{p.label}</span>
              <span style={{ color: '#ffffff', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {total > 0 ? `${Math.round((p.amount / total) * 100)}%` : '—'}
              </span>
            </span>
          ))}
        </span>
      )}
      <span style={{ display: 'block', marginTop: 8, paddingTop: 7, borderTop: '1px solid rgba(255,255,255,.16)', color: '#cbd9e6' }}>
        <strong style={{ color: '#ffffff' }}>“Leave &amp; termination buy-outs” is mixed.</strong> It holds sick and
        vacation buy-backs, the accrued leave the Town owes, together with severance and health-insurance opt-out
        buy-backs, which are not leave at all. In 2023 sick and vacation buy-backs were about 44% of that line.
      </span>
      <span style={{ display: 'block', marginTop: 6, color: '#9fb6ca' }}>
        Click any row for that person&apos;s exact line-by-line breakdown.
      </span>
    </>
  )
}

// A title is the job held that year, from the Board's records (the January
// salary list, or the resolution named) where they name the person; the export
// has none before 2022 and can give a later job after that. A department before
// 2022 is the list's pay group, or the person's in every other year. Anything
// that isn't the export's own is shown in italic with a dotted underline and a
// word saying where it came from.
function Inferred({ value, inferred, resolution, title }: { value: string; inferred: PayrollRecord['inferredTitle']; resolution?: string; title?: PayrollRecord }) {
  if (!value) return <>—</>
  if (!inferred) return <>{value}</>
  const report = !title ? '' : title.reportedTitle ? ` The payroll report has another title, ${title.reportedTitle.replace(/\s+/g, ' ')}, the one on file when it was made.` : title.year < 2022 ? ' The payroll report has no titles before 2022.' : ''
  const list = 'the salary list the Town Board adopted that January'
  const votes = `Town Board Resolution${resolution?.includes(', ') ? 's' : ''} ${resolution}`
  const [mark, why] = inferred === 'schedule'
    ? ['Jan. list', title ? `From ${list}, with its shorthand spelled out.${report}` : `Not in this year’s payroll report. It is the pay group on ${list}.`]
    : inferred === 'resolution'
      ? ['Res. ', `From ${votes}, with shorthand spelled out.${report}`]
      : inferred === 'both'
        ? ['Jan. list, Res. ', `From ${list} and ${votes}, with shorthand spelled out.${report}`]
        : ['carried', 'Not on record for this year. From another year’s record of the same person.']
  return (
    <span title={why} style={{ fontStyle: 'italic', color: 'var(--rbl-text-muted)', borderBottom: '1px dotted var(--rbl-border-strong)', cursor: 'help' }}>
      {value}
      <span style={{ color: 'var(--rbl-text-faint)', fontWeight: 700 }}>
        {' '}·{mark}{resolution?.split(', ').map((number, i) => <Fragment key={number}>{i > 0 && ', '}<span style={{ whiteSpace: 'nowrap' }}>{number}</span></Fragment>)}
      </span>
    </span>
  )
}

const th = { padding: '8px 9px' } as const
const td = { padding: '7px 9px' } as const
const nameBtn = { background: 'none', border: 'none', color: 'var(--rbl-title)', fontWeight: 700, cursor: 'pointer', padding: 0, minHeight: 24, font: 'inherit', textAlign: 'left' as const }

function Stat({ label, value, sub, accent, amber }: { label: string; value: string; sub?: string; accent?: boolean; amber?: boolean }) {
  return (
    <div style={{ background: amber ? 'var(--rbl-warn-bg)' : accent ? 'var(--rbl-info-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ fontSize: 19, color: amber ? 'var(--rbl-warn)' : 'var(--rbl-title)' }}>{value}</strong>
      {sub && <div style={{ color: 'var(--rbl-text-muted)', fontSize: 11.5, marginTop: 2 }}>{sub}</div>}
    </div>
  )
}
