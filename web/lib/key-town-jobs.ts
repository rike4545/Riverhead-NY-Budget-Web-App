// Two Town jobs, for /information-and-budget-officers/: the public information
// officer (some towns say director of communications) and the budget officer.
// How East Hampton and Brookhaven fill them, and where Riverhead stands.
//
// The words and figures come from etl/data/key-town-jobs/records.txt, cut from
// each town's own records, the Town Law and the State Comptroller's guides, and
// from Brookhaven's 2027 budget book (etl/data/brookhaven/2027).
// scripts/verify-key-town-jobs.mjs checks this file against both, and
// Riverhead's figures against its own salary schedule and budget lines. News
// reports are named as news. No staff member is named.
//
// No imports, so the verify script can load this file directly.

/** The day the records were read. */
export const CHECKED = '2026-12-30'
/** The last Town Board meeting whose records this site had then. */
export const RECORDS_THROUGH = '2026-12-15'

export type SourceKey = keyof typeof SOURCES
export const SOURCES = {
  law: { title: 'Town Law § 103', url: 'https://legislation.nysenate.gov/pdf/laws/TWN103' },
  officials: { title: 'State Comptroller, Information for Town Officials', url: 'https://www.osc.ny.gov/files/local-government/publications/pdf/information-for-town-officials.pdf' },
  guide: { title: 'State Comptroller, Understanding the Budget Process', url: 'https://www.osc.ny.gov/files/local-government/publications/pdf/understanding-the-budget-process.pdf' },
  reviews: { title: 'State Comptroller’s reviews of East Hampton’s budgets', url: 'https://www.osc.ny.gov/local-government/audits?combine=town+of+east+hampton' },
  lastReview: { title: 'State Comptroller’s letter to East Hampton, November 8, 2021', url: 'https://www.osc.ny.gov/local-government/audits/town/2021/11/08/town-east-hampton-budget-review-b21-7-11' },
  ehMinutes: { title: 'East Hampton Town Board minutes, January 6, 2026', url: 'https://easthamptontown.iqm2.com/Citizens/FileOpen.aspx?Type=12&ID=2818&Inline=True' },
  ehStatement: { title: 'East Hampton’s statement to bond buyers, July 24, 2026', url: 'https://arizent.brightspotcdn.com/74/43/1aba04b143b99c7ac62b2691b4c4/072426-ny-east-hampton-2026-bonds-and-bans-pos-073026.pdf' },
  bhBudget: { title: 'Brookhaven’s 2027 Tentative Budget', url: 'https://github.com/rike4545/Riverhead-NY-Budget-Web-App/blob/main/etl/data/brookhaven/2027/brookhaven2027-compressed.pdf' },
  bhSalaries: { title: 'Brookhaven Resolution 2026-51, January 5, 2026', url: 'https://brookhavenny.portal.civicclerk.com/event/4033/overview' },
  star2021: { title: 'The East Hampton Star, February 11, 2021', url: 'https://www.easthamptonstar.com/government/2021211/town-top-financial-shape-bernard-to-retire-budget-office' },
  star2022: { title: 'The East Hampton Star, October 13, 2022', url: 'https://www.easthamptonstar.com/government/20221013/town-tweaks-its-tentative-2023-budget' },
  ap2009: { title: 'The Associated Press, October 1, 2009', url: 'https://hartfordbusiness.com/article/ny-audit-finds-financial-woes-in-east-hampton/' },
  rhAudit: { title: 'Riverhead’s 2025 audited financial statements, Note 2.A', url: 'https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=12303,plainText=false)' },
  rhJob: { title: 'RiverheadLOCAL, December 2, 2026', url: 'https://riverheadlocal.com/2026/12/02/town-board-moves-to-buy-middle-road-site-eyed-for-cannabis-farm-hires-6-new-cops/' },
  gfoa: { title: 'Government Finance Officers Association', url: 'https://www.gfoa.org/materials/making-the-budget-document-easier-to-understand' },
} satisfies Record<string, { title: string; url: string }>

