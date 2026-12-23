// /run-for-office/: what it takes to run for a Town-wide office in Riverhead, which
// seats are on the November 2027 ballot, how many signatures a petition needs and
// the order of the steps.
//
// Sources, and nothing else:
//  - NY Election Law §§ 6-120, 6-132, 6-134, 6-136, 6-138, 6-142, 6-144, 6-146,
//    6-154, 6-158 and 8-100 (nysenate.gov), read December 17, 2026. Quotes are
//    the statute's own words.
//  - Chapter 741 of the Laws of 2023 (A4282B), the even-year election law, and
//    Town Law § 80 as it amended it.
//  - The Suffolk County Board of Elections' results for 2025 and 2026, as kept in
//    public/data/elections/riverhead-map.json, for which Town offices were on
//    those ballots and for the 2026 vote for Governor.
//  - The Town's audited financial statements (the September 1, 2026 meeting
//    packet), for the four-year terms of the Town Clerk and Receiver of Taxes.
//  - public/data/office-terms.json, for who holds each seat and until when.
//  - RiverheadLOCAL's 2023 reporting, for who was elected in November 2023 to the
//    Clerk, Receiver, Assessor and Justice seats: the County's own 2023 results
//    page could not be read from this site's build (it refuses automated access).
//
// The 2027 dates are calculated from the statute's rules, not copied from the
// State Board of Elections' 2027 political calendar, which was not readable
// either. The page says so and tells readers to confirm them.

export const CHECKED = 'December 17, 2026'


// ---------------------------------------------------------------------------
// Dates. Each one is computed from the rule the statute states.
// ---------------------------------------------------------------------------
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d))
const addDays = (t: Date, n: number) => new Date(t.getTime() + n * 86_400_000)
/** The nth given weekday (0 = Sunday) of a month. */
function nthWeekday(y: number, m: number, weekday: number, n: number): Date {
  const first = day(y, m, 1)
  return addDays(first, ((weekday - first.getUTCDay() + 7) % 7) + 7 * (n - 1))
}
/** The nth given weekday before a date ("the twelfth Thursday preceding"). */
function nthWeekdayBefore(t: Date, weekday: number, n: number): Date {
  let x = addDays(t, -1)
  while (x.getUTCDay() !== weekday) x = addDays(x, -1)
  return addDays(x, -7 * (n - 1))
}
export const fmt = (t: Date) => t.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
export const short = (t: Date) => t.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' })

const YEAR = 2027
/** Election Law § 8-100(1)(a): "the fourth Tuesday in June". */
const primary = nthWeekday(YEAR, 6, 2, 4)
/** The general election: the Tuesday after the first Monday in November. */
const general = addDays(nthWeekday(YEAR, 11, 1, 1), 1)
/** § 6-158(1): "not earlier than the thirteenth Monday before, and not later than the twelfth Thursday preceding the primary". */
const fileFrom = nthWeekdayBefore(primary, 1, 13)
const fileBy = nthWeekdayBefore(primary, 4, 12)
/** § 6-134(4): a signature "earlier than thirty-seven days before the last day to file" does not count. */
const signFrom = addDays(fileBy, -37)
/** § 6-158(2): acceptance or declination "not later than the fourth day after the last day to file". */
const acceptBy = addDays(fileBy, 4)
/** § 6-158(9): independent petitions "not earlier than twenty-four weeks and not later than twenty-three weeks preceding such election". */
const indFrom = addDays(general, -24 * 7)
const indBy = addDays(general, -23 * 7)
/** § 6-138(4): a signature "earlier than six weeks prior to the last day to file independent petitions" does not count. */
const indSignFrom = addDays(indBy, -6 * 7)

export const DATES = { primary, general, fileFrom, fileBy, signFrom, acceptBy, indFrom, indBy, indSignFrom }

export const CALENDAR: { when: string; what: string; rule: string }[] = [
  { when: fmt(signFrom), what: 'First day to collect signatures on a party (designating) petition', rule: 'Election Law § 6-134(4): 37 days before the last day to file' },
  { when: `${short(fileFrom)} to ${fmt(fileBy)}`, what: 'File party petitions with the Suffolk County Board of Elections', rule: 'Election Law § 6-158(1): from the 13th Monday to the 12th Thursday before the primary' },
  { when: fmt(acceptBy), what: 'Last day to accept or decline a party designation', rule: 'Election Law § 6-158(2): the fourth day after the last day to file' },
  { when: fmt(indSignFrom), what: 'First day to collect signatures on an independent petition', rule: 'Election Law § 6-138(4): six weeks before the last day to file' },
  { when: `${short(indFrom)} to ${fmt(indBy)}`, what: 'File independent petitions', rule: 'Election Law § 6-158(9): 24 to 23 weeks before the general election' },
  { when: fmt(primary), what: 'Primary election, where two or more candidates seek the same party’s line', rule: 'Election Law § 8-100(1)(a): the fourth Tuesday in June' },
  { when: fmt(general), what: 'General election', rule: 'Town Law § 80: the Tuesday after the first Monday in November' },
]

