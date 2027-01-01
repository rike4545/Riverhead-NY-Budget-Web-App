import AttendanceMember, { Strip } from '../../components/AttendanceMember'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import {
  ATTENDANCE as d, DEPUTY_2026, MEMBERS, MINUTES_SAY, POL30, RULE_QUOTES, SOURCES, YEARS, minutesUrl, nameOf, recordNow, recordsOf,
  type Absence, type NotCounted,
} from '../../lib/board-attendance'
import { EVEN_YEAR, TERM_SOURCES, count, inOffice, longDate } from '../../lib/office-terms'
import { ended } from '../../lib/ended'

// How often each Town Board member missed meetings and votes, by term and by
// year since 2015, and what an absence changes. The figures come from
// etl/build_board_attendance.py, which reads the minutes on every meeting sync;
// see lib/board-attendance.ts.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16.5, lineHeight: 1.6, maxWidth: '75ch' } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 22 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 17 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const quote = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5, margin: '6px 0 0' } as const
const num = (n: number) => n.toLocaleString('en-US')
const pct = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '0%')
const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`
// Two dates take a comma between them, since each has one of its own.
const list = (items: string[]) => items.length === 2 && items[0].includes(',') ? items.join(', and ') : new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(items)

/** The site's own page for a meeting it holds, or the Town's minutes for an older one. */
const meetingLink = (m: { date: string; file?: number }, number?: string) =>
  m.file ? minutesUrl(m.file) : `${base}/meetings/?meeting=${m.date}${number ? `&q=${encodeURIComponent(number)}` : ''}`

const board = inOffice().filter((t) => t.office === 'supervisor' || t.office === 'council')
const current = board.map((t) => t.last).filter((last) => MEMBERS.includes(last))
const earlier = MEMBERS.filter((last) => !current.includes(last))
const now = current.map(recordNow).filter((r) => r !== undefined)
const someMissed = now.filter((r) => r.missed > 0)
const noneMissed = now.filter((r) => r.missed === 0)
const newTerms = current.filter((last) => !recordNow(last))
const latestYear = YEARS.at(-1)!
const imp = d.implications
const notCounted = YEARS.flatMap((y) => d.years[y].notCounted)
const because = (why: NotCounted['why']) => notCounted.filter((n) => n.why === why).map((n) => longDate(n.date))
// The highest share of a term's meetings anyone has missed, as "one in N".
const oneIn = Math.floor(1 / Math.max(...d.terms.map((t) => t.missed / t.meetings)))

export const metadata = {
  title: 'Board attendance: who missed meetings, by term and year',
  description: 'How many meetings each Riverhead Town Board member has missed in each term and each year since 2015, from the Town’s minutes, and what an absence changes.',
}

export default function BoardAttendancePage() {
  return (
    <PageShell contents
      title="Board attendance"
      subtitle="This page shows how many meetings each Town Board member has missed, by term and by year, since January 2015."
    >
      <PlainCallout
        tips={[
          { label: 'A meeting', text: 'the page counts any regular or special Town Board meeting whose minutes show who attended. Work sessions take no votes and aren’t counted.' },
          { label: 'Missed', text: 'a member missed a meeting if listed as absent, left off the list of those present, or missing from every vote.' },
          { label: 'Why', text: 'the minutes almost never say. Illness, family and Town business can all keep a member away.' },
        ]}
      >
        In their current terms, through {longDate(d.to)}, {[
          ...(someMissed.length ? [list(someMissed.map((r, i) => `${r.name} ${i ? '' : 'has missed '}${count(r.missed)} of ${r.meetings}${i ? '' : ' meetings'}`))] : []),
          ...(noneMissed.length ? [`${list(noneMissed.map((r) => r.name))} ${noneMissed.length === 1 ? 'has' : 'have'} missed none`] : []),
        ].join('. ')}.{' '}
        {newTerms.length > 0 && <>{list(newTerms.map(nameOf))} began a new term this year, and none of its meetings has minutes yet. </>}
        Since 2015 no member has missed more than about one in {count(oneIn)} of the meetings in a term.
      </PlainCallout>

      <section id="now" aria-labelledby="now-heading" style={{ marginBottom: 20 }}>
        <h2 id="now-heading" style={h2}>In office now</h2>
        <Key />
        {current.map((last) => <AttendanceMember key={last} last={last} />)}
        {d.unlisted.length > 0 && (
          <p style={prose}>{list(Array.from(new Set(d.unlisted.map((u) => u.last))))} voted at a recent meeting and isn&apos;t shown yet, because this site hasn&apos;t confirmed the dates of the term.</p>
        )}
        <p style={{ ...prose, fontSize: 15 }}>
          {EVEN_YEAR.what} Every elected Town official&apos;s term, with its source, is on <a href={`${base}/town-history/#now`} style={link}>Elected officials and their terms</a>.
        </p>
      </section>

      <section id="years" aria-labelledby="years-heading" style={card}>
        <h2 id="years-heading" style={h2}>Year by year</h2>
        <p style={prose}>Meetings each member missed. A blank means they weren&apos;t on the Board that year.</p>
        <YearTable />
      </section>

      <section id="earlier" aria-labelledby="earlier-heading" style={{ marginBottom: 20 }}>
        <h2 id="earlier-heading" style={h2}>Earlier members, since 2015</h2>
        <p style={prose}>Open a name for each term and year. The years are how long each person served. The meetings are the ones counted here, which start in January 2015.</p>
        {earlier.map((last) => <AttendanceMember key={last} last={last} folded />)}
      </section>

      <section id="absences" aria-labelledby="absences-heading" style={card}>
        <h2 id="absences-heading" style={h2}>Every absence</h2>
        <p style={prose}>Each date opens that meeting&apos;s record: this site&apos;s page from 2025, the Town&apos;s own minutes before that.</p>
        {[...YEARS].reverse().map((y) => {
          const away = d.absences.filter((a) => a.date.startsWith(y)).reverse()
          return (
            <details key={y} className="rbl-att-absences" open={y === latestYear}>
              <summary><strong>{y}</strong> <span>{away.length === 0 ? 'nobody missed any of a meeting' : `someone missed all or part of ${away.length} of ${d.years[y].meetings.length} meetings`}</span></summary>
              <ol>{away.map((a, i) => <AbsenceRow key={`${a.date}-${i}`} a={a} />)}</ol>
            </details>
          )
        })}
      </section>

      <section id="implications" aria-labelledby="implications-heading" style={card}>
        <h2 id="implications-heading" style={h2}>What an absence changes</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', gap: 14 }}>
          <div>
            <h3 style={h3}>It still takes three yes votes</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              Three of the five members make a quorum, and any act of the Board needs three yes votes however many attend. With four present, a
              resolution needs three of the four; with three present, all three. Because the three are counted against the whole Board, a
              missing member&apos;s vote works like a no: it can&apos;t help a resolution reach three.
            </p>
            <p style={{ ...prose, fontSize: 15.5 }}>
              Since September 2018, when the minutes began to record each member&apos;s vote, {num(imp.withEmptySeat)} of {num(imp.resolutions)} votes
              ({pct(imp.withEmptySeat, imp.resolutions)}) were taken with a seat empty, {num(imp.threeVoting)} of them with only three members
              voting. {num(imp.bareMinimum.length)} resolutions passed with exactly three yes votes while a member was away. That member&apos;s
              vote couldn&apos;t have changed those: three yes votes carry a resolution whatever the other two do.
            </p>
            <p style={quote}>Source: <a href={SOURCES.town63.url} style={link}>{SOURCES.town63.label}</a>.</p>
          </div>
          <div>
            <h3 style={h3}>{imp.couldHaveChanged.length === 0 ? 'No result turned on an absence' : imp.couldHaveChanged.length === 1 ? 'One result may have turned on an absence' : `${num(imp.couldHaveChanged.length)} results may have turned on an absence`}</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              {plural(imp.failed.length, 'resolution')} failed in the same years.{' '}
              {imp.couldHaveChanged.length === 0
                ? 'None failed for want of a vote a missing member could have cast.'
                : <>
                    {imp.couldHaveChanged.length === 1 ? 'One' : count(imp.couldHaveChanged.length)} fell short with enough members away to have passed it:{' '}
                    {imp.couldHaveChanged.map((c, i) => (
                      <span key={`${c.date}-${c.number}`}>
                        {i ? '; ' : ''}<a href={meetingLink(c, c.number)} style={link}>{c.number}</a>
                        {c.number === '2019-799' ? ', a law on housing standards,' : ''} on {longDate(c.date)}, with {count(c.ayes)} yes {c.ayes === 1 ? 'vote' : 'votes'} and {list(c.missing.map(nameOf))} away
                      </span>
                    ))}. It would have needed yes votes from {imp.couldHaveChanged[0].missing.length === 2 ? 'both' : 'enough'} of them.
                  </>}
            </p>
          </div>
          <div>
            <h3 style={h3}>The Deputy Supervisor chairs</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              The Supervisor chairs the meetings, and has been away from {num(d.supervisorAbsent.length)} of the {num(d.meetings)} counted since 2015. The
              Board&apos;s rules say that {RULE_QUOTES.presiding.replace('in his/her absence', 'in the Supervisor’s absence')} (Rule V).{' '}
              On {longDate('2026-12-15')}, the minutes say the meeting &ldquo;was called to order by Deputy Supervisor Higgins&rdquo;; the Board
              acknowledged that appointment on {longDate(DEPUTY_2026.date)} (Resolution {DEPUTY_2026.resolution}).
            </p>
            <p style={quote}>Rule V, in the <a href={SOURCES.rules2025.url} style={link}>rules adopted March 4, 2025</a>.</p>
          </div>
          <div>
            <h3 style={h3}>Some business needs four, or all five</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              A resolution offered &ldquo;from the floor&rdquo;, one not filed with the Town Clerk the day before, can be taken up only with at least
              four members present (Rule XIV). The rules on public comment can be set aside only by a unanimous vote of all five members (Rule IX),
              so not at all while one is away.
            </p>
            <p style={quote}>&ldquo;{RULE_QUOTES.floor}&rdquo; and &ldquo;{RULE_QUOTES.suspend}&rdquo;</p>
          </div>
          <div>
            <h3 style={h3}>Missing meetings doesn&apos;t end a term</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              The Board&apos;s rules set no minimum attendance. State law lists what leaves an office vacant before its term ends: {POL30.events}.
              Absence isn&apos;t on the list, so missing meetings doesn&apos;t by itself end a term. The attendance rule in the same section covers
              members of state boards appointed by the Governor, not an elected Town Board.
            </p>
            <p style={quote}>&ldquo;{POL30.quote}&rdquo; <a href={SOURCES.pol30.url} style={link}>{SOURCES.pol30.label}</a>.</p>
          </div>
          <div>
            <h3 style={h3}>Attending by video</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              Town law lets a member take part by video in some circumstances; see <a href={`${base}/open-meetings/`} style={link}>the Open Meetings
              Law in Riverhead</a> for when, and what it counts for. A member who took part by video is counted as present here.
            </p>
            <p style={quote}><a href={SOURCES.videoLaw.url} style={link}>{SOURCES.videoLaw.label}</a></p>
          </div>
        </div>
      </section>

      <section id="method" aria-labelledby="method-heading" style={card}>
        <h2 id="method-heading" style={h2}>How this is counted</h2>
        <ul style={{ ...prose, paddingLeft: 20 }}>
          <li>
            <strong>Which meetings.</strong> The Town&apos;s portal lists {num(d.meetings + notCounted.length)} Town Board meetings from January 2015
            to {longDate(d.to)}, and {num(d.meetings)} are counted. {count(because('no minutes').length).replace(/^./, (c) => c.toUpperCase())} have no minutes
            posted: {list(because('no minutes'))}. For {list(because('agenda only'))}, the file posted as minutes is the agenda. The minutes
            don&apos;t say who attended on {list(because('attendance not recorded'))}.
          </li>
          <li>
            <strong>Who attended.</strong> Until August 2018 the minutes are transcripts that open with a list of who was present, so a member
            left off it is counted as away. From September 2018 to mid-2025 they print an attendance table. Since then they give only each vote,
            so a member missing from every vote is counted as away.
          </li>
          <li>
            <strong>Votes.</strong> Votes are counted from September 2018, when the minutes began to record how each member voted. An abstention or
            recusal isn&apos;t a missed vote: the member was there and chose not to take sides.
          </li>
          <li>
            <strong>Late or by video.</strong> The tables mark a member late {plural(d.elsewhere.filter((e) => e.status === 'Late').length, 'time')} and
            remote {plural(d.elsewhere.filter((e) => e.status === 'Remote').length, 'time')}. Both count as present.
          </li>
          <li>
            <strong>Where the minutes disagree.</strong> At {count(d.conflicts.length)} meetings the table lists a member as absent and a vote
            names them anyway: {d.conflicts.map((c, i) => (
              <span key={`${c.date}-${c.last}`}>{i ? '; ' : ''}{nameOf(c.last)} on <a href={minutesUrl(c.file!)} style={link}>{longDate(c.date)}</a> ({list(c.numbers)})</span>
            ))}. They are counted as away from the meeting, and the votes are left as the minutes have them.
          </li>
          <li>
            <strong>Terms.</strong> Terms come from election results, the Town&apos;s resolutions and local reporting, and each is sourced
            on <a href={`${base}/town-history/#now`} style={link}>Elected officials and their terms</a>. A term that began before 2015 is counted from
            January 2015, and one still running is counted so far.
          </li>
          <li>Rebuilt by <code>etl/build_board_attendance.py</code> each time the meeting records are.</li>
        </ul>
        <p style={{ ...prose, fontSize: 15 }}>
          Sources: <a href={SOURCES.portal.url} style={link}>{SOURCES.portal.label}</a>; <a href={SOURCES.rules2025.url} style={link}>{SOURCES.rules2025.label}</a>;{' '}
          <a href={SOURCES.town63.url} style={link}>{SOURCES.town63.label}</a>; <a href={SOURCES.pol30.url} style={link}>{SOURCES.pol30.label}</a>;{' '}
          <a href={TERM_SOURCES[EVEN_YEAR.source].url} style={link}>{TERM_SOURCES[EVEN_YEAR.source].label}</a>.
        </p>
      </section>
    </PageShell>
  )
}

