// The Town-owned parking lot across from the Riverhead train station, and the
// County-owned lot a block east that is tied to it, for /train-station/.
//
// The Town calls the work its Railroad Street (or Railroad Avenue)
// "transit-oriented development" (TOD). The page is built from the Town's own
// documents and Town Board resolutions. Every quote and figure taken from them
// is checked by scripts/verify-train-station.mjs against a kept excerpt in
// etl/data/train-station/ (or, for Resolution 2025-240, against the kept
// minutes). What is known only from news reports is linked and labelled.
//
// Not read, and said on the page: the full 2026 request for proposals, which
// takes registration on the Town's purchasing site; the appraisal; the October
// 2025 letter of intent; and the text of the 2022 resolutions, which are older
// than the Town's current meeting portal.
//
// No imports, so the verify script can load this file directly.

/** The last Board meeting read by hand for this page. A later vote on either lot shows a notice, and joins the timeline, by itself. */
export const CHECKED_THROUGH = '2026-12-15'
/** The day the Town's own two web pages were last read. */
export const TOWN_PAGES_READ = '2026-12-22'

/** A Board vote about either lot, by its title in the meeting records. */
export const STATION_VOTE = /transit[-\s]+oriented|\bTOD\b|246 griffing|2022-181|railroad (?:st|ave)\w*\.?\b.*(?:redevelop|parking lot|sponsor|appraisal)|(?:redevelop|parking lot|sponsor|appraisal).*railroad (?:st|ave)/i

const TOWN = 'https://www.townofriverheadny.gov'

/**
 * `url` for a document; `meeting` and `number` for a resolution, which the page links to this site's own vote record.
 * `offset` is how many PDF pages come before the document's own page 1, so a link can open at the page it cites.
 */
export type Doc = { title: string; short: string; url?: string; offset?: number; meeting?: string; number?: string; excerpt: string }
export type DocKey = keyof typeof DOCS
export const DOCS = {
  vision1995: {
    title: 'Blueprint for Riverhead Landing: A Vision Plan for Downtown Riverhead, June 1995',
    short: '1995 vision plan', url: `${TOWN}/DocumentCenter/View/508`, offset: 2, excerpt: 'vision-plan-1995-excerpt.txt',
  },
  eastMain2008: {
    title: 'Draft East Main Street Urban Renewal Plan Update, May 2008',
    short: '2008 East Main Street plan', url: `${TOWN}/DocumentCenter/View/438`, excerpt: 'east-main-street-plan-2008-excerpt.txt',
  },
  plan2020: {
    title: 'Transit Oriented Development Plan for the Railroad Avenue Urban Renewal Area, October 2020',
    short: '2020 station plan', url: `${TOWN}/DocumentCenter/View/466`, offset: 2, excerpt: 'tod-plan-2020-excerpt.txt',
  },
  pressSquare2021: {
    title: 'Press release on the Town Square, March 22, 2021',
    short: 'March 22, 2021 press release', url: `${TOWN}/DocumentCenter/View/468`, excerpt: 'press-release-2021-03-22-excerpt.txt',
  },
  pressStation2021: {
    title: 'Press release on the train station request, March 24, 2021',
    short: 'March 24, 2021 press release', url: `${TOWN}/DocumentCenter/View/460`, excerpt: 'press-release-2021-03-24-excerpt.txt',
  },
  request2021: {
    title: 'Railroad Street TOD Redevelopment: Request for Qualifications for a Master Developer, March 2021',
    short: '2021 request', url: `${TOWN}/DocumentCenter/View/461`, offset: 4, excerpt: 'request-2021-excerpt.txt',
  },
  hearing2022: {
    title: 'RXR and Georgica Green Ventures, presentation at the September 27, 2022 public hearing',
    short: '2022 hearing slides', url: `${TOWN}/DocumentCenter/View/833`, excerpt: 'hearing-presentation-2022-excerpt.txt',
  },
  mta2022: {
    title: 'MTA First- and Last-Mile Toolkit: Riverhead Pilot Report, November 2022',
    short: 'MTA report', url: `${TOWN}/DocumentCenter/View/459`, offset: 1, excerpt: 'mta-pilot-2022-excerpt.txt',
  },
  rescind2025: {
    title: 'Town Board Resolution 2025-240, March 4, 2025',
    short: 'Resolution 2025-240', meeting: '2025-03-04', number: '2025-240', excerpt: '../meetings/2025-03-04-minutes.txt',
  },
  letter2025: {
    title: 'Town Board Resolution 2025-837, October 7, 2025',
    short: 'Resolution 2025-837', meeting: '2025-10-07', number: '2025-837', excerpt: 'resolution-2025-837-excerpt.txt',
  },
  appraisal2026: {
    title: 'Town Board Resolution 2026-552, June 2, 2026',
    short: 'Resolution 2026-552', meeting: '2026-06-02', number: '2026-552', excerpt: 'resolution-2026-552-excerpt.txt',
  },
  waterStudy2026: {
    title: 'Town Board Resolution 2026-587, June 16, 2026',
    short: 'Resolution 2026-587', meeting: '2026-06-16', number: '2026-587', excerpt: 'resolution-2026-587-excerpt.txt',
  },
  request2026: {
    title: 'Town Board Resolution 2026-668 and its public notice, July 7, 2026',
    short: 'Resolution 2026-668', meeting: '2026-07-07', number: '2026-668', excerpt: 'resolution-2026-668-excerpt.txt',
  },
  law507: {
    title: 'New York General Municipal Law §507, in a public copy of the law',
    short: 'General Municipal Law §507(2)(d)', url: 'https://newyork.public.law/laws/n.y._general_municipal_law_section_507', excerpt: 'general-municipal-law-507-excerpt.txt',
  },
} satisfies Record<string, Doc>

