// Paid parking downtown, for /downtown-parking/.
//
// The Town's consultant showed the Town Board a draft parking plan on December
// 17, 2026. This file holds what the draft says, the records behind its figures
// and this site's suggestions, which the page labels as its own view. The
// plan's text and the excerpts from other records are kept in
// etl/data/downtown-parking/, and scripts/verify-downtown-parking.mjs checks
// this file against them. News reports are linked and named as such.
//
// No imports, so the verify script can load this file directly.

/** The day the sources were read. */
export const CHECKED = '2026-12-23'
/** The work session that saw the draft. The Board took no vote and set no hearing. */
export const PRESENTED = '2026-12-17'

const packet = (fileId: number) => `https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=${fileId},plainText=false)`

export type SourceKey = keyof typeof SOURCES
export const SOURCES = {
  plan: { title: 'The draft plan, in the Town’s December 17, 2026 packet (pages 2 to 55)', short: 'Draft plan', url: packet(12704) },
  december: { title: 'RiverheadLOCAL, December 22, 2026: the Board’s discussion', short: 'RiverheadLOCAL, Dec. 22', url: 'https://riverheadlocal.com/2026/12/22/consultant-lays-our-plan-for-paid-parking-in-three-downtown-riverhead-lots/' },
  projections: { title: 'The consultant’s draft projections, September 10, 2026 packet (pages 25 to 28)', short: 'September 10 packet', url: packet(12358) },
  study: { title: 'Strategic Parking Plan, January 2020', short: '2020 parking study', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/496/2020-Strategic-Parking-Plan-PDF' },
  memo: { title: 'Parking demand memo to the Town, October 13, 2022', short: '2022 memo', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/1337/Final-Parking-Plan-Update-PDF' },
  agreement: { title: 'The consultant’s agreement, Resolution 2024-353 (April 16, 2024 packet, page 85)', short: '2024 agreement', url: packet(3972) },
  extension: { title: 'The extension, Resolution 2026-525 (May 20, 2026 packet, pages 339 to 345)', short: '2026 extension', url: packet(11919) },
  trial: { title: 'The HonkMobile trial agreement, Resolution 2025-202 (February 13, 2025 packet, pages 160 to 175)', short: '2025 trial agreement', url: packet(8600) },
  limits: { title: 'Two-hour limits by the river, Resolution 2026-708 (July 21, 2026 packet)', short: 'July 21 packet', url: packet(12150) },
  garage: { title: 'The Town’s answer on paying for the garage, July 21, 2026 meeting video at 1:35:15', short: 'July 21 meeting video', url: 'https://cpmedia.azureedge.net/riverheadny/7a4df4ff47.mp4#t=5715' },
  letter: { title: 'Letter from the business district and the Chamber of Commerce, September 4, 2026 (September 15 packet, pages 273 and 274)', short: 'September 4 letter', url: packet(12366) },
  hotel: { title: 'Staff report on the Peconic River Hotel (June 10, 2026 packet)', short: 'Hotel staff report', url: packet(11996) },
  september: { title: 'RiverheadLOCAL, September 8, 2026', short: 'RiverheadLOCAL, Sept. 8', url: 'https://riverheadlocal.com/2026/09/08/riverhead-eyes-townwide-parking-overhaul-as-downtown-construction-tightens-spaces/' },
  july: { title: 'RiverheadLOCAL, July 7, 2026: handheld ticket devices', short: 'RiverheadLOCAL, July 7', url: 'https://riverheadlocal.com/2026/07/07/riverhead-to-step-up-parking-enforcement-with-handheld-ticketing-devices/' },
  trialPlan: { title: 'RiverheadLOCAL, October 8, 2024: the trial’s prices', short: 'RiverheadLOCAL, Oct. 8, 2024', url: 'https://riverheadlocal.com/2024/10/08/paid-parking-is-coming-soon-to-downtown-riverhead-with-trial-run-to-begin-later-this-month/' },
  trialDelay: { title: 'RiverheadLOCAL, October 22, 2024: the trial postponed', short: 'RiverheadLOCAL, Oct. 22, 2024', url: 'https://riverheadlocal.com/2024/10/22/paid-parking-pilot-program-postponed-town-board-meeting-wrap-up-oct-16/' },
  townLaw: { title: 'New York Town Law, section 198(5): public parking districts', short: 'Town Law 198(5)', url: 'https://newyork.public.law/laws/n.y._town_law_section_198' },
  laborLaw: { title: 'New York Labor Law, section 651(5): who the State minimum wage covers', short: 'Labor Law 651(5)', url: 'https://newyork.public.law/laws/n.y._labor_law_section_651' },
  wage: { title: 'New York State minimum wage for 2027', short: 'State minimum wage', url: 'https://www.governor.ny.gov/new-york-state-minimum-wage-2027' },
  greenport: { title: 'Greenport’s paid parking questions and answers', short: 'Village of Greenport', url: 'https://villageofgreenport.gov/paid-parking-faq/' },
  greenportJune: { title: 'The Suffolk Times, June 3, 2026: Greenport’s first full year', short: 'Suffolk Times, June 3', url: 'https://suffolktimes.timesreview.com/2026/06/greenport-paid-parking-sparks-resident-pushback-over-permit-relief/' },
  greenportJuly: { title: 'The Suffolk Times, July 9, 2026: Greenport delays resident passes', short: 'Suffolk Times, July 9', url: 'https://suffolktimes.timesreview.com/2026/07/greenport-delays-resident-parking-passes-as-paid-parking-enforcement-moves-ahead/' },
  portJefferson: { title: 'Port Jefferson’s parking page', short: 'Village of Port Jefferson', url: 'https://portjeff.com/parking' },
  news12: { title: 'News 12, July 1, 2026: Port Jefferson’s parking prices', short: 'News 12, July 1', url: 'https://longisland.news12.com/2026/07/01/cost-of-port-jefferson-parking-hurting-business-shop-restaurant-owners/1kYto9dSHg5RjclqND7KLl' },
} satisfies Record<string, { title: string; short: string; url: string }>

// ── The lots, as slide 13 of the draft lists them ─────────────────────────────
export type LotKind = 'paid' | 'free' | 'shared'
export type Lot = {
  n: number
  name: string
  where: string
  spaces: number
  kind: LotKind
  /** Spaces kept for $25-a-year permits, in the paid lots. */
  permits?: number
  /** Hours a car may stay, in a free lot that has a limit. */
  limit?: number
  /** Where its number sits on the sketch, and its outline (the plan's own map, traced). */
  at: [number, number]
  shape: string
}
export const LOTS: Lot[] = [
  { n: 1, name: '2nd Street lot', where: 'north of East Main Street, behind the Suffolk Theater', spaces: 331, kind: 'paid', permits: 48, at: [748, 408], shape: '612,343 832,343 858,398 858,466 670,466 670,500 566,500 566,436 516,436 516,410 612,410' },
  { n: 2, name: 'Roanoke lot', where: 'north of West Main Street, between Griffing and Roanoke avenues', spaces: 128, kind: 'paid', permits: 36, at: [406, 437], shape: '302,408 424,384 426,412 495,430 495,482 440,488 330,470 312,442' },
  { n: 3, name: 'Griffing lot', where: 'west of Griffing Avenue', spaces: 78, kind: 'free', at: [240, 345], shape: '190,300 262,292 298,482 208,444 186,380' },
  { n: 4, name: 'River lot', where: 'south of East Main Street, by the river', spaces: 170, kind: 'paid', permits: 43, at: [545, 690], shape: '502,648 605,648 607,680 668,682 655,745 560,752 455,728 462,706 502,692' },
  { n: 5, name: 'two-hour lot', where: 'by the river, near McDermott Avenue', spaces: 35, kind: 'free', limit: 2, at: [927, 765], shape: '868,742 988,742 988,768 925,790 868,772' },
  { n: 6, name: 'two-hour lot', where: 'south of East Main Street, toward the aquarium', spaces: 46, kind: 'free', limit: 2, at: [1128, 690], shape: '1118,568 1140,568 1168,732 1156,748 1028,748 1028,728 1090,724 1090,652 1124,648' },
  { n: 7, name: 'Main and Union lot', where: 'north of East Main Street, by Union Avenue', spaces: 32, kind: 'free', at: [1190, 440], shape: '1134,404 1205,398 1226,510 1186,516 1166,446 1140,446' },
  { n: 8, name: '3rd Street lot', where: 'between Third and Second streets', spaces: 60, kind: 'free', at: [622, 200], shape: '577,158 663,158 663,198 605,198 605,261 577,261' },
  { n: 9, name: '3rd and Railroad lot', where: 'at Roanoke Avenue and Third Street', spaces: 39, kind: 'free', at: [530, 100], shape: '490,61 576,75 566,100 560,139 505,141' },
  { n: 10, name: 'Town Hall lot', where: 'behind Town Hall on West Second Street', spaces: 164, kind: 'shared', at: [395, 130], shape: '318,74 476,86 476,180 318,176' },
  { n: 11, name: 'Court lot', where: 'at Griffing and Railroad avenues', spaces: 116, kind: 'shared', at: [262, 105], shape: '208,40 290,47 316,156 245,175' },
  { n: 12, name: 'back of court lot', where: 'behind the County courts', spaces: 155, kind: 'shared', at: [112, 335], shape: '64,288 164,291 186,380 184,440 120,402 60,384' },
  { n: 13, name: 'Railroad lot', where: 'by the train station', spaces: 226, kind: 'shared', at: [110, 50], shape: '58,28 182,24 182,78 60,96' },
]
/** Main Street's curb spaces: free for an hour, or 15 minutes. */
export const CURB = { spaces: 112, limit: 1, at: [905, 572] as [number, number] }
/** Every downtown space the draft counts, on its map and beyond it. */
export const DOWNTOWN_SPACES = 2153

export const spacesOf = (kind: LotKind) => LOTS.filter((l) => l.kind === kind).reduce((n, l) => n + l.spaces, 0)
export const permitSpaces = LOTS.reduce((n, l) => n + (l.permits ?? 0), 0)
export const paidSpaces = spacesOf('paid') - permitSpaces
/** Spaces in the free lots with no time limit in the draft. */
export const allDaySpaces = LOTS.filter((l) => l.kind === 'free' && !l.limit).reduce((n, l) => n + l.spaces, 0)
export const mappedSpaces = LOTS.reduce((n, l) => n + l.spaces, CURB.spaces)

// ── The price ─────────────────────────────────────────────────────────────────
export const PRICE = { freeHours: 0.5, firstHours: 3, first: 1, after: 2, permit: 25 }
/** Charging would run on these weekdays (0 is Sunday), noon to 9 p.m., in this season. */
export const SEASON = { start: '2027-04-01', end: '2027-10-30', days: [4, 5, 6, 0], opens: 12, closes: 21 }
export const chargingHours = SEASON.closes - SEASON.opens
export const chargingDays = (() => {
  let n = 0
  for (let t = Date.parse(`${SEASON.start}T12:00:00Z`); t <= Date.parse(`${SEASON.end}T12:00:00Z`); t += 86_400_000) if (SEASON.days.includes(new Date(t).getUTCDay())) n++
  return n
})()

/** Stays the draft prices in its own table. It doesn't say how part of an hour is billed. */
export const STAYS = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5]
export const paidHoursOf = (stay: number) => Math.max(0, stay - PRICE.freeHours)
export const visitCost = (stay: number) => {
  const paid = paidHoursOf(stay)
  return Math.min(paid, PRICE.firstHours) * PRICE.first + Math.max(0, paid - PRICE.firstHours) * PRICE.after
}

export type WhenId = 'thufri' | 'satsun' | 'monwed' | 'offhours' | 'winter'
export const WHEN: { id: WhenId; label: string; charged: boolean }[] = [
  { id: 'thufri', label: 'Thursday or Friday, noon to 9 p.m.', charged: true },
  { id: 'satsun', label: 'Saturday or Sunday, noon to 9 p.m.', charged: true },
  { id: 'monwed', label: 'Monday to Wednesday', charged: false },
  { id: 'offhours', label: 'Before noon or after 9 p.m.', charged: false },
  { id: 'winter', label: 'November to March', charged: false },
]

const hours = (n: number) => `${n} hour${n === 1 ? '' : 's'}`
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)

