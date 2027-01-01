import OutlookPanel from '../../components/OutlookPanel'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import BarRows from '../../components/charts/BarRows'
import { TOTAL, YEARS as CAPITAL_YEARS } from '../../lib/capital-spending'
import { remainingHeadroomCeiling } from '../../lib/fiscal-commitments-2027'
import {
  BASE, BASE_REVENUE, BASE_SPENDING, BASIS, DEFAULTS, RESULTS, SOURCES, TOWN_HALL_NOTE, betterBy, levyToBalance, project,
} from '../../lib/three-year-outlook'

// The site's own outlook for the General Fund, 2028 to 2030
// (lib/three-year-outlook.ts). It says on its face that it is unofficial, what it
// assumes, and why a gap in it is not a forecast of a deficit.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 7 } as const
const table = { width: '100%', borderCollapse: 'collapse', fontSize: 14.5 } as const
const cell = { padding: '9px 10px', borderBottom: '1px solid var(--rbl-border-subtle)', textAlign: 'left', verticalAlign: 'top', color: 'var(--rbl-text-body)' } as const
const num = { ...cell, textAlign: 'right' } as const
const head = { ...cell, color: 'var(--rbl-text-muted)', fontWeight: 600 } as const

const usd = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US')
const million = (n: number) => `$${(Math.abs(n) / 1e6).toFixed(1)} million`

const years = project(DEFAULTS)
const last = years[years.length - 1]
const together = years.reduce((n, y) => n + y.gap, 0)
const slower = project({ ...DEFAULTS, health: 4 })[2]
const capital = TOTAL.general / CAPITAL_YEARS.length
const growth = [
  { label: 'Pay', value: last.pay - BASE.uniformedPay - BASE.otherPay },
  { label: 'Health insurance', value: last.health - BASE.health },
  { label: 'Pensions', value: last.pensions - BASE.uniformedPension - BASE.otherPension },
  { label: 'Services, supplies and equipment', value: last.other - BASE.other },
  { label: 'Payroll tax', value: last.payrollTax - BASE.uniformedPayrollTax - BASE.otherPayrollTax },
]

export const metadata = {
  title: 'Three-year outlook, 2028 to 2030',
  description: 'This site’s own projection of the Town of Riverhead’s General Fund from 2028 to 2030: what today’s services would cost, how far taxes would go, and what you can change.',
}