/** The words each statement on the page rests on. Each must be in its document's kept excerpt. */
export type QuoteKey = keyof typeof QUOTES
export const QUOTES = {
  june1995: { doc: 'vision1995', page: 'title page', pdf: 2, text: 'June 1995' },
  hub1995: { doc: 'vision1995', page: 'page 12', text: 'Regional bus terminal' },
  renewal1997: { doc: 'plan2020', page: 'page 8', text: 'The Town of Riverhead Urban Renewal Plan for the Railroad Street Corridor was adopted on April 1, 1997.' },
  renewalSize: { doc: 'plan2020', page: 'page 8', text: 'approximately 31.6 acres (41 parcels)' },
  renewalGoals: { doc: 'plan2020', page: 'page 8', text: 'to reduce blight and stimulate economic' },
  apartments413: { doc: 'plan2020', page: 'page 28', text: 'increase in 413 apartments units' },
  houses: { doc: 'request2021', page: 'page 18', text: 'the Town of Riverhead purchased the subject properties which were generally improved with single family homes.' },
  demolished: { doc: 'request2021', page: 'page 18', text: 'The improvements were subsequently demolished, and construction of the parking lot occurred' },
  site: { doc: 'request2021', page: 'page 6', text: 'bordered by Osborne Avenue, Railroad Street, Cedar Avenue and Court Street' },
  acres: { doc: 'request2021', page: 'Figure 3', pdf: 31, text: '2.1 Acres' },
  spaces: { doc: 'request2021', page: 'page 6', text: '± 237 spaces that are committed to serve the Suffolk County Court Complex in Riverhead without fee or charge.' },
  replace: { doc: 'request2021', page: 'page 2', text: 'replace the same number of parking spaces that exist and have been committed to serve the Suffolk County Courts without fee or charge to the public' },
  released2021: { doc: 'request2021', page: 'page 3', text: 'RFQ Released March 25, 2021' },
  due2021: { doc: 'request2021', page: 'page 22', text: 'All responses are due by 2:00 PM on Friday, May 14, 2021.' },
  zoning: { doc: 'request2021', page: 'page 11', text: 'buildings may be up to 60’ in height and have a GFA of 2.0 with the potential for increased floor area of up to 3.0 with provision of community benefits.' },
  leaseOrSale: { doc: 'request2021', page: 'page 17', text: 'The Town is open to consideration of a long-term lease or sale of the municipally owned property.' },
  baseline200: { doc: 'request2021', page: 'page 18', text: 'assumed the construction of a 200 unit development' },
  picked2022: { doc: 'rescind2025', page: '', text: 'selected Joint Venture entity between RXR and Georgica Green Ventures' },
  approved2022: { doc: 'rescind2025', page: '', text: 'was deemed qualified and eligible and authorized the Supervisor and the Director of the Community Development Agency to execute the Master Development Agreement' },
  apartments243: { doc: 'hearing2022', page: 'slide 34', text: 'Market Rate Apartments 243' },
  workforce36: { doc: 'hearing2022', page: 'slide 34', text: 'Workforce Apartments 36' },
  garage332: { doc: 'hearing2022', page: 'slide 34', text: 'Workforce Apartments and Parking Garage: Parking Spaces 332' },
  price2022: { doc: 'hearing2022', page: 'slide 34', text: 'Land Fee Purchase Price $7.3MM' },
  toGarage2022: { doc: 'hearing2022', page: 'slide 34', text: 'Workforce Apartments and Parking Garage: Land Fee $7.0MM' },
  preliminary: { doc: 'hearing2022', page: 'slide 34', text: 'All underwriting is preliminary and subject to change(s)' },
  finish2025: { doc: 'hearing2022', page: 'slide 33', text: 'Construction Complete - TOD Site (2025 Q3)' },
  idaPlan: { doc: 'hearing2022', page: 'slide 33', text: 'Application to IDA' },
  spaceCost: { doc: 'mta2022', page: 'page 19', text: 'costs estimated at $35,000-$60,000/space' },
  bikeCost: { doc: 'mta2022', page: 'page 19', text: 'Approximately $695,000 would be needed to build over 12.5 miles of bike lanes and enhanced bike storage.' },
  notBinding: { doc: 'rescind2025', page: '', text: 'it was never fully executed and delivered and therefore is not a binding agreement on any party.' },
  homeownership: { doc: 'letter2025', page: '', text: 'to create new homeownership opportunities' },
  countyLand: { doc: 'letter2025', page: '', text: 'the County of Suffolk has indicated a willingness to transfer the ownership of the property known as 246 Griffing Avenue to the Town of Riverhead' },
  grant275: { doc: 'letter2025', page: '', text: 'Georgica Green Ventures, LLC was the winner of 2.75M in NYS Downtown Revitalization Initiative funds' },
  annexed: { doc: 'letter2025', page: '', text: 'in substantially the same form as annexed hereto' },
  goals2020: { doc: 'letter2025', page: '', text: 'in furtherance of the goals stated in the Town\'s 2020 Transit Oriented Development Plan' },
  fee3500: { doc: 'appraisal2026', page: '', text: 'has provided an Agreement to conduct an appraisal in the amount of $3,500.00' },
  waterStudy: { doc: 'waterStudy2026', page: '', text: 'for the preparation of a map and plan for an analysis of projected water demands at Railroad Avenue' },
  wants2026: { doc: 'request2026', page: '', text: 'a housing-led, owner-oriented, mixed-use redevelopment of the Town-owned parking lot adjacent to the LIRR station' },
  stateHelp: { doc: 'request2026', page: '', text: 'a technical assistance grant was awarded to the Town of Riverhead' },
  due2026: { doc: 'request2026', page: '', text: 'electronic responses will be received by the Town of Riverhead by August 24, 2026 NO LATER THAN 3:00 PM.' },
  mayCancel: { doc: 'request2026', page: '', text: 'The Town retains the right to postpone or cancel the RFP' },
  lawNotice: { doc: 'law507', page: '', text: 'the price or rental to be paid by such sponsor for such property and all other essential terms and conditions of such sale, lease or other disposition shall be included in the notice' },
  lawHearing: { doc: 'law507', page: '', text: 'be approved by the governing body after a public hearing held not less than ten days after the publication of such notice' },
  eastMainSize: { doc: 'eastMain2008', page: 'page 8 of the PDF', text: 'approximately 41 acres and includes 90 separate Suffolk County Tax Map parcels' },
  squareMoney: { doc: 'pressSquare2021', page: 'page 2', text: 'awarded an $800,000 grant from Empire State Development, the Town of Riverhead leveraged $612,000 in Suffolk County water quality funding and $400,000 in Suffolk County Jump Start funding' },
  pressDate: { doc: 'pressStation2021', page: 'page 1', text: 'FOR IMMEDIATE RELEASE: March 24, 2021' },
} satisfies Record<string, { doc: DocKey; page: string; pdf?: number; text: string }>