/** What the draft would mean for one visit. `lot` is a lot's number, or 0 for Main Street's curb. */
export function visit({ lot, when, stay, permit }: { lot: number; when: WhenId; stay: number; permit: boolean }): { head: string; text: string } {
  if (permit) return { head: 'Free', text: 'With a State handicapped parking permit, any space would be free, with no time limit.' }
  if (lot === 0) return stay <= CURB.limit
    ? { head: 'Free', text: 'Main Street’s curb spaces would stay free. The limit is an hour, or 15 minutes in some spaces.' }
    : { head: 'Too long for the curb', text: 'Main Street’s curb spaces would stay free, but for an hour at most. Pick a lot for a longer visit.' }
  const l = LOTS.find((x) => x.n === lot)!
  if (l.kind === 'free') {
    if (!l.limit) return { head: 'Free', text: `Lot ${l.n} would stay free all day. It holds ${l.spaces} cars.` }
    return stay <= l.limit
      ? { head: 'Free', text: `Lot ${l.n} would stay free, with a ${l.limit === 2 ? 'two' : l.limit}-hour limit from 8 a.m. to 11 p.m.` }
      : { head: 'Too long for this lot', text: `Lot ${l.n} would stay free, but with a two-hour limit from 8 a.m. to 11 p.m. Lots 3, 7, 8 and 9 would have no limit.` }
  }
  if (l.kind === 'shared') return when === 'satsun'
    ? { head: 'Free', text: `${capital(l.name)}: free on weekends. It holds ${l.spaces} cars.` }
    : { head: 'Free in the evening', text: `${capital(l.name)}: free in the evening, on weekends and during big events. The draft doesn’t say what time evening starts.` }
  if (!WHEN.find((w) => w.id === when)!.charged) return { head: 'Free', text: 'The draft would charge only from noon to 9 p.m., Thursday to Sunday, April to October.' }
  const paid = paidHoursOf(stay)
  if (!paid) return { head: 'Free', text: 'The first half hour would be free, once a day for each car.' }
  const extra = Math.max(0, paid - PRICE.firstHours)
  return {
    head: `$${visitCost(stay)}, plus a fee`,
    text: `The first half hour free, then ${hours(paid - extra)} at $${PRICE.first}${extra ? ` and ${hours(extra)} at $${PRICE.after}` : ''}. You would also pay a convenience fee. The draft doesn’t say how much.`,
  }
}

