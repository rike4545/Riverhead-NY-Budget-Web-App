// Household energy bills and what the Legislature could do about them, for
// /energy-bills/.
//
// Built on the State Comptroller's December 2026 report "Shock to the System".
// Every quote is checked by scripts/verify-energy-bills.mjs against passages of
// the report kept in etl/data/energy-bills/, page by page; the Long Island bill
// increases are checked against the report's Figure 10, kept there too.
// Riverhead's Assembly and Senate districts are read from this site's election
// data (public/data/elections/riverhead-map.json), and the committee chairs
// from the Assembly's committee list. The suggestions are this site's, drawn
// from the report, and are labelled as such on the page.
//
// No imports, so the verify script can load this file directly.

export const REPORT = {
  title: 'Shock to the System: An Investigative Report on the Steep Trajectory of Utility Costs in New York State',
  by: 'Office of the New York State Comptroller',
  date: 'December 2026',
  url: 'https://www.osc.ny.gov/files/reports/pdf/increasing-utility-costs.pdf',
  release: 'https://www.osc.ny.gov/press/releases/2026/12/dinapoli-new-yorkers-utility-bills-are-growing-despite-using-less-energy',
  excerpt: 'osc-utility-costs-2026-excerpt.txt',
}

/** The report's words, by PDF page. */
export const Q = {
  rank: { page: 4, text: "As of December 2025, New York’s electric prices were 6th highest in the nation for residential consumers and 11th highest for commercial consumers." },
  lessMore: { page: 4, text: "Between 2015 and 2024, New York residents used 5 percent less electricity but paid 25 percent more on their average monthly bills." },
  delivery: { page: 4, text: "Delivery costs are typically the largest share of a consumer’s average monthly utility bill, and grew 71 percent for electricity and 77 percent for natural gas between 2015 and 2025." },
  arrears: { page: 4, text: "At the end of 2025, 1 in 8 residential customers in New York was in arrears longer than 60 days, and the share has increased at nearly every major utility across the state." },
  terminations: { page: 4, text: "account terminations increased by 86 percent from 2024 to 2025." },
  notPsc: { page: 73, text: "The Public Service Commission does not regulate LIPA or PSEG Long Island." },
  lipaRun: { page: 73, text: "LIPA determines the financial and policy setting in this relationship." },
  lipaBill: { page: 16, text: "Long Island: ConEd ($218.55), Central Hudson ($168.53), LIPA" },
  understate: { page: 17, text: "This extrapolation will slightly understate the typical LIPA bill due to a base delivery charge of $16.20 per bill." },
  lipaShare: { page: 19, text: "ranging from 48 percent at LIPA to 64 percent for Central Hudson in 2025" },
  clcpa: { page: 43, text: "range from $9.90 on the average ConEd bill to $13.12 for LIPA consumers." },
  gridLiArrears: { page: 24, text: "The share was virtually unchanged, and lowest, for residential customers of National Grid on Long Island." },
  nese: { page: 40, text: "the NESE project is expected to add $7.44 and $7.61 to Grid LI and Grid NY natural gas monthly bills, respectively, until 2042." },
  pilot: { page: 42, text: "LIPA’s PILOT mechanism is capped at an annual growth of 2 percent beginning in 2015 under the 2013 LIPA Reform Act." },
  opaque: { page: 5, text: "The rate-setting process that directly determines the largest portions of consumer bills is opaque, complex, and may not be adequately considering consumer interests." },
  index: { page: 60, text: "As the PSC engages in rulemaking to promulgate regulations on this index, it should consider including benchmarking of prices, average consumer bills, energy cost burdens relative to income, consumer arrears, and households experiencing energy insecurity, including account terminations, as measures to be included." },
  comment45: { page: 61, text: "the PSC should set at least a 45-day public comment period under SAPA following the release of a draft Joint Proposal or an Administrative Law Judge’s Recommended Decision" },
  billInsert: { page: 62, text: "explanation of rate cases directly to consumers, for example, through a bill insert or direct electronic communications." },
  uiu: { page: 60, text: "Policymakers should make sure that the UIU is properly resourced and sufficiently independent" },
  energyBudget: { page: 64, text: "it is necessary to compile a comprehensive consumer energy budget that would explain the various taxes, surcharges, and fees" },
  rggi: { page: 64, text: "The utility rate crisis in New York merits a similar conversation about whether more aggressive action is needed on rate relief with RGGI funds but also with the myriad other sources of funding collected." },
  offBudget: { page: 64, text: "Policymakers should also consider whether it is appropriate to continue to enable the PSC to levy charges that go to an off-budget public authority, or whether appropriating the funds in the State Budget, for example via the Climate Action Fund, would create an enhanced level of accountability and oversight." },
  dataClass: { page: 63, text: "Authorize the PSC to establish a distinct high-density load service class to accurately reflect the true cost of continuous delivery." },
  dataIda: { page: 63, text: "Review data center tax incentives, including sales tax exemptions and local IDA packages, to ensure they reflect net economic benefits, do not shift costs to ratepayers, and are aligned with statewide energy and climate goals." },
  taskforce: { page: 64, text: "An interagency infrastructure acceleration taskforce, including ORES, NYISO, NYSERDA, and the PSC, should work to identify and address permitting bottlenecks, reduce project timelines, coordinate approvals, and make other recommendations." },
  relief: { page: 59, text: "Direct consumer relief through tax credits of $100 to $200 for New Yorkers earning less than $300,000 in New York Adjusted Gross Income; and by requiring utilities to return, as a bill credit, any funds in excess of approved rate of return;" },
  lobbying: { page: 59, text: "banning recovery of lobbying, advertising, and other similar expenses through rate-setting;" },
  eap: { page: 67, text: "The Energy Affordability Program requires utilities to limit energy burden to no more than 6 percent of income for eligible low-income customers." },
} satisfies Record<string, { page: number; text: string }>
export type QuoteKey = keyof typeof Q

