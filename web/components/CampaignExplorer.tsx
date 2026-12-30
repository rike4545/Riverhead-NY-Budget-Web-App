'use client'

// Pick someone and read their campaign money. Every row carries a bar split by who gave, so the list answers "who funds
// them?" before anything is opened. The panel is beside the list on a wide screen. On a phone it opens under the name, and
// nobody is open until a reader picks someone (site.css, "Campaign finance"). Donors and years are fetched from the State
// for one person at a time, when a reader asks for them. #kenneth-rothwell in the address opens that person, and the
// id of a folded section further down the page opens that.

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { GIVERS, type CampaignFigures, type CampaignGroup, type CampaignOfficial } from '../lib/campaign-finance'
import { fetchCampaignRecord, type CampaignRecord, type CampaignYear } from '../lib/campaign-record'
import CampaignDonors from './CampaignDonors'
import LoadError from './LoadError'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`
/** Whole days from one day to another, each written as 2028-11-07. */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
const nameOf = (o: CampaignOfficial) => o.name.replace(/^Honorable /, '')
const slugOf = (o: CampaignOfficial) => nameOf(o).normalize('NFD').toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/\s+/g, '-')

const GROUPS: { key: CampaignGroup; label: string; one: string; many: string }[] = [
  { key: 'board', label: 'Town Board', one: 'Town Board member', many: 'Town Board members' },
  { key: 'office', label: 'Other offices', one: 'other elected official', many: 'other elected officials' },
  { key: 'party', label: 'Party committees', one: 'party committee', many: 'party committees' },
  { key: 'former', label: 'Former members', one: 'former Board member', many: 'former Board members' },
]

const TABS = [['overview', 'Overview'], ['donors', 'Donors'], ['years', 'By year'], ['about', 'About']] as const
type Tab = (typeof TABS)[number][0]
type Live = { status: 'loading' } | { status: 'done'; record: CampaignRecord; at: Date } | { status: 'failed'; error: unknown }

/** The groups that gave something, with their amounts. */
const partsOf = (f: Pick<CampaignFigures, 'givers' | 'transfersIn'>) =>
  GIVERS.map((g) => ({ ...g, value: g.key === 'committees' ? f.transfersIn : f.givers[g.key] })).filter((p) => p.value > 0)
const shareOf = (value: number, total: number) => (value / total < 0.0005 ? 'under 0.1%' : `${((value / total) * 100).toFixed(1)}%`)

/** What the bars show, worked out from them. */
function headline(group: (typeof GROUPS)[number], people: CampaignOfficial[]) {
  const all = people.flatMap((o) => (o.figures ? [o.figures] : [])), n = all.filter((f) => f.givers.people > f.raised / 2).length
  if (n === 0) return `People gave less than half of the money raised by each ${group.one}`
  if (n === all.length) return `People gave more than half of the money raised by every ${group.one}`
  return `People gave more than half of the money raised by ${n} of the ${all.length} ${group.many}${all.length < people.length ? ' with a committee' : ''}`
}

export default function CampaignExplorer({ officials, filerOpen, startYear, endYear, storedOn, source, builtOn }: {
  officials: CampaignOfficial[]
  /** Whether each committee is open on the State's list (lib/campaign-filers.ts). */
  filerOpen: Record<string, boolean>
  startYear: number
  endYear: number
  /** The day the stored figures were fetched, and where from. */
  storedOn: string
  source: { label: string; url: string }
  /** The day this page was built, as 2026-12-24 (BUILT in lib/office-terms.ts). */
  builtOn: string
}) {
  const id = useId()
  const [group, setGroup] = useState<CampaignGroup>('board')
  const people = officials.filter((o) => o.group === group)
  const [name, setName] = useState(people[0].name)
  const who = people.find((o) => o.name === name) ?? people[0]
  const [tab, setTab] = useState<Tab>('overview')
  const [live, setLive] = useState<Record<string, Live>>({})
  // Whether the reader has picked someone. Until then a phone shows only the list, and a wide screen the first person's panel.
  const [picked, setPicked] = useState(false)
  const [wide, setWide] = useState(false)
  const row = useRef<HTMLButtonElement>(null), follow = useRef(false)
  // Today in Riverhead, once the page has loaded. The page is built on one day and read on others. Asking for today's date
  // any sooner would give different words from the built page, and React would throw that away and draw all of it again.
  const [today, setToday] = useState<string | null>(null)
  useEffect(() => setToday(new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })), [])

  useEffect(() => {
    const screen = window.matchMedia('(min-width: 900px)'), measure = () => setWide(screen.matches)
    measure(); screen.addEventListener('change', measure)
    return () => screen.removeEventListener('change', measure)
  }, [])

  useEffect(() => {
    const open = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1))
      if (!hash) return
      const o = officials.find((x) => slugOf(x) === hash)
      if (o) { follow.current = true; setGroup(o.group); setName(o.name); setPicked(true); return }
      const at = document.getElementById(hash), fold = at?.closest('details')
      if (fold) { fold.open = true; at?.scrollIntoView() }
    }
    open(); window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [officials])

  // On a phone the last person's panel closes as the next one opens, which would carry the tapped name off the screen.
  useEffect(() => {
    if (!follow.current) return
    follow.current = false
    row.current?.scrollIntoView({ block: 'start' })
  }, [name, picked])

  async function load(o: CampaignOfficial) {
    setLive((l) => ({ ...l, [o.name]: { status: 'loading' } }))
    try {
      const record = await fetchCampaignRecord(o, startYear, endYear)
      setLive((l) => ({ ...l, [o.name]: { status: 'done', record, at: new Date() } }))
    } catch (error) { setLive((l) => ({ ...l, [o.name]: { status: 'failed', error } })) }
  }
  const got = live[who.name], needsLive = (tab === 'donors' || tab === 'years') && who.filerIDs.length > 0
  useEffect(() => { if (needsLive && !got) load(who) }) // once for each person: `got` is set as soon as it starts

  /** Keeps the address in step, so it can be copied to open the same person. */
  const address = (o: CampaignOfficial | null) => window.history.replaceState(null, '', o ? `#${slugOf(o)}` : window.location.pathname + window.location.search)
  function pick(o: CampaignOfficial) {
    const closing = !wide && picked && o.name === who.name
    follow.current = !wide && !closing
    setName(o.name); setPicked(!closing); address(closing ? null : o)
  }

  const chosen = GROUPS.find((g) => g.key === group)!
  return (
    <section className="cf" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{headline(chosen, people)}</h2>
      <div className="cf-groups rbl-toggle" role="group" aria-label="Whose campaigns">
        {GROUPS.map((g) => (
          <button key={g.key} type="button" aria-pressed={g.key === group}
            onClick={() => { setGroup(g.key); setName(officials.find((o) => o.group === g.key)!.name); setPicked(false); address(null) }}>
            {g.label} <span>{officials.filter((o) => o.group === g.key).length}</span>
          </button>
        ))}
      </div>
      <ul className="cf-key" aria-label="Who gave">
        {GIVERS.map((g) => <li key={g.key}><span aria-hidden="true" className="rbl-swatch" style={{ '--c': g.color } as React.CSSProperties} />{g.label}</li>)}
      </ul>

      <div className="cf-people" style={{ '--n': people.length } as React.CSSProperties}>
        {people.map((o) => {
          const on = o.name === who.name
          return [
            <button key={o.name} ref={on ? row : undefined} type="button" className="cf-row" data-on={on || undefined} data-picked={(on && picked) || undefined}
              aria-expanded={on && (picked || wide)} aria-controls={on ? `${id}-panel` : undefined} onClick={() => pick(o)}>
              <Face o={o} />
              <span className="cf-who"><strong>{nameOf(o)}</strong>{o.group !== 'party' && <small>{o.office}</small>}</span>
              <span className="cf-sum">{o.figures ? usd(o.figures.raised) : <small>No committee</small>}</span>
              <ChevronDown aria-hidden="true" size={18} strokeWidth={2.25} className="cf-arrow" />
              {o.figures && <Split figures={o.figures} />}
            </button>,
            on && (
              <section key={`${o.name}-panel`} id={`${id}-panel`} className="cf-panel" data-picked={picked || undefined} aria-label={`${nameOf(o)}’s campaign money`}>
                <Panel o={o} id={id} tab={tab} setTab={setTab} live={got} load={() => load(o)} filerOpen={filerOpen} startYear={startYear} endYear={endYear} storedOn={storedOn} builtOn={builtOn} today={today} />
              </section>
            ),
          ]
        })}
        <p className="cf-note">
          Money raised is contributions and transfers. Totals run from {startYear} to {endYear}, so someone who has run more often has usually
          raised more. From the <a href={source.url}>{source.label}</a>, as of {day(storedOn)}.
        </p>
      </div>
    </section>
  )
}