// ── The figures behind the draft ──────────────────────────────────────────────
/** Share of all downtown spaces, public and private, in use on one weekday in July 2018 (2020 study, page 12). It shows nothing between noon and 4 p.m. */
export const COUNT_2018 = [
  { hour: '9 a.m.', at: 9, share: 45 }, { hour: '10 a.m.', at: 10, share: 58 }, { hour: '11 a.m.', at: 11, share: 48 }, { hour: 'Noon', at: 12, share: 50 },
  { hour: '4 p.m.', at: 16, share: 36 }, { hour: '5 p.m.', at: 17, share: 30 }, { hour: '6 p.m.', at: 18, share: 27 },
]
/** A lot works best up to this share full, the study says: 10% to 15% of spaces stay open. */
export const FULL = 85
/** The 2022 memo: spaces then, and the number building would remove. */
export const MEMO_2022 = { spaces: 2881, removed: 728 }

/** The consultant's September 10 projections, marked "talking points only". */
export const SEPTEMBER = { spaces: 608, days: 184, hours: 10, rates: [1.25, 1.5], shares: [0.3, 0.45, 0.6] }
export const septemberHours = SEPTEMBER.spaces * SEPTEMBER.days * SEPTEMBER.hours
export const decemberHours = paidSpaces * chargingDays * chargingHours

