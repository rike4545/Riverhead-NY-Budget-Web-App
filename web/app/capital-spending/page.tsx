import CapitalByYear from '../../components/CapitalByYear'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import BarRows from '../../components/charts/BarRows'
import ColumnChart from '../../components/charts/ColumnChart'
import StackedBar from '../../components/charts/StackedBar'
import {
  ASK, AUDITS, CLOSED, CLOSED_SOURCE, DEFICIT, EVERYTHING, FILED, FILINGS, LIGHTING_BOND, NOTE_REPAID, OPENING, PAID_BY, TOTAL, TOWN_HALL, TOWN_SQUARE_LAND, YEARS,
} from '../../lib/capital-spending'

// Seven years of the Capital Projects Fund (lib/capital-spending.ts): what it
// bought, who paid, why it ran below zero, how the Town's reports to the State
// compare with the audits, and what no published record shows.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 7 } as const
const table = { width: '100%', borderCollapse: 'collapse', fontSize: 14.5 } as const
const cell = { padding: '9px 10px', borderBottom: '1px solid var(--rbl-border-subtle)', textAlign: 'right', verticalAlign: 'top', color: 'var(--rbl-text-body)' } as const
const left = { ...cell, textAlign: 'left' } as const
const head = { ...cell, color: 'var(--rbl-text-muted)', fontWeight: 600 } as const

const usd = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US')
const million = (n: number) => `${n < 0 ? '−' : ''}$${(Math.abs(n) / 1e6).toFixed(1)} million`
const share = (n: number, of: number) => `${Math.round((n / of) * 100)}%`
const A = ({ y, children }: { y: number; children?: React.ReactNode }) => <a href={AUDITS[y].url} style={link}>{children ?? AUDITS[y].title}</a>

const last = YEARS[YEARS.length - 1]
const costed = CLOSED.filter((c) => c.cost !== undefined)

export const metadata = {
  title: 'Seven years of capital spending',
  description: 'Where the Town of Riverhead’s Capital Projects Fund spent $41.5 million from 2019 to 2025, who paid, and how the Town’s reports compare with its audits.',
}

