import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import SpendingByYear from '../../components/SpendingByYear'
import { AUDITED_OPERATIONS } from '../../lib/audits'
import { TODAYS, adjust } from '../../lib/inflation'
import { LAST_SPENT, TOTALS, VIEWS, YEARS, budgetRecord, generalFundLines, leftOut } from '../../lib/spending-by-year'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const prose = { margin: '0 0 12px', maxWidth: '75ch', color: 'var(--rbl-text-body)', fontSize: 16.5, lineHeight: 1.6 } as const

const first = YEARS[0].year, budgets = YEARS.filter((y) => y.kind === 'budget').map((y) => y.year)
const at = (year: number) => TOTALS[YEARS.findIndex((y) => y.year === year)]
const million = (n: number) => `$${(n / 1e6).toFixed(1)} million`
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const moved = (from: number, to: number) => { const pct = Math.round((to / from - 1) * 100); return pct === 0 ? 'about the same' : `${pct > 0 ? 'up' : 'down'} ${Math.abs(pct)}%` }
const published = moved(at(first), at(LAST_SPENT)), real = moved(adjust(at(first), first), adjust(at(LAST_SPENT), LAST_SPENT))
const out = leftOut(LAST_SPENT), start = leftOut(first)
const audit = AUDITED_OPERATIONS[LAST_SPENT], lines = generalFundLines(LAST_SPENT)

export const metadata = {
  title: 'Spending by year',
  description: `What the Town of Riverhead, NY spent every year from ${first} to ${LAST_SPENT}, and what it budgeted for ${budgets.join(' and ')}: by service, by fund and by kind of cost, before and after inflation.`,
}

export default function SpendingByYearPage() {
  return (
    <PageShell earlierDollars
      title="Spending by year"
      subtitle={`See what the Town spent each year from ${first} to ${LAST_SPENT}, and what it has budgeted for ${budgets.join(' and ')}. Pick a year, then open a row to see what it’s made of.`}
    >
      <PlainCallout
        tips={[
          { label: 'Pick a year', text: 'choose any bar, and the list below it changes to that year.' },
          { label: 'Sort the money', text: 'you can sort it by the service it paid for, by the fund it came from, or by what was bought.' },
          { label: 'Adjust for inflation', text: 'the button above redraws the years at today’s prices, which is the fair way to compare them.' },
        ]}
      >
        <span data-dollars="none">
          The Town spent <strong>{million(at(LAST_SPENT))}</strong> in {LAST_SPENT} on services, benefits and debt, against {million(at(first))} in {first}.
          That is {published} in the figures as published. But prices rose too. In {TODAYS} it is {million(adjust(at(LAST_SPENT), LAST_SPENT))} against{' '}
          {million(adjust(at(first), first))}, so after inflation spending is <strong>{real}</strong>.
        </span>
      </PlainCallout>

      <SpendingByYear years={YEARS} lastSpent={LAST_SPENT} totals={TOTALS} views={VIEWS} />

      <section aria-labelledby="counted" style={{ marginTop: 16, padding: 20, border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, background: 'var(--rbl-surface)' }}>
        <h2 id="counted" style={{ margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 22 }}>What is counted</h2>
        <p style={prose}>
          Each year’s spending is the actual figure the Town printed for every line, two years later, in its Budget Supplement. {budgets.join(' and ')} have
          no result yet, so they are the adopted budgets, and budgets tend to be higher than what is spent: the Town spent less than it had
          budgeted in {budgetRecord.under === budgetRecord.of ? 'every one' : budgetRecord.under} of the {budgetRecord.of} years from {budgetRecord.from} to {LAST_SPENT}.
        </p>
        <p style={prose}>To count each dollar once, and only money that was spent, these are left out:</p>
        <ul style={{ ...prose, paddingLeft: 22 }}>
          <li><strong>Money moved between Town funds</strong>, {usd(out.transfers)} in {LAST_SPENT}. It is counted where it is finally spent.</li>
          <li><strong>Old bonds swapped for new ones</strong>, {usd(start.refunding)} in {first}. The Town replaced debt with cheaper debt. It bought nothing.</li>
          <li><strong>Depreciation and other entries that move no money</strong>, {usd(out.nonCash)} in {LAST_SPENT}, mostly the yearly wear on the water and sewer systems.</li>
          <li><strong>Money budgeted into savings</strong>, and a {usd(out.passedThrough)} federal grant that only passed through the Water District’s books in {LAST_SPENT} on its way to the Suffolk County Water Authority.</li>
        </ul>
        <p style={prose}>
          Big building projects are paid for from the <a href={`${base}/capital-spending/`} style={link}>Capital Projects Fund</a>, which has no yearly
          budget and isn’t here. The payments on what was borrowed for them are.
        </p>
        <p style={prose}>
          The figures hold together: the three ways of sorting come to the same total every year, and the General Fund’s {LAST_SPENT} lines, with its
          transfers, add up to {usd(lines)}, against {usd(audit.expenditures + audit.transfersOut)} in the audit.
        </p>
        <p style={{ ...prose, marginBottom: 0, color: 'var(--rbl-text-muted)', fontSize: 14.5 }}>
          Source: Town of Riverhead Budget Supplements, 2020 to 2027 editions, at <a href="https://www.townofriverheadny.gov/206/Financial-Reports" rel="noopener" style={link}>the Town’s Financial Reports page</a>.
          This page is modelled on <a href="https://openbudget.ny.gov/overview/overview-spendFunction.html" rel="noopener" style={link}>New York State’s budget charts</a>, which
          are built from <a href="https://github.com/datamade/ny-budget" rel="noopener" style={link}>DataMade’s open-source explorer</a>. For what each
          service costs with its share of benefits, and what it earns back in fees, see <a href={`${base}/programs/`} style={link}>Spending by service</a>.
        </p>
      </section>
    </PageShell>
  )
}