/** Tickets police wrote from January to October 2025, in the draft's figures. */
export const TICKETS = { townwide: 3500, downtown: 534, overtimeUnder: 25 }
/** Costs a record does state. */
export const COSTS = { helpersPerEvening: 128, helpersPerWeek: 512, kiosk: 7500, handhelds: 24259, consultant2024: 32200, consultant2026: 28000 }
/** The hotel's valet spaces in Lot 1, tentative, from 2028 or 2029 until the garage opens. */
export const VALET = { spaces: 94, garage: 'fall 2030' }
/** The consultant's estimate of spaces used by people who work downtown. */
export const WORKERS = 300
/** Student helpers' pay in the draft, and the least a private employer on Long Island may pay in 2027. */
export const WAGE = { helpers: 16, minimum: 17 }

// ── What it would mean, and the case each way ─────────────────────────────────
export type Point = { title: string; text: string; from: SourceKey[] }

export const WHO: Point[] = [
  { title: 'You shop, eat or see a show', text: 'Free for the first half hour, then $1 to $3 for a stay of up to 3½ hours, plus the fee. Or park in a free lot and walk.', from: ['plan'] },
  { title: 'You work downtown', text: `A $${PRICE.permit} yearly permit would let you use ${permitSpaces} marked spaces at the edges of the three lots. If those fill up, the draft says permit cars won’t be ticketed in the paid rows. The outer lots stay free all day.`, from: ['plan'] },
  { title: 'You live in a downtown apartment now', text: `One or two permits for each apartment, $${PRICE.permit} a year each, good day and night. The lots stay free overnight.`, from: ['plan'] },
  { title: 'You move into a new building', text: 'No permit for the three main lots. You would pay what visitors pay, unless the developer meets the Town’s parking rules or pays a fee instead.', from: ['plan'] },
  { title: 'You own a shop or restaurant', text: 'You could pay for your customers’ parking and set a monthly limit. Your staff would share the permit spaces.', from: ['plan'] },
  { title: 'You own property in the parking district', text: 'The draft says the money would build a reserve to ease your district tax over time. It gives no amount and no date.', from: ['plan'] },
]

