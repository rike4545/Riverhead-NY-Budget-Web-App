import { ATTENDANCE, datesAway, recordsOf, termOf, totals, type TermRecord } from '../lib/board-attendance'
import { BUILT, OFFICES, TERMS, ballotDay, boardSince, count, inOffice, longDate, monthYear, nextTerm, termYears } from '../lib/office-terms'

// One Board member on /board-attendance/: each term with its dates, and every
// year of it with a bar for each meeting. The styles are in site.css, "Board
// attendance".

const num = (n: number) => n.toLocaleString('en-US')
const pct = (part: number, whole: number) => `${((part / whole) * 100).toFixed(1)}%`
const list = (items: string[]) => new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(items)
const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const ofMeetings = (missed: number, meetings: number) => (meetings === 1 ? (missed === 0 ? 'At the only meeting' : 'Missed the only meeting') : missed === 0 ? `Missed none of ${num(meetings)} meetings` : `Missed ${num(missed)} of ${num(meetings)} meetings`)
const KIND: Record<string, string> = { p: 'here', m: 'part', a: 'away', '-': 'none' }

/** A bar for each of a year's meetings, tall and dark for one missed. The words beside it say the same. */
export function Strip({ marks }: { marks: string }) {
  return <span className="rbl-att-strip" aria-hidden="true">{marks.split('').map((m, i) => <i key={i} data-kind={KIND[m]} />)}</span>
}

/** The offices someone held on the Board, with the years they really served rather than the years counted here. */
function officesOf(last: string, records: TermRecord[]) {
  const out: { office: string; from: string; to: string }[] = []
  for (const r of records) {
    const office = OFFICES[r.office].title
    const latest = out.at(-1)
    if (latest?.office === office) latest.from = r.starts.slice(0, 4)
    else out.push({ office, from: r.starts.slice(0, 4), to: r.ends.slice(0, 4) })
  }
  out.at(-1)!.from = boardSince(last).slice(0, 4)
  return out
}

function Term({ record: r, current }: { record: TermRecord; current: boolean }) {
  const t = termOf(r)
  const next = current ? nextTerm(t) : undefined
  return (
    <section className="rbl-att-term" data-term={`${r.last} ${r.starts}`}>
      <h4>
        {longDate(r.starts)} to {longDate(r.ends)}
        {current && <span className="rbl-att-now">Current term</span>}
      </h4>
      <p className="rbl-att-how">
        {OFFICES[r.office].title}.{' '}
        {t.appointed ? `Appointed ${longDate(t.appointed)}. ` : `Elected ${longDate(t.elected!)}. `}
        {t.shortened && `A ${count(termYears(t))}-year term, cut from ${count(OFFICES[r.office].years)} by New York’s move to even-year elections. `}
        {t.note && `${t.note} `}
        {next && <>Elected again {longDate(next.elected!)}, for {longDate(next.starts)} to {longDate(next.ends)}.{next.unofficial && ' The County still marks that count unofficial.'} </>}
        {current && !next && <>The seat is next on the ballot {longDate(ballotDay(t))}. </>}
      </p>
      <p className="rbl-att-total">
        {ofMeetings(r.missed, r.meetings)}{current ? ' so far' : ''}
        {r.missedSpecial > 0 && <span>, {r.missedSpecial === r.missed ? (r.missed === 1 ? 'a special meeting' : 'all special meetings') : r.missedSpecial === 1 ? 'one of them a special meeting' : `${r.missedSpecial} of them special meetings`}</span>}
      </p>
      <ul className="rbl-att-years">
        {Object.entries(r.byYear).map(([year, y]) => (
          <li key={year}>
            <b>{year}</b>
            <Strip marks={y.marks} />
            <span>
              {y.missed === 0 ? `none of ${y.meetings}` : `${y.missed} of ${y.meetings}`}
              {y.missed > 0 && <small>{list(datesAway(r, year).map(shortDate))}</small>}{' '}
              {y.partly > 0 && <small>part of {y.partly}</small>}
            </span>
          </li>
        ))}
      </ul>
      <p className="rbl-att-votes">
        {r.covers === 'partly' && `The term began ${longDate(r.starts)}; the count starts in January 2015. `}
        {r.votesFrom === null
          ? 'The minutes of the time are a transcript, so votes aren’t counted.'
          : <>
              {r.votesMissed === 0 ? `Missed none of ${num(r.votes)} votes` : `Missed ${num(r.votesMissed)} of ${num(r.votes)} votes (${pct(r.votesMissed, r.votes)})`}
              {r.votesFrom === ATTENDANCE.implications.from ? ', counted from September 2018, when the minutes began to record each one.' : '.'}
            </>}
      </p>
    </section>
  )
}

export default function AttendanceMember({ last, folded = false }: { last: string; folded?: boolean }) {
  const records = recordsOf(last)
  const all = totals(records)
  const serving = records.some((r) => r.starts <= BUILT && BUILT <= r.ends)
  const since = monthYear(boardSince(last))
  // Terms already begun but with no meeting yet have no record to show (the first weeks of a January).
  const started = TERMS.find((t) => t.last === last && t.starts <= BUILT && BUILT <= t.ends && (t.office === 'council' || t.office === 'supervisor') && !records.some((r) => r.starts === t.starts))
  const name = records[0].name
  // Someone who left the Board can still hold another elected office: a Town Clerk, a Town Justice.
  const now = inOffice().find((t) => t.last === last && t.office !== 'council' && t.office !== 'supervisor')
  const terms = records.map((r) => <Term key={r.starts} record={r} current={r.starts <= BUILT && BUILT <= r.ends} />)

  if (folded) {
    return (
      <details className="rbl-att is-folded" id={last.toLowerCase()} data-member={last}>
        <summary>
          <h3>{name}</h3>
          <span>{officesOf(last, records).map((o) => `${o.office}, ${o.from} to ${o.to}`).join('; ')}{now && `; ${OFFICES[now.office].title} now`}</span>
          <strong>{ofMeetings(all.missed, all.meetings)}</strong>
        </summary>
        <p className="rbl-att-since">
          On the Board from {since} to {monthYear(records[0].ends)}.
          {now && ` In office now as ${OFFICES[now.office].title}, through ${longDate(now.ends)}.`}
        </p>
        {terms}
      </details>
    )
  }
  return (
    <article className="rbl-att" id={last.toLowerCase()} data-member={last}>
      <header>
        <h3>{name}</h3>
        <p>{OFFICES[records[0].office].title}</p>
        <p>{serving || started ? `On the Board since ${since}` : `On the Board from ${since} to ${monthYear(records[0].ends)}`}</p>
      </header>
      <div>
        {started && <p className="rbl-att-how">A new term began {longDate(started.starts)}, and it runs to {longDate(started.ends)}. No meeting of it has minutes yet.</p>}
        {terms}
      </div>
    </article>
  )
}