function Face({ o }: { o: CampaignOfficial }) {
  const [missing, setMissing] = useState(false)
  // eslint-disable-next-line @next/next/no-img-element
  if (o.photoUrl && !missing) return <img className="cf-face" src={o.photoUrl} alt="" width={44} height={44} onError={() => setMissing(true)} />
  const words = nameOf(o).replace(/"[^"]*"|\b(Jr|Sr)\b\.?|Riverhead|Town|Committee/g, ' ').trim().split(/\s+/)
  return <span className="cf-face" aria-hidden="true">{words[0][0]}{words.length > 1 ? words.at(-1)![0] : ''}</span>
}

/** A bar split by who gave. Its figures are in the panel, so it is hidden from a screen reader. */
function Split({ figures }: { figures: Pick<CampaignFigures, 'givers' | 'transfersIn' | 'raised'> }) {
  return (
    <span className="rbl-stackbar cf-split" aria-hidden="true">
      {partsOf(figures).map((p) => <span key={p.key} style={{ width: `${(p.value / figures.raised) * 100}%`, background: p.color }} />)}
    </span>
  )
}

/** Who gave, named and counted. */
function GiverList({ figures, party }: { figures: Pick<CampaignFigures, 'givers' | 'transfersIn' | 'raised'>; party: boolean }) {
  return (
    <ul className="rbl-stacklist">
      {partsOf(figures).map((p) => (
        <li key={p.key}>
          <span aria-hidden="true" className="rbl-swatch" style={{ '--c': p.color } as React.CSSProperties} />
          <span className="rbl-stacklist-name">{party && p.key === 'family' ? 'Candidates and their families' : p.label}</span>
          <strong>{shareOf(p.value, figures.raised)}</strong>
          <span className="rbl-stacklist-value">{usd(p.value)}</span>
        </li>
      ))}
    </ul>
  )
}

