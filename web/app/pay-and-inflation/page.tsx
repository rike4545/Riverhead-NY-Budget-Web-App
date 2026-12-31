import PageShell from '../../components/PageShell'
import PayLookup from '../../components/PayLookup'
import PayScale from '../../components/PayScale'
import PlainCallout from '../../components/PlainCallout'
import LineChart from '../../components/charts/LineChart'
import {
  AHEAD, ALL, BARS, BY_KIND, CHECKED, CONTRACTS, COUNCIL, EVEN, HOURLY, HOURS, JOBS, LIST, LISTED, LOOKUP, MANAGERS, NEXT, NEXT_LOOKUP, NOT_COMPARED, NOW,
  PEOPLE, PRICES, RUNGS, SCALE_LINK, SCALES, SERIES, START, SUPERVISOR, SUPERVISOR_OFFICE, WORTH, YEARS, perHour, priceRise, worth,
} from '../../lib/pay-and-inflation'
import { ended } from '../../lib/ended'
import { isAhead, statusWithVerb, watched } from '../../lib/watched-resolutions'

// Has Town pay kept up with prices? Every 2026 salary beside what the same job paid in 2019, in 2026 dollars
// (lib/pay-and-inflation.ts). The answer first, then a lookup, which jobs lost most and when, whether the Town saves money by
// it, why most people are ahead when their jobs are not, what the draft 2027 lists would pay, what is agreed after that, every
// step of the pay scales, and how it was all worked out. The 2027 lists' vote comes from lib/watched-resolutions.ts.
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
const votes = { lists: watched('salary-lists-2027'), raises: watched('salary-raises-2027') }
const ahead = isAhead(votes.lists)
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
          <p style={{ margin: '10px 0 0' }}>
            <strong>{NEXT.year}: much the same.</strong> {ahead ? `The salary lists the Board votes on ${longDate(NEXT.meeting).replace(/, \d{4}$/, '')} would give` : `The ${NEXT.year} salary lists give`} most
            jobs a little less than the {pct(NEXT.rise, 1)} prices rose in {NOW}, and elected offices no raise. <a href="#next-year" style={link}>See the {NEXT.year} raises</a>.
          </p>
        </PlainCallout>
      </div>

      <section style={card} aria-labelledby="look-up" data-dollars="none">
        <h2 id="look-up" style={h2}>Look up a salary</h2>
        <PayLookup rows={LOOKUP} next={NEXT_LOOKUP} worth={WORTH} hours={HOURS} start={START} now={NOW} even={EVEN} rise={NEXT.rise} status={statusWithVerb(votes.lists, true)} />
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
          weigh: when pay falls behind prices, it can get harder to hire people and keep them. The Town gives that need as its reason
          for <a href="#next-year" style={link}>extra raises in {NEXT.year}</a> in three departments.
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

      <section style={card} aria-labelledby="next-year" data-dollars="none">
        <h2 id="next-year" style={h2}>Most {NEXT.year} raises are a little smaller than the rise in prices</h2>
        <p style={prose}>
          The Board’s salary lists for {NEXT.year} {statusWithVerb(votes.lists, true)}. These figures are from the <a href={packet(NEXT)} style={link}>draft
          agenda</a> the Town published on {longDate(NEXT.published)}, so a final list could differ. Prices in {NOW} were {pct(NEXT.rise, 1)} higher than in {NOW - 1}.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', maxWidth: 760, borderCollapse: 'collapse', fontSize: 15 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>What the lists add to each job’s pay</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>Who</th>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>Raise</th>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>More than {pct(NEXT.rise, 1)}?</th>
              </tr>
            </thead>
            <tbody>
              {[
                { who: 'Civilian staff', raise: `${NEXT.civilian.percent}% plus ${usd(NEXT.civilian.flat)}, which is ${pct(NEXT.civilian.low, 1)} to ${pct(NEXT.civilian.high, 1)}`, beats: `Only below about ${usd(Math.round(NEXT.civilian.below / 1000) * 1000)} a year` },
                { who: 'Police, up to lieutenant', raise: `3.75% plus $500, which is ${pct(NEXT.police.low, 1)} to ${pct(NEXT.police.high, 1)}`, beats: 'Only officers on the 1st and 2nd year steps' },
                { who: 'The police chief and captain, and the two water superintendents', raise: pct(NEXT.chief, 1), beats: 'Yes' },
                { who: `${NEXT.managers.jobs} other managers`, raise: pct(NEXT.managers.raise, 1), beats: 'No' },
                { who: 'The Legislative Secretary', raise: pct(NEXT.legislative, 1), beats: 'Yes' },
                { who: 'Elected offices, the Deputy Supervisor and the Supervisor’s secretary', raise: 'None', beats: 'No' },
              ].map((r) => (
                <tr key={r.who}>
                  <th scope="row" style={{ ...td, textAlign: 'left', color: 'var(--rbl-text-strong)', fontWeight: 700 }}>{r.who}</th>
                  <td data-label="Raise" style={td}>{r.raise}</td>
                  <td data-label={`More than ${pct(NEXT.rise, 1)}?`} style={td}>{r.beats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...prose, margin: '14px 0 12px' }}>
          So the gap since {START} would stay about where it is. Together these jobs pay {pct(NEXT.gap.now, 1)} less than in {START}, after inflation. If prices
          rise {pct(NEXT.rise, 1)} again in {NEXT.year}, that becomes {pct(NEXT.gap.then, 1)} less.
        </p>
        <p style={prose}>
          <strong>Most people get more than their job does,</strong> because they also move up a step. Of the {NEXT.people.both} people on both
          lists, {NEXT.people.keepUp} would get at least {pct(NEXT.rise, 1)}, {NEXT.people.less} would get less, and {NEXT.people.none} would get nothing. Half would
          get {pct(NEXT.people.median, 1)} or more.
        </p>
        <p style={prose}>
          <strong>{NEXT.extra.people} people would get a raise on top of the lists,</strong> about {four(NEXT.extra.cost)} a year in all. {NEXT.extra.moved} of them work in the
          highway department, buildings and grounds or the senior center, and would move up the pay scale. The Town’s reason is that
          it “{NEXT.extra.why.words.replace('the Town of Riverhead ', '')}.” Another {NEXT.extra.single} raises are for one person at a time; one of those people is in both groups. The
          largest are 7%, for a Town Engineer and the Payroll Supervisor. These raises {statusWithVerb(votes.raises, true)}.
        </p>
        <p style={{ ...prose, marginBottom: 0 }}>
          In all, {NEXT.whole.salaries} salaries would come to {millions(NEXT.whole.pay)}, {pct(NEXT.whole.change, 1)} more than in {NOW}. The Town’s fiscal statements
          say its approved {NEXT.year} budget covers them.
        </p>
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
          This only does the sums. Nobody knows how fast prices will rise. The middle civilian salary is {usd(AHEAD.civilian.pay)}.
        </p>
      </section>

      <section style={card} aria-labelledby="steps" data-dollars="none">
        <h2 id="steps" style={h2}>Every step on the pay scales</h2>
        <p style={prose}>
          Civilian staff are on one of four pay scales in their contract, with {RUNGS.groups} groups and {RUNGS.steps} steps in each. A job sets the group, and the step rises
          with time. Police have their own scales. Elected offices and managers have no steps. Pick a scale to see what each step pays a year and an
          hour, and how many people are on it.
        </p>
        <PayScale scales={SCALES} hours={HOURS} now={NOW} />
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
            <strong>Elected offices and managers.</strong> The same office or title. A manager’s title is compared only if one person held it in {START}. The
            sewer superintendent’s {START} pay came in two parts, which are added together.
          </li>
          <li>
            <strong>Pay by the hour.</strong> Yearly base pay over the hours in a work year: {HOURS[35].toLocaleString('en-US')} on a 35-hour week and {HOURS[40].toLocaleString('en-US')} on a 40-hour one,
            to four decimals, as the Town prints a rate. Town payroll says which week each person is on. Of the 16 hourly rates on the Town’s own water district
            list, 15 come out the same. The other is figured on {HOURS[35].toLocaleString('en-US')} hours, though payroll has that job on 40 hours a week. {HOURLY.count} salaries have an hourly rate, from {perHour(HOURLY.low.rate)} to {perHour(HOURLY.high.rate)}. The {HOURLY.elected} elected offices, the police chief and captain, and three managers have no set
            hours on record. Managers’ agreements set a shortest week and pay nothing extra for a longer one, so their real rate can be lower. The police
            officers’ contract schedules fewer days than a 40-hour week would, so <a href={`${base}/workforce-by-title/`} style={link}>an hour on duty</a> pays them more.
          </li>
          <li>
            <strong>Steps.</strong> The <a href={SCALE_LINK} style={link}>civilian contract</a> prints every step for {SCALES[0].years[0]} to {SCALES[0].years[SCALES[0].years.length - 1]} (packet pages 94 to 117). Every
            civilian salary on the {NOW} and draft {NEXT.year} lists is one of them, to within 5 cents. The police steps are in the contracts approved
            in November {NOW}.
          </li>
          <li>
            <strong>{NEXT.year}.</strong> Each civilian step on both lists goes up {NEXT.civilian.percent}% plus {usd(NEXT.civilian.flat)} to within 3 cents, and each police rate is the one in the
            approved contract. People are matched by name. {NEXT.whole.salaries - NEXT.people.both} on the {NEXT.year} lists weren’t on the {NOW} one.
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
            <strong>The lists.</strong> The Town Board’s <a href={`${base}/payroll/`} style={link}>January salary resolutions</a>, with every salary of $20,000 or
            more. Part-time and hourly pay and stipends are left out. A raise given to one person in the middle of a year shows up the next January.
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
            civilian staff from {START} to 2025 come from comparing the Town’s lists, which match them to within 30 cents. The packets don’t print them.
          </p>
        </details>
      </section>
    </PageShell>
  )
}
