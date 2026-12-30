// The Town Square project, gathered in one place.
//
// The Town's largest downtown capital undertaking had no page of its own here.
// What existed was scattered: the bond anticipation note on the capital-debt
// page, a passing line on the scenarios page, a mention in the 2026 candidate
// material. A resident could not see the shape of it, and the pieces did not
// agree with each other.
//
// WHAT THIS TRACKS THAT MATTERS FISCALLY. Two separate draws on the General Fund
// balance are being made for one project: the July 2026 vote to pay down the
// project's bond anticipation note, and the September 2026 authorization to pay
// $1.95 million for 111 East Main Street out of fund balance. Neither is a
// borrowing. Both spend accumulated surplus, which is the thing the reserve
// policy exists to govern, so both belong in the same frame.
//
// WHAT IS NOT KNOWN, AND IS SAID SO. The July resolution's title states no
// amount, and no financial report covering 2026 has been filed. The site
// previously asserted that paydown was $2.6 million; nothing in the record
// supports that figure and it has been removed rather than left standing.

export type Milestone = {
  date: string
  what: string
  detail: string
  kind: 'property' | 'money' | 'legal' | 'build'
  source: string
}

export const project = {
  name: 'Town Square',
  where: 'East Main Street, Riverhead, on the Peconic riverfront',
  what:
    'A public plaza, playground and amphitheatre, together with a five-storey, 92-room hotel and a restaurant, and major site work to carry out flood mitigation along the Peconic Riverfront. A parking garage north of East Main Street is planned separately as part of the same downtown effort.',
  status:
    'Construction has started. The Town described itself in August 2026 as moving from planning into construction across six connected downtown projects, with the hotel mobilising first and the parking garage not finished until 2030. Officials have said the overall project cannot be built out while the science center parcel stays unresolved, which is the stated reason for the condemnation described below.',
  asOf: 'September 2, 2026',
}

// Ordered oldest first. Everything here is drawn from a named source; nothing is
// inferred from the shape of the story.
export const timeline: Milestone[] = [
  {
    date: 'December 2019',
    kind: 'money',
    what: 'Two state grants seed the idea',
    detail:
      'The Long Island Regional Economic Development Council awarded $775,000 to the Long Island Science Center for its expansion and $800,000 to the Town, in the same round, to create a town square opening the riverfront to Main Street.',
    source: 'RiverheadLOCAL, February 4, 2020',
  },
  {
    date: 'February 2020',
    kind: 'property',
    what: 'The science center moves to buy the old Swezey’s building',
    detail:
      'Board president Laurence Oxman announced the purchase of 111 East Main Street, the former Swezey’s Department Store, for a permanent home: 24,000 square feet over two floors, quadruple its existing space. Plans were unveiled at a February 14 press conference where Supervisor Yvette Aguiar called it “a heart transplant for Riverhead.” The completed purchase, in April 2020, was $1.45 million.',
    source: 'RiverheadLOCAL, February 4 and 14, 2020; April 1, 2025',
  },
  {
    date: 'May 2021',
    kind: 'property',
    what: 'The Town buys three buildings east of the science center',
    detail:
      'Two were demolished, creating the green space that became the public plaza. The third, 127 East Main Street, was left standing and cost the Town $2,650,000: a two-storey building with two ground-floor storefronts and offices above, partly tenanted. One storefront was leased to the bar Craft’d; the other housed the Riverhead Chamber of Commerce and the Business Improvement District. Demolition began on December 11, 2025.',
    source: 'RiverheadLOCAL, April 1, 2025',
  },
  {
    date: 'August 15, 2021',
    kind: 'money',
    what: 'A bond anticipation note funds the property purchases',
    detail:
      'A $2,800,000 note for “Purchase of Town Square properties.” It stood at $2,725,000 at the close of 2025 and reached its maturity date on August 14, 2026: five years after issue, which is the statutory outside limit for converting a capital note into long-term bonds.',
    source: '2025 Annual Financial Report, Statement of Indebtedness',
  },
  {
    date: 'July 2025',
    kind: 'build',
    what: 'The developer files a $32.7M private budget for review',
    detail:
      'The Community Development Agency’s Qualified and Eligible review produced a CPA verification of the developer’s financial capacity and a development budget totalling $32,672,889.76, about 97% of it a construction loan and developer equity, with a $1,000,000 Restore NY grant the only public money in it. J. Petrocelli had already been designated master developer in April 2022; this was the review that had to clear before the land could change hands.',
    source: 'Town of Riverhead, Town Square QE Documents',
  },
  {
    date: 'August 5, 2025',
    kind: 'money',
    what: 'The Board approves the developer agreement and the land sale',
    detail:
      'Resolution 2025-696 declared J. Petrocelli Riverhead Town Square LLC a qualified and eligible sponsor under the State Urban Renewal Law, which lets the Town sell it the land, including the standing building at 127 East Main Street, for $2,625,000 without competitive bidding. The same action authorized the master developer agreement, under which the Town pays the company a construction management fee of 7% of the cost of building the public plaza, playground, walkways and amphitheatre, and takes on certain maintenance obligations for them. Adopted unanimously, moved by Rothwell and seconded by Kern, after fifteen letters of objection and a run of critical public comment.',
    source: 'Town Board resolution 2025-696; RiverheadLOCAL, August 6, 2025',
  },
  {
    date: 'April–September 2025',
    kind: 'legal',
    what: 'The Craft’d leasehold is condemned, then settled for $170,000',
    detail:
      'The Town owned 127 East Main Street but not the bar inside it: when it took title in 2021 it took the building subject to SNR Bar 25 Corp’s 2018 lease, whose two five-year renewal options ran the tenancy to November 2033. Clearing the site meant buying that lease out. Public hearings were set unanimously in April, with Supervisor Tim Hubbard saying he would invite the science center’s board to a work session and that the Town would help Craft’d relocate. Co-owner Sean Kenna told the Board he was disappointed by what he called a communication breakdown. The Board funded a $120,000 offer on August 5; a State Supreme Court judge granted the Town’s petition on August 27 and the order was filed the next day; the settlement was signed September 3 at $170,000, with a second budget adjustment on September 16 covering the difference. Craft’d closed on September 20.',
    source: 'RiverheadLOCAL, April 3, August 29 and September 11, 2025; Town Board resolutions 2025-647 and 2025-778',
  },
  {
    date: 'December 12, 2025',
    kind: 'build',
    what: 'Groundbreaking',
    detail:
      'The Town held its groundbreaking ceremony and published a full accounting of the public money behind the project: $34.9 million across seven federal, state and county awards. Supervisor Tim Hubbard called it “a vision that has been 30 years in the making.”',
    source: 'Town of Riverhead press release, December 12, 2025',
  },
  {
    date: 'March 2026',
    kind: 'legal',
    what: 'The Town revives eminent domain after the science center stalls',
    detail:
      'The nonprofit had not begun the first phase of its expansion and held no building permits. Its representatives cancelled a scheduled Town Board update at the last minute as a roughly $1 million grant tied to the project neared its deadline. Councilwoman Merrifield: “I have absolutely no hope that the Science Center will ever come to fruition in the time schedule that we need for the activation of our Town Square.” The Board had backed off eminent domain a year earlier when the science center presented a two-phase plan.',
    source: 'Riverhead News-Review, March 27, 2026',
  },
  {
    date: 'April–June 2026',
    kind: 'legal',
    what: 'The Board votes to take the property: over the Supervisor’s objection',
    detail:
      'Three votes, none unanimous. The acquisition was affirmed 3-2 on April 7 and the condemnation hearing set 3-2 on April 21, with Supervisor Halpin and Councilman Kern against both. The findings under the Eminent Domain Procedure Law passed 3-1 on June 2, with Supervisor Halpin voting no and Councilman Kern abstaining.',
    source: 'Town Board resolutions 2026-327, 2026-404 and 2026-553',
  },
  {
    date: 'April 1, 2025',
    kind: 'legal',
    what: 'Two condemnations, not one',
    detail:
      'The Town moved on both buildings flanking the square at once: buying out the Craft’d bar’s lease inside its own building at 127 East Main Street, and acquiring the science center’s building at 111 East Main. Clearing both would let the Town convey each to private developers. The leasehold was settled by budget adjustments in August and September 2025; the science center’s building took another eighteen months.',
    source: 'RiverheadLOCAL, April 1, 2025; Town Board resolutions 2025-316, 2025-499, 2025-647 and 2025-778',
  },
  {
    date: 'June 18, 2026',
    kind: 'legal',
    what: 'The Town publishes its determination to take 111 East Main Street',
    detail:
      'Publication started a 30-day window in which the owner could have brought an action challenging the condemnation itself. No such challenge was filed, according to court filings reviewed by RiverheadLOCAL.',
    source: 'RiverheadLOCAL, September 2, 2026',
  },
  {
    date: 'July 7, 2026',
    kind: 'money',
    what: 'The Board votes to pay down the Town Square note from the hotel-site sale',
    detail:
      'Resolution 2026-641, adopted unanimously: a budget adjustment to pay down the note, due August 14, with $32,000 to $57,000 of rent from the pre-possession lease and the remaining net proceeds of the $2,625,000 sale of 127 East Main Street, of which $660,000 is contractually designated to Town Square projects. It names no fund balance and states no total.',
    source: 'Town Board resolution 2026-641, July 7, 2026',
  },
  {
    date: 'August 4, 2026',
    kind: 'build',
    what: 'The Peconic River Hotel wins site plan and special permit approval',
    detail:
      'A unanimous 5-0 vote on resolution 2026-746, for a five-storey, 94-room Tapestry by Hilton at 117–127 East Main Street: 69,738 square feet on about 0.42 acres, with retail, a restaurant, a café and nine staff parking spaces below. The same meeting ratified resolution 2026-762. The developer had used its right to six more months of site work, delaying the sale, so in the interim the note would be paid with $1,874,218 of General Fund appropriated fund balance and $122,500 of rent, and the fund balance “will be reimbursed” once the sale is complete.',
    source: 'RiverheadLOCAL, August 5, 2026; Town Board resolutions 2026-746 and 2026-762',
  },
  {
    date: 'August 6, 2026',
    kind: 'build',
    what: 'The Town publishes a schedule running to 2030',
    detail:
      'Six connected projects were put on one timetable at a Town Board work session: hotel construction mobilising that month, garage design in the autumn, Town Square construction in spring 2027 and opening in spring 2028, streetscape work in autumn 2027, and the parking garage built between 2028 and 2030. The public half had slipped: in November 2024 the same official said Town Square and playground construction could start as early as late summer 2025.',
    source: 'RiverheadLOCAL, August 7, 2026',
  },
  {
    date: 'August 26, 2026',
    kind: 'legal',
    what: 'The court issues a vesting order',
    detail:
      'Under the State’s Eminent Domain Procedure Law, title passes to the Town once the vesting order and the acquisition map are filed with the county clerk.',
    source: 'RiverheadLOCAL, September 2, 2026',
  },
  {
    date: 'September 1, 2026',
    kind: 'money',
    what: 'The Board authorizes a $1.95 million offer, payable from fund balance',
    detail:
      'A unanimous vote approving the Town’s appraisal at $1,950,000 and authorizing its attorneys to transmit that offer to The Place for Learning, with the sum to be paid out of the General Fund balance. The resolution also authorizes the town financial administrator to establish a budget for the expenditure.',
    source: 'RiverheadLOCAL, September 2, 2026',
  },
  {
    date: 'October 6, 2026',
    kind: 'build',
    what: 'The Town seeks proposals for a destination attraction at 111 East Main Street',
    detail:
      'A unanimous vote authorizing the Town Clerk to publish a Request for Proposals, in the October 15 News-Review, for “Redevelopment and Operation of a Destination Attraction at 111 East Main Street.” The Town “seeks proposals from qualified developers, attraction operators, entertainment companies, destination retailers, hospitality groups, and public-private partnership teams.” The fiscal impact statement marks no cost to the Town. No developer had been chosen in the Board records through December 15, 2026.',
    source: 'Town Board resolution 2026-922, agenda packet, October 6, 2026',
  },
  {
    date: 'December 15, 2026',
    kind: 'build',
    what: 'Hearings are set on water mains for the square and the hotel',
    detail:
      'The Board voted 4–0 to hold two public hearings at Town Hall on January 5, 2027. At 2:05 p.m.: about 550 feet of water main for the Town Square and Riverfront Playground, $294,000 “at the sole cost of the Town of Riverhead,” plus $72,026.60 in Water District connection fees for the spray park. At 2:10 p.m.: water mains for the hotel at 127 East Main Street, $683,000 “at the sole cost of the developer of the Development,” plus $124,815.60 in connection fees.',
    source: 'Town Board resolutions 2026-1105 and 2026-1106, agenda packet, December 15, 2026',
  },
]

