// Seven years of the Town's Capital Projects Fund (fund H), 2019 to 2025, for
// /capital-spending/.
//
// The audited statements are the main series: they roll forward from one year to
// the next to the dollar. Beside them are the figures the Town first filed with
// the State Comptroller and the ones it reported for the same year a year later.
//
// Every figure is read by hand from the page given with it.
// scripts/verify-capital-spending.mjs looks each one up on that page, checks that
// the columns add up, and rebuilds the reasons the reports differ. The 2021 audit
// is a scan, read by OCR (etl/data/audits/2021-audited-financial-statements-ocr.json);
// the 2025 audit is in the September 1, 2026 agenda packet, so its pages are packet
// pages; the rest are PDF pages.
//
// No imports, so the verify script can load this file directly.

/** The day the sources were read. */
export const CHECKED = '2026-12-23'

const town = (id: number, name: string) => `https://www.townofriverheadny.gov/DocumentCenter/View/${id}/${name}`
const packet = (fileId: number) => `https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=${fileId},plainText=false)`

export type Source = { title: string; url: string }
export const AUDITS: Record<number, Source> = {
  2019: { title: '2019 audit', url: town(277, '2019-Audited-Basic-Financial-Statement-PDF') },
  2020: { title: '2020 audit', url: town(271, '2020-Audited-Basic-Financial-Statement-PDF') },
  2021: { title: '2021 audit (a scan)', url: town(266, '2021-Audited-Basic-Financial-Statement-PDF') },
  2022: { title: '2022 audit', url: town(255, '2022-Audited-Basic-Financial-Statement-PDF') },
  2023: { title: '2023 audit', url: town(251, '2023-Audited-Basic-Financial-Statement-PDF') },
  2024: { title: '2024 audit', url: town(2858, '2024-Audited-Basic-Financial-Statements-PDF') },
  2025: { title: '2025 audit (September 1, 2026 packet, pages 91 to 188)', url: packet(12303) },
}
export const FILINGS: Record<number, Source> = {
  2019: { title: '2019 State report', url: town(276, '2019-Annual-Financial-Report-Update-PDF') },
  2020: { title: '2020 State report', url: town(270, '2020-Annual-Financial-Report-Update-PDF') },
  2021: { title: '2021 State report', url: town(262, '2021-Annual-Financial-Report-Update-PDF') },
  2022: { title: '2022 State report', url: town(258, '2022-Annual-Financial-Report-Update-PDF') },
  2023: { title: '2023 State report', url: town(250, '2023-Annual-Financial-Report-Update-PDF') },
  2024: { title: '2024 State report', url: town(246, '2024-Annual-Financial-Report-Update-PDF') },
  2025: { title: '2025 State report', url: town(3513, '2025-Annual-Financial-Report-PDF') },
}

export type Purpose = 'land' | 'roads' | 'parks' | 'planning' | 'safety' | 'economic'
export const PURPOSES: { id: Purpose; label: string; audit: string }[] = [
  { id: 'land', label: 'Land and Town buildings', audit: 'General government support' },
  { id: 'roads', label: 'Roads and parking lots', audit: 'Transportation' },
  { id: 'parks', label: 'Parks', audit: 'Culture and recreation' },
  { id: 'planning', label: 'Planning and community projects', audit: 'Home and community services' },
  { id: 'safety', label: 'Police and safety', audit: 'Public safety' },
  { id: 'economic', label: 'Economic assistance', audit: 'Economic assistance and opportunity' },
]

export type Year = {
  year: number
  /** Where each part is: the fund statement, the capital outlay line, the transfers note, the cash-flow statement, and the list of what was bought. */
  pages: { fund: number; outlay: number; transfers: number; cash: number; list: number }
  /** Money that was not borrowed or moved from another fund. */
  revenue: { aid: number; federal: number; local: number; interest: number }
  /** Transfers in, by the fund the money came from. */
  from: { general: number; highway: number; other: number }
  /** Borrowing the audit counts as money in. */
  borrowed: { amount: number; what: string }[]
  spent: Record<Purpose, number>
  /** Left over from finished projects, sent back to the funds it came from. */
  returned: number
  /** Year-end balance. */
  ending: number
  /** Capital outlay of all governmental funds together, this one included. */
  allGovernmental: number
  /** Cash the sewer and water districts paid contractors. */
  sewer: number
  water: number
}

/** The balance the fund began 2019 with. */
export const OPENING = 457_470

