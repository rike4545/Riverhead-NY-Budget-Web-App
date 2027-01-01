import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import {
  CALENDAR, CHECKED, DATES, INDEPENDENT_CAP, NOT_ON_BALLOT_2027, ON_BALLOT_2027, SIGNATURES, SOURCES, STEPS, TRANSITION, seatCount,
  fmt, independentSignaturesFor,
} from '../../lib/run-for-office'
import map from '../../public/data/elections/riverhead-map.json'

type Election = { date: string; official: boolean; asOf: string; contests: { key: string; total: number }[] }
const election2026 = (map as unknown as { elections: Election[] }).elections.find((e) => e.date === '2026-11-03')!
/** Votes for Governor in Riverhead on November 3, 2026, write-ins included; blank and void ballots are not counted. */
const governorVotes = election2026.contests.find((c) => c.key === 'governor-2026')!.total
const independentSignatures = independentSignaturesFor(governorVotes)
const governorCount = {
  official: election2026.official,
  asOf: new Date(election2026.asOf).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }),
}

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-text-strong)', fontSize: 17 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const th = { textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--rbl-border)', color: 'var(--rbl-text-strong)', fontWeight: 700, verticalAlign: 'bottom' } as const
const td = { padding: '8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const words: Record<number, string> = { 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine' }
const n = (x: number) => x.toLocaleString('en-US')

export const metadata = {
  title: 'Running for Town office',
  description: 'What it takes to run for a Town-wide office in Riverhead: who qualifies, the seats on the November 2027 ballot, how many petition signatures are needed, and the steps and dates from petition to Election Day.',
}