// THE OTHER LEDGER. The Town's spending and the development's cost are two
// different books, and adding them together is the easy mistake this section
// exists to prevent. The vertical development — hotel, condominiums, retail —
// is privately financed. Its figures come from the master developer's budget
// filed with the Town's Community Development Agency as part of the Qualified
// and Eligible review, which the Town publishes in full.
export const developmentBudget = {
  asOf: 'July 22, 2025',
  developer: 'J. Petrocelli Development Associates',
  qualification:
    'Named master developer through a Qualified and Eligible review by the Town’s Community Development Agency. A CPA letter dated July 17, 2025, from Piccirillo, Lamont & Giammarese LLP verified J. Petrocelli Contracting’s financial capacity to complete the project.',
  total: 32_672_889.76,
  perKey: 371_282.84,
  keys: 88,
  sources: [
    { label: 'Construction loan', amount: 19_603_733.86, share: 60.0, kind: 'private' as const },
    { label: 'Developer equity', amount: 12_069_155.90, share: 36.94, kind: 'private' as const },
    { label: 'Restore NY grant, awarded 2024', amount: 1_000_000, share: 3.06, kind: 'public' as const },
  ],
  uses: [
    { label: 'Hard costs', amount: 26_079_289.76, note: 'Includes $2,125,000 of parking garage construction, $1,579,000 of hotel infrastructure at the plaza, and $450,000 to demolish the existing building.' },
    { label: 'Land acquisition', amount: 2_625_000, note: 'The developer acquiring the parcels: money flowing toward the Town, not out of it. Credits against this price reduce what the Town actually banks; see the land sale below.' },
    { label: 'Soft costs', amount: 3_365_600, note: 'Architecture and engineering, appraisal, legal, financing points, and a $1,680,000 interest reserve.' },
    { label: 'Contingency', amount: 603_000, note: 'Held against hard costs.' },
  ],
  // Worth stating plainly, because it is the thing most easily got wrong.
  whoPays:
    'Of the $32.7 million, roughly 97% is private: a construction loan and developer equity. The only public money in this budget is a $1,000,000 Restore NY grant awarded in 2024. None of it is Town fund balance. A letter of support in the same filing describes it as “this privately funded project.” Two things qualify that without contradicting it: the budget is a July 2025 snapshot the developer later revised upward to about $35.1 million, and it books cash only. It does not show the tax abatement now pending before the Industrial Development Agency, nor the public commitments listed further down that carry no price.',
}

// The two documents disagree about the building, and both are dated.
export const scopeDiscrepancy = {
  headline: 'The condominiums were dropped, and that has a tax consequence',
  detail:
    'The July 2025 budget describes 76 hotel rooms and 12 condominium units: 88 keys, the figure its cost-per-key is calculated on. The approved building has none: 94 rooms, of which 80 are guest rooms and 14 are suites, hotel-only. Twelve owner-occupied condominiums would have entered the assessment roll as taxable residential property paying town, county and school taxes; hotel rooms do not. Laura Jens-Smith asked the Board in June 2026 whether it had evaluated that difference in assessed value, property tax and school tax revenue. No analysis answering that question has been published.',
}

// THE VOTES. The September offer was unanimous, and reporting only that would
// leave a false impression. The decision to take the property was not: it was
// carried 3-2 twice over the Supervisor's objection, and the findings that made
// it final passed 3-1 with two abstentions. Riverhead's own resolution record
// holds all of it, so the page shows the split rather than the headline.
export type BoardVote = {
  date: string
  number: string
  title: string
  result: string
  contested: boolean
  dissent?: string
}

export const boardRecord: BoardVote[] = [
  {
    date: 'April 1, 2025', number: '2025-316',
    title: 'Sets the public hearing on acquiring SNR Bar 25 Corp’s lease: the Craft’d bar at 127 East Main Street',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'June 3, 2025', number: '2025-499',
    title: 'Findings and determination under the Eminent Domain Procedure Law: the Craft’d leasehold',
    result: 'Adopted 4–1', contested: true, dissent: 'Kern voted no.',
  },
  {
    date: 'August 5, 2025', number: '2025-647',
    title: 'Budget adjustment funding a $120,000 settlement offer to the tenant of 127 East Main Street',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'August 5, 2025', number: '2025-696',
    title: 'Designates J. Petrocelli Riverhead Town Square LLC a qualified and eligible sponsor and authorizes the master developer agreement: the vote that permits the $2,625,000 land sale without competitive bidding',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'August 19, 2025', number: '2025-705',
    title: 'Budget transfer for Capital Project #12101, Town Square Properties',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'September 16, 2025', number: '2025-778',
    title: 'A second budget adjustment for the same tenant, covering the rise from the $120,000 offer to the $170,000 settlement',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'July 1, 2025', number: '2025-591',
    title: 'Accepts a $1,400,000 New York State ESD grant for the Town Square riverfront amphitheatre',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'April 7, 2026', number: '2026-327',
    title: 'Affirms the prior authorization to acquire 111 East Main Street',
    result: 'Adopted 3–2', contested: true, dissent: 'Supervisor Halpin and Councilman Kern voted no.',
  },
  {
    date: 'April 21, 2026', number: '2026-404',
    title: 'Sets the public hearing on condemning the parcel',
    result: 'Adopted 3–2', contested: true, dissent: 'Halpin and Kern voted no again.',
  },
  {
    date: 'June 2, 2026', number: '2026-553',
    title: 'Findings and determination under the Eminent Domain Procedure Law: fee title to 111 East Main Street',
    result: 'Adopted 3–1', contested: true, dissent: 'Halpin voted no and Kern abstained.',
  },
  {
    date: 'June 16, 2026', number: '2026-566',
    title: 'Closes Capital Project #12101, Town Square Properties',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'July 7, 2026', number: '2026-641',
    title: 'Budget adjustment to pay down the Town Square bond anticipation note',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'August 4, 2026', number: '2026-746',
    title: 'Grants special permit and site plan approval for the Peconic River Hotel',
    result: 'Adopted unanimously', contested: false,
  },
  {
    date: 'August 4, 2026', number: '2026-762',
    title: 'Ratifies a budget adjustment temporarily amending the funding source for the note paydown',
    result: 'Adopted unanimously', contested: false,
  },
]

export const voteSummary =
  'Every money vote on this project has been unanimous. Every vote to take the property was not. The Supervisor voted against the acquisition in April 2026 and against setting the condemnation hearing two weeks later, then abstained when the findings were adopted in June. Councilman Kern did the same, and had voted no on the leasehold findings a year earlier. Three members (Rothwell, Merrifield and Waski) carried it each time.'

// PUBLIC MONEY. The Town published a complete itemisation at the December 2025
// groundbreaking, which is a better source than any reporting: seven awards from
// federal, state and county government totalling $34.9 million. The largest by
// far is federal. Note the $1.4M amphitheatre award sits inside the $3.2M Empire
// State Development line and is not a separate eighth award — adding it again
// would overstate the total by that much.
export const publicMoney = {
  asOf: 'December 12, 2025',
  awards: [
    { label: 'Federal RAISE grant, U.S. Department of Transportation', amount: 24_123_369, level: 'federal' as const,
      note: 'Secured under the Bipartisan Infrastructure Law. Senator Schumer described it as funding to reclaim the Peconic riverfront for public use, install flood mitigation, spur mixed-use development and make downtown safer for pedestrians and cyclists.' },
    { label: 'NYS Downtown Revitalization Initiative, Department of State', amount: 4_200_000, level: 'state' as const,
      note: 'Riverhead’s downtown won a $10 million DRI award in January 2022; this is the share directed to the Town Square itself.' },
    { label: 'Empire State Development', amount: 3_200_000, level: 'state' as const,
      note: 'Includes the $1,400,000 for the riverfront amphitheatre that the Board accepted by resolution 2025-591: a part of this line, not an addition to it.' },
    { label: 'Suffolk County Jumpstart', amount: 2_400_000, level: 'county' as const, note: '' },
    { label: 'NYS Parks, Recreation and Historic Preservation', amount: 500_000, level: 'state' as const, note: '' },
    { label: 'Brownfield Opportunity Area funds, Department of State', amount: 400_000, level: 'state' as const, note: '' },
    { label: 'Suffolk County Downtown Revitalization', amount: 97_500, level: 'county' as const, note: '' },
  ],
  total: 34_920_869,
}

// WHAT THE LAND COST. Distinct from the fund-balance question below: this is the
// price of assembling the site, however it was financed. Keeping the two apart
// matters, because the 2021 purchases were paid for with borrowing while the 2026
// taking comes out of surplus, and adding a purchase to the note that financed it
// would count the same money twice.
export const landAssembly = {
  seller: 'Riverhead Enterprises, for the 2020–21 purchases',
  parcels: [
    { address: '117 East Main Street', amount: 1_250_000, when: 'Authorized August 2020, title May 2021', fate: 'Demolished, to become the square.' },
    { address: '121 East Main Street', amount: 950_000, when: 'Authorized August 2020, title May 2021', fate: 'Demolished, to become the square.' },
    { address: '127 East Main Street', amount: 2_650_000, when: 'Option August 2020, title May 2021', fate: 'Kept standing until the hotel deal: it housed the Chamber of Commerce, the Business Improvement District and the Craft’d bar. Demolition began on December 11, 2025. Part of the hotel site.' },
    { address: 'Six-month purchase option on 127', amount: 50_000, when: 'August 2020', fate: 'Paid to hold the third parcel while appraisals and environmental work were done.' },
    { address: 'Craft’d leasehold at 127 East Main Street', amount: 170_000, when: 'Court order August 27, 2025; settled September 3, 2025', fate: 'Bought out from SNR Bar 25 Corp so the building could be demolished. The bar closed on September 20, 2025.' },
    { address: '111 East Main Street', amount: 1_950_000, when: 'Authorized September 2026', fate: 'Taken by eminent domain from The Place for Learning. The offer is a floor, not a ceiling.' },
  ],
  knownTotal: 7_020_000,
  whatStaysPublic:
    'Of the three buildings bought in 2020–21, 117 East Main Street, tax lot 12, is not part of the sale to the developer. It stays in public hands and becomes part of the square. What is being sold on is 121 and 127, plus an adjoining parcel.',
  financing:
    'The Board authorized $5,500,000 of bonding in August 2020 to cover the purchase price, site work and demolition. The $2,800,000 bond anticipation note issued in August 2021 is part of that authorization rather than money on top of it. The 2026 taking, by contrast, is being paid from fund balance.',
  missing:
    'The settlement figure is known: $170,000, with the company to vacate by September 30, 2025, and the Town to pay by October 15. The Board had funded a $120,000 offer six weeks earlier and topped it up on September 16. The full settlement agreement was not attached to the resolution released to the press, so the terms beyond those dates and that number are not public.',
  referendum:
    'Both 2020 resolutions were subject to permissive referendum. Residents could have forced a town-wide vote on the purchase and the borrowing with 594 signatures (10% of the 11,882 who voted in the 2018 governor’s election) within 30 days. No petition was filed.',
}