/** News reports: a secondary source, always labelled as one. */
export type NewsKey = keyof typeof NEWS
export const NEWS = {
  picked2022: { date: 'February 17, 2022', title: 'Riverhead approves master developer for Railroad Avenue area redevelopment', url: 'https://riverheadlocal.com/2022/02/17/riverhead-approves-master-developer-for-railroad-avenue-area-redevelopment/' },
  hearing2022: { date: 'September 28, 2022', title: 'Developers planning Railroad Ave. revitalization project make their case for being ‘qualified and eligible’', url: 'https://riverheadlocal.com/2022/09/28/developers-planning-railroad-ave-revitalization-project-make-the-case-for-being-qualified-and-eligible/' },
  reworked2025: { date: 'February 25, 2025', title: 'Riverhead’s transit-oriented development project being reworked three years after debut', url: 'https://riverheadlocal.com/2025/02/25/riverheads-transit-oriented-development-project-being-reworked-three-years-after-debut/' },
  canceled2025: { date: 'March 5, 2025', title: 'Town Board pulls plug on proposed development of property across from Riverhead train station', url: 'https://riverheadlocal.com/2025/03/05/town-board-pulls-plug-on-proposed-development-of-property-across-from-riverhead-train-station/' },
  request2026: { date: 'July 6, 2026', title: 'Riverhead revives train station redevelopment plan with new RFP', url: 'https://riverheadlocal.com/2026/07/06/riverhead-train-station-redevelopment-rfp/' },
} as const satisfies Record<string, { date: string; title: string; url: string }>

