import PageShell from '../../components/PageShell'
import data from '../../public/data/town-history.json'
import { EVEN_YEAR, IN_OFFICE, OFFICES, TERM_SOURCES, TERMS_CHECKED, ballotDay, count, inOffice, longDate, nextTerm, shortDate, type Term } from '../../lib/office-terms'

// Every elected Town official in office now, with the dates of the term
// (lib/office-terms.ts), and who has held the Supervisor's and Council seats
// since 2004 (public/data/town-history.json, which the iPhone app reads too).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 } as const
const h2 = { color: 'var(--rbl-title)', fontSize: 22, margin: '28px 0 8px' } as const
const prose = { color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, margin: '0 0 12px', maxWidth: '75ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const cell = { padding: '9px 10px', textAlign: 'left', verticalAlign: 'top' } as const

export const metadata = {
  title: 'Elected officials and their terms, now and since 2004',
  description:
    'Every elected Riverhead Town official in office now, with the dates of their term and when the seat is next on the ballot, and who has held the Supervisor’s and Council seats since 2004.',
}

type Person = {
  name: string
  party: string | null
  termStart: string
  /** The day after the last day in office, or null for someone still serving. */
  termEnd: string | null
  note: string
  sources: string[]
}

const monthYear = (d: Date) => d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
function served(p: Person): string {
  const from = monthYear(new Date(`${p.termStart}T12:00:00`))
  if (!p.termEnd) return `Since ${from}`
  const last = new Date(`${p.termEnd}T12:00:00`)
  last.setDate(last.getDate() - 1)
  return `${from} to ${monthYear(last)}`
}

const officials = inOffice()
const seats = Object.values(OFFICES).reduce((n, o) => n + o.seats, 0)
const shortened = officials.filter((t) => t.shortened).length
const used = Array.from(new Set([IN_OFFICE.source, EVEN_YEAR.source, ...officials.flatMap((t) => [...t.sources, ...(nextTerm(t)?.sources ?? []), ...OFFICES[t.office].sources])]))

export default function TownHistoryPage() {
  const supervisors = [...data.supervisors].reverse() as Person[]
  const councilMembers = [...data.councilMembers].sort((a, b) => b.termStart.localeCompare(a.termStart)) as Person[]

  return (
    <PageShell contents
      title="Elected officials and their terms"
      subtitle="Check who holds each elected Town office, when their term ends, and who has held the Supervisor’s and Council seats over the last two decades."
    >
      <section id="now" aria-labelledby="now-heading" style={card}>
        <h2 id="now-heading" style={{ ...h2, marginTop: 0 }}>In office now</h2>
        <p style={prose}>
          Riverhead elects {seats} officials. A term starts on January 1 after the election and ends on December 31.
          {officials.length < seats && ` The new holders of ${count(seats - officials.length)} of the seats aren’t confirmed here yet.`}
        </p>
        <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15.5, color: 'var(--rbl-text-body)' }}>
          <thead>
            <tr>
              {['Office', 'Current term', 'Elected', 'Next on the ballot'].map((h) => (
                <th key={h} scope="col" style={{ ...cell, fontSize: 14, fontWeight: 600, color: 'var(--rbl-text-muted)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {officials.map((t) => <OfficialRow key={`${t.last}-${t.office}`} t={t} />)}
          </tbody>
        </table>
        <p style={{ ...prose, marginTop: 14, fontSize: 15 }}>
          {EVEN_YEAR.what} That is why {count(shortened)} of these terms are a year shorter than the office&apos;s usual one. How often each Board member has
          missed a meeting, term by term, is on <a href={`${base}/board-attendance/`} style={link}>Board attendance</a>; who can run
          in 2027 is on <a href={`${base}/run-for-office/`} style={link}>Running for Town office</a>.
        </p>
        <details>
          <summary style={{ cursor: 'pointer', color: 'var(--rbl-accent)', fontWeight: 600, fontSize: 15.5 }}>Sources, checked {longDate(TERMS_CHECKED)}</summary>
          <ul style={{ ...prose, fontSize: 14.5, paddingLeft: 20, margin: '8px 0 0', display: 'grid', gap: 8 }}>
            {used.map((s) => <li key={s}><a href={TERM_SOURCES[s].url} style={link}>{TERM_SOURCES[s].label}</a></li>)}
          </ul>
        </details>
      </section>

      <section id="supervisors" aria-labelledby="supervisors-heading">
        <h2 id="supervisors-heading" style={h2}>Town Supervisor</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {supervisors.map((p) => <PersonCard key={`${p.name}-${p.termStart}`} p={p} />)}
        </div>
      </section>

      <section id="council" aria-labelledby="council-heading">
        <h2 id="council-heading" style={h2}>Town Council</h2>
        <p style={prose}>
          The Board has four Council seats at a time. Every one is covered from January 2010 on. Before that, only the members whose dates could be
          confirmed with a specific source are listed.
        </p>
        <div style={{ display: 'grid', gap: 12 }}>
          {councilMembers.map((p) => <PersonCard key={`${p.name}-${p.termStart}`} p={p} />)}
        </div>
      </section>

      <section id="scope" aria-labelledby="scope-heading">
        <h2 id="scope-heading" style={h2}>What this doesn&apos;t cover</h2>
        <p style={prose}>{data.scopeNote}</p>
      </section>
    </PageShell>
  )
}

function OfficialRow({ t }: { t: Term }) {
  const next = nextTerm(t)
  return (
    <tr data-official={t.last} style={{ borderTop: '1px solid var(--rbl-border-subtle)' }}>
      <td className="rbl-stack-prose" style={cell}>
        <strong style={{ color: 'var(--rbl-title)', fontSize: 16.5 }}>{t.name}</strong>
        <span style={{ display: 'block', color: 'var(--rbl-text-muted)' }}>{OFFICES[t.office].title}</span>
      </td>
      <td data-label="Term" style={cell}>
        <span>
          {shortDate(t.starts)} to {shortDate(t.ends)}
          {next && <small style={{ display: 'block', color: 'var(--rbl-text-muted)', fontSize: 14 }}>then {shortDate(next.starts)} to {shortDate(next.ends)}{next.unofficial && ', on a count the County still marks unofficial'}</small>}
        </span>
      </td>
      <td data-label="Elected" style={cell}><span>{shortDate(t.elected ?? t.appointed!)}{next && <small style={{ display: 'block', color: 'var(--rbl-text-muted)', fontSize: 14 }}>and {shortDate(next.elected!)}</small>}</span></td>
      <td data-label="Next on the ballot" style={cell}>{shortDate(ballotDay(next ?? t))}</td>
    </tr>
  )
}

function PersonCard({ p }: { p: Person }) {
  const current = p.termEnd === null
  return (
    <article style={{ ...card, padding: '14px 18px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0, fontSize: 18, color: 'var(--rbl-title)' }}>
          {p.name}{p.party && <span style={{ color: 'var(--rbl-text-muted)', fontWeight: 600, fontSize: 15.5 }}> ({p.party})</span>}
        </h3>
        <span
          style={{
            background: current ? 'var(--tp-band)' : 'var(--rbl-surface-2)',
            color: current ? 'var(--tp-ink)' : 'var(--rbl-text-body)',
            border: `1px solid ${current ? 'var(--tp-line)' : 'var(--rbl-border-subtle)'}`,
            fontWeight: 600, fontSize: 14, padding: '2px 11px', borderRadius: 999,
          }}
        >
          {served(p)}
        </span>
      </div>
      <p style={{ color: 'var(--rbl-text-body)', fontSize: 15.5, lineHeight: 1.55, margin: '8px 0 6px' }}>{p.note}</p>
      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, lineHeight: 1.5, margin: 0 }}>Sources: {p.sources.join(' · ')}</p>
    </article>
  )
}