// WHAT COMES BACK, AND WHAT GOES BACK OUT. Everything in this section is from
// the Master Developer Agreement itself — 124 pages, signed August 2025, on the
// Town Clerk's site. It was cited secondhand on this page for a long time. Read
// directly, it says the sale price is not the sum the Town banks, and that the
// Town has obligations running the other way that carry real numbers.
export const landSale = {
  headline: 'The Town is selling most of the site back out',
  resolution: 'Resolution 2025-696, adopted unanimously August 5, 2025: moved by Rothwell, seconded by Kern',
  document: 'Master Developer Agreement, Section 3.04, executed August 19, 2025',
  parcels:
    'Not whole lots. The “Hotel Property” is four strips: a portion of Lot 14 measuring about 60ʹ × 220ʹ, a portion of Lot 13 at 14ʹ × 200ʹ, a portion of Lot 15 at about 10ʹ × 220ʹ, and a portion of Lot 86.1 at 14ʹ × 20ʹ, roughly 18,500 square feet, which matches the 0.42-acre site in the approved plan. Lot 12, which is 117 East Main Street, and the remaining portions of Lots 13, 14, 15 and 86.1 stay with the Town and become the square itself.',
  price: 2_625_000,
  deposit: 131_250,
  credits: [
    { label: 'Grant-match funding commitments', amount: 660_000, certain: true,
      note: 'Section 3.04(a) itemises three commitments the developer made as part of grant applications for the hotel and the square: $360,000, $150,000 and $150,000. To the extent they have been paid to the Town, they are credited against the balance due at closing.' },
    { label: 'Year one of the Town Square operation and maintenance fee', amount: 150_000, certain: false,
      note: 'Section 3.04(b): if the Town has substantially completed the square and opened it to the public by closing, the price drops by $150,000 (year one of the ten-year license under which the Town pays the developer to run and maintain it).' },
    { label: 'Construction management fees, at the Town’s option', amount: null, certain: false,
      note: 'The Town “reserves the right at its option” to credit against the balance due whatever is then owed, or about to be owed, to the developer under the three construction management agreements. No figure can be put on this: it is 7% of construction costs that have not been published.' },
  ],
  netIfAll: 1_815_000,
  netNote:
    'Take the two credits that carry numbers and the Town nets $1,815,000 in cash at closing, plus real property transfer tax costs which the buyer pays on top. Apply any construction management credit and it is less again. The price also already reflects a credit for the portion of Lot 14 the Town keeps, and already includes the cost of the Lot 13 and Lot 15 strips.',
  noBid:
    'Designating J. Petrocelli Riverhead Town Square LLC a “qualified and eligible sponsor” under the State Urban Renewal Law is what allows the sale without competitive bidding. Town Attorney Erik Howard told the Board in May 2025 that as urban renewal properties these parcels do not require a request for proposals. That is a lawful and ordinary route inside an urban renewal area. It is also the reason no other price was ever tested against this one.',
  whyCraftd:
    'Section 3.03 explains the condemnation in one line. Closing cannot proceed until the Town can convey Lot 14 “free of all leases and rights of tenants,” until structures on the Lot 15 strip are relocated, and until the Planning Board approves the lot line alteration that turns the four strips into one lot. The Craft’d leasehold had to go because the Town had promised to deliver the land without it. The buildings come down at the developer’s sole expense.',
  notClosedYet:
    'The agreement requires closing “not later than one year from the date of this Agreement” — August 2025, so August 2026. It has not closed. The developer exercised a contractual right to push past July 31, 2026, and the pre-possession lease below carries a six-month extension to March 14, 2027. Ron Hariri of Aquebogue called the delay “a red flag” about possible financing or investor issues at the August 4 meeting.',
}

// WHAT THE TOWN PAYS THE DEVELOPER. The page had this backwards. An earlier
// version listed maintenance of the public spaces among commitments with "no
// price attached." It has a price, it is settled rather than open, and the money
// runs from the Town to the developer for ten years.
export const townPays = {
  headline: 'The Town pays the developer to build and then to run the public square',
  items: [
    {
      label: 'Town Square Operation & Management Agreement',
      amount: '$150,000 a year for 10 years: $1,500,000',
      note: 'Section 3.04(b) and the Article III closing terms. Uniquely among the outstanding documents this fee is already fixed: the parties must complete negotiation of all terms at or prior to closing “with the exception of annual fee set at $150,000.00 per year for 10 year term.” Year one is credited against the purchase price if the square is open to the public by closing.',
    },
    {
      label: 'Three construction management agreements',
      amount: '7% of total construction costs, uncapped',
      note: 'Exhibits G, H and I cover the Town Square upper deck and public gathering space, the lower deck and playground, and the East End Arts relocation and amphitheatre. Each is written as a professional services agreement: “Town will pay Consultant the total sum of seven (7%) percent of the total construction costs to be billed for completion of the project,” billed per phase where the design and bid awards are phased, net thirty days. There is no cap and no stated construction cost, so the fee cannot be quantified here, but it is charged on the public half of the project, which the grant table puts at $34.9 million.',
    },
  ],
  exhibitJ:
    'What the Town gets for that $1,500,000 is not published. The agreement points to “a list of responsibilities for operation/maintenance attached hereto as Exhibit ‘J’,” which it says will be incorporated into the Operation & Management Agreement. Exhibit J is not in the copy the Town posts. The document runs to 124 pages and ends with the third construction management agreement; Exhibits A through I are all there and J is not. So the fee is fixed and public while the duties bought with it are neither, and the Operation & Management Agreement itself is still to be negotiated at or before closing, which has not happened.',
  offset:
    'One protection runs the Town’s way. If the developer defaults on the construction management agreements, a fee of $300,000 becomes due to the Town for its use of the staging areas it was licensed to occupy.',
  note:
    'These are ordinary arrangements: a municipality hiring the developer already mobilised on the site is usually cheaper than a separate procurement. They are set out because they are Town expenditures on a project the Town’s own communications describe as privately financed, and neither appears in the grant table or the developer’s budget.',
}

// THE PIECE THAT TIES THE PROJECT TO THE TOWN'S DEBT. This is the most useful
// document on this page and the least reported. The Town let the developer take
// possession and start demolishing before it had bought anything, and set the
// rent at whatever the Town's own debt service on the land costs. Read alongside
// the fund balance section: it explains why the Town could retire the note out
// of surplus without that surplus staying gone.
export const preposession = {
  headline: 'The developer is renting the site, and the rent is the Town’s debt service',
  document: 'Pre-Possession and Lease Agreement between the Town, the Community Development Agency and J. Petrocelli Riverhead Town Square LLC, 2025',
  purpose:
    'The agreement lets the developer take possession of the hotel parcels, demolish what stands on them and begin foundation work before title changes hands. The developer takes the property as is, with no Town warranty of any kind including environmental condition, bears every cost and liability of demolition, and carries $5,000,000 of general liability insurance with the Town named.',
  rentRule:
    'Section 3.03 sets the rent at “not less than cost of annual payment due for repayment of bond principal and interest related to purchase and demolition of 117, 121, and 127.” The rent is not a market rent. It is the Town’s carrying cost on the land, passed through.',
  schedule: [
    { label: 'Monthly rent to August 15, 2026', amount: 17_500, note: 'Due on the 15th. The first payment was due on execution. Twelve months of it is $210,000, against $209,000 of note debt service: $100,000 principal and $109,000 interest for the year to August 15, 2026.' },
    { label: 'Monthly rent, six-month extension', amount: 19_000, note: 'If closing slipped past August 14, 2026, the parties could extend by mutual agreement, running to March 14, 2027, at the higher rate. The closing did slip.' },
    { label: 'Backstop payment if no closing by March 14, 2027', amount: 2_493_750, note: 'The purchase price less the 5% deposit. The obligation is “absolute and unconditional without offset or counterclaim,” and the developer consents in advance to the Town releasing the money to pay down the debt.' },
  ],
  deposit: 131_250,
  avoidBonding:
    'The agreement states the purpose of that backstop in its own words: the money is to be released “to make payment related to indebtedness necessary to avoid long term bonding.” Without it the Town was required to convert the note into a fifteen-year bond on August 15, 2026: roughly $175,000 of principal a year at an estimated 3.75%, $2,625,000 of principal over the term and more than $500,000 of interest on top. The purchase price and the bond principal are the same number, which is the whole design: the sale is meant to retire the debt on the land.',
  risk:
    'The protection is not total. The developer must post a performance bond or claw-back letter of credit before excavation, but the Town’s own departments set the amount and it is not fixed in the agreement, and the restoration obligation expressly does not cover the demolished buildings. If the project failed between demolition and closing, the Town would get back a cleared lot rather than the buildings it bought.',
}

// THE FOURTH LEDGER, AND THE ONE WITH NO NUMBER IN IT YET. Grants, private
// financing and land assembly are all money that moves. This is money that does
// not arrive: an Industrial Development Agency package abates taxes rather than
// spending cash, so it never shows up in a budget line, and it is the piece of
// this project with the longest tail for ordinary taxpayers.
export const idaAssistance = {
  headline: 'A tax-abatement application is pending, and nothing has been decided',
  status: 'Application accepted August 3, 2026, and posted on the agency’s website. Public hearings on September 28, October 5 and December 7, 2026; the last was closed with no decision. Another, set for January 4, 2027, was canceled. The proposed payment schedule, the economic impact study and the draft resolution are still unpublished, and no new date has been announced as of December 30.',
  timeline:
    'J. Petrocelli Riverhead Town Square LLC applied to the Riverhead Industrial Development Agency for financial assistance in November 2025 and amended the application on June 12, 2026 to reflect the hotel-only plan. The IDA accepted the amended application on August 3, 2026: one day before the Town Board granted site plan and special permit approval.',
  whatWasAsked:
    'Sales and use tax exemptions, mortgage recording tax exemptions, and real property tax abatement through a payment-in-lieu-of-taxes agreement (PILOT). The application, signed June 9, 2026, puts figures on the first two: a sales tax exemption of $1,361,116.47 ($1,189,343.57 for the hotel and $171,772.90 for retail tenants) and a mortgage recording tax exemption of $147,028.00 on a $19,603,733.86 mortgage, about $1.51 million together. On property tax it asks for more than the agency’s standard. It checks the box for an abatement that “deviates from the standard,” gives the reason that “the level of investment required and the timing of returns make it insufficient to ensure the project’s long-term viability,” and writes in “Term of PILOT requested: 20 Years.” The agency’s standard, set out on the same page, is 10 years, starting at 50% of the increase in assessed value and falling 5 points a year. The jobs case in the application: 64 new jobs and 9 retained, a projected payroll of $2,462,720 at an average of $38,480, and 210 construction jobs. Fifty of the 64 are in retail tenants not yet identified, at an average of $30,558. These are the applicant’s own estimates; the study that would test them has not been published.',
  notPublic:
    'The agency has now posted the application on its projects page: an 81-page scan with the June 12, 2026 cover letter from the developer’s attorney, the June 9 application, the environmental assessment form and the cost workbook. Newsday had filed a Freedom of Information Law request for it in June. The cover letter asks for “the standard benefits package,” but the form itself requests the twenty-year term described above. What is still missing is the number that matters most. Exhibit A, where the year-by-year PILOT schedule and the estimated net exemptions go, is blank, and the application says it “will not be deemed complete and final until Exhibit A hereto has been completed.” The agency lists the economic impact analysis as “in process.” The application gives the current assessed value as $72,600, current taxes as $3,564.76, a projected increase in assessed value of $1,600,000, and the projected increase in taxes as “TBD.”',
  whatWasDecided:
    'Nothing yet, as far as the agency’s posted agendas show. On August 3 the IDA adopted resolution #18-26, accepting the amended application for review and authorizing the Chairman to engage Camoin Associates to prepare an absorption and impact study at the applicant’s expense. Section 3 of that resolution says the agency is not committed to hold a public hearing until, among other things, the study “has been prepared and finalized.” Its notice dated September 17 set a public hearing for September 28 under Article 18-A of the General Municipal Law, naming mortgage recording tax and sales tax exemptions and an “abatement of real property taxes consistent with the uniform tax exemption policies (‘UTEP’) of the Agency.” The October 5 agenda lists a “Continuation of Public Hearing,” at which, RiverheadLOCAL reported, Chairman Farley said: “There’s going to be a second hearing when the PILOT’s done for everyone to look at, and then we will issue our resolution.” The November 2 agenda lists an “Acknowledgment of correspondence with regard to application of J Petrocelli,” and the agency noticed a further hearing for December 7, 2026, at 5:00 p.m. As of that morning no PILOT schedule, draft resolution or impact study had been posted. '
    + 'At the December 7 meeting the board heard comments and then, RiverheadLOCAL reported, “voted 3-0 (with Member Lori Pipczynski absent) to close the hearing,” and adjourned without acting on the application. Chairman Farley said the payment schedule was not finished: “Well, okay, we made a mistake. I guess I made a mistake,” and “I thought we’d be ready for today, but we weren’t.” A shorter term than twenty years “was also discussed, but the board did not announce a proposed term.” He announced a special meeting for Friday, December 11, then withdrew it; on December 9 the agency said it “is awaiting additional information regarding the Town Square project to complete its review” and that “no meeting has been formally scheduled.” Speakers, among them County Legislator Greg Doroski and former Supervisor Laura Jens-Smith, asked that the hearing be reopened once the schedule and analysis are public. '
    + 'A notice in the December 24 Riverhead News-Review then set another hearing for January 4, 2027. The agency then canceled both the hearing and that night’s meeting, RiverheadLOCAL reported on December 30. Chairman Farley said the notice “was set to run automatically in anticipation of our meeting,” and that the agency was “unable to prepare the PILOT in advance.” He said it expects to “circulate a proposed PILOT structure on our website in advance of any meeting.” The notice was not posted on the agency’s own hearing page.',
  whatToWatchFor:
    'The next step is the agency publishing the PILOT schedule, the cost-benefit and economic impact analyses and the proposed resolution, and then a new hearing and a vote. No date is set. The agency’s regular meetings are the first Monday of each month; it has canceled January 4, 2027, so February 1 is the next on its schedule. The legal notice for the December 7 hearing promised that the economic impact study and the proposed resolution would be on the agency’s website before the hearing; they were not. Watch the agency’s projects page, its public hearing notices and the legal notices in the Riverhead News-Review: the January notice ran in the paper but not on the agency’s site.',
  projectCost:
    'The application puts total project cost at $35,148,039.65: $5,229,100 to acquire the land and close (the $2,625,000 purchase price, $481,600 of closing and bank fees, $442,500 of legal fees and $1,680,000 of reserves) and $29,918,940 to build. The building is a five-storey, 69,738 square foot hotel with 94 rooms on four floors over a ground floor of a 5,121 square foot restaurant, an 818 square foot coffee shop and 2,861 square feet of retail. That is a later and larger figure than the $32.67 million in the July 2025 development budget shown above.',
  alreadyPromised:
    'The Master Developer Agreement does not treat the abatement as an open question. Its recitals state that obtaining a PILOT agreement “is a material requirement of this Agreement,” that the PILOT payment, escalation and term must be “acceptable to Master Developer in its sole, but reasonable, discretion,” and that failing to obtain one on those terms “shall have a material adverse impact on the economics of the transactions contemplated in this Agreement.” The Town signed that in August 2025. The agency that must decide is legally separate from the Town Board and is not bound by it, and no PILOT has been granted, but the Board committed the Town to a deal built on the expectation of one, and wrote in that the developer, not the agency, judges whether the terms are acceptable.',
  whyItMatters:
    'A PILOT does not spend money; it forgoes it. Property tax abated on the hotel is revenue the Town, the county, the fire district and, the largest share by far, the school district do not collect, which means the cost of running them is spread across everybody else’s assessment for the life of the agreement. None of that appears in the grant table or the developer’s budget, and none of it can be quantified until the IDA acts. What is on the record is that the master developer agreement treats IDA approval of financial assistance as integral to the project.',
  publicSpace:
    'Beyond its lobby, nothing in the building is public space. The ground floor is a restaurant and bar, a coffee shop, two retail units, the lobby and a guest gym; the terraces on the fourth and fifth floors belong to rooms and suites; the restaurant terrace overhangs Town land under an easement. The developer’s environmental form calls the restaurant, coffee shop and shops “all open to the public from the Town Square to the west,” which means open to customers. '
    + 'Nothing requires more. The Master Developer Agreement lists “Public Uses” among the uses the building may contain but never defines or requires one, and resolution 2026-746 approving the site plan attaches no public-access condition, as RiverheadLOCAL reported its conditions. The public amenities the application cites as benefits, “open plazas, riverfront access, and family-friendly attractions,” are in the Town Square, on Town land, which the Town pays this developer $150,000 a year to run. The public restroom planned since the 2022 State downtown plan is a separate Town “Bathroom and Service Building” on the square, budgeted at $962,000, not a room in the hotel. '
    + 'For comparison, Port Jefferson’s Village Center is a village-owned building, opened in 2005, with a free gallery, a public lounge and restrooms, and four rooms it rents out. That is a public building, not a condition on a private one; no Long Island case was found of a town or IDA requiring a private hotel to include indoor public space. The question for the IDA is whether any public use should be written into an agreement that abates the building’s taxes for twenty years.',
  whoDecides:
    'The Riverhead Industrial Development Agency is a public benefit corporation created in 1980, separate from the Town Board and not elected. Its members are James Farley as chair, Lee Mendelsen as vice-chair, Lori Ann Pipczynski as secretary and Douglas Williams as treasurer, with Council Member Joann Waski as Town Board liaison. It has the authority to issue industrial development bonds and to grant real property tax abatements, sales and compensating use tax exemptions and mortgage recording tax exemptions: the three things sought here. It meets at 5pm on the first Monday of each month at Town Hall, and the meetings are open.',
  caution:
    'This page takes no position on whether the abatement should be granted. It notes that a fourth pot of public support is in play, that the property tax part of it, the largest and longest, has no published size, and that the decision belongs to a body residents do not elect.',
}