/** What a statement rests on: the Town's words, a news report, or both. */
export type Basis = { quotes?: QuoteKey[]; news?: NewsKey[] }

/** Free spaces promised to the County courts (2021 request, page 6). */
export const COURT_SPACES = 237
/** The MTA report's range for one garage space, in dollars. */
export const GARAGE_SPACE_COST = { low: 35_000, high: 60_000 }
/** The 2022 developers' land price and the part of it in the garage's budget, in millions of dollars (slide 34). */
export const LAND_2022 = { price: 7.3, toGarage: 7.0 }

export const FACTS: ({ label: string; text: string } & Basis)[] = [
  { label: 'The lot', text: 'A 2.1-acre parking lot the Town owns, between Osborne Avenue, Railroad Street, Cedar Avenue and Court Street.', quotes: ['acres', 'site'] },
  { label: 'What is there now', text: 'About 237 parking spaces, promised to the County courts at no charge.', quotes: ['spaces'] },
  { label: 'What the Town wants', text: 'Mostly homes, preferably ones people can buy, with some shops or offices.', quotes: ['wants2026'], news: ['request2026'] },
  { label: 'Proposals', text: 'They were due August 24, 2026. The Board’s records don’t say who answered.', quotes: ['due2026'] },
  { label: 'The appraisal', text: 'The Board agreed in June 2026 to pay $3,500 to have the lot valued. This site has not found the value in the Board’s records.', quotes: ['fee3500'] },
  { label: 'How big it could be', text: 'Up to 60 feet tall, with floor space up to twice the size of the lot, or three times if the project gives the community something in return.', quotes: ['zoning'] },
]

