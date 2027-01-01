import PageShell from '../../components/PageShell'
import ParkingVisit from '../../components/ParkingVisit'
import PlainCallout from '../../components/PlainCallout'
import ColumnChart from '../../components/charts/ColumnChart'
import { afrFund } from '../../lib/afr'
import {
  AGAINST, COSTS, COUNT_2018, DOWNTOWN_SPACES, FOR, FULL, GUARDRAILS, LOTS, MEMO_2022, PRICE, QUESTIONS, SEASON, SEPTEMBER, SOURCES, TICKETS, TIMELINE, VALET, WHO,
  allDaySpaces, chargingDays, decemberHours, paidSpaces, septemberHours,
  type Point, type SourceKey,
} from '../../lib/downtown-parking'
import { budgetYear, figures, lines, usd } from '../../lib/supplement'

// Paid parking downtown (lib/downtown-parking.ts): what the consultant's draft
// would charge, the case each way, what its figures rest on, and how the Town
// could handle it. The suggestions are this site's own and say so.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 10px', color: 'var(--rbl-text-strong)', fontSize: 18 } as const
const name = { margin: '0 0 2px', color: 'var(--rbl-text-strong)', fontSize: 16.5, fontWeight: 700 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 7 } as const
const plainList = { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 14 } as const
const cards = { ...plainList, gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const cell = { padding: '9px 10px', borderBottom: '1px solid var(--rbl-border-subtle)', textAlign: 'right' } as const

const S = ({ k, children }: { k: SourceKey; children?: React.ReactNode }) => <a href={SOURCES[k].url} style={link}>{children ?? SOURCES[k].short}</a>
/** Where a point comes from, in small type under it. */
const From = ({ keys }: { keys: SourceKey[] }) => (
  <p style={{ ...help, margin: '4px 0 0' }}>From: {keys.map((k, i) => <span key={k}>{i > 0 && ', '}<S k={k} /></span>)}</p>
)
const Points = ({ items }: { items: Point[] }) => (
  <ul style={plainList}>
    {items.map((p) => <li key={p.title}><p style={name}>{p.title}</p><p style={small}>{p.text}</p><From keys={p.from} /></li>)}
  </ul>
)

// The parking district's own money, from the filed annual report and the Budget Supplements.
const district = afrFund('ST')!
const contract = figures(['ST1-5-5650-400-000-00000'])
const districtLines = (kind: 'expenditure' | 'revenue') => lines((l) => l.fund === 'ST1' && l.kind === kind)
const proposed = (rows: ReturnType<typeof districtLines>) => rows.reduce((n, l) => n + (l.preliminary ?? l.tentative ?? 0), 0)
const districtBudget = proposed(districtLines('expenditure'))
const districtTax = proposed(districtLines('revenue').filter((l) => l.account.startsWith('ST1-1001-')))

const share = (n: number) => `${Math.round(n * 100)}%`
const whole = (n: number) => n.toLocaleString('en-US')
const helpers = COSTS.helpersPerEvening * chargingDays
const trialLot = LOTS.find((l) => l.n === 2)!

export const metadata = {
  title: 'Paid parking downtown',
  description: 'A consultant’s draft would charge for parking in three downtown Riverhead lots. What a visit would cost, the benefits and drawbacks, and how the Town could handle it.',
}

export default function DowntownParkingPage() {
  return (
    <PageShell contents
      title="Paid parking downtown"
      subtitle="A consultant’s draft would charge for parking in three downtown lots. Here is what a visit would cost, the case for and against, and how the Town could handle it well."
    >
      <PlainCallout
        tips={[
          { label: 'Where it stands', text: 'the Town Board reviewed the draft on December 17, 2026. It took no vote and set no public hearing.' },
          { label: 'Parking district', text: 'it is a downtown taxing district that runs the public lots. The Town Board also acts as its board.' },
          { label: 'Valet spaces', text: 'these are spaces where hotel staff would park guests’ cars.' },
        ]}
      >
        The draft would charge for {paidSpaces} spaces in the three lots closest to Main Street. The hours would be noon to
        9 p.m., Thursday to Sunday, from April to October. The first half hour would be free, then ${PRICE.first} an hour for three
        hours and ${PRICE.after} an hour after that. <strong>This site’s view: the goal is sound, but the draft isn’t ready to
        adopt.</strong> Its key figures match a one-day count from 2018, and it doesn’t say what it would raise or cost. The
        Town should enforce the limits it already has, count the cars again, and then try one lot with an end date.
      </PlainCallout>

      <section style={card} aria-labelledby="visit">
        <h2 id="visit" style={h2}>What would your visit cost?</h2>
        <p style={prose}>Pick a lot, a time and how long you would stay. The answer follows <S k="plan">the draft’s own rules</S>.</p>
        <ParkingVisit />
        <p style={{ ...help, margin: '14px 0 0' }}>A sketch traced from the map in the draft, with north at the top. Nothing is charged today.</p>
      </section>

      <section style={card} aria-labelledby="you">
        <h2 id="you" style={h2}>What it would mean for you</h2>
        <ul style={cards}>
          {WHO.map((p) => <li key={p.title} style={inner}><p style={name}>{p.title}</p><p style={small}>{p.text}</p></li>)}
        </ul>
        <p style={{ ...help, margin: '12px 0 0' }}>From the draft’s tables of who would pay (<S k="plan">packet pages 21 to 23, 37 and 51</S>).</p>
      </section>

      <section style={card} aria-labelledby="sides">
        <h2 id="sides" style={h2}>The case for it, and the case against</h2>
        <div className="rbl-sides">
          <div><h3 id="for" style={h3}>Benefits</h3><Points items={FOR} /></div>
          <div><h3 id="against" style={h3}>Drawbacks</h3><Points items={AGAINST} /></div>
        </div>
      </section>

      <section style={card} aria-labelledby="count">
        <h2 id="count" style={h2}>The figures are older than they look</h2>
        <p style={prose}>
          The draft says downtown is 58% full at its busiest, and that the lots near Main Street pass {FULL}%. Both match{' '}
          <S k="study">the Town’s 2020 study</S>, which counted cars on one weekday in July 2018. Downtown was busiest that day at
          10 a.m. By 6 p.m. it was {COUNT_2018.at(-1)!.share}% full.
        </p>
        <ColumnChart
          title="In 2018, downtown was busiest before the hours the draft would charge"
          lede="Share of all downtown spaces, public and private, with a car in them. The study shows no figures between noon and 4 p.m."
          source="2020 Strategic Parking Plan, page 12: one weekday in July 2018."
          columns={COUNT_2018.map((c) => ({ label: c.hour, value: c.share, color: c.at >= SEASON.opens ? 'var(--rbl-series-blue)' : 'var(--rbl-series-slate)', emphasis: true }))}
          format={(n) => `${n}%`}
          threshold={{ value: FULL, label: `${FULL}%: as full as a lot should get` }}
          legend={[{ label: 'Hours the draft would charge', color: 'var(--rbl-series-blue)' }, { label: 'Hours that would stay free', color: 'var(--rbl-series-slate)' }]}
          yMax={100}
          xLabel="Time"
          valueLabel="Spaces in use"
        />
        <ul style={{ ...list, margin: '14px 0 0' }}>
          <li><strong>The three lots were not all full.</strong> At 10 a.m. today’s Lots 1 and 2 were more than {FULL}% full. Lot 4, by the river, was half full or less. (We matched the lots by their place on the study’s map.)</li>
          <li><strong>There is no weekend or late evening count.</strong> The study stopped at 6 p.m. on a weekday. The draft would charge until 9 p.m., Thursday to Sunday.</li>
          <li><strong>The number of spaces doesn’t match.</strong> The draft calls {whole(DOWNTOWN_SPACES)} spaces the “current” supply. <S k="memo">A 2022 memo to the Town</S> counted {whole(MEMO_2022.spaces)}, and gave {whole(MEMO_2022.spaces - MEMO_2022.removed)} as what would be left after new buildings took {MEMO_2022.removed}.</li>
        </ul>
        <p style={{ ...prose, margin: '10px 0 0' }}>
          Downtown has changed since 2018, so evenings may be busier now. The draft includes no newer count to show it.{' '}
          “We don’t have actual numbers,” the consultant told the Board. “Let’s do something.” (<S k="december" />)
        </p>
      </section>

      <section style={card} aria-labelledby="money">
        <h2 id="money" style={h2}>What it could raise, and what it could cost</h2>
        <p style={prose}>
          The draft gives no total for either. In September 2026 the same consultant showed the Board{' '}
          <S k="projections">projections marked “talking points only”</S> for a bigger version: {SEPTEMBER.spaces} spaces, every day
          from May to October. The December version has about half as many hours to sell. The last column applies the same method
          to it, at ${PRICE.first} an hour. That column is this site’s arithmetic.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15.5, color: 'var(--rbl-text-body)', fontVariantNumeric: 'tabular-nums' }}>
            <caption style={{ padding: '4px 0 8px', color: 'var(--rbl-text-strong)', fontSize: 16, fontWeight: 700, textAlign: 'left' }}>What a season could bring in, before costs</caption>
            <thead>
              <tr>
                <th scope="col" style={{ ...cell, textAlign: 'left' }}>If drivers pay for</th>
                {SEPTEMBER.rates.map((r) => <th key={r} scope="col" style={cell}>September version, ${r.toFixed(2)} an hour</th>)}
                <th scope="col" style={cell}>December version, ${PRICE.first} an hour</th>
              </tr>
            </thead>
            <tbody>
              {SEPTEMBER.shares.map((s) => (
                <tr key={s}>
                  <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 700 }}>{share(s)} of the hours</th>
                  {SEPTEMBER.rates.map((r) => <td key={r} data-label={`September, $${r.toFixed(2)} an hour`} style={cell}>{usd(septemberHours * s * r)}</td>)}
                  <td data-label={`December, $${PRICE.first} an hour`} style={{ ...cell, color: 'var(--rbl-text-strong)', fontWeight: 700 }}>about {usd(Math.round((decemberHours * s * PRICE.first) / 1000) * 1000)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...help, margin: '8px 0 14px' }}>
          Before costs. For December: {paidSpaces} spaces for 9 hours on {chargingDays} days. Free half hours would lower it, and the ${PRICE.after} rate would raise it.
        </p>
        <div className="rbl-sides">
          <div>
            <h3 style={h3}>Costs we could find</h3>
            <ul style={{ ...list, margin: 0 }}>
              <li>Student helpers: ${COSTS.helpersPerWeek} a week, or about {usd(Math.round(helpers / 100) * 100)} a season (<S k="plan" />)</li>
              <li>Six handheld ticket devices: {usd(COSTS.handhelds)} to start, as quoted in July 2026 (<S k="july" />)</li>
              <li>Pay machines, if added: at least {usd(COSTS.kiosk)} each (<S k="plan" />)</li>
              <li>The consultant: up to {usd(COSTS.consultant2024)} under <S k="agreement">the 2024 agreement</S>, and up to {usd(COSTS.consultant2026)} more under <S k="extension">the 2026 extension</S></li>
            </ul>
            <p style={{ ...prose, margin: '10px 0 0' }}>The draft gives no cost for plate readers, enforcement staff, software, signs or repainting the lots. The extension calls for “Revenue Modeling with projections.”</p>
          </div>
          <div>
            <h3 style={h3}>Money the parking district has now</h3>
            <ul style={{ ...list, margin: 0 }}>
              <li><strong>{usd(district.fundBalance!['2025'])}</strong> saved at the end of 2025. It spent {usd(district.expenditures!['2025'])} that year.</li>
              <li>{usd(districtTax)} in tax from downtown property owners for {budgetYear}, toward a budget of {usd(districtBudget)}.</li>
              <li>{usd(contract.adopted(2025) ?? 0)} budgeted for contracted work in 2025. It used {usd(contract.actual(2025) ?? 0)}.</li>
            </ul>
            <p style={{ ...help, margin: '8px 0 0' }}>From the 2025 annual report the Town filed with the State Comptroller and the Town’s Budget Supplements. See the <a href={`${base}/funds/`} style={link}>budget by fund</a>.</p>
          </div>
        </div>
        <p style={{ ...prose, margin: '14px 0 0' }}>
          <strong>The same money has several promises on it.</strong> The draft lists lot repairs, lighting, a downtown shuttle and
          relief on the district’s tax. In July 2026 the Town said parking fees would help{' '}
          <S k="garage">pay for the planned garage</S>.
        </p>
      </section>

      <section style={card} aria-labelledby="how">
        <h2 id="how" style={h2}>How the Town could handle it best</h2>
        <p style={prose}>These steps are this site’s suggestions. The Town has not adopted them.</p>
        <ol className="rbl-steps">
          <li>
            <div>
              <p style={name}>Enforce the limits already posted, and give workers somewhere to park</p>
              <p style={prose}>
                From January to October 2025, police wrote {TICKETS.downtown} parking tickets downtown. Fewer than {TICKETS.overtimeUnder} were for
                staying too long. Space opened up when police wrote more tickets in 2026, Gary Hygom told the Board, and then “slid
                right back to where it was.”
              </p>
              <p style={small}>
                Two changes would help. The two-hour limits in the Roanoke Avenue and Peconic River lots stop at 5:30 p.m. and skip
                Sundays, so run them into the evening in season, as the 2020 study suggested. And give workers and residents a place
                for longer stays, which <S k="letter">the business district and the Chamber asked for</S> in September. The four free
                lots with no time limit hold {allDaySpaces} cars.
              </p>
              <From keys={['plan', 'december', 'limits', 'study']} />
            </div>
          </li>
          <li>
            <div>
              <p style={name}>Count the cars again, and publish it</p>
              <p style={small}>
                Count each lot from noon to 9 p.m., Thursday to Sunday, in spring and summer 2027. The 2020 study asked for counts
                every summer and winter.
              </p>
              <From keys={['study']} />
            </div>
          </li>
          <li>
            <div>
              <p style={name}>Fix the lots before charging for them</p>
              <p style={small}>
                The draft lists faded lines, poor lighting, confusing signs and missing crosswalks. The parking district has savings
                for that now.
              </p>
              <From keys={['plan']} />
            </div>
          </li>
          <li>
            <div>
              <p style={name}>Show the money first</p>
              <p style={small}>
                Publish what it would raise, what it would cost and what gets paid first. Do that before the public hearing, so
                people can comment on real figures.
              </p>
            </div>
          </li>
          <li>
            <div>
              <p style={name}>Decide the hotel’s spaces on their own</p>
              <p style={small}>
                The Town’s agreement with the developer already calls for leasing spaces{' '}
                <S k="hotel">“in the rear (north) of The Suffolk Theater”</S> until the garage opens, so moving them may mean changing
                it. Hold a separate vote on how many, where, at what price and until when.
              </p>
              <From keys={['hotel', 'december']} />
            </div>
          </li>
          <li>
            <div>
              <p style={name}>Then try one lot, with an end date</p>
              <p style={small}>
                Lot 2 has {trialLot.spaces} spaces and was picked for the 2024 trial. Run it for one season. Say in advance what counts as success:
                10 to 15 of every 100 spaces open at busy times, costs covered, and shops no worse off. The 2020 study’s advice for new
                limits fits here too: count before and during a trial of at least six months, then survey the shops. At the end, the
                Board votes to keep it, change it or end it.
              </p>
              <From keys={['study', 'trialPlan']} />
            </div>
          </li>
          <li>
            <div>
              <p style={name}>Put these promises in the law</p>
              <ul style={{ ...list, margin: '4px 0 0' }}>{GUARDRAILS.map((g) => <li key={g}>{g}</li>)}</ul>
            </div>
          </li>
        </ol>
      </section>

      <section style={card} aria-labelledby="nearby">
        <h2 id="nearby" style={h2}>What happened in two nearby villages</h2>
        <ul style={{ ...list, margin: 0 }}>
          <li>
            <strong>Greenport</strong> charges on parts of Front and Main streets and in some lots. It took in{' '}
            <S k="greenportJune">about $104,000 in its first full year</S> and budgeted $165,000 for this one. Its parking company{' '}
            <S k="greenport">keeps 15%</S>, and drivers can pay by app, by text or by phone call. The village added lots before it had
            resident passes, met pushback, and <S k="greenportJuly">put the passes off, probably until next year</S>.
          </li>
          <li>
            <strong>Port Jefferson</strong> lets <S k="portJefferson">residents park free</S> in village lots, and its machines take coins and
            cards. Its prices have risen, and <S k="news12">some shop owners say that hurts them</S>.
          </li>
        </ul>
        <p style={{ ...prose, margin: '10px 0 0' }}>The lesson for Riverhead: settle permits, staff and the price before the first day.</p>
      </section>

      <section style={card} aria-labelledby="ask">
        <h2 id="ask" style={h2}>What to ask the Board</h2>
        <ul style={{ ...list, margin: 0 }}>{QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ul>
        <p style={{ ...prose, margin: '12px 0 0' }}>
          You can speak at any Town Board meeting or write to the Board. See <a href={`${base}/meetings/`} style={link}>upcoming meetings</a> and{' '}
          <a href={`${base}/open-meetings/`} style={link}>the rules for speaking</a>. State law lets a town board{' '}
          <S k="townLaw">“fix reasonable charges”</S> in a public parking district. The State minimum wage{' '}
          <S k="wage">stays at $17 on Long Island in 2027</S>, but <S k="laborLaw">it doesn’t cover town employees</S>.
        </p>
      </section>

      <section style={card} aria-labelledby="history">
        <h2 id="history" style={h2}>How it got here</h2>
        <ol className="rbl-dated">
          {TIMELINE.map((t) => (
            <li key={t.when}>
              <strong style={{ color: 'var(--rbl-text-strong)', fontSize: 16 }}>{t.when}</strong>
              <span style={{ color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.55 }}>{t.text} (<S k={t.from} />)</span>
            </li>
          ))}
        </ol>
      </section>

      <section style={card} aria-labelledby="sources">
        <h2 id="sources" style={h2}>Sources</h2>
        <p style={prose}>
          The Town’s agenda packets are large PDFs. The text of the draft, and the passages this page relies on, are kept with{' '}
          <a href="https://github.com/rike4545/Riverhead-NY-Budget-Web-App/tree/main/etl/data/downtown-parking" style={link}>this site’s code</a>.
          See also the <a href={`${base}/town-square/`} style={link}>Town Square and hotel page</a>.
        </p>
        <ul style={{ ...list, margin: 0 }}>{(Object.keys(SOURCES) as SourceKey[]).map((k) => <li key={k}><S k={k}>{SOURCES[k].title}</S></li>)}</ul>
      </section>
    </PageShell>
  )
}