// WHAT THE AGENCY HAS ACTUALLY GRANTED. Nobody can say what the hotel's
// abatement will be worth, and this page will not guess. What can be shown is
// the Riverhead IDA's own record — the terms it has given comparable projects —
// so a resident reading the pending application has something to measure it
// against. Every row is from the agency's published project list.
export const idaPrecedent = {
  headline: 'What abatements this agency has granted before',
  note:
    'The Petrocelli hotel is not on this list. Its application has been accepted for review, not approved, and it would join this list only if the agency grants assistance. These are shown so the pending application can be read against the agency’s own practice rather than against nothing.',
  rows: [
    { project: 'Bradford Allen Hospitality, formerly Browning Hotels', where: '2038 Old Country Road', term: '2023–2027', years: 4, note: 'The closest comparison on the list: a hotel.' },
    { project: 'Atlantis Marine World Aquarium', where: '431 and 428 East Main Street', term: '2016–2030 and 2017–2027', years: 14, note: 'Downtown, and built by the same developer. The aquarium has held an IDA agreement since 1999, amended repeatedly: most recently in 2025.' },
    { project: 'Peconic Crossing', where: '11 West Main Street', term: '2018–2028', years: 10, note: 'Downtown apartments.' },
    { project: '331 East Main, The Shipyard', where: '331 East Main Street', term: '2021–2032', years: 11, note: 'Downtown mixed use.' },
    { project: 'Restaurant Depot', where: '756 Old Country Road', term: '2024–2034', years: 10, note: 'Commercial.' },
    { project: 'Island Water Park, Scott’s Pointe', where: 'Middle Country Road, Calverton', term: '2022–2032', years: 10, note: 'Commercial recreation.' },
    { project: 'Riverhead Apartments, Georgica Green Ventures', where: '221 East Main Street', term: '2020–2050', years: 30, note: 'Affordable housing, which the agency treats differently.' },
    { project: 'Riverhead Housing LP, River Pointe', where: '821 East Main Street', term: '2024–2054', years: 30, note: 'Affordable housing.' },
  ],
  reading:
    'The pattern is legible without any arithmetic on the hotel: commercial and mixed-use projects downtown have generally received about ten years, affordable housing thirty, and the one existing hotel four. The request on the table is for twenty. That is roughly double what this agency has given comparable downtown commercial projects and five times what it gave the other hotel, and it is the single most checkable thing a resident can carry into the hearing. It is not a reason the request should be refused (the agency weighs jobs, investment and blight, not precedent alone) but it is the question the agency will have to answer.',
}

// ORGANIZED OPPOSITION, reported with its actual size and its actual author.
// Two petitions, a blog and a recurring speaker at the podium look like four
// sources of opposition. They are one Riverhead resident, and a reader sizing
// the opposition should know that. It cuts both ways: it is one person, and he
// has been at this for years and has gathered real signatures.
export const opposition = {
  headline: 'The organized opposition, and who is behind it',
  whoRunsIt:
    'The petitions and the Riverhead Watch blog are the work of John McAuliff, a Riverhead resident and non-profit executive director who has blogged since 2006. He is the same John McAuliff who has spoken against the project at Town Board hearings in July and August 2025 and again in June and August 2026, quoted elsewhere on this page. Naming him is not a mark against the arguments: a resident who shows up for years and organizes is doing exactly what residents are supposed to do. It is here because “a petition,” “a blog” and “a speaker at the podium” read as three independent currents of opposition when they are one, and a reader weighing how much opposition exists should have that.',
  petitions: [
    {
      title: 'No Hotel/Condo in Riverhead Town Square',
      started: 'July 2, 2025, three weeks before the qualified-and-eligible hearing',
      target: 'the Town Board',
      signatures: 135, goal: 200,
      asks: 'Not to compromise the square’s vista and character with a five-storey hotel and condominium on its east side; not to approve J. Petrocelli as master developer if he insisted on buying town-owned land for it; and to open competitive public bidding first.',
    },
    {
      title: 'No IDA Subsidy for Town Square Hotel',
      started: 'August 8, 2026, three days after the Town Board approved the site plan and five days after the agency took the application in',
      target: 'the Riverhead Industrial Development Agency',
      signatures: 33, goal: 50,
      asks: 'That the agency “rigorously evaluate and completely reject” the request for tax subsidies to what it calls a five-storey, thirty-four-million-dollar luxury tourist hotel that would dominate half the new square.',
    },
  ],
  countsAsOf: 'Signature counts as of the writing of this page. An earlier petition sought to save the Craft’d bar from demolition; its author writes plainly that it failed.',
  theCase:
    'The substantive argument, set out in a letter published in the Riverhead News-Review on July 10, 2025, and on the blog: that eminent domain is a power meant for roads, schools and hospitals rather than for handing public land to a private developer; that five-storey buildings on both sides would wall in the open space the square was meant to create, the west side having been spared in 2025 and the east side not; that a hotel could go on the riverfront near Spicey’s on West Main Street instead; and that Riverhead would do better with an open park along the lines of Greenport’s Mitchell Park.',
  notRelied:
    'His case also includes a claim about the developer’s political donations. This page has not checked it against campaign filings, does not repeat it as fact, and relies on it for nothing. Some of the illustrative material on the blog and the petitions is generated by ChatGPT: the author says so himself, and notes in one case that the image “contains errors.” Every figure on this page comes from the Town’s own filings, the agency’s own records, the lease agreement, or named reporting.',
  why:
    'This belongs beside the abatement because that is the one decision on this project still open, and because the agency must hold a public hearing before it decides. Hearings were held on September 28 and October 5, 2026, and a third on December 7, which the board closed without deciding. A fourth, set for January 4, 2027, was canceled. Whatever a reader makes of these petitions, it is the moment when support and objection both formally count.',
}

// The parking question keeps coming back, and it has a fiscal edge the argument
// about spaces tends to bury: downtown parking is its own taxing district.
export const parkingDistrict = {
  headline: 'The parking agreement did not exist when the hotel was approved',
  whatTheAgreementSays:
    'The Master Developer Agreement sets out the shape of it. On completion of the hotel, the Town: acting through Parking District No. 1 rather than as the Town generally, is to enter a Parking Lot Lease Agreement with the hotel over part of the lot behind the Suffolk Theater. That lease expires when the garage is finished and an agreement for the hotel’s use of part of the garage takes effect, “with pay to reserve and pay to park per parking stall.” The Town also acknowledges in the agreement that, despite the site sitting inside the parking district, designated parking for hotel guests “is integral and necessary” for the use. The terms are to be negotiated by the Town Attorney, approved by Town Board resolution, and folded into the site plan approval, which is what had not happened by August 2026.',
  detail:
    'The hotel site sits inside the Riverhead Parking District, a special taxing district established in 1967 and governed by the Town Board itself sitting as its trustees. Since the 2007 revitalisation zoning the Town has not required downtown residential or hotel developers to provide their own parking; they rely on municipal lots. The master developer agreement refers to a parking agreement, but at the August 4, 2026 approval it had not been negotiated. Town Attorney Erik Howard said it “will be negotiated shortly” and would be incorporated into the approval once complete.',
  arithmetic:
    'Martin Sendlewski, who chairs the Town’s own Parking District Advisory Committee, told the June 2026 hearing that the Main Street improvement plan would cut parking between Roanoke and East Avenues from 40 spaces to 21, and that the hotel’s valet area would remove several more. He noted that the First Street lot belongs to Riverhead Parking District No. 1 rather than to the Town generally, and argued that any agreement allocating public spaces to hotel use should come before the district’s trustees. He returned in August to ask how a site plan could be approved before the parking agreement or even its framework existed, with the planned garage “likely years off.”',
  answer:
    'Council members defended the approval. Joann Waski called the emergence of a downtown parking problem “a good thing… because it means that what has been happening downtown is working,” and told a resident she could personally assure him downtown businesses would not be harmed. Denise Merrifield said no one had raised parking objections to the science center’s plan for the opposite side of the square, which she called unpersuasive as a standard.',
}

