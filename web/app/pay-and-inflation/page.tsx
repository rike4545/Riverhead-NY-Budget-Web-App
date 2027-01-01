import Fold from '../../components/Fold'
import PageShell from '../../components/PageShell'
import PayLookup from '../../components/PayLookup'
import PayScale from '../../components/PayScale'
import PlainCallout from '../../components/PlainCallout'
import LineChart from '../../components/charts/LineChart'
import {
  AHEAD, ALL, BARS, CHECKED, CONTRACTS, EVEN, GROWTH, HOURLY, HOURS, JOBS, LIST, LISTED, LOOKUP, LONG_YEARS, MANAGERS, NEXT, NEXT_LOOKUP, NOT_COMPARED, NOW,
  PEOPLE, PRICES, PRIVATE, PRIVATE_COST, RISES, ROSE, RUNGS, SCALE_LINK, SCALES, SINCE, START, SUPERVISOR, SUPERVISOR_OFFICE, WORTH, perHour, priceRise, worth,
} from '../../lib/pay-and-inflation'
import { ended } from '../../lib/ended'
import { isAhead, statusWithVerb, watched } from '../../lib/watched-resolutions'

// Has Town pay kept up with prices, and with raises at private companies? The answer first, then the raises side by side since
// 2019 and since 2009, a lookup, which jobs fell furthest behind, how people hired years ago have done, whether the Town saves
// money, the 2027 raises, and every step of the pay scales. How it was all worked out is folded away at the end. The figures
// come from lib/pay-and-inflation.ts, and the 2027 lists' vote from lib/watched-resolutions.ts.
// The page is its own "adjust for inflation", so its amounts are marked data-dollars="none" and that button leaves them alone.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5, maxWidth: '75ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const th = { textAlign: 'right', padding: '6px 8px', borderBottom: '1px solid var(--rbl-border)', fontWeight: 700, color: 'var(--rbl-text-strong)' } as const
const td = { padding: '8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const
const row = { ...td, textAlign: 'left', color: 'var(--rbl-text-strong)', fontWeight: 700 } as const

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

const votes = { lists: watched('salary-lists-2027'), raises: watched('salary-raises-2027') }
const ahead = isAhead(votes.lists)
const grew = LIST.now.pay - LIST.then.pay
const reasons = Array.from(new Set(NOT_COMPARED.map((s) => s.note!))).map((note) => ({ note, count: NOT_COMPARED.filter((s) => s.note === note).length })).sort((a, b) => b.count - a.count)
const most = { recent: Math.max(...GROWTH.map((g) => g.rose(START))), long: Math.max(...GROWTH.map((g) => g.rose(SINCE))) }
const COLORS: Record<string, string> = { prices: 'var(--rbl-series-slate)', private: 'var(--rbl-series-teal)', officer: 'var(--rbl-series-gold)', civilian: 'var(--rbl-series-blue)', council: 'var(--rbl-series-violet)' }
const [mostLost, mostGained] = [Math.min(...BARS.map((b) => b.change)), Math.max(...BARS.map((b) => b.change), 0)]
const zero = (-mostLost / (mostGained - mostLost)) * 100
// "Almost twice" and "more than prices" below are only true while these hold.
if (!(ROSE.privateLong / ROSE.civilianLong > 1.75 && ROSE.privateLong / ROSE.civilianLong < 2)) throw new Error('pay-and-inflation: private raises since 2009 are no longer almost twice civilian staff’s')
if (!GROWTH.filter((g) => ['sergeant', 'officer'].includes(g.id)).every((g) => g.rose(SINCE) > ROSE.pricesLong)) throw new Error('pay-and-inflation: police pay since 2009 no longer leads prices')

export const metadata = {
  title: 'Pay and inflation: has Town pay kept up with prices?',
  description: `Raises for Town of Riverhead jobs since ${SINCE}, beside prices and raises at private companies in the New York area. Look up any salary on the ${NOW} list, by job or by name.`,
}

export default function PayAndInflationPage() {
  return (
    <PageShell contents
      title="Has Town pay kept up with prices?"
      subtitle={`This page sets raises for Town jobs since ${SINCE} beside prices and raises at private companies. Look up any salary, by job or by name.`}
    >
      <div data-dollars="none">
        <PlainCallout
          tips={[
            { label: 'A raise', text: 'it compares what the same job pays now against then. Here a step up or a promotion is not a raise.' },
            { label: 'Private companies', text: 'the figure is the federal government’s measure of raises for the same jobs at private companies in the New York area.' },
            { label: `In ${NOW} dollars`, text: `$1,000 in ${START} bought what about ${usd(1000 * worth(START))} buys now.` },
            { label: 'Pay', text: 'this means the yearly base salary the Board sets. Overtime and benefits are not in it.' },
          ]}
        >
          <p style={{ margin: '0 0 10px' }}>
            <strong>Mostly not.</strong> Since {START}, prices in the New York area have gone up {pct(ROSE.prices, 1)}, and raises at private companies came
            to {pct(ROSE.private, 1)}. Town jobs got less: {pct(ROSE.civilian, 1)} for civilian staff, {pct(ROSE.officer, 1)} for a police officer at the top step
            and {pct(ROSE.council, 1)} for a council member.
          </p>
          <p style={{ margin: '0 0 10px' }}>
            So the pay for {JOBS.less} of the {JOBS.count} Town jobs we could compare buys less than it did in {START}.
          </p>
          <p style={{ margin: 0 }}>
            <strong>Most workers are still ahead,</strong> because they also move up pay steps and get promoted. Of {PEOPLE.all.count} people, {PEOPLE.all.more} can
            buy more now than with their first Town salary on file. The file goes back to {SINCE}.
          </p>
        </PlainCallout>
      </div>

      <section style={card} aria-labelledby="raises" data-dollars="none">
        <h2 id="raises" style={h2}>Town raises beside private-company raises and prices</h2>
        <p style={prose}>
          The first two rows are the yardsticks. A job whose pay went up less than they did has fallen behind.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="pi-rises" style={{ width: '100%', maxWidth: 760, borderCollapse: 'collapse', fontSize: 15 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>How much each went up by {NOW}</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}><span className="rbl-sr-only">What went up</span></th>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>Since {START}</th>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>Since {SINCE}</th>
              </tr>
            </thead>
            <tbody>
              {GROWTH.map((g) => (
                <tr key={g.id} className={g.yardstick ? 'is-yardstick' : undefined}>
                  <th scope="row" style={row}>{g.label}</th>
                  {[{ n: g.rose(START), of: most.recent }, { n: g.rose(SINCE), of: most.long }].map((x, i) => (
                    <td key={i} style={td}><strong>{pct(x.n, 1)}</strong><i aria-hidden="true" style={{ width: `${(x.n / x.of) * 100}%` }} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...prose, margin: '14px 0 12px' }}>
          <strong>Since {SINCE} the gap is wider for civilian staff.</strong> Their jobs’ pay went up {pct(ROSE.civilianLong, 1)}. Private companies’ raises came
          to {pct(ROSE.privateLong, 1)}, almost twice as much. Police pay went up more than prices.
        </p>
        <LineChart
          title={`How much each has gone up since ${SINCE}`}
          lede="Town pay is as of each January’s list, with later raises for that year added from 2019 on."
          categories={LONG_YEARS.map(String)}
          series={RISES.map((r) => ({ label: r.label, color: COLORS[r.id], values: r.values.map((v) => v * 100) }))}
          format={(n) => `${n.toFixed(0)}%`}
          yTicks={4}
          height={300}
          source={`Riverhead Town Board salary lists and union contracts, and the ${PRICES.source}.`}
        />
        <p style={{ ...help, margin: '12px 0 0' }}>
          This compares raises, not pay. It doesn’t say who pays more. It also leaves out benefits: Town staff get a State pension and health insurance on top
          of their salary.
        </p>
      </section>

      <section style={card} aria-labelledby="look-up" data-dollars="none">
        <h2 id="look-up" style={h2}>Look up a job or a person</h2>
        <PayLookup rows={LOOKUP} next={NEXT_LOOKUP} worth={WORTH} hours={HOURS} start={START} since={SINCE} now={NOW} even={EVEN} rise={NEXT.rise} status={statusWithVerb(votes.lists, true)} />
      </section>

      <section style={card} aria-labelledby="hired" data-dollars="none">
        <h2 id="hired" style={h2}>People hired years ago: most are ahead</h2>
        <p style={prose}>
          {PEOPLE.before} of today’s staff were already on a Town salary list before {START}, and {PEOPLE.groups[0].count} of them were on the oldest one we have,
          from January {SINCE}. Their own pay grew faster than their jobs’ pay did. Most civilian staff move up half a step each January. A police officer climbs from
          the Academy rate to the top step in six years. Promotions add to that.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', maxWidth: 820, borderCollapse: 'collapse', fontSize: 15 }}>
            <caption style={{ ...help, textAlign: 'left', paddingBottom: 6 }}>Each person’s {NOW} pay beside their first yearly salary on a list</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...th, textAlign: 'left' }}>First on a list</th>
                <th scope="col" style={th}>People</th>
                <th scope="col" style={th}>Can buy more now</th>
                <th scope="col" style={th}>Beat private raises</th>
                <th scope="col" style={th}>The middle person</th>
              </tr>
            </thead>
            <tbody>
              {PEOPLE.groups.map((g) => (
                <tr key={g.label}>
                  <th scope="row" style={row}>{g.label}</th>
                  <td data-label="People" style={num}>{g.count}</td>
                  <td data-label="Can buy more now" style={num}>{g.more}</td>
                  <td data-label="Beat private raises" style={num}>{g.aheadOfPrivate}</td>
                  <td data-label="The middle person" style={num}>buys {pct(g.median)} {g.median < 0 ? 'less' : 'more'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pi-pair" style={{ marginTop: 14 }}>
          <div>
            <strong>{PEOPLE.moved.count} people changed step, rank or job</strong>
            <p>The middle one buys {pct(PEOPLE.moved.median)} more than in {START}.</p>
          </div>
          <div>
            <strong>{PEOPLE.stayed.count} people stayed where they were</strong>
            <p>Most were at the top police step already. The middle one buys {pct(PEOPLE.stayed.median)} less than in {START}.</p>
          </div>
        </div>
        <p style={{ ...help, margin: '12px 0 0' }}>
          The two boxes are the {PEOPLE.sinceStart} people on both the {START} and {NOW} lists. The private-company figure follows a job, so it has no steps or promotions in
          it, and these people’s pay does. For every job someone has held, see <a href={`${base}/job-history/`} style={link}>titles and promotions since {SINCE}</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="which-jobs" data-dollars="none">
        <h2 id="which-jobs" style={h2}>Elected offices fell furthest behind, police sergeants and lieutenants least</h2>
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
          The Supervisor’s office pays {usd(SUPERVISOR_OFFICE)} in {NOW}. Supervisor Halpin took {usd(SUPERVISOR.pay)}. Managers’ pay is set one person at a time, so it runs
          from {pct(MANAGERS.lowest.change)} less ({MANAGERS.lowest.title}) to {pct(MANAGERS.highest.change)} more ({MANAGERS.highest.title}).
        </p>
      </section>

      <section style={card} aria-labelledby="saving" data-dollars="none">
        <h2 id="saving" style={h2}>Is the Town saving money?</h2>
        <p style={prose}>
          <strong>On each job, yes.</strong> The {ALL.jobs} jobs cost {millions(ALL.saved)} a year less than if their pay had kept up with prices, and {millions(PRIVATE_COST)} less
          than if it had matched private companies’ raises.
        </p>
        <p style={prose}>
          <strong>On the whole list, no.</strong> It had {LIST.then.salaries} salaries in {START} and has {LIST.now.salaries} now. It costs {millions(grew)} a year more, after inflation.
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
                  <th scope="row" style={row}>{r.name}<span style={{ ...help, display: 'block', fontWeight: 400 }}>{r.note}</span></th>
                  <td data-label={START} style={num}>{four(r.then)}</td>
                  <td data-label={NOW} style={num}>{four(r.now)}</td>
                  <td data-label="Change" style={num}><strong>{signed(r.now / r.then - 1)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...prose, margin: '14px 0 0' }}>
          This is base pay only. <a href={`${base}/payroll/`} style={link}>Overtime</a> and <a href={`${base}/fringe-benefits/`} style={link}>benefits</a> come on top. There is a
          risk, too: when pay falls behind, it can get harder to hire people and keep them. The Town gives that as its reason
          for <a href="#next-year" style={link}>extra raises in {NEXT.year}</a> in three departments.
        </p>
      </section>

      <section style={card} aria-labelledby="next-year" data-dollars="none">
        <h2 id="next-year" style={h2}>Most {NEXT.year} raises are a little smaller than the rise in prices</h2>
        <p style={prose}>
          Prices in {NOW} were {pct(NEXT.rise, 1)} higher than in {NOW - 1}. The Board’s salary lists for {NEXT.year} {statusWithVerb(votes.lists, true)}. These figures are from
          the <a href={packet(NEXT)} style={link}>{ahead ? 'draft agenda' : 'draft lists'}</a> the Town published on {longDate(NEXT.published)}, so a final list could differ.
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
                  <th scope="row" style={row}>{r.who}</th>
                  <td data-label="Raise" style={td}>{r.raise}</td>
                  <td data-label={`More than ${pct(NEXT.rise, 1)}?`} style={td}>{r.beats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...prose, margin: '14px 0 12px' }}>
          <strong>Most people would get more than their job does,</strong> because they also move up a step. Of the {NEXT.people.both} people on both
          lists, {NEXT.people.keepUp} would get at least {pct(NEXT.rise, 1)}, {NEXT.people.less} would get less and {NEXT.people.none} would get nothing.
        </p>
        <p style={prose}>
          <strong>{NEXT.extra.people} people would get a raise on top of the lists,</strong> about {four(NEXT.extra.cost)} a year in all. {NEXT.extra.moved} of them work in the
          highway department, buildings and grounds or the senior center. The Town’s reason is that it “{NEXT.extra.why.words.replace('the Town of Riverhead ', '')}.”
          Another {NEXT.extra.single} raises are for one person at a time; one of those people is in both groups. The largest are 7%, for a Town Engineer and
          the Payroll Supervisor. These raises {statusWithVerb(votes.raises, true)}.
        </p>
        <p style={{ ...prose, marginBottom: 14 }}>
          In all, {NEXT.whole.salaries} salaries would come to {millions(NEXT.whole.pay)}, {pct(NEXT.whole.change, 1)} more than in {NOW}. The Town’s fiscal statements
          say its approved {NEXT.year} budget covers them.
        </p>
        <details className="pi-contracts">
          <summary>After {NEXT.year}: the next contracts keep up only if prices slow down</summary>
          <p style={{ ...prose, margin: '10px 0 12px' }}>
            Civilian staff get {AHEAD.civilian.terms.map((t, i, all) => `${i ? (i === all.length - 1 ? ' and ' : ', ') : ''}${+(t.pct * 100).toFixed(2)}%${t.flat ? ` plus ${usd(t.flat)}` : ''} in ${t.year}`).join('')}.
            Police get 3.75% a year from {NOW + 1} to {AHEAD.police.until}, plus $500 in {NOW + 1}. They break even if prices rise about {pct(AHEAD.civilian.breakEven, 1)} a
            year for civilian staff and {pct(AHEAD.police.breakEven, 1)} for police. Prices rose {pct(priceRise(NOW), 1)} in {NOW} and {pct(priceRise(NOW - 1), 1)} in {NOW - 1}.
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
                    <th scope="row" style={row}>{pct(r)} a year</th>
                    {[{ at: AHEAD.civilian.at(r), label: 'Civilian' }, { at: AHEAD.police.at(r), label: 'Officer' }].map((x) => (
                      <td key={x.label} data-label={x.label} style={num}>{pct(x.at, 1)} {x.at < 0 ? 'less' : 'more'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ ...help, margin: '10px 0 4px' }}>Nobody knows how fast prices will rise; this only does the sums. The middle civilian salary is {usd(AHEAD.civilian.pay)}.</p>
        </details>
      </section>

      <section style={card} aria-labelledby="steps" data-dollars="none">
        <h2 id="steps" style={h2}>Every step on the pay scales</h2>
        <p style={prose}>
          A civilian job has a group, and the step rises with time. There are four civilian scales, with {RUNGS.groups} groups and {RUNGS.steps} steps in each. Police have their
          own. Elected offices and managers have no steps. Pick a scale to see what each step pays and how many people are on it.
        </p>
        <PayScale scales={SCALES} hours={HOURS} now={NOW} />
      </section>

      <section aria-labelledby="how" data-dollars="none">
        <h2 id="how" style={{ ...h2, margin: '24px 0 10px' }}>How this was worked out</h2>
        <div className="rbl-folds">
          <Fold id="how-pay" title="Where the pay comes from" fact={`The January salary lists, with every salary of $20,000 or more`}>
            <p>
              The Town Board’s <a href={`${base}/payroll/`}>January salary resolutions</a>, {SINCE} to {NOW}. Part-time and hourly pay and stipends are left out. The January 2019 and
              January 2023 lists came out before contracts that raised that year’s pay. Those raises are added, so no one’s first salary looks smaller than it was.
            </p>
            <p>
              Police hired in 2016 to 2018 are the exception. Their contract had run out, so those lists still have 2015 pay, and the back pay came later. Their first
              salary is what the list shows.
            </p>
          </Fold>
          <Fold id="how-earlier" title={`How ${START} and ${SINCE} pay were found`} fact="The same step, rank, office or title, whoever held it">
            <ul>
              <li>
                <strong>Civilian staff.</strong> Each {NOW} salary was carried back through the yearly raises to what the same step paid
                before. {CHECKED.confirmed} of the {CHECKED.carriedBack} could also be checked against the 2018 and 2019 lists directly, and all {CHECKED.confirmed} matched. From {SINCE} to 2018,
                the raises match every title and step that is on two lists in a row, to within 2 cents.
              </li>
              <li>
                <strong>Police.</strong> Each salary is compared with the same step or rank on each list. The {NOW} salaries match the contracts to the cent, with the {usd(2550)} for wearing body cameras that is now
                part of an officer’s base pay ({usd(2620)} for sergeants and lieutenants).
              </li>
              <li>
                <strong>Elected offices and managers.</strong> Each is compared with the same office or title. A manager’s title is compared only if one person held it in {START}. The sewer
                superintendent’s {START} pay came in two parts, which are added together.
              </li>
              <li>
                <strong>Why {START}.</strong> It is the first recent year when every union’s pay was settled. Starting in 2018, when police were still at 2015 pay, would make their pay look
                level with prices.
              </li>
            </ul>
          </Fold>
          <Fold id="how-measured" title="How prices and private raises are measured" fact="Two federal figures for the New York area">
            <ul>
              <li>
                <strong>Prices.</strong> Prices come from the <a href={PRICES.url}>{PRICES.source}’ Consumer Price Index</a> for the New York area, which includes Suffolk
                County. It stood at {PRICES.then.toFixed(1)} for {START} and {PRICES.now.toFixed(1)} for {NOW}, {PRICES.months}.
              </li>
              <li>
                <strong>Private raises.</strong> These come from the Bureau’s <a href={PRIVATE.url}>Employment Cost Index</a> for wages and salaries at private companies in the New York area, through {PRIVATE.through}. It
                follows the same jobs over time, as this page does for the Town. For one area the Bureau publishes only the change over 12 months, so the years were multiplied
                together.
              </li>
            </ul>
          </Fold>
          <Fold id="how-hourly" title="Pay by the hour" fact={`${HOURLY.count} salaries, from ${perHour(HOURLY.low.rate)} to ${perHour(HOURLY.high.rate)}`}>
            <p>
              Yearly base pay over the hours in a work year: {HOURS[35].toLocaleString('en-US')} on a 35-hour week and {HOURS[40].toLocaleString('en-US')} on a 40-hour one, to four decimals, as the Town prints a
              rate. Town payroll says which week each person is on. Of the 16 hourly rates on the Town’s own water district list, 15 come out the same. The other is figured
              on {HOURS[35].toLocaleString('en-US')} hours, though payroll has that job on 40 hours a week.
            </p>
            <p>
              The {HOURLY.elected} elected offices, the police chief and captain, and two managers have no set hours on record. Managers’ agreements set a shortest week and pay nothing
              extra for a longer one, so their real rate can be lower. The police officers’ contract schedules fewer days than a 40-hour week would,
              so <a href={`${base}/workforce-by-title/`}>an hour on duty</a> pays them more.
            </p>
          </Fold>
          <Fold id="how-next" title={`The ${NEXT.year} figures and the pay scales`} fact="From the draft lists and the contracts">
            <p>
              Each civilian step on both lists goes up {NEXT.civilian.percent}% plus {usd(NEXT.civilian.flat)}, to within 3 cents, and each police rate is the one in the approved contract.
              People are matched by name. {NEXT.whole.salaries - NEXT.people.both} on the {NEXT.year} lists weren’t on the {NOW} one.
            </p>
            <p>
              The <a href={SCALE_LINK}>civilian contract</a> prints every step for {SCALES[0].years[0]} to {SCALES[0].years[SCALES[0].years.length - 1]} (packet pages 94 to 117). Every
              civilian salary on the {NOW} and draft {NEXT.year} lists is one of them, to within 5 cents. The police steps are in the contracts approved in November {NOW}.
            </p>
          </Fold>
          <Fold id="how-not" title="What isn’t compared" fact={`${NOT_COMPARED.length} of the ${LISTED} salaries`}>
            <ul>{reasons.map((r) => <li key={r.note}>{say1(r.count)}: {r.note.charAt(0).toLowerCase() + r.note.slice(1)}</li>)}</ul>
          </Fold>
          <Fold id="how-contracts" title="The contracts behind the raises" fact={`${say1(CONTRACTS.length)} union agreements, with the page of each`}>
            <ul>
              {CONTRACTS.map((c) => (
                <li key={c.resolution}>
                  <strong>{c.union}, {c.years}.</strong> {c.did} “{ended(c.words)}” <a href={packet(c)}>Resolution {c.resolution}</a>, {longDate(c.approved)}, packet page {c.page}.
                </li>
              ))}
            </ul>
            <p>
              CSEA is the civilian staff’s union. The PBA is the officers’ and detectives’, and the SOA the sergeants’ and lieutenants’. Apart from the oldest contract, the packets don’t print
              the percentages for civilian staff before 2026. Those come from comparing the Town’s lists.
            </p>
          </Fold>
        </div>
      </section>
    </PageShell>
  )
}
