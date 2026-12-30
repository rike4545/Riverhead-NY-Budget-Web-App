// The WoodSpring Suites rezoning at 2009 Old Country Road, for /woodspring-hotel/.
//
// A developer showed the Town Board a plan for a 122-room extended-stay hotel on
// December 17, 2026. This file holds what was proposed, what each member was
// reported to have said, and the evidence for and against each explanation for
// the resistance. Nobody can read a member's mind: the page reports stated
// reasons and records, and says where nothing on record supports an idea.
//
// The passages relied on are kept in etl/data/woodspring-hotel/records.txt, and
// scripts/verify-woodspring-hotel.mjs checks this file against them, against the
// Board's own votes and against the 2027 budget.
//
// No imports, so the verify script can load this file directly.

/** The day the sources were read. */
export const CHECKED = '2026-12-23'

const packet = (fileId: number) => `https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=${fileId},plainText=false)`

export type SourceKey = keyof typeof SOURCES
export const SOURCES = {
  local: { short: 'RiverheadLOCAL, Dec. 18', url: 'https://riverheadlocal.com/2026/12/18/woodspring-suites-developer-seeks-riverhead-rezoning-for-hotel-on-old-country-road/' },
  review: { short: 'Riverhead News-Review, Dec. 23', url: 'https://riverheadnewsreview.timesreview.com/2026/12/142111/extended-stay-hotel-plan-at-tanger-draws-riverhead-board-pushback/' },
  plan: { short: '2024 Comprehensive Plan', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/1327/Comprehensive-Plan-Update-Draft-9-4-2024-PDF' },
  dans: { short: 'Dan’s Papers, Sept. 2025', url: 'https://www.danspapers.com/2025/09/east-end-tourism-industry-escapes-flu' },
  year: { short: 'LongIsland.com, Sept. 2024', url: 'https://longisland.com/news/09-03-24/long-islands-tourism-hits-new-highs-as-nassau-county-hotel-occupancy-leads-nation.html' },
  rooms: { short: 'REBusinessOnline', url: 'https://rebusinessonline.com/bradford-allen-acquires-two-long-island-hotels-totaling-245-rooms/' },
  boulevard: { short: 'Bohler Engineering', url: 'https://bohlerengineering.com/blog/news/the-boulevard-adds-new-commercial-tenants/' },
  landfill: { short: 'Long Island Advance', url: 'https://longislandadvance.net/stories/landfill-still-accepting-waste-until-full,92921' },
  court: { short: 'Court of Appeals, 1987', url: 'https://www.courtlistener.com/opinion/5688650/sun-brite-car-wash-inc-v-board-of-zoning-appeals/' },
  downtown: { short: 'August 4, 2026 minutes', url: packet(12330) },
} satisfies Record<string, { short: string; url: string }>

export const PLAN = {
  shown: 'December 17, 2026',
  rooms: 122, stories: 4, squareFeet: 48_100, acres: 4.15,
  water: 13_420,
  /** The largest store building today's zoning would allow, and what it would use. */
  retail: { squareFeet: 54_000, water: 1_600 },
  /** The outlet stores the Planning Board already approved for the lot. */
  approved: { squareFeet: 31_000, when: 'May 2025', until: 'May 2029' },
  credits: 3.98,
} as const

/** Rooms in the two hotels beside the lot, and in the one approved downtown. */
export const ROOMS = { residenceInn: 131, hiltonGarden: 114, downtown: 94 } as const
export const DOWNTOWN = { resolution: '2026-746', vote: '5–0', when: 'August 4, 2026', price: 2_625_000, deadline: 'March 14, 2027' } as const
export const OCCUPANCY = { july2025: 80.5, year2024: 68.0, developer: 95 } as const

export type Answer = { id: string; q: string; verdict: string; tone: 'yes' | 'part' | 'none'; text: string[]; from: SourceKey[] }
export const ANSWERS: Answer[] = [
  {
    id: 'zoning', q: 'Is it a zoning issue?', verdict: 'Yes, first of all', tone: 'yes',
    text: [
      'The lot is zoned Business F, a district made for outlet stores. It allows shops, restaurants, banks and movie theaters, but not hotels. The developer wants it changed to Destination Retail Center, the zoning of the Residence Inn, the Hilton Garden Inn and Hotel Indigo nearby.',
      'A plan that follows the rules is normally owed a permit. This request is to change the rules, and that choice belongs to the Town Board. It can say no.',
      'The Town’s own plan leaves the door open. It says the Town “may also consider rezoning the non Tanger-owned parcel as BC or DRC.” DRC is what the developer asked for. Both districts have the same size limits, so what would change is the use.',
    ],
    from: ['local', 'review', 'plan'],
  },
  {
    id: 'demand', q: 'Is there too little demand?', verdict: 'The figures don’t show it', tone: 'none',
    text: [
      'Hotels in Suffolk County were 80.5% full in July 2025 and averaged 68% over the year before September 2024. The Town’s plan cites a 2021 study that found “strong demand for hotels.” The developer told the Board that local hotels reach 95% in summer.',
      'Winter is the open question. Council Member Joann Waski said the new hotel would compete for the longer-stay guests other hotels rely on in winter. No one has published month-by-month figures for Riverhead, so nobody outside the industry can check either side.',
    ],
    from: ['dans', 'year', 'plan', 'local'],
  },
  {
    id: 'downtown', q: 'Is it bad feeling left by the downtown hotel?', verdict: 'Nothing on record says so', tone: 'none',
    text: [
      'The same five members voted 5–0 for the 94-room Peconic River Hotel on August 4, 2026. Merrifield moved it and Waski seconded it. So the whole Board backed a new hotel this year.',
      'What is on record is timing. Waski said the Town should hold off on more hotels while other applications are pending.',
      'The Town does have a stake downtown. It is selling that site for $2,625,000, the sale had not closed when this page was written, and the developer has until March 14, 2027. The Town used savings to pay off a loan, and the sale is meant to pay those savings back. If protecting that deal is part of the thinking, the Board should say so.',
    ],
    from: ['downtown', 'review'],
  },
  {
    id: 'boulevard', q: 'Is it to avoid another Boulevard?', verdict: 'No one has said so', tone: 'none',
    text: [
      'Neither report has a member mentioning The Boulevard, the mixed-use development off the expressway in Yaphank. It is hard to compare the two. The Boulevard covers 322 acres with hundreds of homes and about 300,000 square feet of stores. This is one hotel on 4.15 acres.',
      'The Brookhaven landfill on Horseblock Road is about 4 miles from The Boulevard and about 14 miles from this lot, in a straight line. It has no bearing on the Riverhead site.',
      'There is one likeness. The Boulevard has a 146-room hotel from another extended-stay brand, Home2 Suites. And the Town’s plan does suggest a mix of uses at Tanger. A hotel by itself would bring one new use.',
    ],
    from: ['local', 'review', 'boulevard', 'landfill', 'plan'],
  },
  {
    id: 'speculation', q: 'Is it partly guesswork about hotel rooms?', verdict: 'Yes, on both sides', tone: 'part',
    text: [
      'Waski wants a cap on hotels for now, and Supervisor Jerry Halpin asked whether the Town needs another. The developer says the market is tight. Neither side pointed to a published study.',
      'The two hotels beside the lot have 245 rooms between them. This one would add 122, half as many again. Downtown’s 94 would come on top. No full count of the Town’s rooms is published.',
      'New York’s top court has called the threat of more business competition “an interest not within the ‘zone of interest’ protected by the zoning laws.” That 1987 case was about who may sue, so it doesn’t tell a board what to weigh. It is still a good reason for the Town to base any “no” on water, sewer, traffic and emergency services.',
    ],
    from: ['review', 'local', 'rooms', 'court'],
  },
]

export const MEMBERS: { who: string; stand: string; tone: 'against' | 'unsure' | 'for'; why: string; from: SourceKey }[] = [
  { who: 'Supervisor Jerry Halpin', stand: 'Against', tone: 'against', why: 'Traffic on Tanger Mall Drive, and more demand on water, sewer, police, fire and ambulance. Wants the Planning Board’s comments first.', from: 'local' },
  { who: 'Joann Waski', stand: 'Against', tone: 'against', why: '“I do not support another hotel in the Town of Riverhead.” Prefers a cap on hotels for now.', from: 'local' },
  { who: 'Denise Merrifield', stand: 'Has concerns', tone: 'unsure', why: 'Asked whether enough water and sewer capacity would be left for new businesses at Tanger. Wants more detail.', from: 'local' },
  { who: 'Ken Rothwell', stand: 'Open to it', tone: 'for', why: 'Said a hotel fits there. Wants a deed restriction that bars its use for county emergency housing, even after a sale.', from: 'local' },
  { who: 'Bob Kern', stand: 'For', tone: 'for', why: '“I think there’s a need for all levels, right?” Also wants limits on emergency housing.', from: 'local' },
]

/** This site's suggestions. The page labels them as its own view. */
export const SETTLE: { title: string; text: string }[] = [
  { title: 'A market study the public can read', text: 'Month-by-month occupancy for Riverhead’s hotels, paid for by the developer and checked by the Town’s own consultant.' },
  { title: 'Written answers from the water and sewer districts', text: 'Planning staff said the sewer serving western Route 58 is at or near capacity. The districts should say what an upgrade would cost and who would pay.' },
  { title: 'A traffic count on Tanger Mall Drive', text: 'Taken in summer and in the holiday season, with the approved outlet stores as the comparison.' },
  { title: 'The words of any deed restriction', text: 'The developer says it won’t seek housing vouchers. Waski noted that a State emergency order could override local rules, so the Town Attorney should say what a restriction could and couldn’t do.' },
  { title: 'The tax comparison', text: 'What the hotel would pay the Town and the schools, beside the outlet stores already approved. The Town’s 2027 budget has no hotel tax of its own.' },
  { title: 'A plain statement about downtown', text: 'Whether the downtown hotel sale is a reason to wait, and until when.' },
]

export const NEXT: { title: string; text: string }[] = [
  { title: 'Planning Board', text: 'Its chair, Ed Densieski, supports the change. Staff are drafting a favorable recommendation for the next meeting.' },
  { title: 'Environmental review', text: 'The Town Board would lead it. The State, the county and the sewer and water districts would all have a say.' },
  { title: 'Public hearing and vote', text: 'A zoning change needs both. As of December 23, 2026, the Board had not set a hearing or taken a vote.' },
]