// Support that never appears as a dollar figure, because it is not paid in cash.
// Each of these is a public asset committed to a private building under a
// separate agreement, and none of them has a published price.
export const inKindSupport = {
  headline: 'Public assets committed to the building, none of them priced',
  items: [
    { label: 'Guest parking in public lots, to be paid for', detail: 'Hotel guests use valet service, with cars parked in the public lot behind the Suffolk Theater until the garage is built, then in the garage on a pay-to-reserve and pay-to-park basis. This one is not free: the developer’s attorney said in June 2026 that his client was negotiating to pay for roughly 100 spaces in the interim lot. What it will pay has not been published, and the agreement did not exist when the site plan was approved two months later.' },
    { label: 'Easements and staging licenses over Town land', detail: 'Annexed to the Master Developer Agreement as Exhibits C through F: a non-exclusive license to stage construction over Lots 12 and 13, an exclusive staging license over the retained portion of Lot 14, an easement for utilities and drainage under the retained portion of Lot 13, a driveway access easement from Heidi Behr Way across portions of Lots 14 and 23, and an easement for grease traps on Lot 15. Granted for the term of construction rather than sold.' },
    { label: 'Stormwater onto Town land', detail: 'Stormwater from the hotel is directed to 25 leaching galleys on the adjacent town square property, under an agreement with the Town.' },
    { label: 'Access across the square', detail: 'The hotel’s lower-level parking is reached from Heidi Behr Way through the town square parcel, under an agreement with the Town.' },
  ],
  note:
    'None of these is improper and all are ordinary in a public-private downtown project. The parking is to be paid for. They are listed together because the grant table and the developer’s budget are both cash ledgers, and a reader who adds those two up has still not seen any of this. Maintenance of the square used to sit in this list; it does not belong here, because it has a price and the money runs the other way: see what the Town pays, above.',
}

// WHAT ACTUALLY GETS BUILT, AND WHEN. A resident's most practical question is
// not what the project costs but when the disruption starts and when the thing
// opens. The Town laid out a six-project schedule at an August 2026 work session,
// and it is the first consolidated timetable published for the whole effort.
export const buildSchedule = {
  headline: 'Six connected projects, running to 2030',
  asOf: 'August 6, 2026 work session, presented by Planning and Community Development Director Dawn Thomas',
  lede:
    'The Town described itself as “transitioning out of the planning role to a construction role.” Six projects are now tied to one schedule: the Town Square itself, the 94-room hotel, an adaptive playground, a riverfront amphitheatre, East Main Street streetscape work, and a structured parking garage.',
  rows: [
    { when: 'August 2026', what: 'Hotel construction mobilises', detail: 'The foundation permit was expected within a week or two of the work session, following site plan and special permit approval.' },
    { when: 'Fall 2026', what: 'Parking garage design begins; East End Arts buildings move', detail: 'The Davis-Corwin building at 133 East Main Street shifts about ten feet east, and both it and the Benjamin House are raised to 13.5 feet to lift them out of the floodplain. Grant funding rather than Town taxpayers pays for this, according to the Town.' },
    { when: 'Spring 2027', what: 'Town Square construction starts', detail: 'It serves first as staging for the hotel, then takes underground drainage, electric, Wi-Fi, cable and fibre, then pavers and public programming elements.' },
    { when: 'Summer 2027', what: 'Adaptive playground', detail: 'Opening shortly after the square.' },
    { when: 'Fall 2027', what: 'East Main Street streetscape', detail: 'Peconic Avenue to East Avenue: narrowing Main Street, widening sidewalks, burying utilities, lighting, landscaping and space for outdoor dining. An extension east toward the aquarium is hoped for but not funded in this phase.' },
    { when: 'Spring 2028', what: 'Town Square opens', detail: '' },
    { when: 'Fall or winter 2028', what: 'Hotel opens', detail: 'The developer’s own schedule presented in July 2025 had aimed at June 2027.' },
    { when: 'Fall 2028 to fall 2030', what: 'Parking garage built', detail: 'The last piece, and the one the hotel’s parking arrangement ultimately depends on.' },
  ],
  slippage:
    'The public half has moved later. In November 2024 the same official said Town Square and playground construction could begin as early as late summer or early autumn 2025; the current schedule places it in spring 2027 with an opening in spring 2028. The hotel, meanwhile, has gone from a June 2027 opening to fall or winter 2028. The Town cautions that the schedule remains subject to funding, weather and materials.',
  disruption:
    'Streetscape construction will disrupt Main Street while it runs. The Town is considering a weekend shuttle from Town Hall to downtown businesses, every fifteen minutes, funded initially through the parking district with sponsorships or small fares possible later. Seven public engagement sessions are scheduled between September 2026 and 2030.',
}

// The garage is the largest single unbuilt piece and the one with the widest
// range on its price. It also matters to the hotel: until it exists, hotel
// guests park in a public lot.
export const garage = {
  headline: 'The garage: $17 million available, cost unknown until it is bid',
  available: 17_000_000,
  design: 2_000_000,
  spaces: 504,
  detail:
    'The Town has about $17 million available for the structured parking garage, roughly $2 million of it for design, but said the total construction cost will not be known until the project goes out to bid. It is currently sized at about 504 spaces; Council Member Denise Merrifield noted the Town’s 1995 downtown vision plan contemplated 589. Size, construction method and circulation remain undetermined, and the Town is weighing whether a modular structure could allow later expansion. It is also applying for funding for a police substation inside it.',
  why:
    'The garage is the backstop for every parking commitment made elsewhere in this project. Hotel guests are to park in the public lot behind the Suffolk Theater until it opens, then shift into the garage under an agreement with the Town. On the current schedule that is 2030: four years of hotel operation, and two years of hotel occupancy, before the structure it depends on exists.',
}

// The amphitheatre has a grant and a design that has not been settled.
export const amphitheatre = {
  headline: 'A $1.4 million grant for something not yet decided',
  detail:
    'The Board accepted a $1,400,000 Empire State Development award for the riverfront amphitheatre by resolution 2025-591 in July 2025. As of August 2026 the Town had not settled what it is building: whether the space includes a fixed amphitheatre, a temporary stage, seasonal programming or something else “remains undecided.” The area becomes a flexible riverfront performance and gathering space once the East End Arts buildings are moved and raised.',
  memorial:
    'The square may also carry a veterans memorial, which the Town says is aided by the pending acquisition of 111 East Main Street and by funding transferred from a boathouse project that did not go forward.',
}

// PUBLIC OBJECTION. An earlier version of this page had none, which was a real
// gap rather than a neutral omission: the record contains sustained, specific,
// on-the-record criticism, and the answers officials gave to it. Both belong.
export const publicObjections = {
  lede:
    'The money votes have been unanimous, but the hearings have not been quiet. These are the objections actually made on the record, and the answers actually given.',
  raised: [
    {
      who: 'Angela DeVito, South Jamesport: July 2025',
      what: 'Asked the Board to hold the qualified-and-eligible hearing open thirty days because the documents presented were not available to the public before or at the hearing; they were posted the following day. She also questioned what standard the Town used to judge the finances of J. Petrocelli Riverhead Town Square LLC, the new entity replacing the one originally designated master developer, noting the Board had no information about that LLC’s own finances or development record.',
    },
    {
      who: 'Adele Wallach, Riverhead: August 2025',
      what: 'Questioned the clause crediting the developer against the purchase price for its 2022 grant-match pledge, and asked whether that pledge had effectively obligated the Town to the qualified-and-eligible designation.',
    },
    {
      who: 'John McAuliff, Riverhead: August 2025 and August 2026',
      what: 'Asked the Board to pause until September so residents could examine the financials, and questioned whether a five-storey hotel is the best use of the site. A year later he argued the hotel would hurt nearby businesses whose customers already struggle to park, and called the design a “five-story box” that would block views of the Peconic River and sunlight to the art galleries next door. The developer’s team answered that the building was designed to suit the neighbourhood and that its upper floors step back to reduce visual impact.',
    },
    {
      who: 'Kathy McGraw, Northville: June 2026',
      what: 'Argued the application was being treated as a final site plan while processed as a preliminary one, contrary to the Town’s two-step code. Community Development Administrator Dawn Thomas answered that the Town has long used a single application and a single hearing, followed by approval with conditions and later signoff.',
    },
    {
      who: 'Laura Jens-Smith, Laurel: June and August 2026',
      what: 'Called for a cost-benefit analysis of the total public investment (land conveyed, easements, parking commitments, infrastructure and future maintenance) and for a statement separating infrastructure costs borne by the developer from those ultimately borne by taxpayers. She asked whether the Town had evaluated the loss of assessed value, property tax and school tax revenue in dropping the condominiums for a hotel-only plan, and argued the approval was premature given the site’s designation as a potential environmental justice area.',
    },
    {
      who: 'Cindy Clifford, Heart of Riverhead Civic Association president: May 2026',
      what: 'Told the Board she understood that “just saying this is for public use is not going to cut it” in the eyes of a court, and argued the science center would itself have drawn visitors from the aquarium and produced the foot traffic the square was promised to create.',
    },
    {
      who: 'Colin Tooker, Riverhead: May 2026',
      what: 'Asked what the eminent domain process was going to cost. The Town Attorney answered that he did not know, because there was no appraisal yet. Claudette Bianco of Baiting Hollow followed by saying she heard little concern from the Board about the cost to taxpayers, while stating she was neither for the taking nor against it.',
    },
    {
      who: 'Desmond Wong, Baiting Hollow: May and June 2026',
      what: 'At the condemnation hearing: “The question in front of this board is not really should we seize this parcel. The question is why does every problem in this downtown have the same solution?” A month later, on the hotel’s parking arrangement, he objected that it depends on infrastructure that does not exist yet: the First Street garage, which on the Town’s own August 2026 schedule is not finished until 2030. “That is not a parking plan — that is a hope.”',
    },
    {
      who: 'Martin Sendlewski, Parking District Advisory Committee chair: June and August 2026',
      what: 'Questioned approving the site plan before the parking agreement existed, and set out the arithmetic of spaces being lost on Main Street.',
    },
  ],
  answers:
    'Dawn Thomas told the June 2026 hearing that the cost-benefit analysis Jens-Smith asked for was performed by Perkins Eastman as part of the State Downtown Revitalization Initiative strategic investment plan, that grant funding rather than Town taxpayers is paying to relocate and preserve the East End Arts buildings, and that the hotel itself is not being built with taxpayer money. Town Attorney Erik Howard said the Suffolk County Planning Commission’s environmental justice remarks were comments rather than binding conditions, and that the Board was free to vote.',
  tone:
    'The exchanges have not always been temperate. Supervisor Tim Hubbard, voting yes in August 2025, called requests to delay “disingenuous” and speculated about objectors’ party affiliation; Claudette Bianco of Baiting Hollow told him taxpayers “paid for the right to disagree with you,” and he replied “if the shoe fits, wear it.” In June 2026 Council Member Denise Merrifield pressed Jens-Smith to state whether she chairs the Riverhead Democratic Committee, which Jens-Smith declined to do, saying the same standard would then have to apply to board members and Town officials. Joann Waski pointed to the eleven members of the public in the room as evidence that opposition was not widespread.',
  balance:
    'Support was also on the record and is not incidental: roughly twenty speakers appeared at the 2025 hearing, the developer submitted nine letters from local businesses and nonprofits (including the Long Island Science Center, whose building the Town later moved to condemn) and business owners including Suffolk Theater’s Bob Castaldi and Riverhead Flower Shop’s Peggy Kneski spoke in favour. Fifteen letters of objection were filed before the August 2025 vote.',
}

// THE WHOLE SHAPE. Three separate pots pay for this, and the Town's own money is
// the smallest of them by a wide margin. Setting them side by side is the single
// most useful thing this page does, because every individual story about the
// project describes only one.
export const threeLedgers = {
  lede:
    'About $74.6 million is going into the Town Square between grants, private development and the Town’s own land assembly. Riverhead’s share, every parcel and interest it has bought or taken, is roughly 9% of that, and part of it was borrowed rather than paid from surplus.',
  note:
    'These are not a single budget and should not be read as one. Grants and the developer’s financing pay for different things, on different schedules, and the Town’s figure is land assembly rather than construction. What the comparison shows is scale: the Town’s own cash exposure is small relative to the money moving through the project.',
  incomplete:
    'Three ledgers are also not all of it, and the missing pieces run in both directions. The Town expects about $1.8 million net from selling the hotel strips back to the developer. Against that it has agreed to pay the developer $150,000 a year for ten years to run the square, plus 7% of the construction cost of the public works: a rate with no cap and no published base. A twenty-year tax abatement is pending that would forgo revenue nobody has sized. And parking, stormwater and access commitments carry no price at all. Each has its own section below. Nobody has published a single figure that nets these against one another, and this page does not invent one.',
}

