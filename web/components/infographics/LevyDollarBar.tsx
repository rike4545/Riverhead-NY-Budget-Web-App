import StackedBar from '../charts/StackedBar'
import { adoptedLevyByFund } from '../../lib/budget-stages'
import { money } from './format'

// Where the Town's own levy goes, by fund, in the newest Adopted budget. This is
// the Town's share of a property-tax bill only: county, school, fire and library
// taxes are billed separately and are not in the Town's budget, so they are not
// drawn here.
export default function LevyDollarBar() {
  const { year, funds } = adoptedLevyByFund()
  return (
    <StackedBar
      title="Where each dollar of the Town levy goes"
      lede={`The Town’s ${year} property-tax levy split by fund. This is the Town’s share only, not your whole tax bill.`}
      source={`Source: Town of Riverhead ${year} Adopted Budget, Summary page tax levy by fund. Shares are of the levies listed, calculated here.`}
      segments={funds.map((f) => ({ label: f.name, value: f.levy }))}
      format={money}
      keep={4}
      otherLabel="Other funds"
    />
  )
}
