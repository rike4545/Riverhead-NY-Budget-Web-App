'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import LoadError from './LoadError'
import Sparkline from './Sparkline'
import { SortHeader, SortSelect, compareValues, useSort, type Sort } from './TableSort'
import { More, Service, useHistory } from './TownService'
import { ColumnGuide } from './PlainCallout'
import { LoadingCard, useFetchJson } from './useFetchJson'
import {
  formatHireDate,
  PAYROLL_RECORDS_URL, mapRawRecords, payrollYears, yearSummary, groupName, payrollSource, payrollNote, RESOLUTION_INDEXES,
  type PayrollRecordRaw, type PayrollRecord,
} from '../lib/payroll'
import type { PayrollLink } from '../lib/payroll-link'

// Employee pay (/payroll/), in two steps. The list has one row for each person and shows only what the Town paid them each year.
// "See details" opens their full Town service (TownService.tsx) and what each year's pay was made of. The first step is a
// courtesy to the people on the list: New York law makes their names, titles and pay public (lib/payroll-privacy.ts).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 } as const
const sel = { maxWidth: '100%', padding: '9px 11px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 14, fontWeight: 700 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 700 } as const

const LATEST = payrollYears[payrollYears.length - 1]
const NEWEST_FIRST = [...payrollYears].reverse()
const FIRST = 50

/** One employee, with every year the Town paid them, newest first. */
type Paid = { person: string; years: PayrollRecord[] }
function byPerson(records: PayrollRecord[]): Paid[] {
  const people = new Map<string, PayrollRecord[]>()
  for (const r of records) people.set(r.person, [...(people.get(r.person) ?? []), r])
  return Array.from(people, ([person, years]) => ({ person, years: years.sort((a, b) => b.year - a.year) }))
}
const inYear = (p: Paid, year: number) => p.years.find((r) => r.year === year)

// "paid" is the year shown, or the latest when every year is; a year's own key sorts by that column.
type SortKey = 'name' | 'paid' | 'overtime' | `y${number}`
const TEXT_KEYS: readonly SortKey[] = ['name']
const SORT_LABELS = Object.fromEntries([['name', 'Name'], ['paid', 'Total pay'], ['overtime', 'Overtime'], ...payrollYears.map((y) => [`y${y}`, `${y} pay`])]) as Record<SortKey, string>
const SORT_PRESETS: { label: string; sort: Sort<SortKey> }[] = [
  { label: 'Sort: Total pay', sort: { key: 'paid', dir: 'desc' } },
  { label: 'Sort: Name (A–Z)', sort: { key: 'name', dir: 'asc' } },
  { label: 'Sort: Overtime', sort: { key: 'overtime', dir: 'desc' } },
]

export default function PayrollExplorer({ link: arrive }: { link?: PayrollLink }) {
  const [year, setYear] = useState<number | 'all'>('all')
  const [q, setQ] = useState('')
  const [union, setUnion] = useState('all')
  const [dept, setDept] = useState('all')
  const [sort, sortBy, setSort] = useSort<SortKey>({ key: 'paid', dir: 'desc' }, TEXT_KEYS)
  const [limit, setLimit] = useState(FIRST)
  const [expanded, setExpanded] = useState<string | null>(null)

  const yq = q.trim().toLowerCase()
  /** The year the figures under the list are for, and the one "Total pay" and "Overtime" sort by. */
  const at = year === 'all' ? LATEST : year
  const columns = year === 'all' ? NEWEST_FIRST : [year]
  const summary = yearSummary(at)

  // The full per-employee dataset is fetched at runtime, not bundled.
  const { data: rawData, error: loadError } = useFetchJson<{ records: PayrollRecordRaw[] }>(PAYROLL_RECORDS_URL)
  const records = useMemo(() => (rawData ? mapRawRecords(rawData.records) : []), [rawData])
  const people = useMemo(() => byPerson(records), [records])
  const loading = !rawData && !loadError

  const choices = useMemo(() => {
    const shown = records.filter((r) => year === 'all' || r.year === year)
    return { unions: Array.from(new Set(shown.map((r) => r.union || ''))).sort(), departments: Array.from(new Set(shown.map((r) => r.department).filter(Boolean))).sort() }
  }, [records, year])

  // A search or a filter picks people by any year they match, or by the year chosen, and then shows every total in view.
  const found = useMemo(() => {
    const is = (r: PayrollRecord) =>
      (year === 'all' || r.year === year) && (union === 'all' || (r.union || '') === union) && (dept === 'all' || r.department === dept)
      && (!yq || `${r.name} ${r.person} ${r.title} ${r.department}`.toLowerCase().includes(yq))
    const list = people.map((p) => ({ ...p, hits: p.years.filter(is) })).filter((p) => p.hits.length > 0)
    const by = sort.key.startsWith('y') ? Number(sort.key.slice(1)) : at
    const value = (p: Paid) => { const r = inYear(p, by); return sort.key === 'name' ? p.person : !r ? null : sort.key === 'overtime' ? r.overtime : r.gross }
    return list.sort((a, b) => compareValues(value(a), value(b), sort.dir) || a.person.localeCompare(b.person))
  }, [people, year, union, dept, yq, sort, at])

  const totals = useMemo(() => {
    const now = found.flatMap((p) => p.hits.filter((r) => r.year === at))
    return { paid: now.length, gross: now.reduce((s, r) => s + r.gross, 0), overtime: now.reduce((s, r) => s + r.overtime, 0) }
  }, [found, at])
  const everyone = union === 'all' && dept === 'all' && !yq

  const toYear = (y: number | 'all') => {
    setYear(y)
    setLimit(FIRST)
    if (sort.key.startsWith('y')) setSort({ key: 'paid', dir: sort.dir })
  }

  // A link from search opens one view: its search, year, department and sort now, then -- once the records have loaded --
  // the search box scrolled into sight above it. A link that asks for someone's details opens them.
  const controls = useRef<HTMLElement>(null)
  const [arriving, setArriving] = useState<PayrollLink | null>(null)
  useEffect(() => {
    if (!arrive) return
    setQ(arrive.q ?? '')
    if (typeof arrive.year === 'number' && payrollYears.includes(arrive.year)) setYear(arrive.year)
    if (arrive.dept) setDept(arrive.dept)
    setSort(arrive.sort === 'name' ? { key: 'name', dir: 'asc' } : { key: arrive.sort === 'overtime' ? 'overtime' : 'paid', dir: 'desc' })
    setLimit(FIRST)
    setArriving(arrive)
  }, [arrive, setSort])
  useEffect(() => {
    if (!arriving || !rawData) return
    setExpanded(arriving.open != null && found.length ? found[0].person : null)
    setArriving(null)
    requestAnimationFrame(() => controls.current?.scrollIntoView({ block: 'start' }))
  }, [arriving, rawData, found])

  const grossTrend = payrollYears.map((y) => yearSummary(y)?.totalGross ?? null)
  const otTrend = payrollYears.map((y) => yearSummary(y)?.totalOvertime ?? null)
  const overtime = sort.key === 'overtime'

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
      {/* Controls */}
      <section ref={controls} style={{ ...card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', scrollMarginTop: 18 }}>
        <label style={{ flex: '1 1 100%', display: 'grid', gap: 5, fontWeight: 700, fontSize: 15, color: 'var(--rbl-text-strong)' }}>
          Find an employee
          <input
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setLimit(FIRST) }}
            placeholder="Name, title or department"
            autoComplete="off"
            style={{ minWidth: 0, padding: '10px 13px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 16, fontWeight: 400 }}
          />
        </label>
        <select aria-label="Year" value={String(year)} onChange={(e) => toYear(e.target.value === 'all' ? 'all' : Number(e.target.value))} style={sel}>
          <option value="all">All years</option>
          {NEWEST_FIRST.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select aria-label="Union or group" value={union} onChange={(e) => { setUnion(e.target.value); setLimit(FIRST) }} style={sel}>
          <option value="all">All unions / groups</option>
          {choices.unions.map((u) => <option key={u} value={u}>{groupName(u)}</option>)}
        </select>
        {choices.departments.length > 0 && (
          <select aria-label="Department" value={dept} onChange={(e) => { setDept(e.target.value); setLimit(FIRST) }} style={sel}>
            <option value="all">All departments</option>
            {choices.departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        )}
        <SortSelect sort={sort} presets={SORT_PRESETS} labels={SORT_LABELS} textKeys={TEXT_KEYS} onChange={setSort} style={sel} />
      </section>

      {/* The list */}
      <section style={card} className="pt-wrap">
        <p style={{ margin: '0 0 6px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.55, maxWidth: '75ch' }}>
          This is what the Town paid each person, by year: base pay, overtime and everything else, before taxes. Choose <strong>See details</strong> for
          their jobs, their dates and what the pay was made of. <a href="#privacy" style={link}>What’s public, and what we leave out</a>.
        </p>
        <div role="status" style={{ color: 'var(--rbl-text-body)', fontWeight: 700, margin: '0 0 8px', fontSize: 14 }}>
          {loading
            ? 'Loading employee records…'
            : loadError
              ? 'Could not load the employee records: check your connection and reload.'
              : found.length === 0 ? 'No one matches.'
              : `${limit < found.length ? `Showing ${limit} of ${found.length.toLocaleString('en-US')}` : found.length.toLocaleString('en-US')} ${found.length === 1 ? 'person' : 'people'}.`}
        </div>
        {found.length > 0 && (
          <div data-scroll-region style={{ overflowX: 'auto' }}>
            <table className="pt">
              <caption className="rbl-sr-only">What the Town paid each person, by year</caption>
              <thead>
                <tr>
                  <SortHeader label="Employee" column="name" sort={sort} onSort={sortBy} text />
                  {overtime && (
                    <SortHeader label={`Overtime ${at}`} column="overtime" sort={sort} onSort={sortBy} align="right"
                      tip={{ heading: 'Overtime', body: 'Pay for hours worked beyond the normal schedule, at the contract’s higher rate (generally 1.5 times the regular one). It is part of the total beside it.' }} />
                  )}
                  {columns.map((y) => (
                    <SortHeader key={y} label={overtime || columns.length === 1 ? `Total ${y}` : y} column={y === at ? 'paid' : `y${y}`} sort={sort} onSort={sortBy} align="right"
                      tip={y === at ? { heading: 'Total pay', body: 'Base pay, overtime and everything else the Town paid the person in the year, before taxes. It is what the Town spent on their pay, not what they took home.' } : undefined} />
                  ))}
                  <th><span className="rbl-sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody>
                {found.slice(0, limit).map((p, i) => {
                  const open = expanded === p.person
                  return (
                    <Fragment key={p.person}>
                      <tr className={open ? 'pt-is-open' : undefined}>
                        <th scope="row">{p.person}</th>
                        {overtime && <td data-label={`Overtime ${at}`} data-dollars={at}>{usd(inYear(p, at)?.overtime ?? 0)}</td>}
                        {columns.map((y) => {
                          const r = inYear(p, y)
                          return <td key={y} data-label={overtime ? `Total ${y}` : y} data-dollars={y}>{r ? usd(r.gross) : <span className="pt-none">—<span className="rbl-sr-only"> not paid</span></span>}</td>
                        })}
                        <td className="pt-act">
                          <button type="button" aria-expanded={open} aria-controls={open ? `pay-${i}` : undefined} aria-label={`${open ? 'Hide details' : 'See details'}: ${p.person}`} onClick={() => setExpanded(open ? null : p.person)}><More /></button>
                        </td>
                      </tr>
                      {open && <tr className="pt-details"><td colSpan={columns.length + (overtime ? 3 : 2)} id={`pay-${i}`}><Details p={p} at={arrive?.open && arrive.open !== 'all' ? arrive.open : p.years[0].year} /></td></tr>}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {limit < found.length && (
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button type="button" onClick={() => setLimit((l) => l + 200)} style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid var(--rbl-primary)', background: 'var(--rbl-primary)', color: 'var(--rbl-on-fill)', fontWeight: 800, cursor: 'pointer' }}>
              Show more
            </button>
          </div>
        )}
        <div style={{ marginTop: 14 }}>
          <ColumnGuide label="What do the words in someone’s details mean?" items={[
            { term: 'Regular', plain: 'Base salary or wages: the normal pay, not counting overtime.' },
            { term: 'Overtime', plain: 'Extra pay for hours worked beyond the normal schedule.' },
            { term: 'Leave and termination buy-outs', plain: 'A mix. It holds sick and vacation time the Town buys back, which it owes as it builds up, together with severance and payments for giving up health insurance, which are not leave at all.' },
            { term: 'Other pay and adjustments', plain: 'The report’s remaining codes, such as call-back, standby, comp time and night differential. In the year someone retires it can be much of their pay.' },
            { term: 'Group', plain: 'The union or bargaining group the employee belongs to (for example PBA for police, CSEA for many Town workers). Elected, appointed, management and part-time staff are not union-covered.' },
            { term: 'Job', plain: 'The one the person held that year. Someone who changed jobs during the year has each one, in order. The Town’s payroll report has no titles before 2022, and since then it gives the job held when the report was made, which can be a later one. So a title comes from the Town Board’s records of the year where they name the person, and is marked to say so. A title with no mark is the report’s.' },
            { term: 'Marked “·Jan. list”', plain: 'From the salary list the Town Board adopts each January, which names everyone with a set salary or hourly rate. The list’s shorthand is spelled out, so “A.E.O.” reads Automotive Equipment Operator. For 2018 to 2021 its pay group also fills in the department where the group is one (Police, Highway, Water, Sewer, Street Lighting).' },
            { term: 'Marked “·Res. 2018-522”', plain: 'From the Town Board resolution with that number: one that appointed or promoted the person, set their pay or accepted their resignation. A few are from the year just before or after, such as a December vote on a job that began in January. A title marked with both the list and a resolution is part from each.' },
            { term: 'Marked “·carried”', plain: 'No record of that year has it, so it is from another year. It is used only where the person’s other years agree, where a later appointment shows when a job changed, or where the Town was still paying someone who had left. Where the record doesn’t settle it, it is blank.' },
            { term: 'Department', plain: 'From 2022 on, the one on file when the Town made the payroll report, and so is the group. Someone promoted since then can show a later department or union beside the job they held that year.' },
            { term: 'Hire date', plain: 'When the Town’s payroll report says the person was hired. The reports for 2024 and 2025 on file give only the year, so people hired since 2024 show just the year. Someone who left and came back may show their first hire date.' },
          ]} />
        </div>
      </section>

      {/* Summary cards */}
      <section data-dollars={at} style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12 }}>
        <Stat label={`People paid in ${at}`} value={totals.paid.toLocaleString('en-US')} sub={year === 'all' && rawData ? `of ${found.length.toLocaleString('en-US')} paid since ${payrollYears[0]}` : 'full-time, part-time and seasonal'} />
        <Stat label={`Total pay, ${at}`} value={usd(totals.gross)} accent />
        <Stat label={`Total overtime, ${at}`} value={usd(totals.overtime)} />
        {everyone && summary && <Stat label="Average pay" value={usd(summary.avgGross)} />}
        {everyone && summary && <Stat label="Median pay" value={usd(summary.medianGross)} sub="half were paid more, half less" />}
        {everyone && summary?.avgTenureYears != null && <Stat label="Average years with the Town" value={String(summary.avgTenureYears)} />}
        {everyone && summary?.turnover && (
          <Stat
            label={`Turnover since ${at - 1}`}
            value={summary.turnover.ratePct != null ? `${summary.turnover.ratePct}%` : '—'}
            sub={`${summary.turnover.separations} no longer paid, ${summary.turnover.newHires} new`}
            amber
          />
        )}
      </section>

      {/* Multi-year trend */}
      <section style={{ ...card, display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <TrendBlock label={`Total gross pay ${payrollYears[0]}–${LATEST}`} values={grossTrend} years={payrollYears} stroke="var(--rbl-series-blue)" />
        <TrendBlock label="Total overtime" values={otTrend} years={payrollYears} stroke="var(--rbl-series-gold)" />
      </section>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5 }}>
        Source: {payrollSource.title}. {payrollNote} Someone whose name the reports write two ways, such as with a new surname, has one row. A title from
        anywhere but the report is marked with where it came from, and <a href={`${base}/job-history/`} style={link}>titles and promotions</a> has every job
        since 2009 with the vote behind it. For 2018 to 2021, the Town Clerk’s index of each year’s resolutions says whom each one named:{' '}
        {RESOLUTION_INDEXES.map(({ year, url }, i) => (
          <Fragment key={year}>{i > 0 && (i === RESOLUTION_INDEXES.length - 1 ? ' and ' : ', ')}<a href={url} target="_blank" rel="noreferrer" style={link}>{year}</a></Fragment>
        ))}. For who was paid the most, and for what, see <a href={`${base}/top-earners/`} style={link}>top earners and overtime</a>. Verify against the official records before relying on them.
      </p>
    </div>
  )
}

/** Someone's full Town service, then what each year's pay was made of. */
function Details({ p, at }: { p: Paid; at: number }) {
  const has = p.years.some((r) => r.hasHistory)
  const { data, error, retry } = useHistory(has)
  const names = new Set(p.years.map((r) => r.name))
  const service = data?.people.find((x) => x.k !== undefined && names.has(x.k))
  const hired = p.years.find((r) => r.hireDate)?.hireDate
  const other = Array.from(names).filter((n) => n !== p.person)
  return (
    <div className="pt-body">
      <h3>Town service</h3>
      {service && data ? <Service all={data} p={service} onPayroll={[p.person, ...other]} />
        : has ? (error ? <LoadError what="The job records didn’t load." still="Each year’s pay below is unaffected." error={error} onRetry={retry} /> : <LoadingCard label="Loading the job records…" />)
        : (
          <p>
            The Town Board’s staff lists and votes since 2009 give no job history for this person, as for most summer, recreation and appointed-board
            members. The job payroll had them in is under each year below.
            {hired && <> Payroll gives the hire date as {formatHireDate(hired)}.</>}
            {other.length > 0 && <> Also in the records as {other.join('; ')}.</>}
          </p>
        )}
      <h3>What each year’s pay was made of</h3>
      {p.years.map((r) => <YearPay key={r.year} r={r} open={r.year === at} />)}
    </div>
  )
}

const COMP_COLOR: Record<string, string> = {
  regular: 'var(--rbl-series-blue)', overtime: 'var(--rbl-series-gold)', longevity: '#0e7490', holiday: 'var(--rbl-series-violet)',
  stipend: '#0891b2', buyout: 'var(--rbl-danger)', retro: '#65a30d', misc: 'var(--rbl-series-slate)',
}

/** One year's pay: the job, the department and group, and the parts that add up to the total. */
function YearPay({ r, open }: { r: PayrollRecord; open: boolean }) {
  const parts = r.components.filter((c) => c.amount !== 0)
  const total = r.gross || 1
  return (
    <details className="pt-year" open={open} data-dollars={r.year}>
      <summary><strong>{r.year}</strong><span>{r.title || 'Job not on record'}</span><b>{usd(r.gross)}</b></summary>
      <div>
        <p>
          Job: <Inferred value={r.title} inferred={r.inferredTitle} resolution={r.titleResolution} title={r} />. Department: <Inferred value={r.department} inferred={r.inferredDepartment} />. Group: {groupName(r.union)}.
        </p>
        <div aria-hidden="true" style={{ display: 'flex', height: 18, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--rbl-border-subtle)', maxWidth: 640 }}>
          {parts.filter((c) => c.amount > 0).map((c) => <span key={c.key} style={{ width: `${(c.amount / total) * 100}%`, background: COMP_COLOR[c.key] || 'var(--rbl-text-muted)' }} />)}
        </div>
        <ul>
          {parts.map((c) => (
            <li key={c.key}>
              <i aria-hidden="true" style={{ background: COMP_COLOR[c.key] || 'var(--rbl-text-muted)' }} />
              <span>{c.label}</span>
              <small>{((c.amount / total) * 100).toFixed(0)}%</small>
              <b style={c.amount < 0 ? { color: 'var(--rbl-danger)' } : undefined}>{usd(c.amount)}</b>
            </li>
          ))}
          <li className="pt-sum"><i aria-hidden="true" /><span>Total pay</span><small /><b>{usd(r.gross)}</b></li>
        </ul>
        {r.reportedTitle && <p>The payroll report has another title, “{r.reportedTitle.replace(/\s+/g, ' ')}”, the one on file when it was made.</p>}
      </div>
    </details>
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

// A title is the job held that year, from the Board's records (the January
// salary list, or the resolution named) where they name the person; the export
// has none before 2022 and can give a later job after that. A department before
// 2022 is the list's pay group, or the person's in every other year. Anything
// that isn't the export's own is shown in italic with a dotted underline and a
// word saying where it came from.
function Inferred({ value, inferred, resolution, title }: { value: string; inferred: PayrollRecord['inferredTitle']; resolution?: string; title?: PayrollRecord }) {
  if (!value) return <>not on record</>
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

function Stat({ label, value, sub, accent, amber }: { label: string; value: string; sub?: string; accent?: boolean; amber?: boolean }) {
  return (
    <div style={{ background: amber ? 'var(--rbl-warn-bg)' : accent ? 'var(--rbl-info-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ fontSize: 19, color: amber ? 'var(--rbl-warn)' : 'var(--rbl-title)' }}>{value}</strong>
      {sub && <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, marginTop: 2 }}>{sub}</div>}
    </div>
  )
}
