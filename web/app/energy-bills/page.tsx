import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { HELP, LEGISLATORS, LIPA_2025, LONG_ISLAND, NEWS, Q, REPORT, SUGGESTIONS, type QuoteKey } from '../../lib/energy-bills'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-text-strong)', fontSize: 17 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 8 } as const
const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const th = { textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--rbl-border)', color: 'var(--rbl-text-strong)', fontWeight: 700, verticalAlign: 'bottom' } as const
const td = { padding: '8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const
const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const Quote = ({ k }: { k: QuoteKey }) => <>“{Q[k].text}” <span style={help}>(page {Q[k].page})</span></>

export const metadata = {
  title: 'Energy Bills',
  description: 'What the State Comptroller’s December 2026 report found about utility bills, what it means for Riverhead’s LIPA and National Grid customers, and steps Riverhead’s Assembly member and others in Albany could take to lower costs for ratepayers.',
}

export default function EnergyBillsPage() {
  return (
    <PageShell contents
      title="Energy bills and what Albany could do"
      subtitle="Read what the State Comptroller found about rising utility bills, what it means for Riverhead households, and steps the Legislature could take."
    >
      <PlainCallout
        tips={[
          { label: 'LIPA', text: 'it stands for the Long Island Power Authority, the State authority that owns Riverhead’s electric system. PSEG Long Island runs it under contract.' },
          { label: 'Delivery charge', text: 'this is the part of a bill that pays for poles, wires and pipes, as opposed to the energy itself.' },
          { label: 'Ratepayer', text: 'the word means anyone who pays a utility bill.' },
        ]}
      >
        In December 2026 the State Comptroller reported that New Yorkers are using less energy and paying more for it, mostly because
        delivery costs have grown. Most of the report’s reforms are aimed at the Public Service Commission. Riverhead’s electricity comes
        from LIPA, which the Commission does not regulate, so those reforms would not reach a Riverhead electric bill unless the Legislature
        extends them. Below are the report’s findings in its own words, the Long Island figures, and suggestions for Riverhead’s Assembly
        member and others in Albany. The suggestions are this site’s, drawn from the report.
      </PlainCallout>

      <section style={card} aria-labelledby="found">
        <h2 id="found" style={h2}>What the Comptroller found</h2>
        <ul style={list}>
          <li><Quote k="rank" /></li>
          <li><Quote k="lessMore" /></li>
          <li><Quote k="delivery" /></li>
          <li><Quote k="arrears" /> As a result, <Quote k="terminations" /></li>
          <li><Quote k="opaque" /></li>
        </ul>
        <p style={{ ...help, margin: 0 }}>
          From the <a href={REPORT.url} style={link}>{REPORT.title}</a> ({REPORT.by}, {REPORT.date}). The Comptroller’s{' '}
          <a href={REPORT.release} style={link}>press release</a> summarizes it.
        </p>
      </section>

      <section style={card} aria-labelledby="li">
        <h2 id="li" style={h2}>What it means on Long Island</h2>
        <div data-scroll-region role="region" tabIndex={0} aria-label="Long Island bill increases, 2015 to 2025" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, minWidth: 520 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>Change in the average monthly residential bill, 2015 to 2025 (the report’s Figure 10, page 18)</caption>
            <thead><tr><th scope="col" style={th}>Utility</th><th scope="col" style={{ ...th, textAlign: 'right' }}>Increase</th><th scope="col" style={{ ...th, textAlign: 'right' }}>More each month</th><th scope="col" style={{ ...th, textAlign: 'right' }}>More each year</th></tr></thead>
            <tbody>
              {LONG_ISLAND.map((r) => (
                <tr key={r.utility}><th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{r.utility}</th><td style={num}>{r.pct}%</td><td style={num}>{money(r.monthly)}</td><td style={num}>{money(r.yearly)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul style={{ ...list, marginTop: 12 }}>
          <li>A typical LIPA household paid about {money(LIPA_2025)} a month for electricity in 2025, the third highest of the State’s major utilities. <Quote k="understate" /></li>
          <li>Delivery is the largest part of the bill everywhere, though LIPA’s share is the lowest: <Quote k="lipaShare" /></li>
          <li>Surcharges for the State’s climate programs <Quote k="clcpa" /></li>
          <li>National Grid’s Long Island gas customers have kept up best with their bills. <Quote k="gridLiArrears" /></li>
          <li>A proposed gas pipeline would add to Long Island gas bills if built: <Quote k="nese" /></li>
          <li>LIPA pays local taxes through payments in lieu of taxes, and <Quote k="pilot" /></li>
        </ul>
        <p style={{ ...prose, marginBottom: 0 }}>
          The report also adds a Long Island figure for gas and electricity together. This page leaves it out because it does not equal the
          two rows above added together. Who runs the electric system matters most here: <Quote k="lipaRun" /> <Quote k="notPsc" />
        </p>
      </section>

      <section style={card} aria-labelledby="done">
        <h2 id="done" style={h2}>What the State has already done</h2>
        <p style={prose}>The report credits measures in the 2026 State budget (the State’s 2027 fiscal year), among them:</p>
        <ul style={list}>
          <li><Quote k="relief" /></li>
          <li><Quote k="lobbying" /></li>
          <li>An energy affordability index the Public Service Commission must weigh in rate cases. The report asks that it count <Quote k="index" /></li>
        </ul>
        <p style={{ ...help, margin: 0 }}>The report does not say which of these measures reach LIPA. That is the first question below.</p>
      </section>

      <section style={card} aria-labelledby="suggest">
        <h2 id="suggest" style={h2}>Suggestions for the Assembly</h2>
        <p style={prose}>
          This is this site’s reading of the report, offered to Riverhead’s representatives and any legislator working on the issue. It is
          not the Comptroller’s list, and none of it is a finding that anyone has done wrong. Each suggestion quotes the part of the report
          it rests on.
        </p>
        <div style={grid}>
          {SUGGESTIONS.map((s) => (
            <div key={s.title} style={inner}>
              <h3 style={h3}>{s.title}</h3>
              <p style={{ ...prose, fontSize: 15 }}>{s.why}</p>
              <p style={{ ...prose, fontSize: 15 }}><strong>The ask:</strong> {s.ask}</p>
              {s.local && <p style={{ ...prose, fontSize: 15 }}>{s.local} See <a href={`${base}/ida/`} style={link}>IDA tax breaks</a> and <a href={`${base}/epcal/`} style={link}>EPCAL</a>.</p>}
              <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6, color: 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.5 }}>
                {s.quotes.map((k) => <li key={k}><Quote k={k} /></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section style={card} aria-labelledby="who">
        <h2 id="who" style={h2}>Who to ask</h2>
        <ul style={list}>
          <li><strong>Riverhead’s Assembly member.</strong> All of Riverhead is in the 2nd Assembly District, represented by {LEGISLATORS.assembly.member}.</li>
          <li><strong>Riverhead’s State Senator.</strong> Riverhead is in the 1st Senate District, represented by {LEGISLATORS.senate.member}.</li>
          {LEGISLATORS.chairs.map((c) => <li key={c.committee}><strong>{c.chair}</strong> chairs the {c.committee}.</li>)}
        </ul>
        <p style={{ ...help, margin: 0 }}>
          Districts are from the Suffolk County Board of Elections’ results for Riverhead’s election districts, as shown on the{' '}
          <a href={`${base}/election-map/`} style={link}>Election Map</a>. Chairs are from the Assembly’s <a href={LEGISLATORS.committees} style={link}>committee list</a>.
          This site has not confirmed the November 2026 district-wide results, so check who holds each seat after January 1, 2027.
        </p>
      </section>

      <section style={card} aria-labelledby="help">
        <h2 id="help" style={h2}>Help paying a bill now</h2>
        <p style={prose}>The report lists these programs. <Quote k="eap" /></p>
        <ul style={list}>
          {HELP.map((h) => <li key={h.url}><a href={h.url} style={link}>{h.name}</a>: {h.what}</li>)}
        </ul>
      </section>

      <p style={{ ...help, margin: '0 0 16px' }}>
        Sources: the Comptroller’s <a href={REPORT.url} style={link}>report</a> and <a href={REPORT.release} style={link}>press release</a>;
        this site’s election data; the Assembly’s committee list; and news coverage,{' '}
        {NEWS.map((n) => <a key={n.url} href={n.url} style={link}>{n.title}</a>)}.
        Page numbers are pages of the report’s PDF file.
      </p>
    </PageShell>
  )
}
