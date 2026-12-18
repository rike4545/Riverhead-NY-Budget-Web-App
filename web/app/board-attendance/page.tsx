import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import {
  ATTENDANCE as d, DEPUTY_2026, MINUTES_SAY, POL30, RULE_QUOTES, SOURCES, nameOf,
  type Absence, type Member,
} from '../../lib/board-attendance'

// How often each Town Board member missed votes and meetings, and what an
// absence changes. The figures come from etl/build_board_attendance.py, which
// reads the site's voting record on every meeting sync; see lib/board-attendance.ts.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16.5, lineHeight: 1.6, maxWidth: '75ch' } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 22 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 17 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const quote = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5, margin: '6px 0 0' } as const
const num = (n: number) => n.toLocaleString('en-US')
const pct = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '0%')
const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`
const meetingLink = (date: string, number?: string) => `${base}/meetings/?meeting=${date}${number ? `&q=${encodeURIComponent(number)}` : ''}`
const yearsOf = (m: Member) => { const ys = Object.keys(m.byYear).sort(); return ys.length > 1 ? `${ys[0]}–${ys[ys.length - 1]}` : ys[0] }
const list = (items: string[]) => new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(items)
// A roll call that disagrees with the votes is reported in the data's notes.
const rollCallsAgree = !d.notes.some((n) => /listed (absent|present)/.test(n))

export const metadata = {
  title: 'Board attendance: who missed meetings and votes',
  description: 'How many Town Board meetings and votes each Riverhead Board member has missed since January 2025, from the minutes, and what an absence changes.',
}

export default function BoardAttendancePage() {
  const latestYear = Object.keys(d.years).sort().at(-1) ?? ''
  const current = d.years[latestYear]?.members ?? []
  const members = [...d.members].sort((a, b) => {
    const ia = current.indexOf(a.last), ib = current.indexOf(b.last)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
  const perfect = members.filter((m) => m.votesMissed === 0)
  const wholeMeetings = members.reduce((s, m) => s + m.missed, 0)
  const partMeetings = members.reduce((s, m) => s + m.partly, 0)
  const imp = d.implications
  const absences = [...d.absences].reverse()

  return (
    <PageShell contents
      title="Board attendance"
      subtitle="How many Town Board meetings and votes each member has missed since January 2025, from the minutes, and what an absence changes."
    >
      <PlainCallout
        tips={[
          { label: 'Missed a meeting', text: 'recorded absent, or not listed, on every vote taken at it.' },
          { label: 'Missed part of one', text: 'voted on some resolutions and not others. The minutes don’t say whether the member arrived late, left early or stepped out.' },
          { label: 'Why', text: 'the minutes record who voted, almost never why someone didn’t. Illness, family and Town business can all keep a member away.' },
        ]}
      >
        From {longDate(d.from)} to {longDate(d.to)} the Board voted on <strong>{num(d.resolutions)}</strong> resolutions at {d.meetings} meetings.{' '}
        {perfect.length > 0 && <>{list(perfect.map((m) => m.name))} voted on every one. </>}
        Members missed a whole meeting {plural(wholeMeetings, 'time')} and part of one {plural(partMeetings, 'time')}.{' '}
        {imp.couldHaveChanged.length === 0
          ? <>No absence changed a result: no resolution failed for want of a vote a missing member could have cast.</>
          : <>{plural(imp.couldHaveChanged.length, 'resolution')} failed with fewer than three yes votes while members were away; they are listed below.</>}
      </PlainCallout>

      <section id="members" aria-labelledby="members-heading" style={card}>
        <h2 id="members-heading" style={h2}>Each member</h2>
        <p style={prose}>Meetings with a vote record while the member served. A member missed a vote when the minutes list them absent for it or leave them off it.</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
                {['Member', 'Served', 'Meetings', 'Missed', 'Missed part', 'Votes missed'].map((h, i) => (
                  <th key={h} scope="col" style={{ padding: '8px 10px', textAlign: i > 1 ? 'right' : 'left', fontSize: 13, color: 'var(--rbl-text-muted)', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.last} data-member={m.last} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <th scope="row" style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>
                    {m.name}
                    <span style={{ display: 'block', fontSize: 13, fontWeight: 400, color: 'var(--rbl-text-muted)' }}>{m.title}</span>
                  </th>
                  <td data-label="Served" style={{ padding: '8px 10px' }}>{yearsOf(m)}</td>
                  <td data-label="Meetings" style={{ padding: '8px 10px', textAlign: 'right' }}>{m.meetings}</td>
                  <td data-label="Missed" style={{ padding: '8px 10px', textAlign: 'right' }}>{m.missed}</td>
                  <td data-label="Missed part" style={{ padding: '8px 10px', textAlign: 'right' }}>{m.partly}</td>
                  <td data-label="Votes missed" style={{ padding: '8px 10px', textAlign: 'right' }}>{num(m.votesMissed)} of {num(m.votes)} ({pct(m.votesMissed, m.votes)})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="absences" aria-labelledby="absences-heading" style={card}>
        <h2 id="absences-heading" style={h2}>Every absence</h2>
        <p style={prose}>Newest first. Each date opens that meeting&apos;s votes.</p>
        <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {absences.map((a) => <AbsenceRow key={a.date} a={a} />)}
        </ol>
        {d.withoutVotes.length > 0 && (
          <p style={{ ...prose, marginTop: 12, fontSize: 15 }}>
            Not counted: {d.withoutVotes.map((w) => `the ${w.type.toLowerCase()} of ${longDate(w.date)}`).join(', ')}, whose minutes don&apos;t record how each member voted.
          </p>
        )}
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
              {num(imp.withEmptySeat)} of the {num(imp.resolutions)} resolutions ({pct(imp.withEmptySeat, imp.resolutions)}) were decided with a seat
              empty{imp.threeVoting === 0 ? ', and none with only three members voting' : `, ${plural(imp.threeVoting, 'resolution')} with only three members voting`}.
              {imp.bareMinimum.length > 0 && <> {plural(imp.bareMinimum.length, 'resolution')} passed with exactly three yes votes while a member was away:{' '}
                {imp.bareMinimum.map((b, i) => <span key={`${b.date}-${b.number}`}>{i ? ', ' : ''}<a href={meetingLink(b.date, b.number)} style={link}>{b.number}</a></span>)}.
                The absent member&apos;s vote couldn&apos;t have changed those: three yes votes carry a resolution whatever the other two do.</>}
            </p>
            <p style={quote}>Source: <a href={SOURCES.town63.url} style={link}>{SOURCES.town63.label}</a>.</p>
          </div>
          <div>
            <h3 style={h3}>No result turned on an absence</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              {imp.failed.length === 0 ? 'No resolution failed in these years.' : <>
                {plural(imp.failed.length, 'resolution')} failed in these years:{' '}
                {imp.failed.map((f, i) => <span key={`${f.date}-${f.number}`}>{i ? '; ' : ''}<a href={meetingLink(f.date, f.number)} style={link}>{f.number}</a> on {longDate(f.date)}, with {f.ayes === 0 ? 'no' : f.ayes} yes {f.ayes === 1 ? 'vote' : 'votes'}{f.missing.length ? ` and ${list(f.missing.map(nameOf))} away` : ' and every member voting'}</span>)}.
              </>}{' '}
              {imp.couldHaveChanged.length === 0
                ? 'None failed for want of a vote a missing member could have cast.'
                : `${plural(imp.couldHaveChanged.length, 'resolution')} failed with fewer than three yes votes while enough members were away to have passed it.`}
            </p>
          </div>
          <div>
            <h3 style={h3}>The Deputy Supervisor chairs</h3>
            <p style={{ ...prose, fontSize: 15.5 }}>
              The Supervisor chairs the meetings. The Board&apos;s rules say that {RULE_QUOTES.presiding.replace('in his/her absence', 'in the Supervisor’s absence')} (Rule V).{' '}
              {d.supervisorAbsent.length > 0 && <>The Supervisor missed {d.supervisorAbsent.length === 1 ? 'the meeting' : 'the meetings'} of {list(d.supervisorAbsent.map(longDate))}. </>}
              On {longDate('2026-12-15')} the minutes say the meeting &ldquo;was called to order by Deputy Supervisor Higgins&rdquo;; the Board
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
              Law in Riverhead</a> for when, and what it counts for. A member listed as voting is counted as present here, however they took part.
            </p>
            <p style={quote}><a href={SOURCES.videoLaw.url} style={link}>{SOURCES.videoLaw.label}</a></p>
          </div>
        </div>
      </section>

      <section id="method" aria-labelledby="method-heading" style={card}>
        <h2 id="method-heading" style={h2}>How this is counted</h2>
        <ul style={{ ...prose, paddingLeft: 20 }}>
          <li>
            The site&apos;s voting record, read from the Town&apos;s minutes on CivicClerk; see <a href={`${base}/meetings/`} style={link}>Town Board
            meetings</a>. It holds every regular and special meeting from {longDate(d.from)}. Work sessions take no votes, so they aren&apos;t counted.
          </li>
          <li>
            Minutes until mid-2025 print an attendance table{rollCallsAgree ? '; where they do, it matches the votes' : ''}. Later minutes list
            only who voted yes and who voted no, so a member left off every vote is counted as missing it.
          </li>
          <li>
            An abstention or recusal counts as present: the member was there and chose not to vote.
          </li>
          <li>
            Building this page turned up six places where the site had misread the minutes, and the voting record is now corrected: a 4–1 vote on
            September 29, 2025 that had been left out; Councilman Kern&apos;s votes on December 30, 2025; Supervisor Halpin&apos;s abstention on
            2026-257 in March 2026; his vote against 2026-553 on June 2, 2026, which had been read as an abstention; his absence from three
            votes on December 15, 2026; and Councilman Beyrodt&apos;s votes at the 2022 and 2023 organizational meetings.
          </li>
          <li>Rebuilt by <code>etl/build_board_attendance.py</code> each time the meeting records are.</li>
        </ul>
        <p style={{ ...prose, fontSize: 15 }}>
          Sources: <a href={SOURCES.portal.url} style={link}>{SOURCES.portal.label}</a>; <a href={SOURCES.rules2025.url} style={link}>{SOURCES.rules2025.label}</a>;{' '}
          <a href={SOURCES.town63.url} style={link}>{SOURCES.town63.label}</a>; <a href={SOURCES.pol30.url} style={link}>{SOURCES.pol30.label}</a>.
        </p>
      </section>
    </PageShell>
  )
}

function AbsenceRow({ a }: { a: Absence }) {
  const said = MINUTES_SAY[a.date]
  return (
    <li data-absence={a.date} style={{ padding: '12px 0', borderTop: '1px solid var(--rbl-border-subtle)' }}>
      <div style={{ fontSize: 16, color: 'var(--rbl-text-body)', lineHeight: 1.5 }}>
        <a href={meetingLink(a.date)} style={link}>{longDate(a.date)}</a>
        <span style={{ color: 'var(--rbl-text-muted)' }}> · {a.type === 'Special Meeting' ? 'special meeting' : 'regular meeting'}, {a.resolutions} {a.resolutions === 1 ? 'vote' : 'votes'}</span>
      </div>
      <ul style={{ margin: '4px 0 0', paddingLeft: 20, color: 'var(--rbl-text-body)', fontSize: 15.5, lineHeight: 1.55 }}>
        {a.missedAll.map((last) => <li key={last}>{nameOf(last)} missed {a.resolutions === 1 ? 'the only vote' : a.resolutions === 2 ? 'both votes' : `all ${a.resolutions} votes`}</li>)}
        {a.missedSome.map((s) => (
          <li key={s.last}>
            {nameOf(s.last)} missed {s.missed} of {a.resolutions}
            {s.numbers && <>: {s.numbers.map((n, i) => <span key={n}>{i ? ', ' : ''}<a href={meetingLink(a.date, n)} style={link}>{n}</a></span>)}</>}
          </li>
        ))}
      </ul>
      {said && <p style={quote}>The minutes, {said.note}: &ldquo;{said.quote}&rdquo;</p>}
    </li>
  )
}