/** Long Island rows of the report's Figure 10 (page 18): change in the average monthly residential bill, 2015 to 2025. */
export const LONG_ISLAND = [
  { utility: 'LIPA (PSEG Long Island), electric', pct: 39, monthly: 46.66, yearly: 559.92 },
  { utility: 'National Grid Long Island, gas', pct: 64, monthly: 71.33, yearly: 856.0 },
]
/** LIPA's 2025 average monthly residential bill at 600 kWh, as the report estimates it (page 16). */
export const LIPA_2025 = 165.01

/** Who represents Riverhead in Albany, from this site's election data, and the chairs who handle the subject. */
export const LEGISLATORS = {
  assembly: { district: 'Member of Assembly, 2nd Assembly District', member: 'Jodi Giglio' },
  senate: { district: 'State Senator, 1st Senatorial District', member: 'Anthony Palumbo' },
  committees: 'https://nyassembly.gov/comm/',
  chairs: [
    { committee: 'Assembly Committee on Energy', chair: 'Didi Barrett' },
    { committee: 'Assembly Committee on Corporations, Authorities and Commissions, which oversees public authorities such as LIPA', chair: 'Edward C. Braunstein' },
  ],
}

/** This site's suggestions for Assembly members, each tied to the report. */
export const SUGGESTIONS: { title: string; why: string; ask: string; quotes: QuoteKey[]; local?: string }[] = [
  {
    title: 'Hold LIPA to the same affordability rules as the regulated utilities',
    why: 'Riverhead’s electricity comes from LIPA, which the Public Service Commission does not regulate. Most of the report’s rate-case reforms, and several measures in this year’s State budget, are written for utilities the Commission does regulate.',
    ask: 'Ask LIPA and the Department of Public Service which of the 2026 budget measures (the affordability index, the bill credit for earnings above the allowed return, the ban on billing customers for lobbying and advertising, executive pay disclosure) reach LIPA and PSEG Long Island, and sponsor a bill to apply the ones that do not.',
    quotes: ['notPsc', 'lipaRun', 'relief', 'lobbying'],
  },
  {
    title: 'Give Long Island customers a plain-language say before rates change',
    why: 'The report finds the rate process hard for the public to follow, and asks for clear notices on the bill and a comment period of at least 45 days.',
    ask: 'Require PSEG Long Island and National Grid to explain any proposed rate change on the bill itself, with its effect on a typical monthly bill, and give the public at least 45 days to comment, in LIPA’s budget and rate process as well as at the Commission.',
    quotes: ['opaque', 'billInsert', 'comment45'],
  },
  {
    title: 'Publish one energy budget that shows every surcharge and where it goes',
    why: 'The report counts $13.12 a month in climate-program surcharges on a typical LIPA bill, the most of any utility it measured, and says these charges are hard to trace.',
    ask: 'Require a yearly consumer energy budget that lists each tax, surcharge and fee on Long Island bills, who spends it and with what result, and consider moving off-budget charges into the State budget, where the Legislature votes on them.',
    quotes: ['clcpa', 'energyBudget', 'offBudget'],
  },
  {
    title: 'Use more of the money already collected for rate relief',
    why: 'The report points to the State’s Regional Greenhouse Gas Initiative proceeds and other funds as possible sources of direct relief.',
    ask: 'Press for a share of RGGI proceeds and surcharge balances to go to bill credits for Long Island households, targeted to those behind on their bills.',
    quotes: ['rggi'],
  },
  {
    title: 'Make data centers pay their own way',
    why: 'Large data centers can raise costs for everyone else on the grid. The report asks for a separate rate class and a review of their tax breaks, including those granted by local industrial development agencies.',
    ask: 'Support a separate rate class for large data centers, extended to LIPA, and require IDAs to show that any data center tax break does not shift costs to ratepayers.',
    quotes: ['dataClass', 'dataIda'],
    local: 'Riverhead has its own IDA, and data centers have come up in the debate over EPCAL.',
  },
  {
    title: 'Make sure someone represents ratepayers in every case',
    why: 'The State’s Utility Intervention Unit argues for consumers in rate cases. The report asks that it be properly funded and independent, and that the Commission give its testimony more weight.',
    ask: 'Fund the Utility Intervention Unit, and give it a clear role in LIPA’s rate and budget reviews as well as in National Grid’s gas cases.',
    quotes: ['uiu'],
  },
]