export const FOR: Point[] = [
  { title: 'Open spaces near the shops', text: 'The aim is to keep 10 to 15 of every 100 spaces open, so a customer can find one. The two-hour limits set in July 2026 for Lots 5 and 6 appear to have opened up spaces for restaurant customers, Council Member Denise Merrifield said that September.', from: ['study', 'september'] },
  { title: 'Most parking stays free', text: `The first half hour, every morning, Monday to Wednesday and all winter would be free. So would the six outer lots and Main Street’s ${CURB.spaces} curb spaces.`, from: ['plan'] },
  { title: 'Drivers would share the cost', text: 'Downtown property owners pay almost all of it today, through their own parking district tax.', from: ['plan'] },
  { title: 'Little to build', text: 'Signs would go on light poles that are already there. A trial could be changed or ended without wasting much.', from: ['plan'] },
  { title: 'Free with a handicapped permit', text: 'Drivers with a State permit could use any space, at no charge and with no time limit.', from: ['plan'] },
  { title: 'Better counts', text: 'The system would show which lots are full. The draft promises the Board a report every 90 days.', from: ['plan'] },
]

export const AGAINST: Point[] = [
  { title: 'Some customers may stay away', text: 'In Port Jefferson, one shop owner told News 12 in July 2026 that higher parking prices had cost at least 20% of the shop’s business. That is one owner’s estimate.', from: ['news12'] },
  { title: 'Prices can climb', text: 'The draft says rates can change “at will.” Port Jefferson’s lots used to cost $1 an hour. By July 2026 they cost $2 on weekdays and $3 on weekends.', from: ['plan', 'news12'] },
  { title: 'The sign won’t show the whole price', text: 'Drivers would also pay a convenience fee, and the draft doesn’t say how much. It was 35 cents in the 2024 trial plan.', from: ['plan', 'trialPlan'] },
  { title: 'You would need a phone', text: 'At the start, no machine would take cash or cards. Student helpers would be there only from 5 to 9 p.m.', from: ['plan'] },
  { title: 'Too few permit spaces', text: `The draft sets aside ${permitSpaces}. The consultant estimates that people who work downtown use about ${WORKERS}, and residents could buy permits too.`, from: ['plan', 'december'] },
  { title: 'The hotel would take 94 spaces', text: `They would come out of Lot 1 when the hotel opens, until the garage is built, projected for ${VALET.garage}. Main Street businesses are “vehemently opposed,” Gary Hygom of the Suffolk Theater told the Board.`, from: ['plan', 'december'] },
  { title: 'Cameras would read license plates', text: 'They would be used downtown and at the beaches. The draft doesn’t say how long scans are kept or who can see them. Council Member Ken Rothwell raised that concern in September 2026.', from: ['plan', 'september'] },
]