export default function CapitalSpendingPage() {
  return (
    <PageShell contents
      title="Seven years of capital spending"
      subtitle="Track what the Town bought and built from 2019 to 2025, who paid for it, and how its reports to the State compare with the audits."
    >
      <PlainCallout
        tips={[
          { label: 'Capital Projects Fund', text: 'it is the Town’s account for things that last, such as land, buildings, roads and parks. It has no yearly budget. The Board sets one for each project.' },
          { label: 'Short-term note', text: 'this is a loan of about a year that the Town renews until it sells long-term bonds. Officials call it a BAN.' },
          { label: 'Audit', text: 'an outside accounting firm checks the Town’s books each year.' },
        ]}
      >
        The fund spent <strong>{usd(TOTAL.spent)}</strong> in seven years, by the audits’ count. Land and Town buildings took{' '}
        {share(TOTAL.by.land, TOTAL.spent)} of it, mostly two purchases: the new Town Hall in 2023 and the Town Square land in
        2021. More than half of the money was borrowed. Every audited dollar is accounted for here: what came in matches what
        went out and what was left. <strong>No published record says what each project cost</strong>, and that is the gap to
        close.
      </PlainCallout>

      <section style={card} aria-labelledby="years">
        <h2 id="years" style={h2}>What it spent each year</h2>
        <CapitalByYear />
        <ul style={{ ...list, margin: '14px 0 0' }}>
          <li><strong>2021:</strong> the Town bought land for the Town Square for {usd(TOWN_SQUARE_LAND.price)} (<A y={2021} />, page {TOWN_SQUARE_LAND.page}).</li>
          <li><strong>2023:</strong> it bought 4–6 West Second Street and 214 Griffing Avenue for {usd(TOWN_HALL.price)}, “for the purpose of use as a new Town Hall” (<A y={2022} />, page {TOWN_HALL.page}).</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="paid">
        <h2 id="paid" style={h2}>Who paid</h2>
        <StackedBar
          title="More than half of the money was borrowed"
          lede={`Everything that came into the fund from 2019 to 2025: ${usd(TOTAL.in)}.`}
          source={`Audited statements and notes on transfers, 2019 to 2025. The audits list the ${usd(LIGHTING_BOND.amount)} lighting bond as a transfer; this page counts it as borrowed.`}
          format={usd}
          segments={[
            { label: 'Borrowed', value: PAID_BY.borrowed, color: 'var(--rbl-series-blue)', note: `Mostly two notes: ${usd(TOWN_HALL.price)} for Town Hall and ${usd(NOTE_REPAID.left)} for the Town Square.` },
            { label: 'Other Town funds', value: PAID_BY.town, color: 'var(--rbl-series-gold)', note: `${usd(TOTAL.general)} came from the General Fund, which pays for most Town services.` },
            { label: 'State, county and federal aid', value: PAID_BY.aid, color: 'var(--rbl-series-teal)', note: 'Mainly State road money and grants.' },
            { label: 'Donations, local grants and interest', value: PAID_BY.other, color: 'var(--rbl-series-slate)' },
          ]}
        />
        <p style={{ ...prose, margin: '14px 0 0' }}>
          The General Fund’s share includes {usd(NOTE_REPAID.each * NOTE_REPAID.years.length)} that paid down the Town Square
          note, half in 2023 and half in 2024. That note began at {usd(NOTE_REPAID.first)}. Of the money that came in,{' '}
          {usd(TOTAL.spent)} was spent, {usd(TOTAL.returned)} left over from finished projects went back to the funds it came
          from, and {usd(TOTAL.rise)} stayed in the fund.
        </p>
      </section>

      <section style={card} aria-labelledby="balance">
        <h2 id="balance" style={h2}>Why the fund ran below zero</h2>
        <ColumnChart
          title="The fund ended 2021, 2022 and 2023 in the red"
          lede={`The audited balance at the end of each year. The fund began 2019 with ${usd(OPENING)}.`}
          source="Audited statements, 2019 to 2025."
          columns={YEARS.map((y) => ({ label: String(y.year), value: y.ending / 1e6, display: million(y.ending).replace(' million', 'M'), color: y.ending < 0 ? 'var(--rbl-series-gold)' : 'var(--rbl-series-blue)', emphasis: true }))}
          format={(n) => `${n < 0 ? '−' : ''}$${Math.abs(n).toFixed(1)}M`}
          valueLabel="Balance"
        />
        <p style={{ ...prose, margin: '14px 0 0' }}>
          This was an accounting effect, not overspending. When a town buys land with a short-term note, the rules count the
          note as a debt of the fund. The purchase shows as spending, and the loan doesn’t show as money coming in until it is
          made long-term. The <A y={DEFICIT.year} /> says the shortfall “{DEFICIT.quote}” (page {DEFICIT.page}).
        </p>
      </section>

      <section style={card} aria-labelledby="reports">
        <h2 id="reports" style={h2}>The first report and the audit don’t always match</h2>
        <p style={prose}>
          The Town sends the State a financial report each spring. The audit is finished later and corrects it. The next year’s
          report usually carries the audited figures. For 2021 to 2023 the year-end balance moved by hundreds of thousands of
          dollars or more, so check a new year’s first report again once the audit is out.
        </p>
        <table className="rbl-stack" style={table}>
          <thead><tr>
            <th scope="col" style={{ ...head, textAlign: 'left' }}>Year</th><th scope="col" style={head}>Spending first reported</th><th scope="col" style={head}>Spending audited</th>
            <th scope="col" style={head}>Balance first reported</th><th scope="col" style={head}>Balance audited</th><th scope="col" style={{ ...head, textAlign: 'left' }}>Why they differ</th>
          </tr></thead>
          <tbody>
            {FILED.map((f) => {
              const y = YEARS.find((v) => v.year === f.year)!
              const spent = Object.values(y.spent).reduce((a, b) => a + b, 0)
              return (
                <tr key={f.year}>
                  <th scope="row" style={{ ...left, fontWeight: 700, color: 'var(--rbl-title)' }}><span>{f.year}</span></th>
                  <td data-label="Spending first reported" style={cell}><span>{usd(f.first.spent)}</span></td>
                  <td data-label="Spending audited" style={cell}><span>{usd(spent)}</span></td>
                  <td data-label="Balance first reported" style={cell}><span>{usd(f.first.ending)}</span></td>
                  <td data-label="Balance audited" style={cell}><span>{usd(y.ending)}</span></td>
                  <td className="rbl-stack-prose" data-label="Why they differ" style={{ ...left, minWidth: 220 }}><span>{f.why}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p style={{ ...help, margin: '12px 0 0' }}>
          The first reports drop cents. Reports to the State:{' '}
          {FILED.map((f, i) => <span key={f.year}>{i > 0 && ', '}<a href={FILINGS[f.year].url} style={link}>{f.year}</a></span>)}. Audits:{' '}
          {YEARS.map((y, i) => <span key={y.year}>{i > 0 && ', '}<A y={y.year}>{y.year}</A></span>)}.
        </p>
      </section>

      <section style={card} aria-labelledby="rest">
        <h2 id="rest" style={h2}>This fund is less than half of the Town’s capital spending</h2>
        <BarRows
          title={`About ${million(EVERYTHING)} in all`}
          lede="The Town also buys trucks and equipment and repaves roads from its everyday funds. The sewer and water districts pay for their own projects."
          source="Audits, 2019 to 2025: the capital outlay line that reconciles the governmental funds, and “payments to contractors” in the sewer and water cash-flow statements."
          format={million}
          rows={[
            { label: 'Capital Projects Fund', value: TOTAL.spent, highlight: true },
            { label: 'Water district projects', value: TOTAL.water, note: `${usd(last.water)} of it in ${last.year} alone.` },
            { label: 'Other Town funds', value: TOTAL.allGovernmental - TOTAL.spent },
            { label: 'Sewer district projects', value: TOTAL.sewer },
          ]}
        />
        <p style={{ ...help, margin: '14px 0 0' }}>
          Treat the total as approximate. The sewer and water figures are cash paid in the year, and the others are counted when
          the work was done. A little of what the Capital Projects Fund spends is later booked as repairs.
        </p>
      </section>

      <section style={card} aria-labelledby="projects">
        <h2 id="projects" style={h2}>What some projects cost</h2>
        <p style={prose}>
          On June 16, 2026, the Board closed {CLOSED.length} projects from this fund. {costed.length} of the resolutions give
          enough to know the cost: {million(costed.reduce((n, c) => n + c.cost!, 0))} altogether.
        </p>
        <table className="rbl-stack" style={table}>
          <thead><tr>
            <th scope="col" style={{ ...head, textAlign: 'left' }}>Project</th><th scope="col" style={head}>Budget</th><th scope="col" style={head}>Cost</th><th scope="col" style={{ ...head, textAlign: 'left' }}>Paid for by</th>
          </tr></thead>
          <tbody>
            {CLOSED.map((c) => (
              <tr key={c.resolution}>
                <th scope="row" style={{ ...left, fontWeight: 600, color: 'var(--rbl-title)' }}><span>{c.project}</span></th>
                <td data-label="Budget" style={cell}><span>{c.budget === undefined ? 'Not stated' : usd(c.budget)}</span></td>
                <td data-label="Cost" style={{ ...cell, fontWeight: 600 }}><span>{c.cost === undefined ? 'Not stated' : `${usd(c.cost)}${c.workedOut ? '*' : ''}`}</span></td>
                <td className="rbl-stack-prose" data-label="Paid for by" style={left}><span>{c.paidBy}.{c.note && <span style={{ display: 'block', color: 'var(--rbl-text-muted)', fontSize: 13.5 }}>{c.note}</span>}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ ...help, margin: '12px 0 0' }}>
          *Worked out here: the budget less the money the resolution says was left. Resolutions 2026-566 to 2026-580,{' '}
          <a href={CLOSED_SOURCE.url} style={link}>{CLOSED_SOURCE.title}</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="missing">
        <h2 id="missing" style={h2}>What can’t be shown, and what to ask for</h2>
        <p style={prose}>
          The audits and State reports stop at totals by purpose. The Board adopts a budget for each project and
          gives it a number, but no document the Town posts puts the projects, their budgets and their spending in one list.
          The Town would have it in its ledger. This request would get it:
        </p>
        <p style={{ ...prose, padding: 14, border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, background: 'var(--rbl-surface-2)' }}>{ASK}</p>
        <p style={{ ...prose, margin: 0 }}>
          <a href={`${base}/records/`} style={link}>How to send the Town a records request</a>. For what the Town still owes, see{' '}
          <a href={`${base}/capital-debt/`} style={link}>Projects and borrowing</a>. For what comes next, see the{' '}
          <a href={`${base}/three-year-outlook/`} style={link}>three-year outlook</a>.
        </p>
      </section>
    </PageShell>
  )
}