export default function ThreeYearOutlookPage() {
  return (
    <PageShell contents
      title="Three-year outlook, 2028 to 2030"
      subtitle="This page estimates what today’s Town services would cost over the next three years, and how far a 2% tax increase would go. This is our own projection, not the Town’s."
    >
      <PlainCallout
        tips={[
          { label: 'General Fund', text: 'this is the Town’s main account. It pays for police, Town Hall, parks and most other services.' },
          { label: 'Levy', text: 'it is the total the Town collects in property taxes. Your own bill also depends on your assessment.' },
          { label: 'Unofficial', text: 'only the Town Board can adopt a financial plan, and the Town has not published one.' },
        ]}
      >
        If the Town kept today’s services and raised the levy 2% a year, its budget would fall short by about{' '}
        <strong>{million(years[0].gap)} in 2028, {million(years[1].gap)} in 2029 and {million(last.gap)} in 2030</strong>. Pay and
        health insurance grow faster than 2%. That is a gap in the budget, not a forecast of a deficit. In 2024 and 2025 the
        Town finished the year {million(betterBy(RESULTS[0]))} and {million(betterBy(RESULTS[1]))} better than it had budgeted.
      </PlainCallout>

      <section style={card} aria-labelledby="try">
        <h2 id="try" style={h2}>Change the assumptions</h2>
        <p style={prose}>Move a slider to see what it does. The starting figures are explained below.</p>
        <OutlookPanel />
      </section>

      <section style={card} aria-labelledby="why">
        <h2 id="why" style={h2}>What pushes spending up</h2>
        <BarRows
          title={`Spending would rise ${million(last.spending - BASE_SPENDING)} by 2030`}
          lede={`Growth from the 2027 budget of ${usd(BASE_SPENDING)}, with the starting assumptions.`}
          source="This site’s projection."
          format={million}
          rows={growth.map((g) => ({ label: g.label, value: g.value }))}
        />
        <p style={{ ...prose, margin: '14px 0 0' }}>
          Over the same three years a 2% levy increase and 2% more of other revenue would bring in{' '}
          {million(last.levy + last.otherRevenue - BASE_REVENUE.levy - BASE_REVENUE.other)}.
        </p>
      </section>

      <section style={card} aria-labelledby="results">
        <h2 id="results" style={h2}>Why the real gap could be smaller</h2>
        <p style={prose}>Town budgets have been cautious. They planned to use savings, and ended the year adding to them.</p>
        <table className="rbl-stack" style={table}>
          <thead><tr><th scope="col" style={head}>Year</th><th scope="col" style={{ ...head, textAlign: 'right' }}>As first budgeted</th><th scope="col" style={{ ...head, textAlign: 'right' }}>As it turned out</th><th scope="col" style={{ ...head, textAlign: 'right' }}>Better by</th></tr></thead>
          <tbody>
            {RESULTS.map((r) => (
              <tr key={r.year}>
                <th scope="row" style={{ ...cell, fontWeight: 700, color: 'var(--rbl-title)' }}><span>{r.year}</span></th>
                <td data-label="As first budgeted" style={num}><span>{usd(r.budgeted)}</span></td>
                <td data-label="As it turned out" style={num}><span>+{usd(r.actual)}</span></td>
                <td data-label="Better by" style={{ ...num, fontWeight: 600 }}><span>{usd(betterBy(r))}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ ...prose, margin: '12px 0 0' }}>
          The cushion may be thinner now. The 2027 budget counts on $1,000,000 of interest, where the 2026 budget counted on
          $50,000. Money that used to arrive as a surprise is already in the plan. Figures:{' '}
          <a href={SOURCES.audit2024.url} style={link}>{SOURCES.audit2024.title}</a>;{' '}
          <a href={SOURCES.audit2025.url} style={link}>{SOURCES.audit2025.title}</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="close">
        <h2 id="close" style={h2}>What would close the gap</h2>
        <ul style={{ ...list, margin: 0 }}>
          <li><strong>Taxes alone:</strong> the levy would have to grow about {levyToBalance(DEFAULTS).toFixed(1)}% a year. Going past the State cap takes a 60% vote of the Board.</li>
          <li><strong>Slower health costs:</strong> if health insurance grew 4% a year, the 2030 gap would shrink to {million(slower.gap)}.</li>
          <li><strong>Savings:</strong> covering all three years would take {million(together)}, on top of the {usd(BASE_REVENUE.savings)} a year already assumed. At most {million(remainingHeadroomCeiling)} was left above the Town’s 15% savings floor after 2026’s known uses. Savings can be spent once. The costs come back every year.</li>
          <li><strong>New revenue or less spending:</strong> the size of the gap is the size of the choice. <a href={`${base}/spending-reduction-2027/`} style={link}>Ways to cut spending</a> and <a href={`${base}/scenarios/`} style={link}>Try your own budget</a> show what is in reach.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="basis">
        <h2 id="basis" style={h2}>What it assumes</h2>
        <table className="rbl-stack" style={table}>
          <thead><tr><th scope="col" style={head}>Item</th><th scope="col" style={head}>Assumed</th><th scope="col" style={head}>Why</th></tr></thead>
          <tbody>
            {BASIS.map((b) => (
              <tr key={b.item}>
                <th scope="row" style={{ ...cell, fontWeight: 600, color: 'var(--rbl-title)' }}><span>{b.item}</span></th>
                <td data-label="Assumed" style={{ ...cell, minWidth: 140 }}><span>{b.assumed}</span></td>
                <td className="rbl-stack-prose" data-label="Why" style={cell}><span>{b.why}{b.source && <> <a href={SOURCES[b.source].url} style={link}>Source</a></>}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ ...help, margin: '12px 0 0' }}>
          Only the police raises are settled through 2030. Staff numbers stay as they are in the 2027 budget. Raises for moving
          up a pay step, and savings when new hires replace retirees, are left out because they pull in opposite directions.
        </p>
      </section>

      <section style={card} aria-labelledby="missing">
        <h2 id="missing" style={h2}>What isn’t in it</h2>
        <ul style={{ ...list, margin: 0 }}>
          <li><strong>Building and buying.</strong> From 2019 to 2025 the General Fund moved about {million(capital)} a year into <a href={`${base}/capital-spending/`} style={link}>capital projects</a>. The 2027 budget has no line for it, so a move like that would take a Board vote during the year.</li>
          <li><strong>The Town Hall loan.</strong> The 2027 budget pays {usd(TOWN_HALL_NOTE.principal + TOWN_HALL_NOTE.interest)} on a short-term note that must become bonds by {TOWN_HALL_NOTE.deadline}. The interest rate on those bonds isn’t known.</li>
          <li><strong>Social Security.</strong> If Congress raised the payroll tax, <a href={`${base}/social-security/`} style={link}>the Town would pay more as an employer</a>.</li>
          <li><strong>Other funds.</strong> Highways, street lights, water, sewer and garbage have their own budgets.</li>
          <li><strong>A recession, a storm or a cut in State aid.</strong> Any of them would change the picture.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="plan">
        <h2 id="plan" style={h2}>Why a town should have its own</h2>
        <p style={{ ...prose, margin: 0 }}>
          The State Comptroller’s <a href="https://www.osc.ny.gov/files/local-government/publications/pdf/multiyear.pdf" style={link}>guide for local governments</a> says
          a multiyear plan “helps identify and manage potential fiscal difficulties before crises emerge.” The Government Finance
          Officers Association <a href="https://www.gfoa.org/materials/long-term-financial-planning" style={link}>recommends</a> looking
          “at least five years into the future.” Neither is a legal requirement for the Town. This page is a starting point
          residents can test, and the Board could ask for an official one. See <a href={`${base}/gfoa/`} style={link}>how the Town compares with these practices</a>.
        </p>
      </section>
    </PageShell>
  )
}