type PanelProps = {
  o: CampaignOfficial; id: string; tab: Tab; setTab: (t: Tab) => void; live: Live | undefined; load: () => void
  filerOpen: Record<string, boolean>; startYear: number; endYear: number; storedOn: string; builtOn: string; today: string | null
}

function Panel(p: PanelProps) {
  const { o, id, tab, setTab, live, load, startYear, endYear, storedOn } = p
  const record = live?.status === 'done' ? live.record : null, figures = record?.figures ?? o.figures
  const party = o.group === 'party'
  const arrows = (e: KeyboardEvent<HTMLButtonElement>) => {
    const at = TABS.findIndex(([key]) => key === tab), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = TABS[(to + TABS.length) % TABS.length][0]
    setTab(next); document.getElementById(`${id}-${next}`)?.focus()
  }
  return (
    <>
      <header className="cf-head">
        <Face o={o} />
        <div>
          <h3>{nameOf(o)}</h3>
          {!party && <p>{o.office}{o.earlier && ` (${o.earlier})`}</p>}
        </div>
      </header>
      <NextElection {...p} />
      {!figures ? <p className="cf-text">{o.note}</p> : (
        <>
          <div className="cf-tabs rbl-toggle" role="tablist" aria-label={`${nameOf(o)}’s campaign money`}>
            {TABS.map(([key, label]) => (
              <button key={key} id={`${id}-${key}`} type="button" role="tab" aria-selected={key === tab} aria-controls={`${id}-tab`} tabIndex={key === tab ? 0 : -1} onClick={() => setTab(key)} onKeyDown={arrows}>{label}</button>
            ))}
          </div>
          <div role="tabpanel" id={`${id}-tab`} aria-labelledby={`${id}-${tab}`} className="cf-tab">
            {tab === 'overview' && (
              <>
                <p className="cf-total"><strong>{usd(figures.raised)}</strong> raised since {startYear}</p>
                <Split figures={figures} />
                <GiverList figures={figures} party={party} />
                <Facts figures={figures} endYear={endYear} />
                {figures.internalTransfers > 0 && (
                  <p className="cf-note">Not counted as raised: {usd(figures.internalTransfers)} that moved in from this {party ? 'committee' : 'official'}’s own other or earlier committee.</p>
                )}
                <p className="cf-note" role="status">
                  {live?.status === 'done' ? `Live from the State, ${live.at.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.`
                    : live?.status === 'loading' ? 'Checking the State’s records…'
                    : <>Stored copy from {day(storedOn)}. <button type="button" className="cf-link" onClick={load}>Check for newer filings</button></>}
                </p>
                {live?.status === 'failed' && <LoadError what="We couldn’t check the State’s records." still={`The figures above are the stored copy from ${day(storedOn)}.`} error={live.error} onRetry={load} />}
                <p className="cf-text"><a href={`${base}/donation-map/?who=${encodeURIComponent(o.name)}`}>See which ZIP codes it came from</a></p>
              </>
            )}
            {(tab === 'donors' || tab === 'years') && (
              record ? (tab === 'donors' ? <CampaignDonors key={o.name} official={o} list={record.donors} /> : <Years years={record.years} party={party} several={o.filerIDs.length > 1} />)
                : live?.status === 'failed' ? <LoadError what="We couldn’t get this from New York’s open data." still="The figures under Overview are still here." error={live.error} onRetry={load} />
                : <p className="cf-text" role="status">Getting the filings from New York State…</p>
            )}
            {tab === 'about' && <About {...p} />}
          </div>
        </>
      )}
    </>
  )
}

