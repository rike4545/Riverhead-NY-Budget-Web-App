import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { NEWSDAY, TOP_EARNERS as d, type Person, type Year } from '../../lib/top-earners'

// Who the Town paid the most, in the terms of Newsday's yearly analysis of Long
// Island town payrolls. Figures from etl/build_top_earners.py; see lib/top-earners.ts.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16.5, lineHeight: 1.6, maxWidth: '75ch' } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 22 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const th = { padding: '8px 10px', fontSize: 13, color: 'var(--rbl-text-muted)', fontWeight: 600 } as const
const td = { padding: '8px 10px' } as const
const num = (n: number) => n.toLocaleString('en-US')
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const millions = (n: number) => `$${(n / 1e6).toFixed(1)} million`
const pct = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`
const change = (now: number, before: number) => {
  const p = Math.round(((now - before) / before) * 100)
  return p === 0 ? 'about the same as' : `${p > 0 ? 'up' : 'down'} ${Math.abs(p)}% from`
}

export const metadata = {
  title: 'Top earners and overtime: who the Town paid $100,000 and $200,000',
  description: 'How many people the Town of Riverhead paid $100,000 and $200,000 or more, how much was overtime and buy-outs, and how it changed from 2018 to 2025, from the Town’s payroll report.',
}

export default function TopEarnersPage() {
  const years = d.years
  const now = years[years.length - 1]
  const prior = years[years.length - 2]
  const first = years[0]
  const top = d.top[0]
  const police200 = now.police?.over['200000'] ?? 0
  const titledYears = years.filter((y) => y.police)

  return (
    <PageShell contents
      title="Top earners and overtime"
      subtitle={`Who the Town paid $100,000 and $200,000 or more in ${d.latest}, how much came from overtime and buy-outs, and how that has changed since ${first.year}.`}
    >
      <PlainCallout
        tips={[
          { label: 'Paid', text: 'anyone the Town paid that year, including part-time and seasonal staff and people who left during it.' },
          { label: 'Gross pay', text: 'everything the Town paid the person in the year, before taxes. Health insurance and pension costs are not in it.' },
          { label: 'Police', text: 'every police title, from officer to chief, including the chief and captains who aren’t in a union. Civilian dispatchers aren’t counted.' },
        ]}
      >
        Each year <a href={NEWSDAY.url} style={link}>Newsday</a> counts how many people each Long Island town paid $100,000 and $200,000 or more,
        and how much of it was overtime and payouts. Here is Riverhead, from the Town&apos;s own payroll report. In {d.latest} the Town paid{' '}
        {num(now.paid)} people {usd(now.gross)}. <strong>{num(now.over['100000'])}</strong> were paid $100,000 or more, and{' '}
        <strong>{num(now.over['200000'])}</strong> were paid $200,000 or more; {police200} of those {now.over['200000']} hold police titles. The highest
        paid, {article(top.title)} {top.title.toLowerCase()}, received {usd(top.gross)}
        {top.buyouts > 0 ? <>, including {usd(top.buyouts)} in buy-outs</> : null}.
      </PlainCallout>

      <section id="by-year" aria-labelledby="by-year-heading" style={card}>
        <h2 id="by-year-heading" style={h2}>Paid $100,000 and $200,000 or more</h2>
        <p style={prose}>
          In {first.year} the Town paid {num(first.over['200000'])} people $200,000 or more; in {now.year}, {num(now.over['200000'])}. Over the same
          years its total pay went from {millions(first.gross)} to {millions(now.gross)}, and the number of people it paid from {num(first.paid)} to{' '}
          {num(now.paid)}. Titles are on file from {titledYears[0]?.year}, so earlier years have no police count.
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
        <YearMoney years={years} pick={(y) => y.overtime} label="Overtime" policeShare={(y) => (y.police ? pct(y.police.overtime, y.overtime) : '')} />
        <h3 style={{ margin: '16px 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>The most overtime in {d.latest}</h3>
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
        <h3 style={{ margin: '16px 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>The largest buy-outs in {d.latest}</h3>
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
            Newsday works from each town&apos;s payroll records too, but may count differently, for example in who is included or how payouts are
            grouped, so its Riverhead figures can differ a little from these.
          </li>
          <li>Rebuilt by <code>etl/build_top_earners.py</code> whenever the payroll records are.</li>
        </ul>
        <p style={{ ...prose, fontSize: 15 }}>
          Sources: <a href={d.source.url} style={link}>{d.source.title}</a> (Financial Reports page); <a href={NEWSDAY.url} style={link}>{NEWSDAY.label}</a>.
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
    <div style={{ overflowX: 'auto' }}>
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
