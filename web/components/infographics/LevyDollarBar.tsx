import StackedBar from '../charts/StackedBar'
import { adoptedLevyByFund, TOWN_WIDE_FUNDS } from '../../lib/budget-stages'
import { countWord } from '../../lib/fund-balance-policies'
import { FUND_COLORS, OTHER_FUNDS_COLOR } from '../../lib/fund-colors'
import { money, pct1 } from './format'

// Where the Town's own levy goes, by fund, in the newest Adopted budget. The
// three town-wide funds are on every Town tax bill and keep their own colours;
// the special districts, which tax only the property inside them, are one group
// here and are listed one by one in the table. County, school, fire and library
// taxes are billed separately and are not in the Town's budget.
const NOTES: Record<string, string> = {
  A01: 'Police, the Justice Court, parks, Town Hall and most other services',
  DA1: 'Repair and maintenance of Town roads',
  SL1: 'Traffic and street lights',
}

export default function LevyDollarBar() {
  const { year, funds, total } = adoptedLevyByFund()
  const wide = funds.filter((f) => (TOWN_WIDE_FUNDS as readonly string[]).includes(f.code))
  const districts = funds.filter((f) => !wide.includes(f))
  const general = wide.find((f) => f.code === 'A01')
  if (!general) throw new Error('LevyDollarBar: the adopted levy has no General Fund')
  return (
    <StackedBar
      title={`${Math.round((general.levy / total) * 100)}¢ of every Town levy dollar goes to the General Fund`}
      lede={`How the Town’s ${year} property-tax levy, ${money(total)}, divides by fund. The first ${countWord(wide.length).toLowerCase()} are on every Town tax bill. This is the Town’s share only, not your whole tax bill.`}
      source={`Source: Town of Riverhead ${year} Adopted Budget, Summary page tax levy by fund. Shares are of the levies listed, calculated here.`}
      segments={[
        ...wide.map((f) => ({ label: f.name, value: f.levy, color: FUND_COLORS[f.code as keyof typeof FUND_COLORS], note: NOTES[f.code] })),
        { label: `${countWord(districts.length)} special districts`, value: districts.reduce((n, f) => n + f.levy, 0), color: OTHER_FUNDS_COLOR, note: `${districts.map((f) => f.name.replace(/ District$/, '')).join(', ')}: each taxes only the property inside it` },
      ]}
      format={money}
      table={{ head: ['Fund', 'Levy', 'Share'], rows: funds.map((f) => [f.name, money(f.levy), pct1((f.levy / total) * 100)]) }}
    />
  )
}