export type Event = { when: string; what: string } & Basis
export const TIMELINE: { id: string; title: string; events: Event[] }[] = [
  {
    id: 'plans', title: 'The plans, 1995 to 2021',
    events: [
      { when: 'June 1995', what: 'A vision plan for the Business Improvement District pictures a transportation center here: a restored station, a parking garage, a bus terminal and a taxi stand.', quotes: ['hub1995'] },
      { when: 'April 1, 1997', what: 'The Town adopts an urban renewal plan for about 31.6 acres around the station. It then buys the properties on this block, mostly single-family homes, tears them down and builds the parking lot.', quotes: ['renewal1997', 'renewalSize', 'houses', 'demolished'] },
      { when: 'October 2020', what: 'A new Town plan recommends zoning for taller buildings and more homes near the station. Its traffic study tests 413 more apartments across the whole area around the station.', quotes: ['apartments413'] },
      { when: 'January 2021', what: 'The Town Board adopts that zoning as an overlay district.', news: ['picked2022'] },
    ],
  },
  {
    id: 'first', title: 'The first deal, 2021 to 2025',
    events: [
      { when: 'March 25, 2021', what: 'The Town invites developers to compete for the lot. Answers are due May 14.', quotes: ['released2021', 'due2021'] },
      { when: 'February 15, 2022', what: 'The Board picks two firms working together, RXR and Georgica Green Ventures, from six proposals (Resolution 2022-181).', quotes: ['picked2022'], news: ['picked2022'] },
      { when: 'September 27, 2022', what: 'The firms show their plan at a public hearing: 243 apartments on the Town’s lot, and a garage with 36 more apartments on a County lot one block east. They expect to finish the Town’s lot in 2025.', quotes: ['apartments243', 'workforce36', 'finish2025'] },
      { when: 'October 2022', what: 'The Board finds the firms “qualified and eligible” and approves an agreement with them (Resolution 2022-723).', quotes: ['approved2022'], news: ['canceled2025'] },
      { when: 'August 2023', what: 'The firms file a site plan for the Town’s lot.', news: ['reworked2025'] },
      { when: 'March 4, 2025', what: 'The Board cancels both votes, 4 to 0 with one member absent. The firms had written that the agreement “was never fully executed and delivered and therefore is not a binding agreement on any party.”', quotes: ['notBinding'] },
    ],
  },
  {
    id: 'second', title: 'The second try, 2025 to now',
    events: [
      { when: 'October 7, 2025', what: 'The Board votes 5 to 0 to sign a letter of intent with Georgica Green Ventures, on its own this time, for the County’s lot.', quotes: ['countyLand', 'annexed'] },
      { when: 'June 2, 2026', what: 'The Board votes 5 to 0 to pay an appraiser $3,500 to value the Town’s lot.', quotes: ['fee3500'] },
      { when: 'June 16, 2026', what: 'The Board votes 5 to 0 to close the account for a finished study of the water the project would need. The title, “TOD Railroad Ave Closure,” is about that account. No street is being closed.', quotes: ['waterStudy'] },
      { when: 'July 7, 2026', what: 'The Board votes 5 to 0 to back a new request for proposals for the Town’s lot, written with help from a State grant.', quotes: ['wants2026', 'stateHelp'] },
      { when: 'August 24, 2026', what: 'Proposals are due. RiverheadLOCAL reported that the request expected finalists in early September and public hearings later that month. The Board’s records show neither.', quotes: ['due2026'], news: ['request2026'] },
    ],
  },
]