/** East Hampton's 2026 base salaries (Resolutions 2026-47 and 2026-54). The administrator is also the Budget Officer (2026-86); two budget lines pay half each. */
export const EAST_HAMPTON = { informationOfficer: 110_000, administrator: 180_180, administratorHalf: 90_090, deputyBudgetOfficer: 139_776 }

/** Brookhaven: its public information division in the 2027 Tentative Budget (PDF pp. 32 to 34), its full-time budget jobs (p. 59), and two 2026 salaries. */
export const BROOKHAVEN = {
  divisionTotal: 1_188_559,
  divisionJobs: 7,
  budgetJobs: ['Budget Assistant', 'Budget Technician', 'Senior Budget Analyst'],
  communicationsDirector: 100_296,
  financeDirector: 188_600,
}

/** Riverhead's own job titles, as its 2026 salary schedule lists them, and the resolution that accepted the resignation. */
export const RIVERHEAD = {
  budgetTitle: 'Town Budget Officer',
  assistantTitle: 'Budget Assistant',
  left: '2026-11-20',
  accepted: '2026-12-01',
  resolution: '2026-1048',
}

/** Words quoted on the page, exactly as printed in records.txt or the budget book. */
export const QUOTES = {
  dissemination: 'manages the dissemination of important Town government information to residents, employees and the media through press releases, publications, advertisements, special events, the Town website, social media and other communication platforms',
  emergencies: 'a primary source of public communication during Town emergencies',
  battle: 'constantly a battle',
  charge: 'leading the charge',
  consequences: 'A significant error contained within the document could have severe consequences.',
  shortfalls: 'shortfalls that threaten the delivery of essential services',
  overTaxed: 'the collection of more real property taxes than are necessary',
  warn: 'the budget officer should notify the governing board stating the probable amount of the deficiency',
  advisor: 'chief fiscal advisor to the Town Board',
  credit: 'I think a lot of it really falls on your shoulders and is a credit to you.',
  finance: 'supports development of the annual operating and capital budgets, provides budget oversight and compliance throughout the fiscal year',
  comprehension: 'broader consumption and greater comprehension of the budget document',
}

/** What the law and the Comptroller ask of a budget officer, through the year. */
export const BUDGET_YEAR = [
  { when: 'By about September 1', what: 'Sends every department the forms for next year’s requests.' },
  { when: 'By September 20', what: 'Has every department’s request in hand, and writes it for any department that sent none.' },
  { when: 'By September 30', what: 'Questions the requests, then files the first draft, the tentative budget, with the Town Clerk.' },
  { when: 'All year', what: 'Watches what comes in and goes out, and warns the Board if money will run short.' },
]

/** The Comptroller's yearly reviews of East Hampton's proposed budget. Each found its main estimates reasonable. */
export const REVIEW_YEARS = [2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]
/** What State law let East Hampton borrow for the deficits, and the part its budget officer said was nearly paid off in 2021. */
export const DEFICIT = { authorized: 30_000_000, repaid: 22_230_000, surplus2021: 45_000_000 }

export const CAUTIONS = [
  { title: 'News can turn into promotion', text: 'A Town job should inform people, not campaign for whoever is in office. Someone has to hold it to that.' },
  { title: 'A title is not a safeguard', text: 'East Hampton had a budget director while its deficits grew. The Comptroller’s guide asks for budget reports every month, and for the Board and department heads to watch the numbers too.' },
  { title: 'The budget officer answers to the Supervisor', text: 'The Supervisor picks the person and can replace them at any time. The four other Board members vote on the budget too, so they need the same numbers at the same time.' },
  { title: 'Some of the work is already covered', text: 'Riverhead’s Financial Administrator collects the departments’ requests, and the Finance Department has a Budget Assistant. The records don’t say whether the Town means to fill the Budget Officer’s job.' },
]

export const QUESTIONS = [
  'Will the Town fill the Town Budget Officer’s job, and will it still be combined with Chief of Staff?',
  'What would the new communications job do, what would it pay, and which budget line would pay for it?',
  'Who speaks for the Town in an emergency today, and where should residents look first?',
  'Who makes sure Town news informs and doesn’t campaign?',
  'Does every Board member get the monthly statement of money received and spent that State law asks for?',
]
