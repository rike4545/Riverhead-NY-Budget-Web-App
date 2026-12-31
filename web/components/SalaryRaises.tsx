'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { More } from './TownService'
import { SortHeader, SortSelect, compareValues, useSort, type Sort } from './TableSort'
import { useFetchJson, LoadingCard } from './useFetchJson'
import { SALARY_COMPARISON_URL, type SalaryComparison, type RaiseRecord } from '../lib/salary'
import type { PayrollLink } from '../lib/payroll-link'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number | null | undefined) =>
  n == null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 } as const
const sel = { padding: '9px 11px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 14, fontWeight: 700 } as const

type SortKey = 'name' | 'annual2025' | 'annual2026' | 'raise' | 'raisePct'
const TEXT_KEYS: readonly SortKey[] = ['name']
const SORT_LABELS: Record<SortKey, string> = { name: 'Employee', annual2025: '2025 salary', annual2026: '2026 salary', raise: 'Raise $', raisePct: 'Raise %' }
const SORT_PRESETS: { label: string; sort: Sort<SortKey> }[] = [
  { label: 'Sort: Raise $', sort: { key: 'raise', dir: 'desc' } },
  { label: 'Sort: Raise %', sort: { key: 'raisePct', dir: 'desc' } },
  { label: 'Sort: 2026 salary', sort: { key: 'annual2026', dir: 'desc' } },
  { label: 'Sort: Name (A–Z)', sort: { key: 'name', dir: 'asc' } },
]

const EMPTY_SUMMARY = {
  count2026: 0, matched: 0, compared: 0, raised: 0, promotions: 0, retitled: 0,
  totalRaise: 0, avgRaise: 0, medianRaisePct: null, topRaises: [],
}

/** "2025-03-22" as "March 22, 2025". */
const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

/** What a change of job is called beside a name: a promotion only where the Board moved the person to a higher-paid job. */
const tagFor = (r: Pick<RaiseRecord, 'promoted' | 'how'> & { comparable?: boolean }) =>
  r.promoted ? 'promotion' : r.comparable === false ? null : r.how === 'reclassified' ? 'new title' : r.how === 'transferred' ? 'transfer' : null
const DID: Record<NonNullable<RaiseRecord['how']>, string> = {
  promoted: 'Promoted', appointed: 'Appointed', reclassified: 'Job reclassified', transferred: 'Transferred',
  elected: 'Elected', designated: 'Designated', reinstated: 'Reinstated', reassigned: 'Reassigned',
}
function Tag({ of }: { of: Parameters<typeof tagFor>[0] }) {
  const tag = tagFor(of)
  if (!tag) return null
  const promoted = tag === 'promotion'
  return <span style={{ marginLeft: 6, whiteSpace: 'nowrap', background: promoted ? 'var(--rbl-violet-bg)' : 'var(--rbl-surface-3)', color: promoted ? 'var(--rbl-violet)' : 'var(--rbl-text-strong)', fontSize: 11, fontWeight: 800, padding: '1px 7px', borderRadius: 999 }}>{tag}</span>
}

export default function SalaryRaises({ link }: { link?: PayrollLink }) {
  // Fetched at runtime (not bundled).
  const { data: comparison, error: loadError } = useFetchJson<SalaryComparison>(SALARY_COMPARISON_URL)
  const summary = comparison?.summary ?? EMPTY_SUMMARY
  const records = useMemo(() => comparison?.records ?? [], [comparison])
  const [q, setQ] = useState('')
  const [only, setOnly] = useState<'all' | 'raised' | 'promotions'>('raised')
  const [sort, sortBy, setSort] = useSort<SortKey>({ key: 'raise', dir: 'desc' }, TEXT_KEYS)
  const [limit, setLimit] = useState(60)
  const [open, setOpen] = useState<string | null>(null)
  const yq = q.trim().toLowerCase()
  const listed = useMemo(() => records.filter((r) => r.listed2025 !== undefined && r.comparable && r.listed2025 < (r.annual2025 ?? 0)).length, [records])

  const rows = useMemo(() => {
    const list = records.filter((r) => {
      if (only === 'raised' && !(r.comparable && (r.raise ?? 0) > 1)) return false
      if (only === 'promotions' && !r.promoted) return false
      if (yq && !(`${r.name} ${r.title2026}`.toLowerCase().includes(yq))) return false
      return true
    })
    // Someone with no 2025 salary to compare has no raise, and sorts last.
    list.sort((a, b) => compareValues(a[sort.key], b[sort.key], sort.dir) || a.name.localeCompare(b.name))
    return list
  }, [records, only, yq, sort])

  // A link from search lists everyone and searches to its name, then scrolls
  // the search box into sight once the comparison has loaded.
  const controls = useRef<HTMLElement>(null)
  const [arriving, setArriving] = useState(false)
  useEffect(() => {
    if (!link) return
    setQ(link.q ?? '')
    if (link.only) setOnly(link.only)
    setLimit(60)
    setArriving(true)
  }, [link])
  useEffect(() => {
    if (!arriving || !comparison) return
    setArriving(false)
    requestAnimationFrame(() => controls.current?.scrollIntoView({ block: 'start' }))
  }, [arriving, comparison])

  if (!comparison && !loadError) return <LoadingCard label="Loading the raise comparison…" />
  if (loadError) return <LoadingCard label="Could not load the raise data: check your connection and reload." />

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 16 }}>
      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
        <Stat label="Got a raise" value={`${summary.raised}`} sub={`of ${summary.compared} with a salary both years`} />
        <Stat label="Typical raise" value={summary.medianRaisePct != null ? `${summary.medianRaisePct}%` : '—'} sub="median" accent />
        <Stat label="Average raise" value={usd(summary.avgRaise)} />
        <Stat label="Total of raises" value={usd(summary.totalRaise)} />
        <Stat label="Promotions" value={`${summary.promotions}`} sub="to a higher-paid job, by a vote" />
        <Stat label="New titles" value={`${summary.retitled}`} sub="the Board reclassified the job" />
      </section>

      {/* Biggest raises highlight */}
      <section style={card}>
        <h3 style={{ marginTop: 0 }}>Biggest changes, 2025 → 2026</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {summary.topRaises.slice(0, 10).map((r) => {
            const max = summary.topRaises[0].raise || 1
            return (
              <div key={r.name}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '2px 10px', fontSize: 13.5 }}>
                  <span style={{ color: 'var(--rbl-title)', fontWeight: 700 }}>
                    {r.name}
                    <Tag of={r} />
                  </span>
                  <strong style={{ marginLeft: 'auto', textAlign: 'right' }}>{usd(r.annual2025)} → {usd(r.annual2026)} <span style={{ color: 'var(--rbl-warn)', whiteSpace: 'nowrap' }}>(+{usd(r.raise)})</span></strong>
                </div>
                <div style={{ height: 7, background: 'var(--rbl-surface-3)', borderRadius: 7, marginTop: 3 }}>
                  <div style={{ width: `${(r.raise / max) * 100}%`, height: '100%', borderRadius: 7, background: r.promoted ? 'var(--rbl-series-violet)' : 'var(--rbl-fill-gold)' }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Controls */}
      <section ref={controls} style={{ ...card, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', scrollMarginTop: 18 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['raised', 'promotions', 'all'] as const).map((f) => (
            <button key={f} type="button" aria-pressed={only === f} onClick={() => { setOnly(f); setLimit(60) }} style={{
              padding: '8px 13px', borderRadius: 9, border: '1px solid', cursor: 'pointer', fontWeight: 800, fontSize: 13.5,
              borderColor: only === f ? 'var(--rbl-accent-border)' : 'var(--rbl-border-strong)', background: only === f ? 'var(--rbl-fill-accent)' : 'var(--rbl-surface)', color: only === f ? 'white' : 'var(--rbl-text-strong)',
            }}>{f === 'raised' ? `Raises (${summary.raised})` : f === 'promotions' ? `Promotions (${summary.promotions})` : `All 2026 (${summary.count2026})`}</button>
          ))}
        </div>
        <SortSelect sort={sort} presets={SORT_PRESETS} labels={SORT_LABELS} textKeys={TEXT_KEYS} onChange={setSort} style={sel} />
        <input aria-label="Search name or title" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60) }} placeholder="Search name or title…"
          style={{ flex: 1, minWidth: 200, padding: '10px 13px', border: '1px solid var(--rbl-border-strong)', borderRadius: 9, fontSize: 15 }} />
      </section>

      {/* Table */}
      <section style={card} className="pt-wrap">
        <div role="status" style={{ color: 'var(--rbl-text-body)', fontWeight: 700, marginBottom: 10, fontSize: 14 }}>Showing {Math.min(limit, rows.length)} of {rows.length}</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="pt">
            <caption className="rbl-sr-only">Each person’s authorized salary in 2025 and 2026</caption>
            <thead>
              <tr>
                <SortHeader label="Employee" column="name" sort={sort} onSort={sortBy} text />
                <SortHeader label="2025" column="annual2025" sort={sort} onSort={sortBy} align="right" />
                <SortHeader label="2026" column="annual2026" sort={sort} onSort={sortBy} align="right" />
                <SortHeader label="Raise" column="raise" sort={sort} onSort={sortBy} align="right" />
                <SortHeader label="%" column="raisePct" sort={sort} onSort={sortBy} align="right" />
                <th><span className="rbl-sr-only">Details</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((r, i) => {
                const key = `${r.name}-${i}`, on = open === key
                return (
                  <Fragment key={key}>
                    <tr className={on ? 'pt-is-open' : undefined}>
                      <th scope="row">{r.name}<Tag of={r} /></th>
                      <td data-label="2025" data-dollars="2025">{r.comparable ? usd(r.annual2025) : <span className="pt-none">n/a</span>}</td>
                      <td data-label="2026" data-dollars="2026" style={{ fontWeight: 700 }}>{usd(r.annual2026)}</td>
                      <td data-label="Raise" data-dollars="none" style={{ fontWeight: 700, color: !r.comparable ? undefined : (r.raise ?? 0) > 0 ? 'var(--inc)' : (r.raise ?? 0) < 0 ? 'var(--dec)' : undefined }}>
                        {!r.comparable || r.raise == null ? '—' : `${r.raise >= 0 ? '+' : '−'}${usd(Math.abs(r.raise))}`}
                      </td>
                      <td data-label="Percent">{!r.comparable || r.raisePct == null ? '—' : `${r.raisePct > 0 ? '+' : ''}${r.raisePct}%`}</td>
                      <td className="pt-act">
                        <button type="button" aria-expanded={on} aria-controls={on ? `raise-${i}` : undefined} aria-label={`${on ? 'Hide details' : 'See details'}: ${r.name}`} onClick={() => setOpen(on ? null : key)}><More /></button>
                      </td>
                    </tr>
                    {on && (
                      <tr className="pt-details">
                        <td colSpan={6} id={`raise-${i}`}>
                          <dl className="pt-facts">
                            <div><dt>Job in 2026</dt><dd>{r.title2026}</dd></div>
                            {r.title2025 && r.title2025 !== r.title2026 && <div><dt>Job in 2025</dt><dd>{r.title2025}</dd></div>}
                            <div><dt>Group</dt><dd>{r.group}</dd></div>
                            {r.how && r.changed && <div><dt>What changed</dt><dd>{DID[r.how]} {longDate(r.changed)}, by Resolution {r.resolution}</dd></div>}
                          </dl>
                          <a href={`${base}/job-history/?q=${encodeURIComponent(r.name)}`} style={{ color: 'var(--rbl-link)', fontWeight: 600 }}>Full Town service since 2009</a>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
        {limit < rows.length && (
          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <button onClick={() => setLimit((l) => l + 100)} style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid var(--rbl-primary)', background: 'var(--rbl-primary)', color: 'var(--rbl-on-fill)', fontWeight: 800, cursor: 'pointer' }}>Show more</button>
          </div>
        )}
      </section>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5 }}>
        Source: {comparison?.source.title ?? 'Town Board salary resolutions'}. {comparison?.note ?? ''} A raise here is the change in Board-authorized
        base salary; it excludes overtime and stipends. &ldquo;n/a&rdquo; means there is no yearly salary on both lists to compare: most of those people
        were hired during 2025 or sit on a part-time board.{' '}
        {listed > 0 && <>For {listed} people the 2025 figure is higher than the list&apos;s, because the Board voted their raises the same night. </>}
        For every change of job since 2009, see <a href={`${base}/job-history/`} style={{ color: 'var(--rbl-link)', fontWeight: 600 }}>titles and promotions</a>.
      </p>
    </div>
  )
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div style={{ background: accent ? 'var(--rbl-success-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ fontSize: 19, color: 'var(--rbl-title)' }}>{value}</strong>
      {sub && <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12, marginTop: 1 }}>{sub}</div>}
    </div>
  )
}