export default function RunForOfficePage() {
  return (
    <PageShell contents
      title="Running for Town office in 2027"
      subtitle="Find out who can run, which seats are on the ballot, how many signatures a petition needs, and the steps from the first signature to Election Day."
    >
      <PlainCallout
        tips={[
          { label: 'Designating petition', text: 'this is the petition that puts a candidate on a party’s line. Only voters enrolled in that party may sign it.' },
          { label: 'Independent petition', text: 'it is the petition that puts a candidate on a line of their own. Any registered voter in Riverhead may sign it.' },
          { label: 'Enrolled voter', text: 'the term means a registered voter who chose a party when registering.' },
        ]}
      >
        {words[seatCount] ?? seatCount} Town seats are on the ballot on {fmt(DATES.general)}: two Council seats, the Town Clerk, the Receiver of Taxes,
        two Assessors and one Town Justice. Most candidates reach the ballot by petition. A party’s petition needs signatures from
        five percent of that party’s enrolled voters in Riverhead. An independent petition needs about {n(independentSignatures)}.
        Party petitioning starts {fmt(DATES.signFrom)}. This page sets out the rules and where each comes from. It is a summary of
        State law, not legal advice. Confirm the details and dates with the Suffolk County Board of Elections before relying on them.
      </PlainCallout>

      <section style={card} aria-labelledby="seats">
        <h2 id="seats" style={h2}>The seats on the November 2027 ballot</h2>
        <p style={prose}>
          Each of these seats was last filled in November 2023 for four years, so its term ends December 31, 2027. New York’s 2023
          law moving town elections to even-numbered years gives most of them a one-time three-year term, so that the next election
          for them falls in 2030. The law says that when a term ends in an odd year, “{TRANSITION.quote}” ({TRANSITION.source}).
          The general election before November 2027 is November 2026, so a four-year term counted from then ends December 31, 2030.
        </p>
        <div data-scroll-region style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>Town seats on the November 2027 ballot, and the term the winner gets</caption>
            <thead><tr><th scope="col" style={th}>Office</th><th scope="col" style={th}>Seats</th><th scope="col" style={th}>Held now by</th><th scope="col" style={th}>The 2027 winner serves</th></tr></thead>
            <tbody>
              {ON_BALLOT_2027.map((s) => (
                <tr key={s.office}>
                  <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{s.office}</th>
                  <td data-label="Seats" style={td}>{s.seats}</td>
                  <td data-label="Held now by" className="rbl-stack-prose" style={td}>{s.holder}<div style={help}>Elected {s.lastElected}</div></td>
                  <td data-label="The 2027 winner serves" className="rbl-stack-prose" style={td}>{s.newTerm}<div style={help}>{s.why}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 style={{ ...h3, marginTop: 16 }}>Not on the 2027 ballot</h3>
        <ul style={{ ...prose, paddingLeft: 20, display: 'grid', gap: 6 }}>
          {NOT_ON_BALLOT_2027.map((o) => <li key={o.office}><strong>{o.office}.</strong> {o.why}</li>)}
        </ul>
        <p style={{ ...help, margin: 0 }}>
          The 2025 and 2026 races are from the Suffolk County Board of Elections’ results, on this site’s{' '}
          <a href={`${base}/election-map/`} style={link}>election map</a>. The Council seats’ 2023 election is on the{' '}
          <a href={`${base}/board-elections/`} style={link}>Board election results</a> page. The 2023 Clerk, Receiver, Assessor and
          Justice results are as RiverheadLOCAL reported them; the County’s 2023 results page could not be read for this page. The
          four-year terms of the Clerk and Receiver are stated in the Town’s audited financial statements. Town justices keep
          their odd-year elections because the law exempts “{TRANSITION.exemption}” ({TRANSITION.exemptionSource}). The Town’s own
          2024 local law on odd-year elections, and the court case over the State law, are covered on the{' '}
          <a href={`${base}/election-law-case/`} style={link}>election law case</a> page.
        </p>
      </section>

      <section style={card} aria-labelledby="signatures">
        <h2 id="signatures" style={h2}>How many signatures</h2>
        <div style={grid}>
          <div style={inner}>
            <h3 style={h3}>On a party’s line</h3>
            <p style={prose}>{SIGNATURES.party.rule}</p>
            <p style={prose}>The law: “{SIGNATURES.party.quote}” ({SIGNATURES.party.source}).</p>
            <p style={prose}>{SIGNATURES.party.cap}</p>
            <p style={{ ...help, margin: 0 }}>{SIGNATURES.party.blank}</p>
          </div>
          <div style={inner}>
            <h3 style={h3}>On an independent line</h3>
            <p style={{ ...prose, fontSize: 28, fontWeight: 700, color: 'var(--rbl-title)', margin: '0 0 4px' }}>About {n(independentSignatures)}</p>
            <p style={prose}>{SIGNATURES.independent.rule}</p>
            <p style={prose}>
              Riverhead cast {n(governorVotes)} votes for Governor on November 3, 2026, and five percent of that is {n(independentSignatures)}.
              The {n(INDEPENDENT_CAP)} cap does not come into play.
            </p>
            <p style={{ ...help, margin: 0 }}>
              The law: “{SIGNATURES.independent.quote}” ({SIGNATURES.independent.source}).{' '}
              {governorCount.official
                ? 'The vote count is the Board of Elections’ certified result.'
                : `The vote count is the Board of Elections’ unofficial count as of ${governorCount.asOf}, so the final number may differ slightly once the result is certified.`}
            </p>
          </div>
        </div>
      </section>

      <section style={card} aria-labelledby="dates">
        <h2 id="dates" style={h2}>The 2027 dates</h2>
        <p style={prose}>
          These dates are worked out from the rules in the Election Law. The State Board of Elections publishes the official
          calendar each year; check it, and the County Board, before relying on any date here.
        </p>
        <div data-scroll-region style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>Dates for the 2027 Town election, and the rule each comes from</caption>
            <thead><tr><th scope="col" style={th}>What</th><th scope="col" style={th}>When</th><th scope="col" style={th}>Rule</th></tr></thead>
            <tbody>
              {CALENDAR.map((c) => (
                <tr key={c.what}><th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{c.what}</th><td data-label="When" style={td}>{c.when}</td><td data-label="Rule" className="rbl-stack-prose" style={{ ...td, ...help }}>{c.rule}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={card} aria-labelledby="steps">
        <h2 id="steps" style={h2}>The steps, in order</h2>
        <ol style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 14, maxWidth: '75ch' }}>
          {STEPS.map((s) => (
            <li key={s.title} style={{ color: 'var(--rbl-text-body)' }}>
              <h3 style={h3}>{s.title}</h3>
              {s.body.map((p) => <p key={p.slice(0, 40)} style={prose}>{p}</p>)}
              <p style={{ ...help, margin: 0 }}>
                {s.source}
                {s.href && <>. <a href={`${base}${s.href.path}`} style={link}>{s.href.label}</a></>}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section style={card} aria-labelledby="sources">
        <h2 id="sources" style={h2}>Sources</h2>
        <ul style={{ ...prose, paddingLeft: 20, display: 'grid', gap: 6 }}>
          {SOURCES.map((s) => <li key={s.url}><a href={s.url} style={link}>{s.label}</a></li>)}
        </ul>
        <p style={{ ...help, margin: 0 }}>Statutes read {CHECKED}. A plain-English summary of the law, not legal advice.</p>
      </section>
    </PageShell>
  )
}