export const YEARS: Year[] = [
  {
    year: 2019, pages: { fund: 32, outlay: 33, transfers: 57, cash: 36, list: 22 },
    revenue: { aid: 598_416, federal: 0, local: 294_000, interest: 3_157 },
    from: { general: 289_313, highway: 0, other: 1_000_000 },
    borrowed: [{ amount: 193_276, what: 'equipment bought on installments' }],
    spent: { land: 250_020, roads: 1_112_402, parks: 329_860, planning: 20_953, safety: 12_180, economic: 0 },
    returned: 4_388, ending: 1_105_829, allGovernmental: 3_862_158, sewer: 3_177_310, water: 3_366_818,
  },
  {
    year: 2020, pages: { fund: 32, outlay: 33, transfers: 59, cash: 36, list: 23 },
    revenue: { aid: 619_933, federal: 0, local: 349_530, interest: 2_721 },
    from: { general: 544_204, highway: 0, other: 448 },
    borrowed: [],
    spent: { land: 330, roads: 664_759, parks: 127_404, planning: 275_860, safety: 20_820, economic: 0 },
    returned: 35_716, ending: 1_497_776, allGovernmental: 3_019_186, sewer: 6_684_439, water: 2_281_984,
  },
  {
    year: 2021, pages: { fund: 33, outlay: 34, transfers: 60, cash: 37, list: 24 },
    revenue: { aid: 543_586, federal: 0, local: 110_000, interest: 581 },
    from: { general: 340_024, highway: 0, other: 271_612 },
    borrowed: [{ amount: 649_031, what: 'bonds' }, { amount: 103_456, what: 'the premium buyers paid on a note' }],
    spent: { land: 5_924_291, roads: 1_499_571, parks: 452_263, planning: 44_925, safety: 0, economic: 0 },
    returned: 56_884, ending: -4_461_868, allGovernmental: 9_468_308, sewer: 1_888_401, water: 830_914,
  },
  {
    year: 2022, pages: { fund: 32, outlay: 33, transfers: 60, cash: 36, list: 23 },
    revenue: { aid: 1_931_268, federal: 0, local: 0, interest: 159 },
    from: { general: 1_047_731, highway: 0, other: 215_522 },
    borrowed: [],
    spent: { land: 399_394, roads: 885_065, parks: 846_248, planning: 292_353, safety: 37_712, economic: 0 },
    returned: 470_241, ending: -4_198_201, allGovernmental: 4_507_089, sewer: 370_340, water: 3_412_991,
  },
  {
    year: 2023, pages: { fund: 32, outlay: 33, transfers: 60, cash: 36, list: 23 },
    revenue: { aid: 820_603, federal: 0, local: 6_500, interest: 0 },
    from: { general: 2_326_780, highway: 0, other: 0 },
    borrowed: [{ amount: 22_800_000, what: 'two short-term notes: $20,000,000 for the Town Hall properties and $2,800,000 for the Town Square' }],
    spent: { land: 21_312_094, roads: 668_348, parks: 560_147, planning: 279_541, safety: 48_252, economic: 2_263 },
    returned: 212_283, ending: -1_327_246, allGovernmental: 26_294_578, sewer: 511_930, water: 5_444_541,
  },
  {
    year: 2024, pages: { fund: 32, outlay: 33, transfers: 61, cash: 36, list: 23 },
    revenue: { aid: 1_657_295, federal: 0, local: 228_825, interest: 0 },
    from: { general: 3_509_926, highway: 0, other: 0 },
    borrowed: [],
    spent: { land: 886_267, roads: 835_441, parks: 1_589_824, planning: 170_150, safety: 47_869, economic: 0 },
    returned: 164_476, ending: 374_773, allGovernmental: 7_361_589, sewer: 808_983, water: 3_435_588,
  },
  {
    year: 2025, pages: { fund: 122, outlay: 123, transfers: 151, cash: 126, list: 113 },
    revenue: { aid: 677_265, federal: 76_735, local: 70_183, interest: 0 },
    from: { general: 1_049_791, highway: 60_000, other: 78_280 },
    borrowed: [{ amount: 113_859, what: 'an equipment lease' }],
    spent: { land: 330_546, roads: 537_149, parks: 1_000_023, planning: 0, safety: 16_902, economic: 22_719 },
    returned: 31_160, ending: 562_387, allGovernmental: 5_609_758, sewer: 251_338, water: 7_290_688,
  },
]

const add = (ns: number[]) => ns.reduce((a, b) => a + b, 0)
const over = (f: (y: Year) => number) => add(YEARS.map(f))