// The building has been redescribed several times. Rather than pick, show the run.
export const scopeEvolution = {
  headline: 'The hotel has been four different buildings on paper',
  rows: [
    { when: 'April 2022', what: 'Four storeys, 84 rooms, with museum space and a rooftop pool', extra: 'RiverheadLOCAL reported the April 14, 2022 presentation as an 84-room, 21,800-square-foot boutique hotel with 6,500 square feet of ground-floor shops, 3,600 square feet of museum space, a restaurant, and a rooftop bar and pool. The Master Developer Agreement’s own account of the same presentation says a four-storey, 76-room hotel with shops, a restaurant and “museum space on the ground floor.” The plan also had a two-storey building west of the square with a small firehouse museum, a boat house on the river, and a four-storey riverfront condominium building. The museum space, the rooftop bar and pool and the other buildings have all since been dropped.', source: 'RiverheadLOCAL, April 14, 2022; Master Developer Agreement recitals' },
    { when: 'July 22, 2025', what: '76 hotel rooms and 12 condominium units', extra: '88 keys, which is what the developer’s cost-per-key of $371,283 is calculated on.', source: 'Town of Riverhead, Town Square QE Documents' },
    { when: 'August 4, 2026', what: 'Five storeys, 94 rooms: approved', extra: 'A 69,738 sq ft building on roughly 0.42 acres at 117–127 East Main Street, with retail, a restaurant, a café and nine staff parking spaces on the lower level. Branded as a Tapestry by Hilton. This is the version that holds site plan and special permit approval, granted unanimously by resolution 2026-746.', source: 'RiverheadLOCAL, August 5, 2026; Town Board resolution 2026-746' },
    { when: 'June 11, 2026', what: 'Five storeys, 94 rooms: condominiums gone', extra: '80 guest rooms and 14 suites, a Tapestry by Hilton, with a roughly 5,100 sq ft, 116-seat restaurant and bar with terrace seating, a coffee shop and retail, and nine staff parking spaces on the lower level. The fifth-floor condominiums of the earlier scheme are not in it.', source: 'RiverheadLOCAL and Newsday, June 11–12, 2026' },
    { when: 'June 12, 2026', what: 'About $35.1 million, per the amended IDA filing', extra: 'The developer’s amended application to the Industrial Development Agency puts total project cost near $35.1 million with about 8,800 sq ft of first-floor retail, restaurant and food-hall space: a later and larger figure than the $32.67 million filed with the Town in July 2025.', source: 'Riverhead IDA: J. Petrocelli Riverhead Town Square LLC application, June 9, 2026' },
    { when: 'September 2, 2026', what: 'Described as 92 rooms', extra: 'Later reporting gives a slightly different count than the approved plan. The approved figure is the one to rely on.', source: 'RiverheadLOCAL, September 2, 2026' },
  ],
}

export const acquisition = {
  parcel: '111 East Main Street',
  owner: 'The Place for Learning, which owns the real estate and operates the science center',
  mortgageHolders: 'Elifran LLC and Fralin LLC, whose attorneys filed notices of appearance after being served',
  offer: 1_950_000,
  basis:
    'State law requires the Town to make a formal written offer based on its own highest approved appraisal. $1.95 million is that appraisal.',
  // The single most important thing for a reader to understand about the number.
  notFinal:
    'The owner may take the $1.95 million as full payment, or take it as an advance payment and keep seeking more in court. Once title vests the remaining dispute is usually only about money: whether the appraisal reflects fair value. So $1.95 million is a floor on what this parcel costs the Town, not a ceiling.',
  whyItMatters:
    'The parcel borders the Town Square site on its west side and officials have called it integral to the plan. Board members have repeatedly cited the lack of progress on redeveloping the building as their reason for condemning it: the science center had not begun its first phase and held no building permits, and its representatives cancelled a scheduled Town Board update in March 2026 as a roughly $1 million grant tied to the project neared its deadline.',
  theHearing:
    'The EDPL hearing on May 20, 2026, ran nearly three hours and was contentious enough that reporting described the line between public testimony and board debate as blurred, with members rebutting critics from the dais. The Town’s case was put by Community Development Director Dawn Thomas: the building is “vacant, deteriorated, substandard and blighted,” the science center’s 2020 proposal for a roughly 24,000 square foot facility with a planetarium had repeatedly shrunk despite years of extensions, and at an April work session it emerged that the organization “was experiencing financial difficulties and could not promise that the funding was available.” Environmental consultant Jeff Seeman added the flood argument: the square, the hotel and the East End Arts campus are being designed as one integrated flood mitigation system, and “one parcel would cause the other parcels to continue to flood unless they’re all systemically raised.” Council Member Joann Waski put the Town’s position in a line: “This is not about the science center. This is about 111 East Main Street.”',
  costUnknownAtTheHearing:
    'Asked at that hearing what the eminent domain process would cost, Town Attorney Erik Howard answered: “I don’t know. We don’t have an appraisal on the property yet.” No estimate was given for acquisition, appraisal, outside counsel, court costs or anything else. Claudette Bianco of Baiting Hollow told the Board she heard little concern from it about the cost to taxpayers, saying she was neither for the taking nor against it. The $1.95 million figure arrived three months later, and covers the offer alone.',
  publicPurpose:
    'The Town’s published hearing notice stated the acquisition was “for general municipal purposes.” Several speakers, including Heart of Riverhead Civic Association president Cindy Clifford, questioned whether so general a statement identifies a specific enough public use to hold up in court. Former Supervisor Laura Jens-Smith argued the science center had bought the building with the Town’s encouragement, and said that if conversations had already taken place about alternative private development of the site, they were relevant and should be disclosed.',
  contested:
    'The $1.95 million offer passed unanimously, but the decision to take the property did not. It was carried 3-2 in April 2026 over the Supervisor’s objection, twice, and the findings that made it final passed 3-1 in June with two abstentions. The Board had backed off eminent domain a year earlier, in 2025, after the science center presented a two-phase plan and pledged to proceed.',
}

// The fiscal question a resident actually has: does this dent the reserves?
// Figures come from the site's existing pipeline rather than fresh constants —
// the audited 2025 Unassigned balance and the 2026 Adopted appropriations.
export const fundBalanceImpact = {
  lede:
    'Both draws come out of accumulated surplus rather than new borrowing, which puts them squarely inside what the Town’s reserve policy governs.',
  draws: [
    {
      label: 'Acquisition offer for 111 East Main Street',
      amount: 1_950_000,
      certainty: 'authorized' as const,
      note: 'Authorized September 1, 2026, explicitly from the General Fund balance. Could rise if the owner pursues more in court. Board members said at the May hearing that the money could later be restored to fund balance if the Town eventually sold the property on for redevelopment: the same structure used for the hotel parcels, but with no buyer, no price and no agreement behind it.',
    },
    {
      label: 'Town Square note paydown',
      amount: 1_874_218,
      certainty: 'documented' as const,
      note: 'Booked by resolution 2026-762 of August 4, 2026, against the General Fund’s Appropriated Fund Balance, beside $122,500 of rent. The July plan, resolution 2026-641, was rent and the net proceeds of the 127 East Main Street sale. The developer’s six-month extension delayed the sale, and the fund balance is to be reimbursed once it closes.',
    },
  ],
  offsets:
    'Both draws have money running the other way against them, though only one of them is contracted. The pre-possession lease has the developer paying the Town $17,500 a month to August 2026 and $19,000 a month through the six-month extension, set deliberately at the Town’s own debt service on the land. And if the sale has not closed by March 14, 2027, the developer must remit $2,493,750: an obligation the agreement makes “absolute and unconditional” — which the Town may apply straight to the debt. Resolution 2026-762 itself says the fund balance “will be reimbursed for the amount utilized” once the sale is complete. Retiring the note out of surplus was not surplus spent and gone; it was surplus advanced against a contracted receipt, and it saved the Town a fifteen-year bond carrying more than $500,000 of interest. The 111 East Main Street draw is different in kind: the Board has said that money could come back if the parcel is sold on for redevelopment, but unlike the hotel parcels there is no buyer, no price and no signed agreement, only an intention.',
  verdict:
    'Together the two draws leave the unassigned balance well above the 15% floor in the Town’s own fund balance policy. This is a real draw on surplus, it is comfortably affordable, and one of the two draws is due back: the resolution that made it says the fund balance will be reimbursed from the sale. All three things are true, and a page that reported only one of them would be misleading.',
  caveat:
    'These are the audited December 31, 2025 balances against the 2026 adopted appropriations. They do not reflect anything that happened to fund balance during 2026, because no report covering 2026 has been filed.',
}

// PROCESS QUESTIONS. This is the most sensitive material on the page and it is
// written to a deliberately narrow standard: state what the statute requires,
// quote what the document says, say what the public record shows, and name the
// one document that would settle it. Nothing here is a finding that anyone broke
// a rule. Several of these turn on records that exist but are not published, and
// the absence of a document from a filing is not evidence that the step was
// skipped. Where an earlier draft of this page overstated a concern, the
// correction is recorded rather than quietly removed.
export type LegalQuestion = {
  id: string
  question: string
  requirement: string
  document: string
  record: string
  resolves: string
  weight: 'sharper' | 'open' | 'lighter'
}