// ── This site's suggestions ───────────────────────────────────────────────────
export const GUARDRAILS = [
  'Prices change only by a public vote of the Board.',
  'Parking money stays in the parking district’s own fund, with a public report every three months.',
  'Signs show the full price, with the fee. Drivers can also pay by phone call or with cash.',
  'Plate scans are erased after a set number of days, and never sold or shared.',
  'A permit says plainly whether it guarantees a space.',
]

export const QUESTIONS = [
  'What would it raise in a year, what would it cost to run, and what would be left?',
  'When were the cars last counted? Will there be a new count for the hours you would charge?',
  `Is ${DOWNTOWN_SPACES.toLocaleString('en-US')} the number of spaces today, or the number left after building?`,
  'How much is the convenience fee?',
  'Where will the money go first: the lots, the garage, or a lower parking district tax?',
  'What will the hotel pay for its spaces, and where will people with Lot 1 permits go?',
  `Why pay student helpers $${WAGE.helpers} an hour? Private employers on Long Island must pay at least $${WAGE.minimum}.`,
  'What result would lead the Board to end it?',
]

export const TIMELINE: { when: string; text: string; from: SourceKey }[] = [
  { when: 'April 1967', text: 'The Town sets up the parking district to buy and run downtown lots.', from: 'study' },
  { when: 'Before 2018', text: 'Riverhead had parking meters once. The 2020 study says they were removed “due to lack of demand and enforcement.” It gives no date.', from: 'study' },
  { when: 'July 2018', text: 'A consultant counts downtown’s parked cars for one weekday.', from: 'study' },
  { when: 'January 2020', text: 'The study is published. It lists 15 steps, starting with limits, permits and enforcement. None is to charge for parking.', from: 'study' },
  { when: 'October 2022', text: 'A memo to the Town projects 647 too few spaces once new projects are built.', from: 'memo' },
  { when: 'April 2024', text: 'The Board hires Parking and Mobility Consultants to plan downtown parking (Resolution 2024-353).', from: 'agreement' },
  { when: 'October 2024', text: 'A 30-day trial of paid parking is planned for today’s Lot 2, then put off so the parking committee can weigh in.', from: 'trialDelay' },
  { when: 'February 2025', text: 'The Board approves an agreement for a three-month trial (Resolution 2025-202). The new draft reports no results from one.', from: 'trial' },
  { when: 'May 2026', text: 'The Board extends the consultant’s contract, now aimed at enforcement “and ultimately a paid parking system” (Resolution 2026-525).', from: 'extension' },
  { when: 'July 2026', text: 'Two-hour limits, 8 a.m. to 11 p.m., are set for the two lots at the east end of the riverfront (Resolution 2026-708).', from: 'limits' },
  { when: 'September 2026', text: 'The business district and the Chamber ask for long-stay parking for workers and residents. The consultant shows the Board draft projections.', from: 'letter' },
  { when: 'December 17, 2026', text: 'The Board reviews the draft plan. It takes no vote and sets no hearing.', from: 'december' },
]
