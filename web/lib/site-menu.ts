// The site's menu: nine topics, each in a few headed sections of no more than
// five pages, so a reader scans headings instead of a long list. A topic is a
// word a resident would use, and its hint says what is inside. Labels are in
// sentence case (DESIGN.md) and name what the reader gets. Each page appears
// once; scripts/verify-menu.mjs checks all of that.
//
// The menu (components/SiteNav.tsx), the home page's topics, each page's header
// colour and the "More in" list at its end all read this one file, so a page
// belongs to one topic everywhere. So do both apps' parity checks, from PRIMARY
// down to QUICK, so keep every link in the form the ones below have.

export const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
export type Link = [label: string, href: string]
export type Section = { title: string; links: Link[] }
/** `key` names the topic's colour (site.css, "Topic colours") and its place on the home page (/#taxes). It never changes, even if the label does. */
export type Topic = { label: string; key: TopicKey; hint: string; sections: Section[] }
export type TopicKey = 'taxes' | 'budget' | 'finances' | 'spending' | 'pay' | 'board' | 'land' | 'elections' | 'help'

export const PRIMARY: Link[] = [['Search all records', `${base}/search/`]]

export const GROUPS: Topic[] = [
  { label: 'Taxes', key: 'taxes', hint: 'Your bill, its limits and tax breaks', sections: [
    { title: 'Your taxes', links: [
      ['Your property taxes', `${base}/tax-bill/`], ['Where your Town levy goes', `${base}/taxpayer-impact/`], ['Assessment roll', `${base}/assessment/`], ['Population and tax base', `${base}/community/`],
    ] },
    { title: 'Limits and breaks', links: [
      ['Property-tax cap', `${base}/tax-cap/`], ['The tax-cap letter, checked', `${base}/tax-cap-letter/`], ['A 0% or 1% levy for 2027', `${base}/zero-percent-2027/`], ['IDA tax breaks', `${base}/ida/`],
    ] },
    { title: 'Household budgets', links: [
      ['Energy bills and Albany', `${base}/energy-bills/`], ['Optimum cable franchise and Verizon', `${base}/cable-franchise/`], ['Social Security and Riverhead', `${base}/social-security/`],
    ] },
  ] },
  { label: '2027 budget', key: 'budget', hint: 'What was adopted and what changed', sections: [
    { title: 'The budget', links: [
      ['The 2027 budget', `${base}/tentative-2027/`], ['What changed from 2026', `${base}/what-changed/`], ['Budget amendments', `${base}/budget-amendments-2027/`], ['Where the money goes (flow chart)', `${base}/budget-flow/`], ['How the budget is adopted', `${base}/budget-adoption/`],
    ] },
    { title: 'Forecasts and what-ifs', links: [
      ['2027 forecast', `${base}/predict-2027/`], ['Three-year outlook, 2028 to 2030', `${base}/three-year-outlook/`], ['Ways to cut 2027 spending', `${base}/spending-reduction-2027/`], ['Try your own budget', `${base}/scenarios/`],
    ] },
    { title: 'Neighboring towns', links: [
      ['Brookhaven’s 2027 budget', `${base}/brookhaven-2027/`], ['Southold’s 2027 budget', `${base}/southold-2027/`],
    ] },
  ] },
  { label: 'Finances', key: 'finances', hint: 'Revenue, funds, savings and debt', sections: [
    { title: 'Money in and out', links: [
      ['Revenue', `${base}/revenue/`], ['Grants', `${base}/grants/`], ['Budget by fund', `${base}/funds/`], ['General Fund', `${base}/general-fund/`], ['Compare budgets', `${base}/compare/`],
    ] },
    { title: 'Savings and debt', links: [
      ['Savings and reserves', `${base}/reserves/`], ['How savings were used', `${base}/fund-balance-draws/`], ['Projects and borrowing', `${base}/capital-debt/`], ['Capital spending, 2019 to 2025', `${base}/capital-spending/`], ['Credit rating', `${base}/credit-rating/`],
    ] },
    { title: 'Results over time', links: [
      ['Financial health', `${base}/analytics/`], ['Fiscal history, 2007 onward', `${base}/fiscal-history/`], ['Annual financial report', `${base}/annual-report/`],
    ] },
  ] },
  { label: 'Spending', key: 'spending', hint: 'Police, roads, contracts and checks', sections: [
    { title: 'The whole Town', links: [
      ['Spending by year', `${base}/spending-by-year/`], ['Spending by service', `${base}/programs/`],
    ] },
    { title: 'Police, ambulance and roads', links: [
      ['Police spending and crime', `${base}/police-crime/`], ['School resource officers', `${base}/school-resource-officers/`], ['Ambulance funding', `${base}/rvac-funding/`], ['Road spending', `${base}/road-spending/`],
    ] },
    { title: 'Against the budget', links: [
      ['Budget vs. actual spending', `${base}/budget-accuracy/`], ['Budget changes the Board approved', `${base}/budget-changes/`], ['Budget reconciliation', `${base}/budget-reconciliation/`], ['Unusual spending patterns', `${base}/outliers/`], ['Department efficiency', `${base}/department-efficiency/`],
    ] },
    { title: 'Contracts and lawyers', links: [
      ['Contracts and bids', `${base}/contracts/`], ['Legal costs', `${base}/legal-costs/`], ['Regional CPF counsel', `${base}/regional-cpf-counsel/`],
    ] },
  ] },
  { label: 'Pay and staff', key: 'pay', hint: 'What employees earn and who works where', sections: [
    { title: 'Pay', links: [
      ['Employee pay and overtime', `${base}/payroll/`], ['Top earners and overtime', `${base}/top-earners/`], ['Pay and inflation', `${base}/pay-and-inflation/`], ['Management pay and benefits', `${base}/management-compensation/`], ['Supervisor’s office pay compared', `${base}/supervisor-office-pay/`],
    ] },
    { title: 'Benefits', links: [
      ['Elected officials and pensions', `${base}/officials/`], ['Fringe benefits', `${base}/fringe-benefits/`], ['2026 retirement buyout', `${base}/buyout/`],
    ] },
    { title: 'Jobs', links: [
      ['Titles and promotions', `${base}/job-history/`], ['Town jobs and staffing', `${base}/workforce-by-title/`], ['Organization chart', `${base}/workforce-by-title/#organization`], ['Information and budget officers', `${base}/information-and-budget-officers/`],
    ] },
  ] },
  { label: 'Town Board', key: 'board', hint: 'Votes, meetings and the people in office', sections: [
    { title: 'Votes and meetings', links: [
      ['Board votes', `${base}/meetings/`], ['How each member votes', `${base}/board-votes/`], ['Board attendance', `${base}/board-attendance/`], ['Cost of Board decisions', `${base}/fiscal-impact/`],
    ] },
    { title: 'People in office', links: [
      ['Elected officials and their terms', `${base}/town-history/`], ['Supervisor’s promises', `${base}/supervisor-promises/`], ['State of the Town addresses', `${base}/state-of-the-town/`], ['Following how the Town is governed', `${base}/governance-accountability/`],
    ] },
    { title: 'Keeping residents informed', links: [
      ['A 90-day communications plan', `${base}/communications-plan/`], ['Open Meetings Law', `${base}/open-meetings/`], ['Officials on social media', `${base}/official-social-media/`], ['Is the Town’s website accessible?', `${base}/town-website/`],
    ] },
  ] },
  { label: 'Land and projects', key: 'land', hint: 'Downtown, Calverton, housing, farmland', sections: [
    { title: 'Downtown', links: [
      ['Town Square project', `${base}/town-square/`], ['Paid parking downtown', `${base}/downtown-parking/`], ['Train station project', `${base}/train-station/`], ['Downtown Pattern Book', `${base}/pattern-book/`], ['Downtown Arts District', `${base}/arts-district/`],
    ] },
    { title: 'Elsewhere in Town', links: [
      ['EPCAL at Calverton', `${base}/epcal/`], ['New Justice Court at 200 Howell', `${base}/justice-court/`], ['The former armory and the YMCA', `${base}/armory/`], ['WoodSpring Suites rezoning', `${base}/woodspring-hotel/`], ['Roads that could flash flood', `${base}/flash-flood-roads/`],
    ] },
    { title: 'Plans and housing', links: [
      ['Comprehensive Plan tracker', `${base}/comprehensive-plan/`], ['2003 and 2024 plans compared', `${base}/comprehensive-plans/`], ['Community Housing Plan', `${base}/housing-plan/`], ['Vacant homes in Riverhead', `${base}/housing-vacancy/`],
    ] },
    { title: 'Open space', links: [
      ['Community Preservation Fund', `${base}/community-preservation-fund/`], ['Preserved land', `${base}/preserved-land/`], ['Transfer of development rights', `${base}/tdr/`],
    ] },
  ] },
  { label: 'Elections', key: 'elections', hint: 'Results, candidates and campaign money', sections: [
    { title: 'Results', links: [
      ['Board election results', `${base}/board-elections/`], ['Election map', `${base}/election-map/`],
    ] },
    { title: 'Candidates', links: [
      ['2026 candidates', `${base}/candidate-watch/`], ['Candidates’ proposals, costed', `${base}/candidate-cost-benefit/`], ['Running for Town office', `${base}/run-for-office/`],
    ] },
    { title: 'Money and law', links: [
      ['Campaign finance', `${base}/campaign-finance/`], ['Donation map', `${base}/donation-map/`], ['Election law case', `${base}/election-law-case/`],
    ] },
  ] },
  { label: 'Help', key: 'help', hint: 'Start here, the glossary, sources and tools', sections: [
    { title: 'New here', links: [
      ['Start here', `${base}/guide/`], ['Guided tour', `${base}/explore/`], ['Questions residents ask', `${base}/answers/`], ['Accessibility of this site', `${base}/accessibility/`],
    ] },
    { title: 'Explained', links: [
      ['Glossary of terms', `${base}/glossary/`], ['How the Town’s books work', `${base}/accounting-basics/`], ['Budget best practices (GFOA)', `${base}/gfoa/`],
    ] },
    { title: 'Sources and records', links: [
      ['Original documents', `${base}/sources/`], ['Downloads', `${base}/downloads/`], ['How to check a figure', `${base}/evidence/`], ['Data quality and freshness', `${base}/data-quality/`], ['Records the Town has not published', `${base}/records/`],
    ] },
    { title: 'Tools and rights', links: [
      ['Fiscal impact statement helper', `${base}/fiscal-impact-helper/`], ['Resolution builder', `${base}/resolution-builder/`], ['Know your rights (ICE)', `${base}/know-your-rights/`], ['Weather and warnings', `${base}/weather/`],
    ] },
  ] },
]