export const spentIn = (y: Year) => add(Object.values(y.spent))
export const revenueIn = (y: Year) => add(Object.values(y.revenue))
export const transfersIn = (y: Year) => add(Object.values(y.from))
export const borrowedIn = (y: Year) => add(y.borrowed.map((b) => b.amount))
export const moneyIn = (y: Year) => revenueIn(y) + transfersIn(y) + borrowedIn(y)

/**
 * The 2019 transfer from "other governmental funds" is a $1,000,000 bond the
 * Street Lighting District sold that year and passed straight on (2019 audit,
 * p. 90), so it is counted here as borrowed.
 */
export const LIGHTING_BOND = { amount: 1_000_000, year: 2019, page: 90 }
/** General Fund money that repaid part of the Town Square note: $1,100,000 in 2023 and again in 2024. */
export const NOTE_REPAID = { each: 1_100_000, years: [2023, 2024], first: 5_000_000, left: 2_800_000, page: 63 }
export const TOWN_HALL = {
  price: 20_000_000, page: 82,
  quote: 'On January 11, 2023, the Town purchased property located at 4-6 West Second Street, Riverhead, and 214 Griffing Avenue, Riverhead, at a purchase price of $20,000,000, for the purpose of use as a new Town Hall.',
}
export const TOWN_SQUARE_LAND = { price: 4_917_643, page: 24 }
/** The 2022 audit on the fund's shortfall, word for word. */
export const DEFICIT = { year: 2022, page: 21, quote: 'will be eliminated when permanent financing for the town square land acquisition project is obtained' }

export const TOTAL = {
  spent: over(spentIn),
  by: Object.fromEntries(PURPOSES.map((p) => [p.id, over((y) => y.spent[p.id])])) as Record<Purpose, number>,
  in: over(moneyIn),
  returned: over((y) => y.returned),
  rise: YEARS[YEARS.length - 1].ending - OPENING,
  general: over((y) => y.from.general),
  allGovernmental: over((y) => y.allGovernmental),
  sewer: over((y) => y.sewer),
  water: over((y) => y.water),
}
/** Where the money came from, after moving the lighting bond to where it belongs. Adds up to TOTAL.in. */
export const PAID_BY = {
  borrowed: over(borrowedIn) + LIGHTING_BOND.amount,
  town: over(transfersIn) - LIGHTING_BOND.amount,
  aid: over((y) => y.revenue.aid) + over((y) => y.revenue.federal),
  other: over((y) => y.revenue.local) + over((y) => y.revenue.interest),
}
/** All the capital spending these records show: governmental funds, sewer and water. */
export const EVERYTHING = TOTAL.allGovernmental + TOTAL.sewer + TOTAL.water

export type Filed = {
  year: number
  /** What the Town first told the State, with the filing's own pages. */
  first: { spent: number; ending: number; pages: [number, number] }
  /** What the next year's filing said about the same year. */
  next?: { spent: number; ending: number; pages: [number, number] }
  why: string
}
/** Cents are dropped, as the audits do. */
export const FILED: Filed[] = [
  { year: 2019, first: { spent: 1_725_415, ending: 1_105_813, pages: [46, 47] }, next: { spent: 1_769_663, ending: 1_192_182, pages: [46, 47] }, why: 'The first report agrees with the audit. A year later the Town restated 2019, which put its State figures $86,354 above the audits until it corrected them in 2022.' },
  { year: 2020, first: { spent: 1_089_173, ending: 1_584_130, pages: [46, 47] }, next: { spent: 1_089_173, ending: 1_584_130, pages: [47, 48] }, why: 'Spending agrees. The balance is $86,354 too high: the 2019 restatement carried forward.' },
  { year: 2021, first: { spent: 7_921_051, ending: -4_899_413, pages: [47, 48] }, next: { spent: 7_921_051, ending: -4_461_855, pages: [47, 48] }, why: 'The audit counted $523,912 more State highway aid, plus small changes to grants and transfers.' },
  { year: 2022, first: { spent: 2_460_785, ending: -4_995_131, pages: [47, 48] }, next: { spent: 2_520_784, ending: -4_198_200, pages: [93, 88] }, why: 'The audit counted an $800,000 State economic development grant that the first report left out.' },
  { year: 2023, first: { spent: 22_883_829, ending: -4_140_430, pages: [93, 88] }, next: { spent: 22_870_644, ending: -1_327_245, pages: [89, 85] }, why: 'The audit counted the $2,800,000 Town Square note as money in, because it had been renewed. The first report counted only the Town Hall note.' },
  { year: 2024, first: { spent: 3_599_735, ending: 304_588, pages: [89, 85] }, next: { spent: 3_529_551, ending: 374_772, pages: [91, 87] }, why: 'The first report had $70,184 more road spending.' },
  { year: 2025, first: { spent: 1_793_479, ending: 562_386, pages: [91, 87] }, why: 'The audit adds a $113,859 equipment lease to both sides: money in and money spent.' },
]