export type NewsLink = { title: string; url: string }
export const NEWS: NewsLink[] = [
  { title: 'Newsday, December 2026: coverage of the Comptroller’s report (subscription required; this page relies on the report itself)', url: 'https://www.newsday.com/long-island/comptroller-thomas-dinapoli-energy-bills-mcrzmwtn' },
]

/** Help paying a bill now, as the report lists it in its section on pathways for assistance. */
export const HELP: { name: string; what: string; url: string }[] = [
  { name: 'HEAP (Home Energy Assistance Program)', what: 'Help with heating and utility costs for eligible households, including emergency help when service is about to be shut off.', url: 'https://otda.ny.gov/programs/heap' },
  { name: 'Energy Affordability Program', what: 'Bill discounts for eligible lower-income customers, applied through the utility.', url: 'https://dps.ny.gov/energy-affordability-program' },
  { name: 'EmPower+', what: 'Help for low- and moderate-income owners and renters to assess their homes and pay for energy-efficiency improvements.', url: 'https://www.nyserda.ny.gov/All-Programs/EmPower-New-York-Program' },
  { name: 'PSEG Long Island financial assistance', what: 'Payment plans and assistance for LIPA electric customers.', url: 'https://www.psegliny.com/myaccount/customersupport/financialassistance' },
  { name: 'National Grid Long Island bill help', what: 'Payment plans and assistance for gas customers.', url: 'https://www.nationalgridus.com/Long-Island-NY-Home/BillHelp/Help-Making-Payments' },
]
