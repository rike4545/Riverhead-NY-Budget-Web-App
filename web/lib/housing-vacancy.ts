import DATA from '../public/data/housing-vacancy.json'

// Vacant homes in Riverhead, for /housing-vacancy/. The State Comptroller's December 2026 report stops at counties, so the
// figures for Riverhead, the other towns and the hamlets come from the Census tables behind it, put together the same way by
// etl/build_housing_vacancy.py. What the report and the Town's records say is kept, with page numbers, in
// etl/data/housing-vacancy/records.txt, and scripts/verify-housing-vacancy.mjs checks the page against both.

export type Kind = 'seasonal' | 'market' | 'other'
type Percent = Record<'vacant' | Kind | 'migrant', number>
export type Place = { name: string; homes: number; vacant: number; percent: Percent } & Record<Kind | 'migrant', number>
export type Surveyed = Omit<Place, 'name'> & { years: string; vacantMargin: number; sold: number; soldMargin: number; percentMargin: Percent } & Record<`${Kind}Margin`, number>

export const KINDS: { key: Kind; label: string; color: string }[] = [
  { key: 'seasonal', label: 'Second homes', color: 'var(--rbl-series-blue)' },
  { key: 'market', label: 'On the market', color: 'var(--rbl-series-teal)' },
  { key: 'other', label: 'Empty for another reason', color: 'var(--rbl-series-gold)' },
]

export const YEARS: Surveyed[] = DATA.riverhead
/** Riverhead now: the survey's latest five years. */
export const NOW = YEARS[YEARS.length - 1]
export const BEFORE = YEARS[YEARS.length - 2]
export const SUFFOLK: Place = DATA.survey.suffolk
export const TOWNS: Place[] = DATA.survey.towns
export const COUNT = DATA.count
export const HAMLETS: Place[] = DATA.count.hamlets

/** Two rows of the report's own table, pages 14 and 15. The other two on the page are worked out here. */
export const PRINTED: Place[] = [
  { name: 'Long Island', homes: 1059816, vacant: 89085, seasonal: 48023, market: 21618, other: 19424, migrant: 20, percent: { vacant: 8.4, seasonal: 4.5, market: 2.0, other: 1.8, migrant: 0 } },
  { name: 'New York State outside New York City', homes: 4906755, vacant: 518197, seasonal: 229032, market: 114957, other: 173344, migrant: 864, percent: { vacant: 10.6, seasonal: 4.7, market: 2.3, other: 3.5, migrant: 0 } },
]

/** Why homes in the last group are empty, statewide outside New York City in 2024 (the report's figure 7, page 9). */
export const REASONS: { label: string; value: number }[] = [
  { label: 'Being repaired or renovated', value: 21.0 }, { label: 'Personal or family reasons', value: 17.4 }, { label: 'Needs repairs', value: 15.1 },
  { label: 'Getting ready to rent or sell', value: 7.9 }, { label: 'Abandoned or possibly condemned', value: 7.6 }, { label: 'Residents away for a long time', value: 4.6 },
  { label: 'Tied up in court', value: 2.8 }, { label: 'Used to store furniture', value: 2.6 }, { label: 'Set aside for certain people, such as staff', value: 1.8 }, { label: 'Foreclosure', value: 1.5 },
  { label: 'Another reason', value: 17.6 },
]

export const SOURCES = {
  report: { short: 'the Comptroller’s report', label: 'When a House Is Not a Home: A Look at Vacant Housing in New York State. State Comptroller, December 22, 2026', url: 'https://www.osc.ny.gov/files/local-government/publications/pdf/vacant-housing-2026.pdf' },
  survey: { short: 'the Census survey', label: 'American Community Survey, 2020–2024, table B25004 for Riverhead town (B25002 has the totals). U.S. Census Bureau', url: 'https://data.census.gov/table/ACSDT5Y2024.B25004?g=060XX00US3610361984' },
  count: { short: 'the 2020 Census', label: '2020 Census, table H5 for Riverhead town (H3 has the totals). U.S. Census Bureau', url: 'https://data.census.gov/table/DECENNIALDHC2020.H5?g=060XX00US3610361984' },
  plan: { short: 'the Town’s Comprehensive Plan', label: 'Comprehensive Plan Update, draft of September 4, 2024, pages 41 and 42. Town of Riverhead', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/1327/Comprehensive-Plan-Update-Draft-9-4-2024-PDF' },
  rentals: { short: 'Resolution 2025-963', label: 'Resolution 2025-963, the short-term rental law. Town Board, December 2, 2025', url: 'https://riverheadny.portal.civicclerk.com/event/11/files/agenda/10411' },
  blight: { short: 'Resolution 2025-662', label: 'Resolutions 2025-661 and 2025-662, an unsafe house and a blighted property. Town Board, August 5, 2025', url: 'https://riverheadny.portal.civicclerk.com/event/7/files/agenda/230' },
  unsafe: { short: 'Resolutions 2025-808 and 2025-809', label: 'Resolutions 2025-808 and 2025-809, the cost of removing two unsafe houses. Town Board, October 7, 2025', url: 'https://riverheadny.portal.civicclerk.com/event/9/files/agenda/10248' },
  audit: { short: 'the Town’s 2025 audited statements', label: 'Audited financial statements for 2025, note on property taxes, in the September 1, 2026 agenda packet. Town of Riverhead', url: 'https://riverheadny.portal.civicclerk.com/event/6442/files/agenda/12303' },
} as const
export type SourceKey = keyof typeof SOURCES

export type Tool = { name: string; here: string; from: SourceKey[] }
/** What the report says local governments can do, and what Riverhead's records show it does. */
export const TOOLS: Tool[] = [
  { name: 'Enforce the rules on neglected property', here: 'The Board can declare a property blighted and charge a $2,500 fee for each year it stays that way. The fee becomes a claim against the property until it is paid. The latest one in the Board’s records is from August 2025, for a property first declared blighted in 2022.', from: ['blight'] },
  { name: 'Take down unsafe houses', here: 'In 2025 the Board had two unsafe houses removed. It estimated the work at $26,000 and $46,009. When an owner does not act, the Town does the work at the owner’s expense.', from: ['blight', 'unsafe'] },
  { name: 'Keep homes from becoming short-term rentals', here: 'Riverhead bans rentals of 29 days or less. The Town’s 2024 plan said enforcing that “is difficult.” In December 2025 the Board made it easier: an online listing that offers a shorter stay now counts as evidence. Fines start at $3,000.', from: ['plan', 'rentals'] },
  { name: 'Foreclose on unpaid taxes', here: 'This tool belongs to Suffolk County. The County takes over unpaid property taxes after May 31 and pays the Town whatever was not collected.', from: ['audit'] },
  { name: 'Ask for the State’s list', here: 'The State keeps a registry of vacant and abandoned homes. It is confidential, but Town officials can ask for the entries in Riverhead.', from: ['report'] },
]

export const QUESTIONS = [
  'Has the Town asked the State for the Riverhead homes on its vacant and abandoned list?',
  'How many homes has the Town found empty all year, and in which hamlets?',
  'How many violations of the short-term rental ban has the Town written since the December 2025 law?',
]

/** "1 in 7": the nearest whole number of homes for each one that is vacant. */
export const oneIn = (p: Pick<Place, 'homes' | 'vacant'>) => Math.round(p.homes / p.vacant)
