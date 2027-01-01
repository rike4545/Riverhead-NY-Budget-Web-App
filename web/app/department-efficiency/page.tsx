import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import DepartmentEfficiency from '../../components/DepartmentEfficiency'
import DepartmentRates from '../../components/DepartmentRates'
import { daysIn, departmentMeasures, type HistoryLine, type OneOff } from '../../lib/dept-efficiency'
import { plainAccountName, departmentName, FUND_NAMES, isFundWide } from '../../lib/account-names'
import { ONE_OFF_EXPLAINED } from '../../lib/account-changes'
import { riverheadPopulation } from '../../lib/population'
import lineHistory from '../../public/data/budget-supplement/line-history.json'
import { lineStageLabel } from '../../lib/budget-stages'
import { TOTALS, YEARS } from '../../lib/spending-by-year'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const note = { margin: '0 0 8px', maxWidth: '75ch', color: 'var(--rbl-text-body)', fontSize: 15.5, lineHeight: 1.6 } as const

export const metadata = {
  title: 'Department efficiency',
  description: 'What each Town of Riverhead department costs a day, a month and a year, and how they compare on spending, growth, cost per resident and how close they come to budget, with the lines a review would start with and survey kits to print.',
}

const oneOffs: OneOff[] = Object.entries(ONE_OFF_EXPLAINED).map(([account, o]) => ({ account, year: o.year, amount: o.amount, number: o.number }))
const actualYears = lineHistory.actualYears as number[]
const adoptedYears = lineHistory.adoptedYears as number[]
const accounts = lineHistory.accounts as unknown as HistoryLine[]
const departments = departmentMeasures(accounts, { plainAccountName, departmentName, FUND_NAMES, isFundWide }, actualYears, adoptedYears, riverheadPopulation.estimate, oneOffs)
const lastYear = Math.max(...actualYears)
const currentYear = Math.max(...adoptedYears)
const budgetYear = lineHistory.budgetYear

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const budgeted = (account: string) => accounts.find((l) => l.account === account)?.proposed ?? 0
const snow = departments.find((d) => d.key === 'DA1-5142')?.proposed ?? 0
/** The Supervisor's press release of December 28, 2026, and the resolution that paid to film the 2022 inauguration: 3.75 hours at $60. */
const NOTICE = 'https://www.townofriverheadny.gov/DocumentCenter/View/4281/12-28-26---Supervisor-Halpin-2027-Inauguration'
const FILMING = 'https://riverheadny.portal.civicclerk.com/event/1600/files/agenda/3150'

export default function DepartmentEfficiencyPage() {
  return (
    <PageShell contents
      title="Department efficiency"
      subtitle={`Track how each department and cost center has spent, against its budget, from ${Math.min(...actualYears)} to ${lastYear}. The page also lists the lines and questions a review would start with, and survey kits to hear from residents and staff.`}
    >
      <PlainCallout
        tips={[
          { label: 'Cost center', text: 'this is a fund and function in the Town’s accounts, such as the General Fund’s Police (A01-3120) or the Highway Fund’s snow removal (DA1-5142).' },
          { label: 'From budget', text: 'it shows how far actual spending landed from the original adopted budget, on average. Smaller means the budget was a better guide.' },
          { label: 'Not a finding', text: 'the measures point to questions. Only the department can say why a number moved.' },
        ]}
      >
        Every figure here comes from the Town’s Budget Supplements: actual spending for each year from {Math.min(...actualYears)} to {lastYear}, adopted
        budgets from {Math.min(...adoptedYears)} to {currentYear}, and the {lineHistory.budgetYear} {lineStageLabel(lineHistory.budgetYear).toLowerCase()} budget. Employee benefits are budgeted for each
        fund as a whole, so they are not in any department’s figures. One-time entries the records explain are taken out ({oneOffs.map((o) => `Resolution ${o.number}`).join(', ')});
        see <a href={`${base}/outliers/#by-category`} style={link}>Unusual spending patterns</a>. The budget records show cost, not output, so the surveys
        and questions are how a review learns what the money buys.
      </PlainCallout>
      <DepartmentRates
        departments={departments}
        totals={Object.fromEntries(YEARS.map((y, i) => [y.year, TOTALS[i]] as const).filter(([year]) => [lastYear, currentYear, budgetYear].includes(year)))}
        lastYear={lastYear}
        currentYear={currentYear}
      >
        <h3 style={{ margin: '18px 0 6px', color: 'var(--rbl-title)', fontSize: 17 }}>Why a real day can cost more</h3>
        <p style={note}>These are averages. The records give only the year’s total, and some costs fall on particular days:</p>
        <ul style={{ ...note, margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
          <li>
            <strong>Holidays and overtime.</strong> The {budgetYear} police budget has {usd(budgeted('A01-3-3120-122-UNI-00000'))} for uniformed officers’ holiday
            pay and {usd(budgeted('A01-3-3120-111-UNI-00000'))} for their overtime. The average spreads both over all {daysIn(budgetYear)} days.
          </li>
          <li>
            <strong>Snow.</strong> The {budgetYear} snow removal budget is {usd(snow)}, or {usd(snow / daysIn(budgetYear))} a day on average. The work comes when it snows.
          </li>
          <li>
            <strong>A ceremony on a holiday.</strong> Town Hall is closed on New Year’s Day, so holding an inauguration then can mean overtime. The Town set
            Supervisor Halpin’s January 2027 swearing-in for a regular Board meeting instead, <a href={NOTICE} rel="noopener" style={link}>to save “on overtime
            and additional costs.”</a> In 2022 the Board paid $225 to film that year’s ceremony
            (<a href={FILMING} rel="noopener" style={link}>Resolution 2022-169</a>). That is the only inauguration bill this site has found in Board records, and it
            has found no record of the staff hours any of them took.
          </li>
        </ul>
        <p style={{ ...note, margin: '14px 0 0', color: 'var(--rbl-text-muted)', fontSize: 14 }}>
          The whole Town’s figure is the one on <a href={`${base}/spending-by-year/`} style={link}>Spending by year</a>. It leaves out money moved between Town
          funds, money budgeted into savings, and depreciation. Department figures don’t include their share of benefits;{' '}
          <a href={`${base}/programs/`} style={link}>Spending by service</a> adds it.
        </p>
      </DepartmentRates>
      <DepartmentEfficiency
        departments={departments}
        lastYear={lastYear}
        currentYear={currentYear}
        budgetYear={budgetYear}
        population={riverheadPopulation.estimate}
        populationAsOf={riverheadPopulation.asOf}
      />
    </PageShell>
  )
}