/** The three rounds side by side. Each row is one question; each answer has its own basis. */
export type Answer = { text: string } & Basis
export const ROUNDS = ['2021 request', '2022 plan', '2026 request'] as const
export const COMPARISON: { row: string; answers: [Answer, Answer, Answer] }[] = [
  {
    row: 'Homes on the lot',
    answers: [
      { text: '200, in the Town’s own estimate', quotes: ['baseline200'] },
      { text: '243 apartments', quotes: ['apartments243'] },
      { text: 'About 100 to 200, as a guide', news: ['request2026'] },
    ],
  },
  {
    row: 'To buy or to rent',
    answers: [
      { text: 'Not stated' },
      { text: 'To rent, at market rates', quotes: ['apartments243'] },
      { text: 'To buy if possible. Rentals are considered if sales won’t work', quotes: ['wants2026'], news: ['request2026'] },
    ],
  },
  {
    row: 'The courts’ parking',
    answers: [
      { text: 'Replace every space, at no charge', quotes: ['replace'] },
      { text: 'A 332-space garage on the County’s lot', quotes: ['garage332'] },
      { text: 'Each developer has to say how it would be replaced and who would pay', news: ['request2026'] },
    ],
  },
  {
    row: 'The land',
    answers: [
      { text: 'A long-term lease or a sale', quotes: ['leaseOrSale'] },
      { text: 'A sale for $7.3 million', quotes: ['price2022'] },
      { text: 'A sale only. Each developer names its price', news: ['request2026'] },
    ],
  },
  {
    row: 'What happened',
    answers: [
      { text: 'Six proposals. Two firms picked in February 2022', news: ['picked2022'] },
      { text: 'The agreement was never completed. Votes canceled in March 2025', quotes: ['notBinding'] },
      { text: 'No developer named in the Board’s records' },
    ],
  },
]

export const QUESTIONS: ({ q: string; why: string } & Basis)[] = [
  {
    q: 'Where will the courts’ 237 spaces go, and who pays for them?',
    why: 'The Town promised these spaces to the courts at no charge, so they have to be replaced. An MTA study in 2022 put garage parking at $35,000 to $60,000 a space.',
    quotes: ['replace', 'spaces', 'spaceCost'],
  },
  {
    q: 'What is the lot worth, and how much of the price will the Town keep?',
    why: 'The Town has ordered an appraisal, and the Board’s records don’t give the result. Under the 2022 plan, nearly all of the price would have gone back into the garage.',
    quotes: ['fee3500', 'price2022', 'toGarage2022'],
  },
  {
    q: 'Will the homes be for sale, and at what price?',
    why: 'The 2026 request asks for “owner-oriented” housing. RiverheadLOCAL reports that rentals will still be considered if sales won’t work.',
    quotes: ['wants2026'], news: ['request2026'],
  },
  {
    q: 'Will the developer ask for tax breaks?',
    why: 'The 2022 plan included applying to the Riverhead Industrial Development Agency. RiverheadLOCAL reports that the school district’s lawyer objected at the hearing, saying the project would add to the schools’ costs while staying, in effect, tax-exempt.',
    quotes: ['idaPlan'], news: ['hearing2022'],
  },
  {
    q: 'Will there be a signed agreement with deadlines?',
    why: 'Last time, three years after they were picked, the developers wrote that their agreement had never been completed.',
    quotes: ['notBinding'], news: ['picked2022'],
  },
  {
    q: 'What does the public notice say?',
    why: 'If the Town sells to a developer it has chosen, without an auction or sealed bids, State law says the notice must give the price and the other main terms. The hearing comes at least ten days later. Those ten days are the time to read the deal.',
    quotes: ['lawNotice', 'lawHearing'],
  },
]