export type Closed = {
  resolution: string
  page: number
  project: string
  /** What it was given, where the resolution says. */
  budget?: number
  /** What it cost, in the resolution's words, or the budget less the money left over. */
  cost?: number
  /** True where the cost is this site's subtraction. */
  workedOut?: boolean
  paidBy: string
  note?: string
}
/** The 15 projects in this fund that the Board closed on June 16, 2026. */
export const CLOSED: Closed[] = [
  { resolution: '2026-566', page: 134, project: 'Town Square properties', paidBy: '$5,500,000 of borrowing authorized, an $800,000 State grant and $506,355.57 from the General Fund', note: 'The resolution gives no final cost. The sale of 201 Howell Avenue for $525,000 repaid $497,855.57 to the General Fund.' },
  { resolution: '2026-567', page: 137, project: 'Downtown security cameras', budget: 200_000, cost: 147_734.75, workedOut: true, paidBy: 'Federal pandemic aid' },
  { resolution: '2026-568', page: 139, project: 'Electrical work in Grangebel Park', budget: 82_000, cost: 79_750, paidBy: 'State downtown grant and the business district' },
  { resolution: '2026-569', page: 142, project: 'EPCAL emergency access road', paidBy: 'Solar farm community benefit money', note: 'Only the cleanup is given: $25,000 set aside, $17,972.55 unspent.' },
  { resolution: '2026-570', page: 145, project: 'Road resurfacing, 2023–24 (CHIPS)', budget: 539_387.97, cost: 530_995.37, paidBy: 'State highway aid' },
  { resolution: '2026-571', page: 147, project: 'Road resurfacing, 2023–24 (PAVE NY)', budget: 163_404.33, cost: 160_268.91, paidBy: 'State highway aid' },
  { resolution: '2026-572', page: 149, project: 'Road repairs, 2023–24 (Extreme Winter Recovery)', budget: 129_320.83, cost: 115_167.39, paidBy: 'State highway aid' },
  { resolution: '2026-573', page: 151, project: 'Road repairs, 2023–24 (Pave Our Potholes)', budget: 87_576.14, cost: 87_576.14, paidBy: 'State highway aid' },
  { resolution: '2026-574', page: 153, project: 'Road resurfacing, 2024–25 (PAVE NY)', budget: 127_646.68, cost: 127_646.68, paidBy: 'State highway aid' },
  { resolution: '2026-575', page: 155, project: 'Road repairs, 2024–25 (Extreme Winter Recovery)', budget: 104_639.86, cost: 104_514.12, paidBy: 'State highway aid' },
  { resolution: '2026-576', page: 157, project: 'Road repairs, 2024–25 (Pave Our Potholes)', budget: 85_097.79, cost: 79_398.55, paidBy: 'State highway aid' },
  { resolution: '2026-577', page: 159, project: 'Stotzky Park basketball court', cost: 35_000, paidBy: 'Solar farm community benefit money', note: 'The same resolution says $1,500 was unspent.' },
  { resolution: '2026-578', page: 162, project: 'Veterans Memorial Park parking lot', budget: 389_926, cost: 389_743.39, workedOut: true, paidBy: 'Federal pandemic aid, solar farm money and the General Fund' },
  { resolution: '2026-579', page: 165, project: 'Pickleball courts at Veterans Memorial Park', budget: 25_000, cost: 16_220, paidBy: 'Cannabis tax' },
  { resolution: '2026-580', page: 168, project: 'Bayberry Park', budget: 323_000, cost: 226_867.95, workedOut: true, paidBy: 'Cannabis tax', note: 'The $67,000 from the park fund was all returned.' },
]
export const CLOSED_SOURCE: Source = { title: 'June 16, 2026 agenda packet, pages 134 to 168', url: packet(12025) }

/** What to ask the Town Clerk for, to finish the job. */
export const ASK = 'The general ledger detail for the Capital Projects Fund, 2019 to 2025, by project number: each project’s name, budget, yearly spending, where the money came from, and any money returned when it closed.'
