// Cannabis shops in Riverhead, for /cannabis/, the one page left out of the menu
// on purpose (HIDDEN_PAGE in lib/site-menu.ts). The page is a small surprise; the
// facts on it are held to the same standard as everywhere else.
//
// The Town's votes, cannabis tax and spending come from its own records. News
// reports and State law are quoted from the excerpts kept in
// etl/data/cannabis/records.txt. scripts/verify-cannabis.mjs checks all of it.
//
// No imports, so the verify script can load this file directly.

/** The day the sources were read. */
export const CHECKED = '2026-12-23'

const packet = (fileId: number) => `https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=${fileId},plainText=false)`
const local = (path: string) => `https://riverheadlocal.com/${path}/`
const review = (path: string) => `https://riverheadnewsreview.timesreview.com/${path}/`

export type SourceKey = keyof typeof SOURCES
export const SOURCES = {
  law131: { short: 'Cannabis Law 131', url: 'https://www.nysenate.gov/legislation/laws/CAN/131' },
  law72: { short: 'Cannabis Law 72', url: 'https://www.nysenate.gov/legislation/laws/CAN/72' },
  tax493: { short: 'Tax Law 493', url: 'https://www.nysenate.gov/legislation/laws/TAX/493' },
  tax496: { short: 'Tax Law 496-b', url: 'https://www.nysenate.gov/legislation/laws/TAX/496-B' },
  report: { short: '2025 State report, page 11', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/3513/2025-Annual-Financial-Report-PDF' },
  budget: { short: '2027 budget, page 47', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/4065/2027-Preliminary-Budget-PDF' },
  closures: { short: 'June 16, 2026 packet, pages 165 to 168', url: packet(12025) },
  vote2021: { short: 'RiverheadLOCAL, July 2021', url: local('2021/07/07/riverheads-proposed-ban-on-retail-marijuana-sales-fails') },
  code2022: { short: 'RiverheadLOCAL, Nov. 2022', url: local('2022/11/03/retail-marijuana-zoning-rules-adopted-in-riverhead-over-town-supervisors-opposition') },
  hearing: { short: 'RiverheadLOCAL, Aug. 2025', url: local('2025/08/20/supporters-opponents-clash-over-riverheads-proposed-cannabis-moratorium') },
  opinion: { short: 'RiverheadLOCAL, Oct. 2025', url: local('2025/10/14/riverheads-key-cannabis-code-restrictions-are-pre-empted-by-state-law-a-suffolk-judge-and-state-regulators-agree') },
  health: { short: 'RiverheadLOCAL, April 2026', url: local('2026/04/20/officials-treatment-providers-warn-of-dangers-of-cannabis-use') },
  appeals: { short: 'RiverheadLOCAL, Aug. 3, 2026', url: local('2026/08/03/2026-08-03-riverhead-cannabis-setback-zoning-appeals-court') },
  suit: { short: 'RiverheadLOCAL, Aug. 17, 2026', url: local('2026/08/17/riverhead-faces-new-lawsuit-over-cannabis-zoning-setback') },
  shops: { short: 'Riverhead News-Review, Aug. 2026', url: review('2026/08/136373/riverhead-loses-bid-to-block-cannabis-dispensary-near-high-school-appeals-court-blocks-another') },
  planet: { short: 'Riverhead News-Review, Aug. 2026 (Beleaf)', url: review('2026/08/136872/canna-planet-acquires-beleaf-cannabis-dispensary-in-calverton') },
  december: { short: 'RiverheadLOCAL, Dec. 2026', url: local('2026/12/16/riverhead-authorizes-appeal-in-cannabis-zoning-case') },
} satisfies Record<string, { short: string; url: string }>

/** The Town's cannabis tax (account A1116). */
export const REVENUE = { actual2025: 801_128.25, budget2026: 400_000, asked2027: 800_000, budget2027: 600_000 } as const
/** Tax on a retail sale, in percent: the State's 9, and a local 4 that the county splits with the Town. */
export const TAX = { state: 9, local: 4, town: 3, county: 1 } as const
/** The sales a 3 percent share comes from. */
export const impliedSales = REVENUE.actual2025 / (TAX.town / 100)
/** What the closed projects cost (Resolutions 2026-580 and 2026-579). */
export const SPENT = [
  { what: 'Bayberry Park in Wading River', amount: 226_867.95, resolution: '2026-580' },
  { what: 'The pickleball courts at Veterans Memorial Park', amount: 16_220, resolution: '2026-579' },
] as const

export type Shop = { name: string; where: string; status: string; open: boolean; note: string; from: SourceKey }
export const SHOPS: Shop[] = [
  { name: 'Strain Stars', where: 'Old Country Road', status: 'Open', open: true, note: 'Since late 2024.', from: 'shops' },
  { name: 'Beleaf, becoming Canna Planet', where: 'Middle Country Road, Calverton', status: 'Open', open: true, note: 'Since late 2024. Sold in 2026, with the change of name planned for the fall.', from: 'planet' },
  { name: 'Planet Nugg', where: '720 Main Road, Aquebogue', status: 'Approved', open: false, note: 'Preparing to open as of August 2026.', from: 'shops' },
  { name: 'The former Aboff’s Paints', where: '1086 Old Country Road', status: 'Waiting', open: false, note: 'Won in court in July 2026: it is far enough from the high school under State law. Now suing over the distance between shops.', from: 'suit' },
  { name: 'A second Route 58 site', where: '840 Old Country Road', status: 'Waiting', open: false, note: 'About 1,845 feet from the paint store. The Town’s rule asks for 2,500.', from: 'suit' },
  { name: 'A former bank', where: '1201 Ostrander Avenue', status: 'Blocked', open: false, note: 'The appeals court sided with the Town in July 2026. It is too close to homes.', from: 'appeals' },
]

export type Point = { title: string; text: string; from: SourceKey[] }
export const BENEFITS: Point[] = [
  { title: 'Money for the Town', text: 'The Town keeps 3% of every sale. That was $801,128 in 2025. Without it, that money would have to come from somewhere else or not be spent.', from: ['report', 'tax496'] },
  { title: 'It has fixed parks', text: 'Cannabis tax paid the whole cost of the work at Bayberry Park and of resurfacing the pickleball courts at Veterans Memorial Park.', from: ['closures'] },
  { title: 'A legal place to buy', text: 'Licensed shops sell only to adults 21 and over. In 2021 Council Member Tim Hubbard argued that without them “the black market is going to thrive in the Town of Riverhead.”', from: ['vote2021', 'hearing'] },
  { title: 'Empty buildings reused', text: 'The proposed shops would fill a former paint store and a former bank.', from: ['appeals', 'shops'] },
]
export const DRAWBACKS: Point[] = [
  { title: 'Health', text: 'About 3 in 10 people who use cannabis develop a use disorder, by the CDC’s figures. The risk is higher for people who start young or use it often.', from: ['health'] },
  { title: 'Driving', text: 'Cannabis slows reaction time, and there is no roadside test like a Breathalyzer. Sheriff’s deputies made nearly 30 drugged driving arrests in Suffolk in 2025.', from: ['health'] },
  { title: 'Young people and neighbors', text: 'Residents told the Board in 2025 that shops bring traffic and late hours and “normalize marijuana use, especially when it comes to our youth.”', from: ['hearing'] },
  { title: 'Lawyers', text: 'The Town has been in court over its rules since 2025. The latest appeal is set at up to $475 an hour, and no total has been published.', from: ['december'] },
]

export type Rule = { rule: string; town: string; state: string; now: string; settled: 'state' | 'town' | 'open' }
export const RULES: Rule[] = [
  { rule: 'Banning shops', town: 'Voted down in July 2021', state: 'Had to be done by December 31, 2021', now: 'No longer possible', settled: 'state' },
  { rule: 'Distance from a school', town: '1,000 feet, between property lines', state: '500 feet on the same street, door to door', now: 'The State’s rule wins', settled: 'state' },
  { rule: 'Distance from homes', town: '1,000 feet, except in five business corridors', state: 'None', now: 'The Town’s rule survived an appeal', settled: 'town' },
  { rule: 'Distance between shops', town: '2,500 feet', state: '1,000 feet', now: 'In court', settled: 'open' },
  { rule: 'A pause on new shops', town: 'Proposed in August 2025', state: 'State regulators say it isn’t allowed', now: 'Not adopted', settled: 'open' },
  { rule: 'Hours, parking, traffic, noise and odor', town: 'The Town can set rules', state: 'As long as they aren’t “unreasonably impracticable”', now: 'Up to the Town, within limits', settled: 'town' },
]

export type Step = { when: string; what: string; text: string; resolution?: string; from?: SourceKey }
export const STEPS: Step[] = [
  { when: 'July 7, 2021', what: 'The Board keeps shops legal', text: 'A local law to opt out fails, 2 to 3. State law gave towns until the end of 2021 to say no, so this can’t be reversed now.', resolution: '2021-472', from: 'law131' },
  { when: 'November 1, 2022', what: 'The Town sets its own limits', text: 'The Board adopts zoning 4 to 1. The Supervisor votes no and predicts the State will strike it down.', from: 'code2022' },
  { when: 'Late 2024', what: 'The first shops open', text: 'Strain Stars and Beleaf.', from: 'shops' },
  { when: 'July to October 2025', what: 'The rules start to fall', text: 'A Suffolk judge rejects parts of the code. State regulators then call key limits “unreasonably impracticable.” The Board votes to sue the State.', resolution: '2025-888', from: 'opinion' },
  { when: 'July 29, 2026', what: 'A split decision', text: 'The appeals court throws out the Town’s school distance and keeps its distance from homes. It leaves the distance between shops for another day.', from: 'appeals' },
  { when: 'November 25, 2026', what: 'The towns’ lawsuit is dismissed', text: 'An Albany judge says Riverhead, Southampton and Brookhaven lack the legal capacity to challenge the State’s rules, and that part of the case came too late.', from: 'december' },
  { when: 'December 15, 2026', what: 'The Board votes to appeal', text: 'Approved 4 to 0.', resolution: '2026-1122', from: 'december' },
]
