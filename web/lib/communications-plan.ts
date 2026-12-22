// A 90-day communications plan for the Town, for /communications-plan/.
//
// The plan is a proposal by the person who runs this site, and the page says
// so. What the Town does now was read from its own website on CHECKED and kept
// in etl/data/communications-plan/; scripts/verify-communications-plan.mjs
// checks this file against those copies, and the budget lines against the
// Budget Supplements. News reports are linked and named as such.
//
// No imports, so the verify script can load this file directly.

/** The day the Town's pages were read. */
export const CHECKED = '2026-12-22'

export type SourceKey = keyof typeof SOURCES
export const SOURCES = {
  newsletter: { title: 'The Town’s Riverhead in Action page', url: 'https://www.townofriverheadny.gov/447/Riverhead-in-Action' },
  water: { title: 'The Water District’s newsletters', url: 'https://www.townofriverheadny.gov/238/District-Newsletters' },
  news: { title: 'The Town’s News Flash page', url: 'https://www.townofriverheadny.gov/m/newsflash' },
  alerts: { title: 'Notify Me', url: 'https://www.townofriverheadny.gov/list.aspx' },
  sitemap: { title: 'The Town website’s site map', url: 'https://www.townofriverheadny.gov/sitemap' },
  social: { title: 'The Town’s social media page', url: 'https://www.townofriverheadny.gov/246/Social-Media-Platforms-Live-Streams' },
  release: { title: 'Town press release on yard waste permits, December 18, 2026', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/4259' },
  rule: { title: 'Federal Register, April 20, 2026: new dates for the web-access rule', url: 'https://www.govinfo.gov/content/pkg/FR-2026-04-20/html/2026-07663.htm' },
  ruleFacts: { title: 'U.S. Department of Justice fact sheet on the web-access rule', url: 'https://www.ada.gov/resources/2024-03-08-web-rule/' },
  job: { title: 'RiverheadLOCAL, December 2, 2026', url: 'https://riverheadlocal.com/2026/12/02/town-board-moves-to-buy-middle-road-site-eyed-for-cannabis-farm-hires-6-new-cops/' },
  eastHampton: { title: 'The East Hampton Press, June 24, 2025', url: 'https://www.27east.com/east-hampton-press/east-hampton-town-launches-first-ever-mailed-newsletter-to-keep-residents-informed-2371414' },
} satisfies Record<string, { title: string; url: string }>

/** Every issue of Riverhead in Action on the Town's page: the date on its cover and its length. */
export const ISSUES = [
  { date: '2024-10-28', pages: 14 },
  { date: '2025-01-15', pages: 19 },
  { date: '2025-04-15', pages: 27 },
  { date: '2025-07-15', pages: 27 },
  { date: '2025-10-15', pages: 34 },
  { date: '2026-01-20', pages: 22 },
  { date: '2026-04-30', pages: 30 },
]
/** The months the next issues would have come out, at the pace of the first seven. */
export const MISSED_ISSUES = ['2026-07', '2026-10']

/** The News Flash page on CHECKED. */
export const NEWS_ITEMS = 16
/** How many of those keep their details in a PDF instead of on the page. */
export const NEWS_PDFS = 10
/** The one category all of them are filed under. */
export const NEWS_CATEGORY = 'General'
/** Lists a resident can sign up for on Notify Me. None is for the newsletter. */
export const ALERT_LISTS = 12
export const WATER_YEARS = [2021, 2022, 2023, 2024]

/** The one of the lines below that pays outside services ("Prof Svcs - Other"). */
export const OUTSIDE_SERVICES_ACCOUNT = 'A01-1-1480-436-210-00000'
/** The General Fund lines the Budget Supplements label "Pub Info" that have held money since 2018. */
export const PUBLIC_INFO_ACCOUNTS = [
  'A01-1-1480-240-000-00000',
  'A01-1-1480-416-000-00000',
  OUTSIDE_SERVICES_ACCOUNT,
  'A01-1-1480-475-000-00000',
]
/** Full-time pay in the Supervisor's office, where the Supervisor says the new job would sit. */
export const OFFICE_PAY_ACCOUNT = 'A01-1-1220-101-NON-00000'

/** When a town of fewer than 50,000 people must meet the federal web-access rule. */
export const WEB_RULE = { date: '2028-04-26', under: 50000 }

/** What the plan would do with each thing the Town already has. */
export const TOOLS = [
  { name: 'Town newsletter', step: 'Four short issues a year, on set dates. Send it by email, post it as a web page that works with a screen reader, and print copies for the library, the Senior Center and Town Hall.' },
  { name: 'Water District newsletter', step: 'A water section in every Town newsletter, and one page that links all of the newsletters.' },
  { name: 'News page', step: 'Sort the news by topic, such as roads, taxes, recreation and safety. Put the date, the place and the cost on the page itself, with any PDF as an extra.' },
  { name: 'Social media', step: 'Post each notice on every channel the same day, with a link back to the Town’s website.' },
]

export const PRESS = [
  { title: 'One front door', text: 'One press email, one phone number, and a press page with releases, photos and contacts.' },
  { title: 'A clear standard', text: 'Reply the same business day, even if only to say when an answer is coming. Ask for the deadline and meet it.' },
  { title: 'A shared log', text: 'Track who asked, what they asked, who has the facts, and when the Town replied.' },
  { title: 'Fair and accurate', text: 'Send news to every outlet at the same time. Correct mistakes quickly, with the source document.' },
  { title: 'Ready for emergencies', text: 'Agree in advance with Police, Highway and Emergency Management on who speaks and how updates go out.' },
]

export const BOARD = [
  { title: 'No surprises', text: 'Send all five Board members major releases before they go public.' },
  { title: 'Before and after each meeting', text: 'Post a one-page guide to the agenda before the meeting, and “What the Board decided” the next business day.' },
  { title: 'Letters from residents', text: 'Acknowledge letters to the Board, send them to the right department, and track them until they are answered.' },
  { title: 'Facts, not politics', text: 'Town news informs and does not campaign. Every member’s vote is reported the same way.' },
]

export const DAYS = [
  { when: 'Days 1 to 30', title: 'Listen and list', steps: ['Meet with each Board member and department head.', 'Open the press email and the log.', 'List every newsletter, page and account, and who runs it.'] },
  { when: 'Days 31 to 60', title: 'Set the schedule', steps: ['Publish the first “What the Board decided.”', 'Sort the news page by topic.', 'Set the newsletter’s dates and a simple style guide.'] },
  { when: 'Days 61 to 90', title: 'Publish and report', steps: ['Send the first short newsletter.', 'Offer key notices in Spanish.', 'Report results and next steps to the Supervisor and the Board.'] },
]

/** What would show that it is working. Each can be counted. */
export const MEASURES = [
  'Newsletters sent on the date promised',
  'Press questions answered the same business day',
  'New sign-ups for email and Notify Me',
  'Fewer repeat calls to Town Hall about the same question',
]

/** East Hampton's mailed newsletter, as its local paper reported it. */
export const EAST_HAMPTON = { designPerIssue: 1500, printing: 3000, households: 21000 }

export const QUESTIONS = [
  'What will the work cost, and which budget line will pay for it?',
  'Who makes sure Town news stays factual and does not campaign for anyone?',
  'Which dates will the newsletter come out on, and who answers for it if one is missed?',
  'Will each notice be posted as a web page before the federal deadline in 2028?',
  'How will the Town reach residents who don’t use the internet, and what would postage add?',
  'Which notices will be offered in Spanish, and who checks the translation?',
]

export const CAUTIONS = [
  { title: 'News can turn into promotion', text: 'A newsletter that praises whoever is in office uses public money for politics. The plan’s rule, to inform and not campaign, needs someone to hold the Town to it.' },
  { title: 'A schedule needs someone’s time', text: 'The last newsletter ran 30 pages. Four short issues are easier to keep up than four long ones, but they still take staff time away from something else.' },
  { title: 'It is the Town’s own account', text: 'Good notices don’t replace reporters, minutes or public records. Residents still need all three to check what they are told.' },
]

/** The December 18 press release rewritten the plan's way. Every fact is in the release. */
export const SAMPLE = {
  title: 'Yard waste permits: new place to buy, new hours',
  rows: [
    { label: 'Where to buy, starting January 4', text: 'Engineering Department, 1295 Pulaski Street. Mondays, Thursdays and Fridays, 9 a.m. to noon.' },
    { label: 'Cost', text: '$60 for the year or $20 for one day. Credit card, cash or check.' },
    { label: 'Who can buy one', text: 'Residents, for their own yard waste. No commercial companies, landscapers, dump trailers or dual-axle trailers.' },
    { label: 'Bring', text: 'Your ID, your current vehicle registration, and proof that you live in Riverhead.' },
    { label: 'Yard Waste Facility hours, starting January 1', text: '532 Youngs Avenue. Monday, Thursday and Friday, 8:30 a.m. to noon and 1 to 3 p.m. Saturday and Sunday, 7 a.m. to noon and 1 to 3 p.m. Closed Tuesday and Wednesday.' },
    { label: 'Your sticker', text: 'Goes on the front passenger-side bumper.' },
    { label: 'Questions?', text: 'Call 631-727-3200, extension 391.' },
  ],
}
/** Words as a reader would count them: bullets and rules don't count. */
export const wordCount = (s: string) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w) && w !== 'o').length
export const sampleWords = wordCount([SAMPLE.title, ...SAMPLE.rows.flatMap((r) => [r.label, r.text])].join(' '))
/** The same count of the Town's two-page release, without its letterhead (the kept copy in etl/data/communications-plan/). */
export const RELEASE_WORDS = 245