// ---------------------------------------------------------------------------
// Signatures
// ---------------------------------------------------------------------------
/** § 6-142(2): five percent of the last vote for Governor, rounded up because the statute sets a minimum. */
export const independentSignaturesFor = (governorVotes: number) => Math.ceil(governorVotes / 20)
export const INDEPENDENT_CAP = 3500

export const SIGNATURES = {
  party: {
    rule: 'Five percent of the party’s active enrolled voters who live in Riverhead.',
    quote: 'not less than five per centum, as determined by the preceding enrollment, of the then enrolled voters of the party residing within the political unit in which the office or position is to be voted for (excluding voters in inactive status)',
    source: 'Election Law § 6-136(2)',
    cap: 'The law caps a town’s number at the county’s, which no Riverhead party comes near, so in practice the five percent is the number.',
    blank:
      'This page does not give each party’s number yet. It needs the count of active enrolled voters by party in Riverhead, which the State and County Boards of Elections publish but whose sites refuse automated downloads. The Suffolk County Board of Elections will give a candidate the exact figure for each party.',
  },
  independent: {
    rule: 'Five percent of the votes cast in Riverhead for Governor at the last election for Governor. Blank and void ballots are left out, and the number is never more than 3,500.',
    quote: 'five per centum of the total number of votes cast for governor at the last gubernatorial election in such unit',
    source: 'Election Law § 6-142(2)',
  },
}

// ---------------------------------------------------------------------------
// Offices
// ---------------------------------------------------------------------------
export type Seat = {
  office: string
  seats: string
  count: number
  lastElected: string
  holder: string
  newTerm: string
  why: string
}

export const ON_BALLOT_2027: Seat[] = [
  {
    office: 'Town Council',
    seats: 'Two of the four seats', count: 2,
    holder: 'Joann Waski and Denise Merrifield',
    lastElected: 'November 2023, for four years through December 31, 2027',
    newTerm: 'Three years, through December 31, 2030',
    why: 'A one-time shortened term moves the seats onto the even-year calendar the State adopted in 2023.',
  },
  {
    office: 'Town Clerk',
    seats: 'One seat', count: 1,
    holder: 'James Wooten',
    lastElected: 'November 2023, for a four-year term',
    newTerm: 'Three years, through December 31, 2030',
    why: 'The same one-time shortened term as the Council seats.',
  },
  {
    office: 'Receiver of Taxes',
    seats: 'One seat', count: 1,
    holder: 'Laurie Zaneski',
    lastElected: 'November 2023, for a four-year term',
    newTerm: 'Three years, through December 31, 2030',
    why: 'The same one-time shortened term as the Council seats.',
  },
  {
    office: 'Assessor',
    seats: 'Two of the three seats', count: 2,
    holder: 'Dána Brown and Meredith Lipinsky',
    lastElected: 'November 2023, for four-year terms',
    newTerm: 'Three years, through December 31, 2030',
    why: 'The same one-time shortened term as the Council seats.',
  },
  {
    office: 'Town Justice',
    seats: 'One of the two seats', count: 1,
    holder: 'Lori Hulse',
    lastElected: 'November 2023, for a four-year term',
    newTerm: 'Four years, through December 31, 2031',
    why: 'Town justices are left out of the even-year law, so this seat keeps its odd-year cycle and its full term.',
  },
]

/** How many Town seats are on the 2027 ballot. */
export const seatCount = ON_BALLOT_2027.reduce((t, s) => t + s.count, 0)

export const NOT_ON_BALLOT_2027: { office: string; why: string }[] = [
  { office: 'Supervisor', why: 'Jerry Halpin was elected November 3, 2026, for two years through December 31, 2028. The County still marks that count unofficial.' },
  { office: 'Town Council, the other two seats', why: 'Bob Kern and Kenneth Rothwell were elected in November 2025, for terms through December 31, 2028.' },
  { office: 'Superintendent of Highways', why: 'Michael Zaleski was elected in November 2025, for a term through December 31, 2028.' },
  { office: 'Assessor, the third seat', why: 'Laverne Tennenberg was elected in November 2025, for a term through December 31, 2028.' },
  { office: 'Town Justice, the other seat', why: 'Sean Walter was elected in November 2024, for four years through December 31, 2028. This seat is filled in even-numbered years.' },
]

// ---------------------------------------------------------------------------
// The steps, in order
// ---------------------------------------------------------------------------
export type Step = { title: string; body: string[]; source: string; href?: { label: string; path: string } }