export const legalQuestions = {
  headline: 'Process questions a resident could put to the Board',
  disclaimer:
    'This page is not written by a lawyer and none of what follows is legal advice or an allegation that the Town broke any law. Each item sets a statutory requirement beside the text of the agreement and says what the public record does and does not show. Municipal records that are not published are not thereby missing: most of these would be answered by a document request, and several may already have been done correctly out of public view.',
  howToRead:
    'Every item names the one document that would settle it. That is the point of the section, not to reach a verdict, but to make the questions specific enough that they can actually be answered.',
  items: [
    {
      id: 'procurement',
      question: 'Were the two service contracts procured under the Town’s own procurement policy?',
      requirement:
        'General Municipal Law §103(1) requires competitive bidding for “contracts for public work involving an expenditure of more than thirty-five thousand dollars” and for “purchase contracts (including contracts for service work)… more than twenty thousand dollars.” Where bidding is not required, §104-b obliges every town to adopt a policy that prescribes a procedure for “documenting the basis for any determination that competitive bidding is not required by law,” and requires “justification and documentation of any contract awarded to other than the lowest responsible dollar offeror.” The Town’s own Purchasing page commits to both, and says the policy exists to guard “against favoritism.”',
      document:
        'The agreement has the Town buying two things from the company it is selling the land to: operation and maintenance of the Town Square at $150,000 a year for ten years, and construction management of the public works at 7% of total construction cost, uncapped, across three agreements styled “Consultant/Professional Services Agreement.” Running a public park is service work; whether it is a professional service is at least arguable.',
      record:
        'Urban Renewal Law §507 lets a municipality sell land to a qualified and eligible sponsor without bidding. It does not address buying services. The agreement’s recitals, read in full, recite the Article 15 hearing, resolutions 2022-235 and 2022-325 and the SEQR position. They recite nothing about competitive bidding, an exemption determination, or the procurement policy.',
      resolves:
        'The Town’s §104-b determination for these two procurements, if one was made. That is an ordinary public record.',
      weight: 'sharper' as const,
    },
    {
      id: 'credit',
      question: 'Does the fee credit put the same party on both sides of the number?',
      requirement:
        'A 2002 opinion of the State Comptroller holds that a firm may not be engaged both as construction manager acting on a town’s behalf and as a prime contractor on the same project. The facts here are not those facts, but the structure invites the same question.',
      document:
        'Section 3.04(a): “the Town reserves the right at its option to give Master Developer a credit against the balance of the Purchase Price due at Closing for amounts which may be then due or to become due to Master Developer under any of the three Construction Management Agreements.”',
      record:
        'The rate is fixed at 7%. The construction cost it is charged on has not been published, and there is no cap. A larger construction management fee therefore means less cash to the Town for the land, and the same company is on both sides of that trade.',
      resolves:
        'A published cost estimate for the public works, and a statement of whether the Town intends to exercise the credit.',
      weight: 'sharper' as const,
    },
    {
      id: 'commissioner',
      question: 'Did this disposition need state approval, and did it get it?',
      requirement:
        'General Municipal Law §507(2)(d)(3) provides that a sale to a qualified and eligible sponsor “shall, in the case of projects aided by a state loan, periodic subsidy or capital grant or in which application has been made for such loan, subsidy or grant, be approved by the commissioner.” §502(11) defines the commissioner as the Commissioner of Housing and Community Renewal.',
      document:
        'The recitals make no reference to approval by any state commissioner.',
      record:
        'The project holds $4,200,000 from the Downtown Revitalization Initiative, $3,200,000 from Empire State Development, $500,000 from State Parks and $400,000 in Brownfield Opportunity Area funds. On a plain reading those are state capital grants aiding the project. There is a real counter-reading: “state loan, periodic subsidy or capital grant” inside the Urban Renewal article may mean urban renewal aid administered by that same commissioner rather than any state grant at all. Both readings are live and this page cannot resolve which is right.',
      resolves:
        'Either an approval on file, or the Town Attorney’s position on why the clause does not apply.',
      weight: 'open' as const,
    },
    {
      id: 'exhibit-j',
      question: 'What is the Town buying for $1,500,000?',
      requirement:
        'Not a statute: a governance question. A board voting a ten-year obligation should be able to say what it is obliged to receive.',
      document:
        'The fee is fixed and explicitly carved out of what remains to be negotiated: all terms are to be settled at or before closing “with the exception of annual fee set at $150,000.00 per year for 10 year term.” The duties are “a list of responsibilities for operation/maintenance attached hereto as Exhibit ‘J’.”',
      record:
        'The copy the Town publishes runs to 124 pages and ends with the third construction management agreement. Exhibits A through I are all attached. Exhibit J is not.',
      resolves: 'Publication of Exhibit J.',
      weight: 'sharper' as const,
    },
    {
      id: 'parking-district',
      question: 'Did the parking district act on its own property?',
      requirement:
        'A special district holds its own property and its own funds. The Town Board sits as the district’s trustees, but it acts in a separate capacity when it does.',
      document:
        'The agreement recites that “the remainder of Lot 23 shall remain the property of the Riverhead Public Parking District No. 1,” grants a driveway access easement across part of Lot 23, and provides that the Town, “by and through Parking District No. 1,” will enter a parking lot lease with the hotel.',
      record:
        'The Town plainly knows this distinction: on the same evening as the qualified-and-eligible hearing it held a separate public hearing on transferring 2,784 square feet from the Parking District to the Town for the garage. Martin Sendlewski, who chairs the Town’s own Parking District Advisory Committee, asked in 2026 whether agreements allocating public spaces to the hotel should come before the district trustees.',
      resolves: 'District-level resolutions authorizing the Lot 23 easement and the parking lease.',
      weight: 'open' as const,
    },
    {
      id: 'fair-value',
      question: 'What established that $2,625,000 was the right price?',
      requirement:
        'The alternative route in §507(2)(c) requires a sponsor to pay “the minimum price or rental fixed by the agency” and to match any higher bid. The route the Town used, §507(2)(d), requires instead that the price and all other essential terms appear in the published notice.',
      document:
        'The price is $2,625,000, reduced by $660,000 of grant-match credits and a further $150,000 if the square is open by closing, with construction management fees creditable on top at the Town’s option.',
      record:
        'The price and the 7% fee were public nineteen days before the hearing, which is well beyond the ten days the statute requires: an earlier draft of this page suggested otherwise and was wrong. What is still not in the record reviewed here is any appraisal, or any agency determination fixing a minimum price, against which $2,625,000 could be tested.',
      resolves: 'The Community Development Agency’s determination of the minimum price, and any appraisal behind it.',
      weight: 'open' as const,
    },
    {
      id: 'parking-agreement',
      question: 'Can a site plan be approved on a condition that does not exist yet?',
      requirement:
        'A condition of approval is normally something the board can read.',
      document:
        'The agreement provides that the parking agreement terms “shall be negotiated and prepared by the Office of the Town Attorney with requisite approval by Resolution of the Town Board and incorporated into site plan approval.”',
      record:
        'Site plan and special permit approval passed 5-0 on August 4, 2026. The Town Attorney told the meeting the parking agreement “will be negotiated shortly” and would be incorporated once complete.',
      resolves: 'The executed parking agreement and the resolution approving it.',
      weight: 'open' as const,
    },
    {
      id: 'pilot',
      question: 'Should the Town have made a tax break a material requirement of its own contract?',
      requirement:
        'A judgment question rather than a legal one. The Industrial Development Agency is a separate public benefit corporation and is not bound by what the Town Board signs.',
      document:
        'The recitals state that obtaining a PILOT agreement “is a material requirement of this Agreement,” that its payment, escalation and term must be “acceptable to Master Developer in its sole, but reasonable, discretion,” and that failing to obtain one “shall have a material adverse impact on the economics of the transactions contemplated in this Agreement.”',
      record:
        'The Town signed that in August 2025. The agency accepted the application for review on August 3, 2026, and held hearings on September 28, October 5 and December 7. It canceled another, set for January 4, 2027. It has not voted on the tax breaks.',
      resolves:
        'Nothing documentary. It is a question about whether the commitment was appropriate to make, which is for residents and the Board.',
      weight: 'lighter' as const,
    },
  ] as LegalQuestion[],
  forTheTown:
    'Several things cut the Town’s way and belong in the same frame. The hearing was noticed three weeks ahead, not the statutory ten days, and the price and the 7% construction management fee were reported publicly nineteen days before it: this was disclosed, not buried. Selling urban renewal land to a designated sponsor without competitive bidding is an ordinary and lawful route, and the Town Attorney said so on the record in May 2025. The developer takes the property as is with no warranty including environmental condition, bears the whole cost of demolition, carries $5,000,000 of liability insurance, must post a performance bond, and owes the Town $300,000 if it defaults on the construction management agreements. And §104-b(5) says in terms that “the unintentional failure to fully comply with the provisions of this section shall not be grounds to void action taken or give rise to a cause of action” — so a documentation gap, if there is one, is a transparency problem rather than a legal vulnerability.',
  notAFinding:
    'None of this establishes that anything was done improperly. It establishes that a resident reading the Town’s own documents alongside the statutes they were written under is left with specific, answerable questions, and that the answers are not currently published.',
}

export const openQuestions = [
  'How much of the note was paid down, and when is the fund balance repaid? Resolution 2026-762 moved $1,996,718 to debt service for it, $1,874,218 of that from fund balance to be reimbursed from the sale, but no 2026 financial report exists yet to show either.',
  'Will The Place for Learning accept the $1.95 million as full payment, or take it as an advance and litigate for more? That answer sets the real acquisition cost.',
  'What is the 7% construction management fee worth in dollars? The agreement fixes the rate and caps nothing. It is charged on the total construction cost of the public plaza, playground, amphitheatre and East End Arts relocation, and that cost has not been published.',
  'What does the Town actually get for $150,000 a year? The duties are Exhibit J to the Master Developer Agreement, and Exhibit J is not attached to the copy the Town publishes. The fee is settled; the obligations bought with it are not public, and the agreement setting them out has still to be negotiated.',
  'What will the hotel pay for its roughly 100 interim parking spaces, and what will pay-to-park in the garage cost it? Both agreements were still unnegotiated when the site plan was approved.',
  'What will the Industrial Development Agency grant, and what is it worth? The posted application asks for a twenty-year PILOT and about $1.51 million of sales tax and mortgage recording tax relief. The PILOT schedule that would size the property tax break is still blank, the impact study is “in process,” and the school district, which stands to forgo the largest share, has no vote in it.',
  'What will the developer pay for the roughly 100 public parking spaces it is negotiating to use, and for how long? The agreement did not exist when the site plan was approved.',
  'What does the hotel building itself give the public in return for a twenty-year abatement? Nothing in the agreement or the approval requires a community room, public restrooms or space for the Chamber of Commerce and Business Improvement District, which lost their offices at 127 East Main Street, and the museum space and rooftop of the 2022 plan were dropped.',
  'How would the IDA treat the ground-floor restaurant, café and shops? RiverheadLOCAL reports that the agency’s policy excludes the retail portion of a tourist destination project from property tax exemption, and the application seeks sales tax exemption for the retail tenants too.',
  'What did dropping the twelve condominiums cost the tax base? Owner-occupied units would have been taxable residential property; the question was asked of the Board in June 2026 and has not been answered publicly.',
  'What has the Town itself spent in total (land, demolition, site work, flood mitigation, outside counsel for the condemnations) as opposed to what the developer is spending? The developer’s budget is published; no equivalent consolidated figure for the Town’s own outlay is. This is the cost-benefit statement residents asked for in June 2026 and did not receive.',
]


