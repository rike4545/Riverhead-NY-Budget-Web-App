import PageShell from '../../components/PageShell'
import PayLookup from '../../components/PayLookup'
import PlainCallout from '../../components/PlainCallout'
import LineChart from '../../components/charts/LineChart'
import {
  AHEAD, ALL, BARS, BY_KIND, CHECKED, CONTRACTS, COUNCIL, EVEN, JOBS, LIST, LISTED, LOOKUP, MANAGERS, NOT_COMPARED, NOW, PEOPLE, PRICES, SERIES,
  START, SUPERVISOR, SUPERVISOR_OFFICE, WORTH, YEARS, priceRise, worth,
} from '../../lib/pay-and-inflation'
import { ended } from '../../lib/ended'
import { ELECTED_2027 } from '../../lib/raises-2027'

// Has Town pay kept up with prices? Every 2026 salary beside what the same job paid in 2019, in 2026 dollars
// (lib/pay-and-inflation.ts). The answer first, then a lookup, which jobs lost most and when, whether the Town saves money by
// it, why most people are ahead when their jobs are not, what is agreed next, and how it was all worked out.
// The page is its own "adjust for inflation", so its amounts are marked data-dollars="none" and that button leaves them alone.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5, maxWidth: '75ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 8 } as const
const th = { textAlign: 'right', padding: '6px 8px', borderBottom: '1px solid var(--rbl-border)', fontWeight: 700, color: 'var(--rbl-text-strong)' } as const
const td = { padding: '8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const four = (n: number) => usd(Number(n.toPrecision(4)))
const millions = (n: number, places = 1) => `$${(n / 1e6).toFixed(places)} million`
const pct = (n: number, places = 0) => `${(Math.abs(n) * 100).toFixed(places)}%`
const signed = (n: number, places = 1) => `${n < 0 ? '−' : '+'}${pct(n, places)}`
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const say = (n: number) => words[n] ?? String(n)
const say1 = (n: number) => say(n).replace(/^./, (c) => c.toUpperCase())
const packet = (c: { event: number; file: number }) => `https://riverheadny.portal.civicclerk.com/event/${c.event}/files/agenda/${c.file}`

const rise = worth(START) - 1
const more = LIST.now.salaries - LIST.then.salaries
const grew = LIST.now.pay - LIST.then.pay
const why = (note: string) => NOT_COMPARED.filter((s) => s.note === note).length
const reasons = Array.from(new Set(NOT_COMPARED.map((s) => s.note!))).map((note) => ({ note, count: why(note) })).sort((a, b) => b.count - a.count)
const LINES: Record<string, { label: string; color: string }> = {
  civilian: { label: 'Civilian staff', color: 'var(--rbl-series-blue)' },
  officer: { label: 'Police officer, top step', color: 'var(--rbl-series-gold)' },
  sergeant: { label: 'Police sergeant', color: 'var(--rbl-series-teal)' },
  council: { label: 'Council member', color: 'var(--rbl-series-violet)' },
}
const [mostLost, mostGained] = [Math.min(...BARS.map((b) => b.change)), Math.max(...BARS.map((b) => b.change), 0)]
const zero = (-mostLost / (mostGained - mostLost)) * 100

export const metadata = {
  title: 'Pay and inflation: has Town pay kept up with prices?',
  description: `Every salary on the Town of Riverhead’s ${NOW} list beside what the same job paid in ${START}, in today’s dollars: which jobs buy less now, which buy more, and whether the Town is saving money.`,
}

export default function PayAndInflationPage() {
  return (
    <PageShell contents
      title="Has Town pay kept up with prices?"
      subtitle={`Every salary on the Town’s ${NOW} list beside what the same job paid in ${START}, in today’s dollars: which jobs buy less now, which buy more, and whether the Town is saving money.`}
    >
      <div data-dollars="none">
        <PlainCallout
          tips={[
            { label: 'In today’s dollars', text: `what the ${START} pay would be if it had risen as fast as prices. Something that cost $1,000 then costs about ${usd(1000 * worth(START))} now.` },
            { label: 'The job', text: 'the same step, rank, office or title, whoever holds it.' },
            { label: 'About even', text: `within ${EVEN * 100}% of keeping up with prices.` },
            { label: 'Pay', text: 'the yearly base salary the Board sets. Overtime, longevity and other pay are not in it.' },
          ]}
        >
          <p style={{ margin: '0 0 10px' }}>
            <strong>The jobs: mostly not.</strong> Prices in the New York area are up {pct(rise)} since {START}. Of the {JOBS.count} jobs that can be
            compared, <strong>{JOBS.less} pay less</strong> than they did once inflation is counted. Another {JOBS.even} are about even and {JOBS.more} pay more.
          </p>
          <p style={{ margin: '0 0 10px' }}>
            <strong>The people: mostly yes.</strong> Of {PEOPLE.all.count} people, {PEOPLE.all.more} can buy more than they could with their first
            salary on file, mostly because they moved up steps or were promoted.
          </p>
          <p style={{ margin: 0 }}>
            <strong>The Town: a saving on each job, but not on the total.</strong> Pay that had kept up would cost about {millions(ALL.saved)} more a
            year. But the Town’s list has grown by {more} salaries, so the whole list costs {millions(grew)} a year more than in {START}, after inflation.
          </p>
        </PlainCallout>
      </div>

      <section style={card} aria-labelledby="look-up" data-dollars="none">
        <h2 id="look-up" style={h2}>Look up a salary</h2>
        <PayLookup rows={LOOKUP} worth={WORTH} start={START} now={NOW} even={EVEN} />
      </section>

      <section style={card} aria-labelledby="which-jobs" data-dollars="none">
        <h2 id="which-jobs" style={h2}>Elected offices lost the most, police sergeants and lieutenants the least</h2>
        <p style={prose}>How much more or less each job’s {NOW} pay buys than its {START} pay did.</p>
        <ul className="pi-bars">
          {BARS.map((b) => (
            <li key={b.label}>
              <span>{b.label}{b.note && <small>{b.note}</small>}</span>
              <span className="pi-plot" aria-hidden="true" style={{ '--zero': `${zero}%` } as React.CSSProperties}>
                <i
                  className={b.change < 0 ? 'is-less' : undefined}
                  style={{ left: `${b.change < 0 ? zero + (b.change / (mostGained - mostLost)) * 100 : zero}%`, width: `${Math.max((Math.abs(b.change) / (mostGained - mostLost)) * 100, 0.6)}%` }}
                />
              </span>
              <strong>{signed(b.change)}</strong>
            </li>
          ))}
        </ul>
        <p style={{ ...help, margin: '14px 0 0' }}>
          The Supervisor’s office pays {usd(SUPERVISOR_OFFICE)} in {NOW}. Supervisor Halpin took {usd(SUPERVISOR.pay)}, which buys {pct(SUPERVISOR.change)} less than
          the office’s {usd(SUPERVISOR.then)} did in {START}. Managers’ pay is set one person at a time, so it runs from {pct(MANAGERS.lowest.change)} less
          ({MANAGERS.lowest.title}) to {pct(MANAGERS.highest.change)} more ({MANAGERS.highest.title}).
        </p>
      </section>

      <section style={card} aria-labelledby="when" data-dollars="none">
        <h2 id="when" style={h2}>Most of the ground was lost in 2021 and 2022</h2>
        <p style={prose}>
          Prices in 2022 were {pct(priceRise(2022), 1)} higher than the year before. Civilian pay rose 0.25% that year and police pay 2%. The 2023 contracts won some of it back:
          5% plus $1,500 for civilian staff and 6% for police. A council member’s salary stayed at {usd(COUNCIL.then)} from {START} through 2024.
        </p>
        <LineChart
          title={`What four jobs’ pay buys, with ${START} as 100`}
          lede={`At 100 the pay buys what it did in ${START}. Below 100 it buys less.`}
          categories={YEARS.map(String)}
          series={SERIES.map((s) => ({ ...LINES[s.id], values: s.values }))}
          format={(n) => n.toFixed(0)}
          zeroBaseline={false}
          yTicks={5}
          mark={{ value: 100, label: 'Keeping up with prices' }}
          height={280}
          source={`Riverhead Town Board salary lists and union contracts, with ${PRICES.source} prices for the New York area.`}
        />
      </section>

      <section style={card} aria-labelledby="saving" data-dollars="none">
        <h2 id="saving" style={h2}>Is the Town saving money?</h2>
        <p style={prose}>
          On each job, yes. The {ALL.jobs} jobs would cost {millions(ALL.then)} a year if their pay had kept up with prices. They cost {millions(ALL.now)}, which
          is <strong>{millions(ALL.saved, 2)} a year less</strong>. Civilian staff account for {four(BY_KIND.civilian.saved)} of that, police
          for {four(BY_KIND.police.saved)} and elected offices for {four(BY_KIND.elected.saved)}. Managers together
          got {four(-BY_KIND.manager.saved)} more than prices would have given them.
        </p>
        <p style={prose}>
          On the total, no. The January list had {LIST.then.salaries} salaries in {START} and has {LIST.now.salaries} now. The whole list
          costs {millions(grew)} a year more, after inflation.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', maxWidth: 680, borderCollapse: 'collapse', fontSize: 15 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>Yearly base pay, in {NOW} dollars</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}><span className="rbl-sr-only">What is counted</span></th>
                <th scope="col" style={th}>{START}</th>
                <th scope="col" style={th}>{NOW}</th>
                <th scope="col" style={th}>Change</th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: `The ${ALL.jobs} jobs compared`, note: `At ${START} pay, then at ${NOW} pay`, then: ALL.then, now: ALL.now },
                { name: 'The whole list', note: `${LIST.then.salaries} salaries, then ${LIST.now.salaries}`, then: LIST.then.pay, now: LIST.now.pay },
                { name: 'The average salary', note: 'On the whole list. More officers on the lower steps also pull it down.', then: LIST.then.pay / LIST.then.salaries, now: LIST.now.pay / LIST.now.salaries },
              ].map((r) => (
                <tr key={r.name}>
                  <th scope="row" style={{ ...td, textAlign: 'left', color: 'var(--rbl-text-strong)', fontWeight: 700 }}>{r.name}<span style={{ ...help, display: 'block', fontWeight: 400 }}>{r.note}</span></th>
                  <td data-label={START} style={num}>{four(r.then)}</td>
                  <td data-label={NOW} style={num}>{four(r.now)}</td>
                  <td data-label="Change" style={num}><strong>{signed(r.now / r.then - 1)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...prose, margin: '14px 0 0' }}>
          This is base pay only. <a href={`${base}/payroll/`} style={link}>Overtime and other pay</a>, health insurance, pensions and
          other <a href={`${base}/fringe-benefits/`} style={link}>benefits</a> come on top, so the Town’s whole cost of staff is higher. There is also a risk to
          weigh: when pay falls behind prices, it can get harder to hire people and keep them. These lists can’t show whether that has happened here.
        </p>
      </section>

      <section style={card} aria-labelledby="people" data-dollars="none">
        <h2 id="people" style={h2}>Why most people are ahead when their jobs aren’t</h2>
        <p style={prose}>
          A contract’s raise lifts every step. A person can also climb. Most civilian staff move up half a step each January, and a police officer
          climbs from the Academy rate to the top step over six years. Promotions add to that.
        </p>
        <div className="pi-pair">
          <div>
            <strong>{PEOPLE.moved.count} people changed step, rank or job</strong>
            <p>Half of them buy at least {pct(PEOPLE.moved.median)} more than they did in {START}.</p>
          </div>
          <div>
            <strong>{PEOPLE.stayed.count} people stayed where they were</strong>
            <p>Most were at the top police step already. Half of them buy at least {pct(PEOPLE.stayed.median)} less than they did in {START}.</p>
          </div>
        </div>
        <p style={{ ...help, margin: '12px 0 0' }}>The {PEOPLE.sinceStart} people who are on both the {START} and the {NOW} list.</p>
      </section>

      <section style={card} aria-labelledby="next" data-dollars="none">
        <h2 id="next" style={h2}>The next contracts keep up only if prices slow down</h2>
        <p style={prose}>
          Civilian staff get {AHEAD.civilian.terms.map((t, i, all) => `${i ? (i === all.length - 1 ? ' and ' : ', ') : ''}${+(t.pct * 100).toFixed(2)}%${t.flat ? ` plus ${usd(t.flat)}` : ''} in ${t.year}`).join('')}.
          Police get 3.75% a year from {NOW + 1} to {AHEAD.police.until}, plus $500 in {NOW + 1}. Both work out to a little under 4% a year, so they
          break even if prices rise about {pct(AHEAD.civilian.breakEven, 1)} a year for civilian staff and {pct(AHEAD.police.breakEven, 1)} for police.
          Prices in {NOW} were {pct(priceRise(NOW), 1)} higher than in {NOW - 1}, and in {NOW - 1} they were {pct(priceRise(NOW - 1), 1)} higher than in {NOW - 2}.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', maxWidth: 680, borderCollapse: 'collapse', fontSize: 15 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>What the agreed pay would buy, compared with {NOW}</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>If prices rise</th>
                <th scope="col" style={th}>A middle civilian salary by {AHEAD.civilian.until}</th>
                <th scope="col" style={th}>A top-step officer by {AHEAD.police.until}</th>
              </tr>
            </thead>
            <tbody>
              {[0.02, 0.03, 0.04, 0.05].map((r) => (
                <tr key={r}>
                  <th scope="row" style={{ ...td, textAlign: 'left', color: 'var(--rbl-text-strong)', fontWeight: 700 }}>{pct(r)} a year</th>
                  {[{ at: AHEAD.civilian.at(r), label: 'Civilian' }, { at: AHEAD.police.at(r), label: 'Officer' }].map((x) => (
                    <td key={x.label} data-label={x.label} style={num}>{pct(x.at, 1)} {x.at < 0 ? 'less' : 'more'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...help, margin: '12px 0 0' }}>
          This only does the sums. Nobody knows how fast prices will rise. The middle civilian salary is {usd(AHEAD.civilian.pay)}. No raise was proposed for elected
          offices in {NOW + 1}: the {ELECTED_2027.source} lists each salary at its {NOW} amount.
        </p>
      </section>

      <section style={{ ...card, marginBottom: 0 }} aria-labelledby="how" data-dollars="none">
        <h2 id="how" style={h2}>How this was worked out</h2>
        <ul style={list}>
          <li>
            <strong>Why {START}.</strong> It is the first year on file when every union’s pay was settled. The January 2018 list still had police at
            2015 pay: their contract had run out, and the next one wasn’t approved until October 2018. Starting there would make police pay look level
            with prices.
          </li>
          <li>
            <strong>Civilian staff.</strong> The lists give each person’s pay group and step. Each {NOW} salary was carried back through the yearly
            raises to what the same step paid in {START}. {CHECKED.confirmed} of the {CHECKED.carriedBack} could also be checked against the 2018 and 2019
            lists directly, and all {CHECKED.confirmed} matched. The old lists have too few entries to check the rest that way.
          </li>
          <li>
            <strong>Police.</strong> The same step or rank on each list. The {NOW} salaries match the contracts to the cent, with
            the {usd(2550)} for wearing body cameras that is now part of an officer’s base pay ({usd(2620)} for sergeants and lieutenants).
          </li>
          <li>
            <strong>Elected offices and managers.</strong> The same office or title. A manager’s title is compared only if one person held it in {START}.
          </li>
          <li>
            <strong>Late raises.</strong> The January 2019 and January 2023 lists came out before contracts that raised that year’s pay. The raises are
            added here, so no one’s first salary looks smaller than it was.
          </li>
          <li>
            <strong>Not compared.</strong> {NOT_COMPARED.length} of the {LISTED} salaries:
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {reasons.map((r) => <li key={r.note}>{say1(r.count)}: {r.note.charAt(0).toLowerCase() + r.note.slice(1)}</li>)}
            </ul>
          </li>
          <li>
            <strong>Prices.</strong> The <a href={PRICES.url} style={link}>{PRICES.source}’ Consumer Price Index</a> for the New York area, which includes
            Suffolk County: {PRICES.then.toFixed(1)} for {START} and {PRICES.now.toFixed(1)} for {NOW}, {PRICES.months}.
          </li>
          <li>
            <strong>The lists.</strong> The Town Board’s <a href={`${base}/payroll/`} style={link}>January salary resolutions</a>. A raise given to one person in
            the middle of a year shows up the next January. The sewer district isn’t on the {NOW - 1} or {NOW} list, so its staff are left out of the totals for
            every year.
          </li>
        </ul>
        <details className="pi-contracts">
          <summary>The contracts behind the raises</summary>
          <ul>
            {CONTRACTS.map((c) => (
              <li key={c.resolution}>
                <strong>{c.union}, {c.years}.</strong> {c.did}
                <span>“{ended(c.words)}” <a href={packet(c)} style={link}>Resolution {c.resolution}</a>, {longDate(c.approved)}, packet page {c.page}.</span>
              </li>
            ))}
          </ul>
          <p>
            CSEA is the civilian staff’s union. The PBA is the officers’ and detectives’, and the SOA the sergeants’ and lieutenants’. The percentages for
            civilian staff from {START} to 2025 come from comparing the Town’s lists, which match them to the cent. The packets don’t print them.
          </p>
        </details>
      </section>
    </PageShell>
  )
}
