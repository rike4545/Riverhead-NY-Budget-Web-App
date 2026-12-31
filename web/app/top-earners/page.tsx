import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { BODYCAM_2027, IMPLIED_RAISE, INCENTIVE_PAYOUTS, WATCH } from '../../lib/police-stipulations-2027'
import { NEWSDAY as nd, newsdayQuote, TOP_EARNERS as d, type Person, type Year } from '../../lib/top-earners'
import { statusPhrase, watched } from '../../lib/watched-resolutions'

// Who the Town paid the most, in the terms of Newsday's yearly analysis of Long
// Island town payrolls, with the figures from Newsday's December 2026 story set
// beside Riverhead's. Riverhead's come from etl/build_top_earners.py, Newsday's
// from public/data/payroll/newsday-2025.json; see lib/top-earners.ts.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16.5, lineHeight: 1.6, maxWidth: '75ch' } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 22 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const th = { padding: '8px 10px', fontSize: 13, color: 'var(--rbl-text-muted)', fontWeight: 600 } as const
const td = { padding: '8px 10px' } as const
const h3 = { margin: '16px 0 6px', color: 'var(--rbl-title)', fontSize: 17 } as const
const quoteStyle = { margin: '0 0 6px', padding: '10px 14px', borderLeft: '3px solid var(--rbl-accent-border)', background: 'var(--rbl-surface-2)', borderRadius: 8, color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.55, maxWidth: '75ch' } as const
const cite = { margin: '0 0 12px', color: 'var(--rbl-text-muted)', fontSize: 14 } as const
const num = (n: number) => n.toLocaleString('en-US')
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const millions = (n: number) => `$${(n / 1e6).toFixed(1)} million`
const pct = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`
const change = (now: number, before: number) => {
  const p = Math.round(((now - before) / before) * 100)
  return p === 0 ? 'about the same as' : `${p > 0 ? 'up' : 'down'} ${Math.abs(p)}% from`
}
// Newsday gives shares and changes to one decimal, so Riverhead's beside them do too.
const share = (part: number, whole: number) => {
  const p = (part / whole) * 100
  return `${p < 10 ? p.toFixed(1) : Math.round(p)}%`
}
const change1 = (now: number, before: number) => {
  const p = ((now - before) / before) * 100
  return `${p < 0 ? 'down' : 'up'} ${Math.abs(p).toFixed(1)}%`
}
const pct1 = (part: number, whole: number) => `${((part / whole) * 100).toFixed(1)}%`
const average = (g: { gross: number; paid: number }) => g.gross / g.paid
const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const f = nd.figures

/** Riverhead's year, the year before and 2020, to set beside Newsday's figures. */
function newsdayYears() {
  const y = d.years.find((x) => x.year === nd.year)
  const before = d.years.find((x) => x.year === nd.year - 1)
  const y2020 = d.years.find((x) => x.year === 2020)
  if (!y || !before || !y2020 || !y.police || !y.policeDept || !before.police) {
    throw new Error(`top-earners: the payroll data lacks ${nd.year}, ${nd.year - 1} or 2020, or their police figures, to set beside Newsday`)
  }
  return { y, before, y2020, police: y.police, beforePolice: before.police, dept: y.policeDept }
}

export const metadata = {
  title: 'Top earners and overtime: Riverhead beside Newsday’s Long Island payroll count',
  description: `How many people the Town of Riverhead paid $100,000 and $200,000 or more, how that compares with Newsday’s ${nd.year} count of Long Island’s towns and cities, and what makes up the police department’s pay, from the Town’s payroll report.`,
}

export default function TopEarnersPage() {
  const years = d.years
  const now = years[years.length - 1]
  const prior = years[years.length - 2]
  const first = years[0]
  const top = d.top[0]
  const police200 = now.police?.over['200000'] ?? 0
  const ny = newsdayYears()
  const dept = ny.dept
  const deptYears = years.filter((y) => y.policeDept)
  const firstDept = deptYears[0].policeDept!
  // Newsday's figure is whole dollars; the Town's report gives it to the cent.
  const sameAverage = Math.round(average(dept)) === f.riverheadPoliceAverage.value
  const rest = dept.gross - dept.regular - dept.overtime - dept.buyouts - dept.holiday - dept.longevity - dept.stipend - dept.retro
  const parts: [string, number][] = [
    ['Regular earnings', dept.regular],
    ['Holiday and shift differentials', dept.holiday],
    ['Overtime', dept.overtime],
    ['Buy-outs', dept.buyouts],
    ['Longevity', dept.longevity],
    ['Stipends and retroactive pay', dept.stipend + dept.retro],
    ['Every other code in the report', rest],
  ]
  const pba = watched(WATCH.pba)
  const soa = watched(WATCH.soa)
  const payouts = watched(WATCH.payouts)
  const policePayouts = INCENTIVE_PAYOUTS.lines.find((l) => l.name.startsWith('Police'))?.amount ?? 0
  const otherOvertime = (y: Year) => y.overtime - (y.police?.overtime ?? 0)
  const comparison: [string, string, string, string][] = [
    ['employees', 'People paid', num(f.employees.value), num(ny.y.paid)],
    ['pay', 'Total pay', f.pay.text, millions(ny.y.gross)],
    ['pay-change', `Change in total pay from ${nd.year - 1}`, `up ${f.payChangePct.text}`, change1(ny.y.gross, ny.before.gross)],
    ['overtime', 'Overtime', `more than ${f.overtime.text}`, millions(ny.y.overtime)],
    ['overtime-change', `Change in overtime from ${nd.year - 1}`, `up ${f.overtimeChangePct.text}`, change1(ny.y.overtime, ny.before.overtime)],
    ['over200k', 'Paid $200,000 or more', num(f.over200k.value), num(ny.y.over['200000'])],
    ['police200k', 'Police paid $200,000 or more', num(f.police200k.value), num(ny.police.over['200000'])],
    ['over200k-prior', `Paid $200,000 or more in ${nd.year - 1}`, num(f.over200kPrior.value), num(ny.before.over['200000'])],
    ['over200k-2020', 'Paid $200,000 or more in 2020', num(f.over200k2020.value), num(ny.y2020.over['200000'])],
    ['over300k', 'Paid $300,000 or more', num(f.over300k.value), num(ny.y.over['300000'])],
    ...(d.latest === nd.year
      ? [['top', 'Highest paid', `Three Long Beach police lieutenants, each more than ${f.topFloor.text}`, `${usd(top.gross)}, ${article(top.job)} ${top.job.toLowerCase()}`] as [string, string, string, string]]
      : []),
  ]

  return (
    <PageShell contents
      title="Top earners and overtime"
      subtitle={`Who the Town paid $100,000 and $200,000 or more in ${d.latest}, how Riverhead compares with Newsday’s count of Long Island’s towns and cities, and what makes up its police pay, the region’s highest on average.`}
    >
      <PlainCallout
        tips={[
          { label: 'Paid', text: 'anyone the Town paid that year, including part-time and seasonal staff and people who left during it.' },
          { label: 'Gross pay', text: 'everything the Town paid the person in the year, before taxes. Health insurance and pension costs are not in it.' },
          { label: 'Police titles', text: 'every police title, from officer to chief, including the chief and captains who aren’t in a union. Civilian dispatchers aren’t counted.' },
          { label: 'Police department', text: 'everyone paid in the department’s units, as Newsday counts it: officers, part-time officers and the civilian staff assigned there.' },
        ]}
      >
        <a href={nd.url} style={link}>Newsday&apos;s analysis</a> of {nd.year} pay at Long Island&apos;s 13 towns and two cities found
        Riverhead&apos;s police department had the highest average pay in the region, <strong>{f.riverheadPoliceAverage.text}</strong>, against{' '}
        {f.nextPoliceAverage.text} in East Hampton, the next highest.{sameAverage ? " The Town's own payroll report gives the same figure." : ''} In{' '}
        {d.latest} the Town paid {num(now.paid)} people {usd(now.gross)}. <strong>{num(now.over['100000'])}</strong> were paid $100,000 or more,
        and <strong>{num(now.over['200000'])}</strong> were paid $200,000 or more; {police200} of those {now.over['200000']} hold police titles. The
        highest paid, {article(top.job)} {top.job.toLowerCase()}, received {usd(top.gross)}
        {top.buyouts > 0 ? <>, including {usd(top.buyouts)} in buy-outs</> : null}.
      </PlainCallout>

      <section id="newsday" aria-labelledby="newsday-heading" style={card}>
        <h2 id="newsday-heading" style={h2}>Riverhead beside Long Island&apos;s towns and cities</h2>
        <p style={prose}>
          Newsday counted what Long Island&apos;s 13 towns and two cities paid in {nd.year}, in a story updated {longDate(nd.updated)}. Its
          figures below are its own analysis of the payroll data. Riverhead&apos;s come from the Town&apos;s report.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
                {['Measure', 'Long Island’s towns and cities (Newsday)', 'Riverhead (Town’s report)'].map((h, i) => (
                  <th key={h} scope="col" style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.map(([key, label, region, town]) => (
                <tr key={key} data-measure={key} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{label}</th>
                  <td data-label="Long Island (Newsday)" style={{ ...td, textAlign: 'right' }}>{region}</td>
                  <td data-label="Riverhead (Town’s report)" style={{ ...td, textAlign: 'right' }}>{town}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...prose, marginTop: 12 }} data-shares>
          Riverhead paid {share(ny.y.paid, f.employees.value)} of the employees Newsday counted and {share(ny.y.gross, f.pay.value)} of the pay,
          but {share(ny.y.over['200000'], f.over200k.value)} of the people paid $200,000 or more, and{' '}
          {share(ny.police.over['200000'], f.police200k.value)} of the police paid that much. In 2020 it had{' '}
          {share(ny.y2020.over['200000'], f.over200k2020.value)} of them. Since then Newsday&apos;s count for the region has gone from{' '}
          {num(f.over200k2020.value)} to {num(f.over200k.value)}, and Riverhead&apos;s from {num(ny.y2020.over['200000'])} to{' '}
          {num(ny.y.over['200000'])}.
        </p>
        <p style={prose}>
          Town officials told Newsday that payroll is rising as pension and health insurance costs climb, and Newsday reported that some towns
          raised taxes steeply in their 2027 budgets, {f.overCap.text} of them above the state tax cap. The{' '}
          <a href={`${base}/fringe-benefits/`} style={link}>fringe benefits page</a> has Riverhead&apos;s pension and health costs, and the{' '}
          <a href={`${base}/tax-cap/`} style={link}>tax cap page</a> has its 2027 budget against the cap.
        </p>
      </section>

      <section id="police" aria-labelledby="police-heading" style={card}>
        <h2 id="police-heading" style={h2}>Police pay, the region&apos;s highest average</h2>
        <blockquote style={quoteStyle} data-quote="riverheadAverage">{newsdayQuote('riverheadAverage')}</blockquote>
        <p style={cite}>Newsday, updated {longDate(nd.updated)}</p>
        <p style={prose}>
          {sameAverage ? "The Town's report gives the same figure for Riverhead." : `The Town's report gives ${usd(average(dept))} for the group below.`} In{' '}
          {nd.year} it paid <strong>{num(dept.paid)}</strong> people in the Police Department&apos;s units a total of {usd(dept.gross)}, or{' '}
          <strong>{usd(average(dept))}</strong> each on average. They include everyone in those units: officers of every rank,{' '}
          {num(dept.partTime)} part-time seasonal officers, {num(dept.civilians)} civilian staff, and people who retired or left during the year.
          The {num(dept.fullTime.paid)} full-time officers averaged {usd(average(dept.fullTime))}. Newsday found East Hampton next highest, at{' '}
          {f.nextPoliceAverage.text}.
        </p>
        <p style={prose}>
          Departments are on file from {deptYears[0].year}. Since then the department&apos;s average pay has gone from {usd(average(firstDept))} to{' '}
          {usd(average(dept))}, up {pct(average(dept) - average(firstDept), average(firstDept))}. Its total pay rose{' '}
          {pct(dept.gross - firstDept.gross, firstDept.gross)}, and the number of people it paid went from {num(firstDept.paid)} to{' '}
          {num(dept.paid)}. The average divides a year&apos;s pay by everyone paid in it, so it moves with turnover as well as with pay rates:
          people who work part of a year pull it down, and a retiree&apos;s final payouts push it up.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
                {['Year', 'People paid', 'Total pay', 'Average pay', 'Full-time officers’ average'].map((h, i) => (
                  <th key={h} scope="col" style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...deptYears].reverse().map((y) => {
                const p = y.policeDept!
                return (
                  <tr key={y.year} data-dept-year={y.year} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                    <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{y.year}</th>
                    <td data-label="People paid" style={{ ...td, textAlign: 'right' }}>{num(p.paid)}</td>
                    <td data-label="Total pay" style={{ ...td, textAlign: 'right' }}>{usd(p.gross)}</td>
                    <td data-label="Average pay" style={{ ...td, textAlign: 'right' }}>{usd(average(p))}</td>
                    <td data-label="Full-time officers’ average" style={{ ...td, textAlign: 'right' }}>{usd(average(p.fullTime))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <h3 style={h3}>What made up the {nd.year} average</h3>
        <div data-dollars={nd.year} style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, maxWidth: 640 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
                {['Part of pay', 'Total', 'Share', 'Per person'].map((h, i) => (
                  <th key={h} scope="col" style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {parts.map(([label, amount]) => (
                <tr key={label} data-part={label} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{label}</th>
                  <td data-label="Total" style={{ ...td, textAlign: 'right' }}>{usd(amount)}</td>
                  <td data-label="Share" style={{ ...td, textAlign: 'right' }}>{pct1(amount, dept.gross)}</td>
                  <td data-label="Per person" style={{ ...td, textAlign: 'right' }}>{usd(amount / dept.paid)}</td>
                </tr>
              ))}
              <tr style={{ borderTop: '1px solid var(--rbl-border)' }}>
                <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 700 }}>All pay</th>
                <td data-label="Total" style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{usd(dept.gross)}</td>
                <td data-label="Share" style={{ ...td, textAlign: 'right', fontWeight: 700 }}>100%</td>
                <td data-label="Per person" style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{usd(average(dept))}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ ...prose, marginTop: 12 }}>
          Regular earnings are the report&apos;s pay for scheduled hours. The site names the report&apos;s codes for holiday and shift pay,
          longevity, stipends, retroactive pay and buy-outs; every other code is in the last row. Overtime and buy-outs together were{' '}
          {pct1(dept.overtime + dept.buyouts, dept.gross)} of the department&apos;s pay.
        </p>

        <h3 style={h3}>Officers, contracts and the 2026 incentive</h3>
        <p style={prose}>
          Officials told Newsday the department is at its highest headcount, {num(f.riverheadOfficers.value)} officers. The Town&apos;s {nd.year}{' '}
          report lists {num(dept.fullTime.paid)} full-time officers of every rank who were paid that year, {num(dept.fullTime.paid - dept.fullTime.left)} of
          them not listed as retired or gone.
        </p>
        <p style={prose}>
          On the East End, Newsday reported, officials cited new union contracts as a major influence in driving up salary totals. The salary schedules in
          Riverhead&apos;s police contracts for 2027 to 2030 rise {(IMPLIED_RAISE * 100).toFixed(2)}% a year, plus {usd(BODYCAM_2027)} in 2027.{' '}
          {pba.status === 'adopted' && soa.status === 'adopted' && pba.meetingDate === soa.meetingDate
            ? <>Both were approved by the Town Board on {longDate(pba.meetingDate)} (Resolutions {pba.number} and {soa.number}).</>
            : <>The PBA&apos;s is {statusPhrase(pba)}, and the SOA&apos;s {statusPhrase(soa)}.</>}{' '}
          The schedules are on the <a href={`${base}/payroll/#raises-2027`} style={link}>payroll page</a>.
        </p>
        <p style={prose}>
          Newsday found that retirement incentives pushed up the number of $200,000 earners on Long Island. Riverhead offered one in 2026. The
          budget adjustment for its severance payouts says &ldquo;{INCENTIVE_PAYOUTS.took}&rdquo;, and was {statusPhrase(payouts)}. It{' '}
          {payouts.status === 'adopted' ? 'moved' : 'would move'} {usd(INCENTIVE_PAYOUTS.fromFundBalance)} from fund balance, {usd(policePayouts)} of it
          for police pay.{d.latest < 2026 ? ` Those payouts are 2026 spending, so none of them is in the ${d.latest} figures here.` : ''} The{' '}
          <a href={`${base}/buyout/`} style={link}>buyout page</a> has the incentive&apos;s terms.
        </p>
        <p style={prose}>Newsday also quoted Supervisor Jerry Halpin on the Town&apos;s pay:</p>
        <blockquote style={quoteStyle} data-quote="halpin">{newsdayQuote('halpinContext')} {newsdayQuote('halpin')}</blockquote>
        <p style={cite}>Newsday, updated {longDate(nd.updated)}</p>
      </section>

      <section id="by-year" aria-labelledby="by-year-heading" style={card}>
        <h2 id="by-year-heading" style={h2}>Paid $100,000 and $200,000 or more</h2>
        <p style={prose}>
          In {first.year} the Town paid {num(first.over['200000'])} people $200,000 or more; in {now.year}, {num(now.over['200000'])}. Over the same
          years its total pay went from {millions(first.gross)} to {millions(now.gross)}, and the number of people it paid from {num(first.paid)} to{' '}
          {num(now.paid)}. Police counts go by the job each person held that year.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
                {['Year', 'People paid', 'Total paid', '$100,000 or more', '$200,000 or more', 'Police among them', '$300,000 or more'].map((h, i) => (
                  <th key={h} scope="col" style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...years].reverse().map((y) => (
                <tr key={y.year} data-year={y.year} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                  <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{y.year}</th>
                  <td data-label="People paid" style={{ ...td, textAlign: 'right' }}>{num(y.paid)}</td>
                  <td data-label="Total paid" style={{ ...td, textAlign: 'right' }}>{millions(y.gross)}</td>
                  <td data-label="$100,000 or more" style={{ ...td, textAlign: 'right' }}>{num(y.over['100000'])}</td>
                  <td data-label="$200,000 or more" style={{ ...td, textAlign: 'right' }}>{num(y.over['200000'])}</td>
                  <td data-label="Police among them" style={{ ...td, textAlign: 'right' }}>{y.police ? `${y.police.over['200000']} of ${y.over['200000']}` : 'no titles'}</td>
                  <td data-label="$300,000 or more" style={{ ...td, textAlign: 'right' }}>{num(y.over['300000'])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="top" aria-labelledby="top-heading" style={card}>
        <h2 id="top-heading" style={h2}>The {d.top.length} highest paid in {d.latest}</h2>
        <p style={prose}>
          Regular pay is salary or wages for scheduled hours. Buy-outs are the report&apos;s leave and termination buy-out codes: sick and vacation
          buy-backs, severance and health-insurance opt-out buy-backs. Other pay is everything else: longevity, holiday and shift differentials,
          stipends, retroactive pay and the report&apos;s remaining codes. {d.over200kLeft > 0 && <>The report lists {d.over200kLeft} of the{' '}
          {now.over['200000']} people paid $200,000 or more as retired or gone.</>}
        </p>
        <PeopleTable people={d.top} />
      </section>

      <section id="overtime" aria-labelledby="overtime-heading" style={card}>
        <h2 id="overtime-heading" style={h2}>Overtime</h2>
        <p style={prose}>
          The Town paid {usd(now.overtime)} in overtime in {now.year}, {change(now.overtime, prior.overtime)} {prior.year}
          {now.police ? <>. Police titles received {pct(now.police.overtime, now.overtime)} of it</> : null}. Overtime was{' '}
          {pct(now.overtime, now.gross)} of everything the Town paid that year.
        </p>
        <p style={prose}>
          Across Long Island&apos;s towns and cities, Newsday found overtime up {f.overtimeChangePct.text} in {nd.year}, and put much of the rise
          down to snow removal in some towns. Riverhead&apos;s was {change1(ny.y.overtime, ny.before.overtime)}. Police
          titles received {usd(ny.beforePolice.overtime)} in {nd.year - 1} and {usd(ny.police.overtime)} in {nd.year}; the rest of the Town&apos;s
          overtime went from {usd(otherOvertime(ny.before))} to {usd(otherOvertime(ny.y))}.
        </p>
        <YearMoney years={years} pick={(y) => y.overtime} label="Overtime" policeShare={(y) => (y.police ? pct(y.police.overtime, y.overtime) : '')} />
        <h3 style={h3}>The most overtime in {d.latest}</h3>
        <PeopleTable people={d.topOvertime} />
      </section>

      <section id="buyouts" aria-labelledby="buyouts-heading" style={card}>
        <h2 id="buyouts-heading" style={h2}>Buy-outs</h2>
        <p style={prose}>
          The report&apos;s buy-out codes came to {usd(now.buyouts)} in {now.year}, {change(now.buyouts, prior.buyouts)} {prior.year}. They mix
          buy-backs of unused sick and vacation leave, which the Town owes as it accrues, with severance and health-insurance opt-out buy-backs,
          which are not leave at all.
        </p>
        <p style={prose}>
          In a year someone retires, their other pay is often far above their usual, and the report doesn&apos;t say how much of it is leave. The{' '}
          <a href={`${base}/payroll/`} style={link}>payroll page&apos;s Separation Pay tab</a> follows that pattern and what the Town owes in unused
          leave.
        </p>
        <YearMoney years={years} pick={(y) => y.buyouts} label="Buy-outs" />
        <h3 style={h3}>The largest buy-outs in {d.latest}</h3>
        <PeopleTable people={d.topBuyouts} />
      </section>

      <section id="method" aria-labelledby="method-heading" style={card}>
        <h2 id="method-heading" style={h2}>How this is counted</h2>
        <ul style={{ ...prose, paddingLeft: 20 }}>
          <li>
            From the Town&apos;s Gross Earnings reports, which list what it paid each person in each year, by pay code. The site keeps them as the{' '}
            <a href={`${base}/payroll/`} style={link}>payroll explorer</a> shows them, where every person&apos;s pay can be looked up.
          </li>
          <li>
            Gross pay is pay, not cost. The Town&apos;s share of health insurance, pensions and payroll taxes comes on top; see{' '}
            <a href={`${base}/fringe-benefits/`} style={link}>fringe benefits</a>.
          </li>
          <li>
            Newsday&apos;s figures are its own analysis of each town&apos;s and city&apos;s payroll data. This page quotes them and doesn&apos;t
            check the other towns&apos;. Its Riverhead police average{sameAverage ? " matches the Town's report to the dollar" : " is set beside the Town's report"}{' '}
            when everyone paid in the Police Department&apos;s units is counted, part-time officers and civilian staff included.
          </li>
          <li>
            Police titles and police department are two groups. The $200,000 counts use titles, which take in the chief and captains wherever they
            are listed. The department figures use the report&apos;s departments, which take in civilian staff too, and are on file from{' '}
            {deptYears[0].year}.
          </li>
          <li>
            A person&apos;s title is the job they held that year, from the Town Board&apos;s salary lists and votes. The reports give no titles
            before {deptYears[0].year}, and after that they can give a later job. Someone who changed jobs during the year counts by the one they
            held longer. The <a href={`${base}/job-history/`} style={link}>titles and promotions page</a> has everyone&apos;s jobs since 2009.
          </li>
          <li>Rebuilt by <code>etl/build_top_earners.py</code> whenever the payroll records are.</li>
        </ul>
        <p style={{ ...prose, fontSize: 15 }}>
          Sources: <a href={d.source.url} style={link}>{d.source.title}</a> (Financial Reports page);{' '}
          <a href={nd.url} style={link}>{nd.publisher}, &ldquo;{nd.headline}&rdquo;</a>, updated {longDate(nd.updated)}.
        </p>
      </section>
    </PageShell>
  )
}

function article(word: string) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a'
}

function PeopleTable({ people }: { people: Person[] }) {
  return (
    <div data-dollars={d.latest} style={{ overflowX: 'auto' }}>
      <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
            {['Name and title', 'Gross pay', 'Regular', 'Overtime', 'Buy-outs', 'Other pay'].map((h, i) => (
              <th key={h} scope="col" style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {people.map((p) => (
            <tr key={p.name} data-person={p.name} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
              <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>
                {p.name}
                <span style={{ display: 'block', fontSize: 13, fontWeight: 400, color: 'var(--rbl-text-muted)' }}>
                  {p.title || 'Title not on file'}{p.left ? ` · listed as ${p.status.toLowerCase()}` : ''}
                </span>
              </th>
              <td data-label="Gross pay" style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{usd(p.gross)}</td>
              <td data-label="Regular" style={{ ...td, textAlign: 'right' }}>{usd(p.regular)}</td>
              <td data-label="Overtime" style={{ ...td, textAlign: 'right' }}>{usd(p.overtime)}</td>
              <td data-label="Buy-outs" style={{ ...td, textAlign: 'right' }}>{usd(p.buyouts)}</td>
              <td data-label="Other pay" style={{ ...td, textAlign: 'right' }}>{usd(p.other)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function YearMoney({ years, pick, label, policeShare }: { years: Year[]; pick: (y: Year) => number; label: string; policeShare?: (y: Year) => string }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, maxWidth: 520 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
            {['Year', label, ...(policeShare ? ['To police titles'] : [])].map((h, i) => (
              <th key={h} scope="col" style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...years].reverse().map((y) => (
            <tr key={y.year} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
              <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{y.year}</th>
              <td data-label={label} style={{ ...td, textAlign: 'right' }}>{usd(pick(y))}</td>
              {policeShare && <td data-label="To police titles" style={{ ...td, textAlign: 'right' }}>{policeShare(y) || 'no titles'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