function Key() {
  return (
    <p className="rbl-att-key">
      Each bar is one meeting:
      <span><Strip marks="p" /> there</span>
      <span><Strip marks="m" /> missed part</span>
      <span><Strip marks="a" /> missed it</span>
    </p>
  )
}

/** Meetings missed by each member in each year: one row a member, one column a year. */
function YearTable() {
  const row = (last: string) => {
    const records = recordsOf(last)
    return (
      <tr key={last}>
        <th scope="row"><span className="rbl-wide">{nameOf(last).slice(0, nameOf(last).indexOf(last))}</span>{last}</th>
        {YEARS.map((y) => {
          const held = records.filter((r) => r.byYear[y]).map((r) => r.byYear[y])
          if (held.length === 0) return <td key={y} />
          const missed = held.reduce((n, h) => n + h.missed, 0)
          return <td key={y} data-missed={missed >= 3 ? 'more' : missed ? 'some' : 'none'}>{missed}</td>
        })}
      </tr>
    )
  }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="rbl-years">
        <thead>
          <tr>
            <th scope="col">Member</th>
            {YEARS.map((y) => <th key={y} scope="col"><span className="rbl-wide">20</span>{y.slice(2)}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr className="rbl-years-held"><th scope="row">Meetings held</th>{YEARS.map((y) => <td key={y}>{d.years[y].meetings.length}</td>)}</tr>
          <tr className="rbl-years-group"><th scope="colgroup" colSpan={YEARS.length + 1}>In office now</th></tr>
          {current.map(row)}
          <tr className="rbl-years-group"><th scope="colgroup" colSpan={YEARS.length + 1}>Earlier members</th></tr>
          {earlier.map(row)}
        </tbody>
      </table>
    </div>
  )
}

function AbsenceRow({ a }: { a: Absence }) {
  const said = MINUTES_SAY[a.date]
  return (
    <li data-absence={a.date}>
      <a href={meetingLink(a)} style={link}>{longDate(a.date)}</a>{' '}
      <span className="rbl-att-kind">{a.type === 'Special Meeting' ? 'special meeting' : 'regular meeting'}{a.votes !== null && `, ${plural(a.votes, 'vote')}`}</span>
      {a.missedAll.length > 0 && <p>{list(a.missedAll.map(nameOf))} away</p>}
      {a.missedSome.map((s) => (
        <p key={s.last}>
          {nameOf(s.last)} missed {s.missed === a.votes ? `all ${num(s.missed)} votes, though listed as present at the start` : `${s.missed} of ${a.votes} votes`}
          {s.numbers && <>: {s.numbers.map((n, i) => <span key={n}>{i ? ', ' : ''}<a href={meetingLink(a, n)} style={link}>{n}</a></span>)}</>}
        </p>
      ))}
      {said && <p style={quote}>The minutes, {said.note}: &ldquo;{ended(said.quote)}&rdquo;</p>}
    </li>
  )
}