function NextElection({ o, builtOn, today }: PanelProps) {
  if (!o.nextElection) return null
  // The built page says whether an election is still to come. It leaves the count of days to the browser, because a count
  // built into it would be old the next day.
  const days = daysBetween(today ?? builtOn, o.nextElection)
  const count = !today || days < 0 ? null : days === 0 ? 'today' : plural(days, 'day')
  return (
    <p className="cf-when">
      {days < 0 ? 'Election held' : 'Next election'}: <strong>{day(o.nextElection)}</strong>{count && ` (${count})`}
      {o.nextTermStarts && o.nextTermEnds && (
        <>. Next term: <strong>{day(o.nextTermStarts)} – {day(o.nextTermEnds)}</strong>{o.nextTermStatus === 'unofficial' && ' (unofficial result, not yet certified)'}.</>
      )}
    </p>
  )
}

function Facts({ figures: f, endYear }: { figures: CampaignFigures; endYear: number }) {
  const rows: [string, string, string?][] = [
    [`Raised in ${endYear}`, f.cycleRaised > 0 ? usd(f.cycleRaised) : 'Nothing', f.cycleItems > 0 ? plural(f.cycleItems, 'itemized gift') : undefined],
    ['Still owed', f.owed > 0 ? usd(f.owed) : 'Nothing', f.owedReport ? `in the ${f.owedReport} report` : undefined],
    ['Loans received', f.loansReceived > 0 ? usd(f.loansReceived) : 'None'],
    ['Given back to donors', f.refunds > 0 ? usd(f.refunds) : 'Nothing'],
    ['Goods and services given', f.inKind > 0 ? usd(f.inKind) : 'None', f.inKind > 0 ? 'on top of the money raised' : undefined],
    ['Latest gift', f.lastContribution ? day(f.lastContribution) : 'None on file'],
  ]
  return <dl className="cf-facts">{rows.map(([what, value, more]) => <div key={what}><dt>{what}</dt><dd>{value}{more && <small>{more}</small>}</dd></div>)}</dl>
}

/** One line for each year of reports, opening to who gave that year and the reports themselves. */
function Years({ years, party, several }: { years: CampaignYear[]; party: boolean; several: boolean }) {
  const most = Math.max(...years.map((y) => y.raised), 1)
  return (
    <>
      <ol className="cf-years">
        {years.map((y) => (
          <li key={y.year}>
            <details>
              <summary>
                <span>{y.year}</span>
                <span className="cf-year-bar" aria-hidden="true"><i style={{ width: `${(y.raised / most) * 100}%` }} /></span>
                <strong>{usd(y.raised)}</strong>
                <ChevronDown aria-hidden="true" size={16} strokeWidth={2.25} />
              </summary>
              {y.raised > 0 && <GiverList figures={{ givers: y.givers, transfersIn: 0, raised: y.raised }} party={party} />}
              <ul className="cf-reports">
                {y.reports.map((r) => (
                  <li key={`${r.committee}${r.name}`}>
                    <strong>{r.name}</strong>{several && r.committee && `, ${r.committee}`}: {r.entries === 0 ? 'only what is still owed' : plural(r.entries, 'entry', 'entries')}{r.through && `, the latest on ${day(r.through)}`}{r.amended && ' (amended)'}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ol>
      <p className="cf-note">
        Contributions by the year of the report. A gift made late in one year is often in the next January’s report, and counts there.
        A report with nothing to itemize is not in the State’s data.
      </p>
    </>
  )
}

function About({ o, filerOpen }: PanelProps) {
  return (
    <>
      <dl className="cf-facts">
        {o.termStarts && o.termEnds && <div><dt>Term</dt><dd>{day(o.termStarts)} – {day(o.termEnds)}{o.termYears && <small>{plural(o.termYears, 'year')}</small>}</dd></div>}
        {o.salary != null && <div><dt>Salary</dt><dd>{usd(o.salary)} a year{o.salaryNote && <small>{o.salaryNote}</small>}</dd></div>}
      </dl>
      <h4>{o.filerIDs.length === 1 ? 'Committee' : 'Committees'} on the State’s list</h4>
      <ul className="cf-text">
        {o.filerIDs.map((f) => <li key={f.filerID}>{f.committeeName}, filer {f.filerID}{f.filerID in filerOpen && `, ${filerOpen[f.filerID] ? 'open' : 'closed'}`}</li>)}
      </ul>
      <p className="cf-text">{o.note}</p>
    </>
  )
}