// Shown under the search field before anything is typed. These repeat pages that
// have their place above, so they come after GROUPS, where the parity checks stop.
export const QUICK: Link[] = [
  ['Property taxes', `${base}/tax-bill/`], ['2027 budget', `${base}/tentative-2027/`], ['Employee pay', `${base}/payroll/`], ['Board votes', `${base}/meetings/`],
]

// One page is left out of the menu on purpose: a small surprise. A leaf in the
// footer of every page leads to it, and search finds it. scripts/verify-menu.mjs
// checks that it stays out of the menu and can still be reached.
export const HIDDEN_PAGE = '/cannabis/'

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const normalize = (p: string) => (p.endsWith('/') ? p : `${p}/`)
/** A menu link's page: its path without the site's base or an anchor. */
export const routeOf = (href: string) => normalize((base && href.startsWith(base) ? href.slice(base.length) : href).split('#')[0] || '/')

export type Page = { label: string; href: string; topic: Topic; section: Section }
export const PAGES: Page[] = GROUPS.flatMap((topic) => topic.sections.flatMap((section) => section.links.map(([label, href]) => ({ label, href, topic, section }))))
/** Where a page sits in the menu; undefined for the home page, the search page and a page that isn't in it. */
export const placeOf = (pathname: string | null): Page | undefined => PAGES.find((p) => !p.href.includes('#') && routeOf(p.href) === normalize(pathname || '/'))