export const sources = [
  {
    title: 'RiverheadLOCAL: Riverhead moves ahead with eminent domain of science center property, approves $1.95M offer (September 2, 2026)',
    url: 'https://riverheadlocal.com/2026/09/02/riverhead-approves-1-95-million-offer-for-long-island-science-center-site/',
    covers: 'The offer, the vesting order, the unchallenged determination, the project scope, and that the money comes from fund balance.',
  },
  {
    title: 'Town of Riverhead 2025 Annual Financial Report: Statement of Indebtedness',
    url: 'https://www.townofriverheadny.gov/DocumentCenter/View/3513/2025-Annual-Financial-Report',
    covers: 'The bond anticipation note: $2,800,000 issued August 15, 2021, $2,725,000 outstanding at December 31, 2025, matured August 14, 2026.',
  },
  {
    title: 'Town of Riverhead: press release, groundbreaking ceremony (December 12, 2025)',
    url: 'https://www.townofriverheadny.gov/',
    covers: 'The complete itemisation of public funding (seven federal, state and county awards totalling $34,920,869) and the groundbreaking itself. The Town’s own accounting, and the source for every grant figure on this page.',
  },
  {
    title: 'Riverhead News-Review: Riverhead may seize L.I. Science Center property amid delays (March 27, 2026)',
    url: 'https://riverheadnewsreview.timesreview.com/2026/03/132743/riverhead-may-seize-l-i-science-center-amid-delays/',
    covers: 'Why the Town revived eminent domain: no building permits, no start on phase one, a cancelled Board update, and a $1 million grant nearing its deadline.',
  },
  {
    title: 'RiverheadLOCAL: Petrocelli hotel wins site plan and special permit approvals (August 5, 2026)',
    url: 'https://riverheadlocal.com/2026/08/05/https-riverheadlocal-com-2026-08-05-petrocelli-hotel-approvals-riverhead/',
    covers: 'The approved building: five storeys, 94 rooms, 69,738 sq ft at 117–127 East Main Street, branded Tapestry by Hilton.',
  },
  {
    title: 'RiverheadLOCAL: Town plans to apply for state grant to aid Petrocelli hotel project (April 17, 2024)',
    url: 'https://riverheadlocal.com/2024/04/17/town-plans-to-apply-for-state-grant-to-aid-petrocelli-hotel-project-on-town-square/',
    covers: 'The 2022 master developer designation, the original 84-room scheme and the elements since dropped, and the Restore NY application.',
  },
  {
    title: 'Newsday: Riverhead close to selecting town square developer, but some criticize hotel part of plan (July 23, 2025)',
    url: 'https://www.newsday.com/long-island/towns/riverhead-town-square-hotel-plan-wd7j9ckh',
    covers: 'The developer selection. Cited for its headline and opening only: the article is behind a paywall and was not read in full here.',
  },
  {
    title: 'Town of Riverhead: Town Square QE Documents (Qualified and Eligible filing)',
    url: 'https://www.townofriverheadny.gov/DocumentCenter/View/2344/Town-Square-QE-Documents',
    covers: 'The July 22, 2025 development budget in full, the CPA financial verification, and letters of support. The source for every developer figure on this page.',
  },
  {
    title: 'Town of Riverhead: Downtown Revitalization Projects',
    url: 'https://www.townofriverheadny.gov/213/Downtown-Revitalization-Projects',
    covers: 'Where the QE documents and presentation are published, alongside the East Main Street Urban Renewal Area Plan and the 2021 Pattern Book.',
  },
  {
    title: 'Town of Riverhead: Master Developer Agreement (executed August 19, 2025; 124pp)',
    url: 'https://www.townofriverheadny.gov/DocumentCenter/View/1197/Master-Developer-Agreement-PDF',
    covers: 'The primary document for the sale and for what the Town pays: Section 3.04 on the $2,625,000 price and every credit against it, Section 3.03 on why the Craft’d leasehold had to be cleared, the recital making a PILOT “a material requirement,” the parking lease and pay-to-park structure, the annexed easements and staging licenses, and Exhibits G–I fixing the construction management fee at 7% of construction cost. Read directly rather than through reporting. Exhibits A through I are attached; Exhibit J, the schedule of maintenance duties, is not.',
  },
  {
    title: 'Town of Riverhead: Pre-Possession and Lease Agreement with J. Petrocelli Riverhead Town Square LLC (2025)',
    url: 'https://www.townofriverheadny.gov/213/Downtown-Revitalization-Projects',
    covers: 'The primary document behind the lease section: the $17,500 and $19,000 monthly payments, the rule tying them to bond principal and interest, the $131,250 deposit, the $2,493,750 backstop due March 14, 2027, the fifteen-year bond it was written to avoid, and the demolition, insurance and claw-back terms.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead weighs whether Petrocelli is ‘qualified and eligible’ for town square development (July 24, 2025)',
    url: 'https://riverheadlocal.com/2025/07/24/riverhead-weighs-whether-petrocelli-is-qualified-and-eligible-for-town-square-development/',
    covers: 'The draft master developer agreement as released: the $2.625 million price, the $660,000 of grant-match credits, the further credits available for construction management and maintenance, the 5% deposit, the 7% fee, and the objections raised at the hearing.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead approves town square developer agreement (August 6, 2025)',
    url: 'https://riverheadlocal.com/2025/08/06/town-square-moves-forward-as-riverhead-designates-petrocelli-qualified-and-eligible/',
    covers: 'The unanimous qualified-and-eligible vote, the sale without competitive bidding, the fifteen letters of objection, and the exchange between Supervisor Hubbard and residents over the decision to proceed.',
  },
  {
    title: 'RiverheadLOCAL: Craft’d sets closing date after Riverhead acquires lease through eminent domain (August 29, 2025)',
    url: 'https://riverheadlocal.com/2025/08/29/craftd-sets-closing-date-after-riverhead-acquires-lease-through-eminent-domain/',
    covers: 'The August 27 court order, the lease that ran to November 2033, the $120,000 offer funded on August 5, and the bar’s September 20 closing.',
  },
  {
    title: 'Riverhead News-Review: Craft’d, Riverhead officials at odds over eminent domain (May 2025)',
    url: 'https://riverheadnewsreview.timesreview.com/2025/05/126450/craftd-riverhead-officials-at-odds-over-eminent-domain/',
    covers: 'The May 21 hearing, the Town’s HUD enquiry about block grant funds to help relocate the bar, the 2021 StreetSense study recommending a hotel as highest and best use, and the Town Attorney’s statement that urban renewal properties need no request for proposals.',
  },
  {
    title: 'RiverheadLOCAL: Peconic River Hotel plan draws support, questions and opposition at hearing (June 11, 2026)',
    url: 'https://riverheadlocal.com/2026/06/11/peconic-river-hotel-plan-hearing/',
    covers: 'The 94-room hotel-only plan, the valet and public-lot parking arrangement, the stormwater and access agreements over Town land, and the call for a full public cost-benefit accounting.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead’s downtown transformation enters construction phase (August 7, 2026)',
    url: 'https://riverheadlocal.com/2026/08/07/riverheads-downtown-transformation-enters-construction-phase/',
    covers: 'The six-project construction schedule through 2030, the $17 million available for the parking garage, the 504-space sizing, the slippage against the 2024 timetable, and the undecided amphitheatre.',
  },
  {
    title: 'Town of Riverhead: Industrial Development Agency',
    url: 'https://www.townofriverheadny.gov/256/Industrial-Development-Agency-IDA',
    covers: 'The agency’s composition, powers and meeting schedule: 5pm on the first Monday of each month at Town Hall.',
  },
  {
    title: 'Town of Riverhead: Agendas and Minutes',
    url: 'https://www.townofriverheadny.gov/129/Agendas-Minutes',
    covers: 'The Town’s own agendas and minutes, where the resolutions cited throughout this page originate.',
  },
  {
    title: 'Newsday: Riverhead hearing on downtown hotel raises questions about parking plan, by Tara Smith (June 12, 2026)',
    url: 'https://www.newsday.com/long-island/towns/riverhead-hotel-parking-downtown-revitalization-slsr2lnl',
    covers: 'The twenty-year PILOT term stated by the developer’s attorney, the jobs estimates, the negotiation to pay for roughly 100 public parking spaces, and that the IDA application was not public at the time: Newsday filed a records request for it. The agency has since posted it.',
  },
  {
    title: 'RiverheadLOCAL: Eminent domain hearing on science center property turns contentious (May 21, 2026)',
    url: 'https://riverheadlocal.com/2026/05/21/eminent-domain-hearing-on-science-center-property-turns-contentious/',
    covers: 'The three-hour condemnation hearing: the Town’s blight and flood-mitigation case, the “general municipal purposes” notice, the Town Attorney’s answer that the cost was unknown for want of an appraisal, and the Board’s statement that the money could be restored to fund balance if the parcel were later sold.',
  },
  {
    title: 'change.org: No Hotel/Condo in Riverhead Town Square (opened July 2, 2025)',
    url: 'https://www.change.org/p/no-hotel-condo-in-riverhead-town-square',
    covers: 'The earlier petition to the Town Board, and its signature count. Cited for what it asks and how large it is, not as evidence for any figure.',
  },
  {
    title: 'change.org: No IDA Subsidy for Town Square Hotel (opened August 8, 2026)',
    url: 'https://www.change.org/p/no-ida-subsidy-for-town-square-hotel',
    covers: 'The petition asking the agency to refuse the abatement, its stated reasoning, and its signature count. Same basis: what it says and how large it is.',
  },
  {
    title: 'Riverhead Watch: More on Saving Town Square (July 13, 2025)',
    url: 'https://saveepcal.blogspot.com/2025/07/more-on-saving-town-square.html',
    covers: 'The fullest statement of the opposition case, published as a letter in the Riverhead News-Review on July 10, 2025. The blog is written by John McAuliff, who also created both petitions: confirmed from the Blogger profile it links to.',
  },
  {
    title: 'Riverhead Industrial Development Agency: Projects',
    url: 'https://www.riverheadida.org/ida-projects',
    covers: 'The agency’s own list of active and past agreements, with the term of each. The source for the comparison table. The Town Square hotel is listed with its application and resolution #18-26 only; its economic impact analysis is marked “in process.”',
  },
  {
    title: 'Riverhead IDA: J. Petrocelli Riverhead Town Square LLC application for financial assistance (June 2026)',
    url: 'https://www.riverheadida.org/sitehold/PDFs/IDA/Projects/Riverhead%20Town%20Square%20LLC%20-%20Application%202.pdf',
    covers: 'The amended application as the agency posted it, a scanned 81 pages: the twenty-year PILOT request, the sales and mortgage recording tax exemption figures, jobs and payroll, the cost workbook, and the blank Exhibit A where the PILOT schedule will go.',
  },
  {
    title: 'Riverhead IDA resolution #18-26, accepting the amended application (August 3, 2026)',
    url: 'https://www.riverheadida.org/sitehold/images/fileman/Documents/IDA/Resolutions/resolution_18_26_IDA.pdf',
    covers: 'Acceptance for review, the Camoin Associates study at the applicant’s expense, and the Section 3 conditions before a hearing. The scanned copy’s roll-call lines are blank, its certification is dated December 16, 2025, and hand-signed 8/7/26, and it calls the building “four-story” where the application says five.',
  },
  {
    title: 'New York State: Riverhead Downtown Revitalization Initiative Strategic Investment Plan (2022)',
    url: 'https://www.ny.gov/sites/default/files/2022-12/Riverhead_DRI_5_Strategic_Investment_Plan.pdf',
    covers: 'Project 1, Create a New Town Square: a 30,000 square foot public plaza “surrounded by buildings planned to accommodate residential, hospitality, retail, and museum functions,” and a public restroom funded as a separate Town “Bathroom and Service Building” at $962,000.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead poised to name Petrocelli its master developer for town square project (April 14, 2022)',
    url: 'https://riverheadlocal.com/2022/04/14/riverhead-poised-to-name-petrocelli-its-master-developer-for-town-square-project/',
    covers: 'The original hotel plan: 84 rooms, 3,600 square feet of museum space and a rooftop bar and pool, with public restrooms in the square.',
  },
  {
    title: 'RiverheadLOCAL: Demolition begins at 127 East Main Street as town square project moves forward (December 12, 2025)',
    url: 'https://riverheadlocal.com/2025/12/12/demolition-begins-at-127-east-main-street-as-town-square-project-moves-forward/',
    covers: 'Demolition of the building that housed the Chamber of Commerce, the Business Improvement District and Craft’d began on December 11, 2025.',
  },
  {
    title: 'Village of Port Jefferson: Village Center',
    url: 'https://www.portjeffny.gov/227/Village-Center',
    covers: 'The comparison: a village-owned community building with a free gallery and lounge and rentable rooms. See also the village’s brochure and gallery pages.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead IDA schedules Friday meeting on Town Square hotel tax breaks (December 8, 2026)',
    url: 'https://riverheadlocal.com/2026/12/08/riverhead-ida-schedules-friday-meeting-on-town-square-hotel-tax-breaks/',
    covers: 'The December 7 hearing: the 3-0 vote to close it with no decision, Chairman Farley on the unfinished payment schedule, the shorter term discussed but not announced, and the speakers.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead IDA schedules, then cancels hearing on Town Square hotel tax breaks (December 30, 2026)',
    url: 'https://riverheadlocal.com/2026/12/30/riverhead-ida-schedules-then-cancels-hearing-on-town-square-hotel-tax-breaks/',
    covers: 'The hearing noticed for January 4, 2027, and canceled, the chairman’s explanation, and the next regular meeting, February 1.',
  },
  {
    title: 'Riverhead Industrial Development Agency: Meeting Schedule',
    url: 'https://www.riverheadida.org/ida-meeting-schedule',
    covers: 'The agency’s 2027 meeting dates, with January 4 marked canceled, and its posted agendas.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead IDA backs off plan to hold meeting Friday on Town Square hotel (December 10, 2026)',
    url: 'https://riverheadlocal.com/2026/12/10/riverhead-ida-backs-off-plan-to-hold-meeting-friday-on-town-square-hotel/',
    covers: 'The agency’s December 9 statement that it awaits more information to finalize the PILOT agreement and analyses, and that no meeting has been formally scheduled.',
  },
  {
    title: 'RiverheadLOCAL: Riverhead IDA to hold hearing Monday on Town Square hotel tax breaks (December 7, 2026)',
    url: 'https://riverheadlocal.com/2026/12/07/riverhead-ida-to-hold-hearing-monday-on-town-square-hotel-tax-breaks/',
    covers: 'The December 7 hearing, Chairman Farley’s October 5 promise of a hearing once the PILOT was drafted, and that no PILOT schedule or draft resolution had been posted that morning.',
  },
  {
    title: 'New York General Municipal Law §507: Disposition of property (Urban Renewal)',
    url: 'https://newyork.public.law/laws/n.y._general_municipal_law_section_507',
    covers: 'The route the Town used: §507(2)(d) permits sale to a qualified and eligible sponsor without auction or sealed bids, provided the price and all essential terms are in the published notice and the governing body approves after a hearing held not less than ten days later. §507(2)(d)(3) adds approval by the commissioner where a project is aided by a state grant.',
  },
  {
    title: 'New York General Municipal Law §104-b: Procurement policies and procedures',
    url: 'https://newyork.public.law/laws/n.y._general_municipal_law_section_104-b',
    covers: 'What a town must adopt for procurements not subject to competitive bidding: a documented basis for any determination that bidding is not required, documentation of the method used, and justification for any award to other than the lowest responsible offeror. Subdivision 5 provides that unintentional non-compliance does not void the action.',
  },
  {
    title: 'New York General Municipal Law §103: Advertising for bids',
    url: 'https://newyork.public.law/laws/n.y._general_municipal_law_section_103',
    covers: 'The thresholds: competitive bidding for public work over $35,000 and for purchase contracts, “including contracts for service work,” over $20,000.',
  },
  {
    title: 'Town of Riverhead: Purchasing',
    url: 'https://www.townofriverheadny.gov/190/Purchasing',
    covers: 'The Town’s own statement of its procurement standards: bidding under §103, non-bid procurement under §104-b, and a policy meant to guard “against favoritism” and ensure “objective and unbiased competition.”',
  },
  {
    title: 'RiverheadLOCAL: Town Board sets key hearing for advancement of town square project (July 3, 2025)',
    url: 'https://riverheadlocal.com/2025/07/03/riverhead-town-board-sets-key-hearing-for-advancement-of-town-square-project-july-1-meeting-wrap-up/',
    covers: 'The hearing was set on July 1 for July 22, and the $2.625 million price and the 7% construction management fee were reported publicly on July 3: nineteen days ahead. Also records the separate hearing that evening on transferring land from the Parking District to the Town.',
  },
  {
    title: 'Riverhead Industrial Development Agency: Public Hearing Notices',
    url: 'https://www.riverheadida.org/ida-public-hearing-notices',
    covers: 'Where the agency notices its hearings, including the September 28 and December 7, 2026 hearings on the hotel application.',
  },
  {
    title: 'Riverhead Budget Live: Town Board Votes',
    url: 'https://rike4545.github.io/Riverhead-NY-Budget-Web-App/meetings/',
    covers: 'Resolution 2026-641 of July 7, 2026, the vote to pay the note down from the sale, and 2026-762 of August 4, 2026, which paid it from fund balance until the sale closes.',
  },
]