export const STEPS: Step[] = [
  {
    title: 'Check that you qualify',
    body: [
      'You must be at least 18, a U.S. citizen and qualified to vote in Riverhead, which means living in Suffolk County for at least 30 days before the election. Council members may serve no more than 12 years in a row.',
      'A Town Justice who is not a lawyer must also file a certificate that they have completed a course of training set by the State’s court system before taking office.',
    ],
    source: 'Public Officers Law § 3; Town Law § 23; Town Code § 103-26; Uniform Justice Court Act § 105',
    href: { label: 'The full qualifications, with sources', path: '/board-elections/' },
  },
  {
    title: 'Choose a party line, an independent line, or both',
    body: [
      'A party line comes from a designating petition signed by voters enrolled in that party. A party can also put someone who is not enrolled in it on its line, but only if the party’s committee votes to authorize it and files a certificate no later than four days after the last day to file petitions. The candidate must then file a certificate accepting that party’s designation.',
      'An independent line comes from a nominating petition that any registered voter in Riverhead may sign, under a name for the line that the candidate chooses. It is filed later, in May, so it is also a route for someone who did not get a party line.',
    ],
    source: 'Election Law §§ 6-120(3), 6-138, 6-146(1)',
  },
  {
    title: 'Collect signatures',
    body: [
      'Each signature must be in ink, by a voter who lives in Riverhead and, on a party petition, is enrolled in that party. A signature collected before the first day does not count.',
      'Each sheet needs a witness: a New York voter enrolled in the same party who has not signed a petition for another candidate for the same office. A notary public or commissioner of deeds can witness instead.',
      'A voter’s signature counts for only one candidate per seat. If they sign for more candidates than there are seats, the later signatures are not counted, and signatures with the same date are not counted at all.',
    ],
    source: 'Election Law §§ 6-132, 6-134(3) and (4), 6-138',
  },
  {
    title: 'File the petition with the County Board of Elections',
    body: [
      'Petitions for a Town office are filed with the Suffolk County Board of Elections, within the filing window. A petition filed a day late is not accepted.',
    ],
    source: 'Election Law §§ 6-144, 6-158',
  },
  {
    title: 'Expect objections',
    body: [
      'Any voter registered to vote for the office may object to a petition within three days after it is filed, and must file the specific objections within six days after that. A petition that falls below the required number of valid signatures loses the line, so candidates collect more than the minimum.',
    ],
    source: 'Election Law § 6-154(2)',
  },
  {
    title: 'The primary, if the line is contested',
    body: [
      'If two or more candidates qualify for the same party’s line, that party’s voters choose between them at the June primary. Party voters can also force a primary by filing a petition for the chance to write in a candidate, with as many signatures as a designating petition needs.',
    ],
    source: 'Election Law §§ 6-164, 8-100',
  },
  {
    title: 'Set up campaign finance reporting',
    body: [
      'A campaign committee must have a treasurer and a bank account, and must file their names and addresses with the State Board of Elections within five days of choosing them. It then reports what it raises and spends.',
    ],
    source: 'Election Law § 14-118',
    href: { label: 'Riverhead campaign finance reports', path: '/campaign-finance/' },
  },
]

// The even-year law's transition rule, in its own words (Chapter 741 of 2023, § 5).
export const TRANSITION = {
  quote:
    'the county or town official elected at such election shall have their term expire as if such official were elected at the previous general election',
  source: 'Chapter 741 of the Laws of 2023, the even-year election law',
  exemption: 'other than town justices or any town office with a three-year term prior to January first, two thousand twenty-five',
  exemptionSource: 'Town Law § 80',
}

export const SOURCES = [
  { label: 'Election Law § 6-136: signatures on party petitions', url: 'https://www.nysenate.gov/legislation/laws/ELN/6-136' },
  { label: 'Election Law § 6-142: signatures on independent petitions', url: 'https://www.nysenate.gov/legislation/laws/ELN/6-142' },
  { label: 'Election Law § 6-132: what a petition must contain, and its witnesses', url: 'https://www.nysenate.gov/legislation/laws/ELN/6-132' },
  { label: 'Election Law § 6-134: rules for signatures', url: 'https://www.nysenate.gov/legislation/laws/ELN/6-134' },
  { label: 'Election Law § 6-138: independent petitions', url: 'https://www.nysenate.gov/legislation/laws/ELN/6-138' },
  { label: 'Election Law § 6-158: filing periods', url: 'https://www.nysenate.gov/legislation/laws/ELN/6-158' },
  { label: 'Election Law § 8-100: the primary date', url: 'https://www.nysenate.gov/legislation/laws/ELN/8-100' },
  { label: 'Town Law § 80: when town elections are held', url: 'https://www.nysenate.gov/legislation/laws/TWN/80' },
  { label: 'Chapter 741 of 2023 (A4282B), the even-year election law', url: 'https://www.nysenate.gov/legislation/bills/2023/A4282' },
  { label: 'Suffolk County Board of Elections', url: 'https://www.suffolkcountyny.gov/departments/boe' },
  { label: 'State Board of Elections: political calendar', url: 'https://elections.ny.gov/political-calendar' },
  { label: 'RiverheadLOCAL: the November 2023 results (Clerk, Council)', url: 'https://riverheadlocal.com/2023/11/07/republicans-sweep-in-riverhead-hubbard-elected-supervisor-waski-and-merrifield-win-council-seats-wooten-voted-in-as-town-clerk/' },
  { label: 'RiverheadLOCAL: the 2023 Assessor, Receiver and Justice candidates', url: 'https://riverheadlocal.com/2023/10/30/meet-the-candidates-assessor-reciever-of-taxes-town-justice/' },
]