export type TownDocStatus = 'In use' | 'Out of date' | 'Background'
/** The 11 files on the Town's Downtown Revitalization Projects page, station first. `listed` is the name the Town gives each one. */
export const TOWN_DOCS: ({ id: number; group: 'station' | 'downtown'; listed: string; date: string; status: TownDocStatus; says: string; more?: { label: string; href: string } } & Basis)[] = [
  { id: 466, group: 'station', listed: 'Railroad Avenue Transit Oriented Development Plan', date: 'October 2020', status: 'In use', says: 'The plan behind the station zoning. The Board cited its goals again in October 2025.', quotes: ['goals2020'] },
  { id: 461, group: 'station', listed: 'Town of Riverhead Railroad Avenue TOD Redevelopment RFQ', date: 'March 2021', status: 'Out of date', says: 'The first request to developers. It closed in May 2021, and the July 2026 request took its place. It is still useful for facts about the lot.', quotes: ['due2021'] },
  { id: 467, group: 'station', listed: 'RFQ for a Master Developer Train Station Parking Redevelopment', date: 'April 9, 2021', status: 'Out of date', says: 'Slides from an online session for developers about the 2021 request.' },
  { id: 460, group: 'station', listed: 'Press Release March 26 2021', date: 'March 24, 2021', status: 'Out of date', says: 'Announces the 2021 request.', quotes: ['pressDate'] },
  { id: 459, group: 'station', listed: 'Town of Riverhead 2022 NYS Metropolitan Transportation Authority “First Mile, Last Mile” Pilot Study', date: 'November 2022', status: 'Background', says: 'A study of how people get to and from the station. It suggests more than 12.5 miles of bike lanes, plus bike parking, for about $695,000.', quotes: ['bikeCost'] },
  { id: 508, group: 'downtown', listed: 'Vision Plan', date: 'June 1995', status: 'Background', says: 'A downtown plan drawn up for the Business Improvement District, with a transportation center at the station.', quotes: ['june1995', 'hub1995'] },
  { id: 464, group: 'downtown', listed: 'Final Pattern Book 2021-01-12', date: 'January 12, 2021', status: 'In use', says: 'Design standards for downtown buildings. The Board adopted it as a planning guide. It is not part of the zoning code.', more: { label: 'Our Pattern Book page', href: '/pattern-book/' } },
  { id: 438, group: 'downtown', listed: 'Town of Riverhead East Main Street Urban Renewal Area Plan (2008 Update)', date: 'May 2008', status: 'In use', says: 'The renewal plan for about 41 acres on East Main Street, where the Town Square is. The posted copy is marked “Draft.”', quotes: ['eastMainSize'], more: { label: 'Our Town Square page', href: '/town-square/' } },
  { id: 468, group: 'downtown', listed: 'Press Release March 22 2021', date: 'March 22, 2021', status: 'Background', says: 'Asks the public for ideas for the Town Square, and lists $800,000, $612,000 and $400,000 in State and County money toward buying the land.', quotes: ['squareMoney'] },
  { id: 2344, group: 'downtown', listed: 'Town Square QE Documents', date: 'July 2025', status: 'Out of date', says: 'The developer’s filing for the Town Square hotel: 76 rooms and 12 condominiums. The hotel approved in August 2026 has 94 rooms and no condominiums.', more: { label: 'Our Town Square page', href: '/town-square/' } },
  { id: 2345, group: 'downtown', listed: 'Town Square QE Presentation', date: 'July 22, 2025', status: 'Out of date', says: 'The developer’s slides for the same plan.', more: { label: 'Our Town Square page', href: '/town-square/' } },
]
export const TOWN_DOC_URL = (id: number) => `${TOWN}/DocumentCenter/View/${id}`

/** The Town's own pages about this work, last read on TOWN_PAGES_READ. */
export const TOWN_PAGES = {
  list: { title: 'Downtown Revitalization Projects', url: `${TOWN}/213/Downtown-Revitalization-Projects` },
  station: { title: 'Railroad Avenue TOD Redevelopment RFQ', url: `${TOWN}/214/Railroad-Avenue-TOD-Redevelopment-RFQ`, stillSays: 'Responses due Friday, May 28, 2021 no later than 4 pm' },
}
export const RECORDS_LAW = { short: 'Public Officers Law §87(2)(c)', url: 'https://newyork.public.law/laws/n.y._public_officers_law_section_87' }
