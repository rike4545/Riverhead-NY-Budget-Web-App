# Riverhead, NY Budget Live

**The budgets, taxes, payroll and Town Board decisions of Riverhead, New York,
explained in plain English, with every figure traced to an official record.**

An independent, unofficial project for residents of the Town of Riverhead, in
Suffolk County on Long Island. It reads the Town's own budgets, audits, payroll and meeting records,
and New York State's open data, and sets them out so anyone can check a
number and see where it came from.

**[Open the site](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/)** ·
[Search the records](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/search/) ·
[Estimate your Town tax](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tax-bill/)

[![Deploy to GitHub Pages](https://github.com/rike4545/Riverhead-NY-Budget-Web-App/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/rike4545/Riverhead-NY-Budget-Web-App/actions/workflows/deploy-pages.yml)
[![Quality gate](https://github.com/rike4545/Riverhead-NY-Budget-Web-App/actions/workflows/quality-gate.yml/badge.svg)](https://github.com/rike4545/Riverhead-NY-Budget-Web-App/actions/workflows/quality-gate.yml)

<p>
  <img src="docs/images/home-desktop.jpg" alt="The home page on a desktop screen" width="70%">
  <img src="docs/images/home-phone.jpg" alt="The home page on a phone" width="26%">
</p>

## What you can do with it

| If you want to | Start here |
| --- | --- |
| Estimate the Town part of your property-tax bill | [Your property taxes](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tax-bill/) |
| See the 2027 budget the Board adopted, and what changed | [The 2027 budget](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tentative-2027/) · [What changed from 2026](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/what-changed/) |
| See what the Town spends, and whether it grew faster than prices | [Spending by year](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/spending-by-year/) · [Adjust for inflation](#adjust-for-inflation) |
| See what each Board member voted for, and what it cost | [Board votes](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/meetings/) · [Cost of Board decisions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/fiscal-impact/) |
| See who holds office, until when, and how many meetings they miss | [Elected officials and their terms](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/town-history/) · [Board attendance](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/board-attendance/) |
| Look up what Town employees were paid, 2018–2025 | [Employee pay and overtime](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/payroll/) · [Top earners](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/top-earners/) · [Pay and inflation](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/pay-and-inflation/) |
| See who has held a Town job since 2009, and the vote behind each promotion | [Titles and promotions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/job-history/) |
| Check the Town's savings, debt and credit rating | [Savings and reserves](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/reserves/) · [Projects and borrowing](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/capital-debt/) · [Capital spending](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/capital-spending/) · [Credit rating](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/credit-rating/) |
| Follow what is planned for the Town's land | [Paid parking downtown](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/downtown-parking/) · [Town Square](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/town-square/) · [Train station project](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/train-station/) · [EPCAL](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/epcal/) |
| See how your district voted, and who funds campaigns | [Election map](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/election-map/) · [Campaign finance](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/campaign-finance/) |
| Read the original documents, or ask for one that isn't published | [Original documents](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/sources/) · [Records the Town has not published](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/records/) |

The site menu sorts 112 pages into nine topics: **Taxes**, **2027 budget**,
**Finances**, **Spending**, **Pay and staff**, **Town Board**, **Land and
projects**, **Elections** and **Help**. Each topic has its own colour, in the
menu, behind its pages' titles and in both apps. The menu's search finds a page
by what it is about: "apartments" finds the train station project. [Every
page](#every-page) below says what each one covers.

<p>
  <img src="docs/images/epcal-desktop.jpg" alt="The EPCAL page: where the Town's Calverton land stands" width="70%">
</p>

## How the figures are kept honest

- **Every figure traces to an official record.** Pages quote the Town's
  budgets, audits, minutes and agenda packets, and link to them. Where a record
  is missing, the figure is left blank and the page says why.
- **The build checks itself.** More than 100 scripts in `web/scripts/verify-*.mjs`
  compare the built pages with their records: dollar figures, votes, quotes,
  links and data freshness. A misread number they catch fails the build instead
  of reaching a page.
- **Unofficial material is labelled.** Forecasts, this site's own readings and
  machine transcripts say so in words, and news reports are cited as news.
- **Corrections are public.** The [changelog](#changelog) says which figures were
  wrong and what they are now.
- **Plain English and access.** Pages are written for residents and tested
  against WCAG 2.2 AA at phone and desktop widths. The contrast of text and
  buttons is measured in light and dark mode, in both of the site's color schemes.

## The apps

- **iPhone:** [Riverhead NY Budget App on the App Store](https://apps.apple.com/us/app/riverhead-ny-budget-app/id6751372951).
  It has native screens for the budget, taxes, payroll, campaign finance and
  capital projects, and tools of its own, such as a toolkit for speaking at
  public hearings and a Town Board scorecard. It also opens this site's pages.
  Code: https://github.com/rike4545/Riverhead-NY-Budget-iOS-App
- **Android:** a native app in Kotlin and Jetpack Compose is being built and is
  not published yet.
  Code: https://github.com/rike4545/Riverhead-NY-Budget-Android-App

Both apps copy most of their figures from the files this repository builds.
`shared-data/manifest.json` lists which file goes to which app.

---

## Every page

These are the pages in the site menu, in the menu's order. The menu, the home
page's topics, each page's colour and the "More in" list at its end all read one
file, `web/lib/site-menu.ts`.

### Taxes

**Your taxes**

- [Your property taxes](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tax-bill/): the Town's part of your bill at the 2025, 2026 and adopted 2027 rates, from your home's value and any exemptions. County, school, fire and library taxes are billed separately and are not in it.
- [Where your Town levy goes](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/taxpayer-impact/): how the 2027 Town tax levy divides among the funds, and what each fund pays for.
- [Assessment roll](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/assessment/): what property in the Town is worth, by kind, with exemptions, home values and what changed between the Assessor's 2026 tentative and final rolls. Town-wide totals only, never a single property.
- [Population and tax base](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/community/): population, the tax base, the largest taxpayers, and the assessment disputes that shift costs from one property to another.

**Limits and breaks**

- [Property-tax cap](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tax-cap/): how the State's levy limit is worked out, what an override does, and Riverhead's audited record.
- [The tax-cap letter, checked](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tax-cap-letter/): the October 2026 letter in which Suffolk supervisors asked Albany to loosen the cap: what it asks, where it is strong, what it leaves out, and Riverhead's own record.
- [A 0% or 1% levy for 2027](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/zero-percent-2027/): what a 1% increase in the 2027 town-wide levy, or none, would have taken, next to the 1.73% the Board adopted.
- [IDA tax breaks](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/ida/): the Riverhead Industrial Development Agency's projects, 2017 to 2024: the taxes each was spared, what it paid instead, the jobs reported against those promised, and whose taxes they were.

**Household budgets**

- [Energy bills and Albany](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/energy-bills/): what the State Comptroller's December 2026 report *Shock to the System* found about utility bills, the figures for LIPA and National Grid customers, this site's suggestions for the Legislature, and help paying a bill.
- [Optimum cable franchise and Verizon](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/cable-franchise/): what the Town's 2016 agreement with Optimum provides and brings in, when it comes up for renewal, and whether a competitor could come in.
- [Social Security and Riverhead](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/social-security/): the 2026 Trustees Report's conclusion, what a 22% cut in late 2032 would mean for the 6,783 local households that get Social Security, and what a higher payroll tax would cost the Town.

### 2027 budget

**The budget**

- [The 2027 budget](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tentative-2027/): the adopted budget beside the Preliminary, the Supervisor's Tentative and the 2026 budget; then the Tentative against this site's own projection, fund by fund, and what departments asked for.
- [What changed from 2026](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/what-changed/): what the 2027 adopted budget changes from 2026, with links to the records.
- [Budget amendments](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-amendments-2027/): the six amendments the Board adopted on October 20, 2026, line by line: the higher revenue estimates beside past collections, the equipment moved to savings, and what they mean for a tax bill.
- [Where the money goes (flow chart)](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-flow/): the adopted budget in one picture, from each kind of revenue, through the funds, to what it pays for.
- [How the budget is adopted](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-adoption/): what the Board changed in every Tentative since 2005, whether it did so before or after the public hearing, and whether it voted to adopt the result.

**Forecasts and what-ifs**

- [2027 forecast](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/predict-2027/): two predictions this site made before the vote, set against the budget the Board adopted.
- [Three-year outlook, 2028 to 2030](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/three-year-outlook/): this site's own projection of the General Fund: what today's services would cost, how far a 2% levy increase goes, and sliders to change the assumptions. It is labelled unofficial. A gap in it is a budget question, not a forecast deficit: 2024 and 2025 ended $4.3 million and $7.2 million better than budgeted.
- [Ways to cut 2027 spending](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/spending-reduction-2027/): how the retirement incentive and sourced line trims could have closed the gap between this site's forecast and the tax cap.
- [Try your own budget](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/scenarios/): close that gap yourself, with your own mix of trims, buyout savings, new revenue and reserves.

**Neighboring towns**

- [Brookhaven's 2027 budget](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/brookhaven-2027/): Brookhaven's Tentative beside Riverhead's: savings used, growth, the levy, garbage fees and what each budget book tells residents.
- [Southold's 2027 budget](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/southold-2027/): Southold's Tentative beside Riverhead's, with Brookhaven alongside: savings, the tax cap, police, revenue estimates and garbage charges.

### Finances

**Money in and out**

- [Revenue](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/revenue/): every revenue stream in every fund, 2018 to 2027: what each was estimated to bring in, and what it did.
- [Grants](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/grants/): grants and State and federal aid received since 2018, and each grant the Board accepted since 2025 with its award and the Town's share of the cost.
- [Budget by fund](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/funds/): every operating fund, down through departments and spending categories to 848 account lines, tied to the 2026 adopted budget and set beside 2027. Each fund has a page of its own. The Highway Fund's compares its two overtime lines: the one for snow is budgeted every year and almost never used, while the one for repairs runs over.
- [General Fund](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/general-fund/): the Town's main fund, year by year from 2005 to 2027: spending, tax levy, other revenue and savings used.
- [Compare budgets](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/compare/): what the Board budgeted for each fund, 2020 to 2027, sortable by the biggest changes.

**Savings and debt**

- [Savings and reserves](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/reserves/): the five kinds of fund balance, the Town's own reserve rules beside its neighbors', what the Board has already committed, and one way to use what is left, once.
- [How savings were used](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/fund-balance-draws/): every 2026 resolution that spent savings, and what it paid for.
- [Projects and borrowing](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/capital-debt/): every bond and note the Town owed at the close of 2025, the $66.4 million of borrowing the Board has approved that isn't in bonds yet, the repayment schedule through 2053, and what a new borrowing would cost at each law firm's prices.
- [Capital spending, 2019 to 2025](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/capital-spending/): seven years of the Capital Projects Fund, $41,503,945, reconciled to the audits: what it bought, who paid, why it ran below zero, how the first reports to the State differ, and what 13 finished projects cost. No published record gives spending for every project, and the page has the request that would get it.
- [Credit rating](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/credit-rating/): Riverhead's Aa2 beside Brookhaven's AAA and other Suffolk towns, the State Comptroller's fiscal stress score, and steps that match what the rating agencies weigh.

**Results over time**

- [Financial health](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/analytics/): where the Town stands, what changed, what could happen next and what the Board controls, with links to the evidence.
- [Fiscal history, 2007 onward](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/fiscal-history/): the General Fund's budgets since 2007, recent actual results and the latest debt, each labelled with what it measures and how far back it goes.
- [Annual financial report](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/annual-report/): what happened with the money in 2025: the independent audit's General Fund result, and the Town's own report for all 14 funds, against the two years before and the budget.

### Spending

**The whole Town**

- [Spending by year](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/spending-by-year/): what the Town spent each year since 2018 and has budgeted since, as one chart. Pick a year, sort the money by service, by what it bought or by fund, and open any part to see its history. With the inflation button on, it shows that spending rose 24% from 2018 to 2025 while prices rose more.
- [Spending by service](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/programs/): every budget from 2023 to 2027 regrouped into the seven services the State's account system says the Town performs, with pension and health costs counted and fees earned back. The lines for 2019 to 2022 do not add up to those budgets' own totals, so those years are left out.

**Police, ambulance and roads**

- [Police spending and crime](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/police-crime/): what the Town budgets for police, next to the Index Crime the department reports to the State.
- [School resource officers](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/school-resource-officers/): who pays for the two police officers in the schools, and every way of paying that has been proposed.
- [Ambulance funding](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/rvac-funding/): the Ambulance District's taxes and medical billing, its contract with the Riverhead Volunteer Ambulance Corps, the 2026 changes, and how the new headquarters would be paid for.
- [Road spending](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/road-spending/): what Riverhead spends on each mile of road it maintains, against every other town in Suffolk.

**Against the budget**

- [Budget vs. actual spending](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-accuracy/): lines where the plan and the cost drift apart: flags researched one by one, lines over budget three years running, lines never used, and year-by-year checks for 2023 to 2025.
- [Budget changes the Board approved](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-changes/): every resolution adopted in 2026 that changes a Town budget, totalled by where the money came from: savings, borrowing, grants and aid, or fees. It updates itself when a meeting's records arrive.
- [Budget reconciliation](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-reconciliation/): the 2026 adopted budget beside the same budget with every adopted budget resolution applied, line by line, and the resolutions that may need a second look.
- [Unusual spending patterns](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/outliers/): yearly swings of at least 20% and $100,000 in any of the 19 funds since 2020; patterns across funds, such as revenue beating its estimate every year since 2021; and what electricity, fuel, supplies and other recurring needs have cost since 2018. A flag is a place to start asking, not a finding.
- [Department efficiency](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/department-efficiency/): what each department costs a day, a month and a year, and how 84 departments and cost centers compare on spending, growth, cost per resident and distance from budget, with questions for a review and survey kits to print. Anything a department enters about its own service stays in that browser.

**Contracts and lawyers**

- [Contracts and bids](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/contracts/): 2026 resolutions that award or extend a bid, buy equipment, change a construction contract or hire a firm, with the vendor and amount in the resolution's own words.
- [Legal costs](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/legal-costs/): outside lawyers, the Town Attorney's office and claims against the Town, 2018 to 2027, and the Board's votes on counsel and settlements.
- [Regional CPF counsel](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/regional-cpf-counsel/): the shared Community Preservation Fund lawyer that a 2024 State law requires, the contract the Board tabled on November 5, 2026, and what it could cost Riverhead.

### Pay and staff

**Pay**

- [Employee pay and overtime](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/payroll/): what each employee was paid in each year, 2018–2025, and, for anyone you choose, every job, date and kind of pay. It also has the salaries the Board set for 2025 and 2026, every raise between them, and what New York law makes public and protects. Other tabs cover overtime and staffing, payments for unused leave and police pay steps.
- [Top earners and overtime](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/top-earners/): how many people the Town paid $100,000 and $200,000 or more, how much of it was overtime and buy-outs, and how Riverhead compares with Newsday's 2025 count of Long Island's towns and cities.
- [Pay and inflation](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/pay-and-inflation/): whether raises for Town jobs have kept up with prices, and with raises at private companies, since 2019 and since 2009. Look up any 2026 salary by job, or by person back to their first salary on file. Also whether the Town is saving money by it, the raises proposed for 2027, pay by the hour, every step on the pay scales, and what the contracts through 2030 need to keep up.
- [Management pay and benefits](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/management-compensation/): the December 2025 vote that made health premiums fully Town-paid for four appointed positions, and the raises two of them got three weeks later.
- [Supervisor's office pay compared](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/supervisor-office-pay/): the 2026 salaries of five roles in the Supervisor's office, beside the same roles in Southampton, Southold, Smithtown, Huntington and Brookhaven, each from that town's own records.

**Benefits**

- [Elected officials and pensions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/officials/): elected officials who also collect a New York State public pension. It is legal, and public money either way.
- [Fringe benefits](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/fringe-benefits/): the yearly allowance every elected official, and a few managers, gets on top of salary: who gets it, how inflation sets it, and why no budget line shows it.
- [2026 retirement buyout](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/buyout/): the final terms for each of the three unions, who could take it, what each retiree is paid, and the likely savings.

**Jobs**

- [Titles and promotions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/job-history/): who has held which Town job since 2009, with the day each began, the vote behind it and the pay. Look up a person or a job, or list one year's promotions, departures or summer and temporary jobs.
- [Town jobs and staffing](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/workforce-by-title/): how many people hold each job title and work in each department, 2022 to 2025.
- [Organization chart](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/workforce-by-title/#organization): the offices residents elect, the departments the Board oversees, and the job titles in each.
- [Information and budget officers](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/information-and-budget-officers/): what a public information officer and a budget officer do for residents, how East Hampton and Brookhaven fill the two jobs, what East Hampton's deficits cost it, and where Riverhead stands now that both are open.

### Town Board

**Votes and meetings**

- [Board votes](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/meetings/): each resolution's outcome, each member's vote, the official record on file and the matching fiscal impact statement. Meetings link to the Town's video and to the volunteer transcripts at riverheadtranscripts.org. Where this site has made its own transcript, each vote links to the moment the resolution is read out, and the transcript can be searched.
- [How each member votes](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/board-votes/): how each member voted when the Board did not agree, and how often each pair voted alike, since January 2025.
- [Board attendance](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/board-attendance/): how many meetings each member has missed, by term and by year since 2015, and what an absence changes.
- [Cost of Board decisions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/fiscal-impact/): each resolution's Fiscal Impact Statement next to a realistic reading, and every dollar figure the resolution states. It lists the statements that contradict themselves or the budget table the Board adopted, and shows who signed the forms.

**People in office**

- [Elected officials and their terms](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/town-history/): everyone in elected Town office now, when the term ends and when the seat is next on the ballot, and who has held the Supervisor's and Council seats since 2004.
- [Supervisor's promises](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/supervisor-promises/): what Supervisor Jerry Halpin promised and says is done, checked against the Town's votes, budgets and resolutions.
- [State of the Town addresses](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/state-of-the-town/): why these speeches matter, what the law asks for, what each Supervisor since 2010 did, and what the Town's records show the swearing-in ceremonies cost.
- [Following how the Town is governed](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/governance-accountability/): a framework for following the Town's priorities: eight areas, the measures that would show progress, and a suggested first-year reporting schedule.

**Keeping residents informed**

- [A 90-day communications plan](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/communications-plan/): this site's own proposal for making Town news regular and easy to find, beside what the Town does now: its newsletter, news page, email alerts and the budget lines for public information since 2019.
- [Open Meetings Law](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/open-meetings/): what the law requires of the Town Board and the Town's other boards, how the Board's own rules compare, what the records show, and what residents can do.
- [Officials on social media](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/official-social-media/): when an official's account counts as the government speaking, after the Supreme Court's 2024 ruling, and what a blocked resident can do.
- [Is the Town's website accessible?](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/town-website/): a federal rule gives Riverhead until April 26, 2028, to make its website work for people with disabilities. What a test of 33 of its pages, 15 documents and 57 meeting recordings found in December 2026, how to fix each fault, and who can. The [test results](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/data/town-website-test.json) are there to download.

### Land and projects

**Downtown**

- [Town Square project](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/town-square/): what the land cost and what the Town sells it back for, the lease, the pending tax-break application, the schedule to 2030, and the effect on the Town's savings.
- [Paid parking downtown](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/downtown-parking/): the draft plan to charge for three downtown lots that the Board reviewed on December 17, 2026. A map tool prices a visit. The page sets out the benefits and drawbacks, shows that the draft's occupancy figures match a one-day count from July 2018, and gives this site's suggested steps.
- [Train station project](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/train-station/): the Town-owned parking lot across from the station: what has been tried since 1997, where the 2026 request for developers stands, and what to ask before a deal is signed.
- [Downtown Pattern Book](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/pattern-book/): what the 2021 design guide asks for, why it never went into the zoning code, and why that may be a hard sell now.
- [Downtown Arts District](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/arts-district/): the arts overlay district adopted in 1997: what it allows, the 2003 plan's proposals to widen it, options for doing so, and research on the arts and community life.

**Elsewhere in Town**

- [EPCAL at Calverton](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/epcal/): the failed $40 million sale and the lawsuit, what the land earns and costs now, the plans on the table, and what the record suggests weighing before the next deal.
- [New Justice Court at 200 Howell](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/justice-court/): the plan to move the court into the former Town Hall: the $6.5 million in bonds the Board authorized, what has not happened yet, and grants that could help.
- [The former armory and the YMCA](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/armory/): what the State law signed in December 2026 allows, the State's $2 million grant for child care there, what the Town has agreed with the YMCA so far, and what it means for taxpayers.
- [WoodSpring Suites rezoning](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/woodspring-hotel/): the 122-room extended-stay hotel proposed between the two Tanger centers. Five questions residents ask about the Board's resistance, each answered from the record, and what would settle them.
- [Roads that could flash flood](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/flash-flood-roads/): the ten places the Town's 2024 plan says flood again and again (eight of the nine we could map run beside farmland), and 17 more from official records and news reports. A check of every public road, what basins to catch the water would cost at local prices, cheaper ways to cut the flooding, and who could pay.

**Plans and housing**

- [Comprehensive Plan tracker](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/comprehensive-plan/): the main recommendations of the 2024 plan, each checked against Town Board resolutions: what became law, what is under way and what shows no action.
- [2003 and 2024 plans compared](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/comprehensive-plans/): the two long-range plans side by side, subject by subject, in their own words.
- [Community Housing Plan](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/housing-plan/): the State law that lets the five Peconic Bay towns set up a community housing fund, why Riverhead has none, and what one might raise.
- [Vacant homes in Riverhead](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/housing-vacancy/): the State Comptroller's December 2026 report on vacant housing stops at the county line. The same figures for Riverhead, its hamlets and the other Suffolk towns, worked out from the same Census tables, and what the Town can do about empty homes.

**Open space**

- [Community Preservation Fund](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/community-preservation-fund/): what the 2% tax on property sales has raised, what the fund owes, the State Comptroller's audit, and why the revenue swings.
- [Preserved land](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/preserved-land/): every farm whose development rights have been bought or restricted: who holds them, how many acres, and when.
- [Transfer of development rights](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tdr/): how a builder buys extra room by paying a farmer not to build: where credits come from and can be used, what one costs, and the Walmart expansion on Route 58.

### Elections

**Results**

- [Board election results](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/board-elections/): the votes that put each current member in office, beside the Town's population and registered voters.
- [Election map](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/election-map/): how each of the 22 election districts voted in fifteen contests from 2013 to 2026, with any two candidates compared, every Supervisor race since 2013, and turnout.

**Candidates**

- [2026 candidates](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/candidate-watch/): who was on the November 3, 2026 ballot, the unofficial Supervisor result, and each candidate's links and platform in their own words.
- [Candidates' proposals, costed](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/candidate-cost-benefit/): each stated proposal in the 2026 Supervisor race, with a benefit, a cost and a tradeoff. It endorses no one.
- [Running for Town office](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/run-for-office/): who may run, the seven seats on the November 2027 ballot, how many signatures a petition needs, and the dates from petition to Election Day.

**Money and law**

- [Campaign finance](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/campaign-finance/): pick any of the 13 elected officials, either town party committee or anyone who has left the Town Board since 2019, and see what their campaign raised, who gave it and what it still owes. Their donors and each year's reports are read live from the State. The page also sets the 2026 Supervisor race's money beside its votes, and folds the rest: a table of every committee, the committees open on the State's list, the County's contribution limits, how to read a filing, and donors matched by name with the Town payroll.
- [Donation map](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/donation-map/): where the itemized contributions to each official and party committee came from, by ZIP code and year. No names or addresses.
- [Election law case](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/election-law-case/): what the Town spent fighting New York's even-year election law before it withdrew.

### Help

**New here**

- [Start here](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/guide/): a plain-English guide to every tool, and a 30-second budget primer.
- [Guided tour](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/explore/): thirteen stops, from "what is the budget?" to the raw data.
- [Questions residents ask](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/answers/): 24 questions, each with a real figure and a link to the page that shows the work.
- [Accessibility of this site](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/accessibility/): what the site does to work for people with disabilities, what a reader can change, what still falls short, and how to report something that doesn't work: with the form or the email address on [the support page](https://rb98.xyz/index.html#support), and no account.

**Explained**

- [Glossary of terms](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/glossary/): 112 budget, tax, debt, pay and Town Board words, each in a sentence or two, and the words the State's budget website uses for the same things.
- [How the Town's books work](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/accounting-basics/): separate funds, three ways of counting, the five tiers of fund balance, and the path a budget dollar takes.
- [Budget best practices (GFOA)](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/gfoa/): this site scored against the Government Finance Officers Association's criteria for a good budget document, which take effect in 2027. On its own reading it earns 137 of 200.

**Sources and records**

- [Original documents](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/sources/): every Town document the site reads, with its fingerprint and a link to the original.
- [Downloads](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/downloads/): budgets, pay, votes and year-end results as spreadsheets (CSV) or JSON, and three ready-made research packets.
- [How to check a figure](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/evidence/): how the site labels official figures, its own calculations and its forecasts.
- [Data quality and freshness](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/data-quality/): how current each source is, and what the site checks before it publishes.
- [Records the Town has not published](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/records/): records this site looked for and did not find, a ready Freedom of Information Law request for each, and the deadlines the Town has to meet.

**Tools and rights**

- [Fiscal impact statement helper](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/fiscal-impact-helper/): for Town staff preparing a Board resolution: pick the department and the accounts, check that the entries balance, and print the Town's form filled in.
- [Resolution builder](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/resolution-builder/): for Town staff drafting a resolution in the Town's own layout. It checks for blanks and for a budget table that doesn't balance, prints, copies and downloads a Word file, and keeps the draft in that browser only.
- [Know your rights (ICE)](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/know-your-rights/): your rights if immigration agents come to your home, your job or your car, New York's 2026 protections, and Long Island phone numbers.
- [Weather and warnings](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/weather/): the National Weather Service's warnings for Riverhead, what each could do and what to do about it, then the weather now, the next twelve hours, the week ahead and the water, asked for when the page opens. Also what snow costs the Town. The line under the weather at the top of every page leads here.

To find the checks that cover a page, look for its address in the scripts, for
example `grep -l "downtown-parking" web/scripts/verify-*.mjs`. Many pages built
from research keep the passages they quote in `etl/data/`, and their check
compares the page with those passages.

---

## Search

[Search](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/search/) covers
the site's own pages and about 17,700 records. On December 23, 2026 those were
848 budget lines, 1,228 employee pay records, 345 authorized salaries, 2,332
Town Board votes, 19 funds, and 12,780 pages from 135 financial documents. The
counts grow as the pipeline adds records.

- A topic ("reserves", "tax cap", "buyout") opens with the page on this site
  that explains it, above the records.
- Document pages are searched by their full text, not just their first
  lines.
- A misspelled word that matches nothing is read as the nearest word in the
  index, and the page says so. Plurals match their singular.
- A date ("September 15") finds that meeting's votes. A job title finds the
  people who hold it.
- Votes say who voted no or abstained, and 2026 salaries say who got a raise
  or a promotion.
- `web/scripts/verify-search.mjs` runs these searches on every build, and
  fails if a page in the site menu can't be found as a page.

There is also an optional AI answer mode. The site has no server, so there is
nowhere safe to keep a shared API key. Instead, a reader pastes their own
OpenAI key, which is kept in that browser tab only (`sessionStorage`) and cleared
when the tab closes. The answer is built only from the
most relevant search records, and it cites them by number, so every answer
can be traced to a real record.

### Holiday decorations

On a holiday the site decorates itself: a string of lights, candles or flowers along the
top of every page. Each holiday has its own days, about 74 in a year. Christmas and New
Year's begin the day before, Jewish holidays run from sundown to sundown in Riverhead, and
the season's greetings fill the days between them from December 1 to January 7. Nothing
goes up on Yom Kippur or Memorial Day.

The first time you see one, a small card asks how much decoration you would like: **Full**,
**A little** (a few in the corner, and nothing moves) or **Off**. The answer goes for the
drawing of Riverhead's weather too. It asks once. To change your mind, use [Display
settings](#display-settings), or the icon beside the leaf at the foot of the page.

There is a surprise in the search box too. Type `/festive` on any page and press Return.
The command disappears, the decorations go around the search box as well, and a note says
what they are. They stay up while you look around, until you type `/festive` again or close
the tab. When holidays overlap, `/festive` shows one, then the next. When none is on, it
shows the next one coming.

Each one also has its own command, at any time of year. Capitals, spaces, dashes and
accents don't matter.

**Season's greetings for Riverhead's communities**

| Greeting | Type | In 2026 | What goes up |
| --- | --- | --- | --- |
| Everyone in Riverhead | `/greetings` | December 1 to January 7 | an ornament from each of eight traditions, and "happy holidays" in 15 languages |
| Christmas in Polish Town | `/polishtown` | December 24 to January 6 | paper stars, roosters and glass ornaments |
| Navidad | `/navidad` | December 16 to January 6 | cut-paper banners, piñata stars and poinsettias |
| Ukrainian Christmas | `/ukrainianchristmas` | December 24 to January 7 | sheaves of wheat, eight-pointed stars and braided bread |
| Kwanzaa | `/kwanzaa` | December 26 to January 1 | the seven candles, with the right number lit each day |
| Diwali | `/diwali` | around November 8 | marigolds, mango leaves and clay lamps |

**Federal holidays**

| Holiday | Type | In 2026 | What goes up |
| --- | --- | --- | --- |
| New Year's Day | `/newyear` | January 1 | party hats, stars and clocks at two minutes to midnight |
| Martin Luther King Jr. Day | `/mlk` | January 19 | doves and bells |
| Presidents' Day | `/presidentsday` | February 16 | cherries and three-cornered hats |
| Memorial Day | `/memorialday` | May 25 | poppies, which hold still |
| Juneteenth | `/juneteenth` | June 19 | bursting stars and pennants |
| Independence Day | `/july4` | July 4 | bunting and fireworks |
| Labor Day | `/laborday` | September 7 | hard hats, wrenches and gears |
| Columbus Day | `/columbusday` | October 12 | compasses and oak leaves |
| Veterans Day | `/veteransday` | November 11 | red, white and blue stars |
| Thanksgiving | `/thanksgiving` | November 26 | pumpkins, turkeys, corn and leaves |
| Christmas | `/christmas` | December 25 | colored lights |

**Jewish holidays**, each from sundown the evening before

| Holiday | Type | In 2026 | What goes up |
| --- | --- | --- | --- |
| Tu BiShvat | `/tubishvat` | February 2 | almond blossom |
| Purim | `/purim` | March 3 | pennants and three-cornered cookies |
| Passover | `/passover` | April 2 to 9 | matzah, wine cups and spring greens |
| Lag BaOmer | `/lagbaomer` | May 5 | 33 small fires, for the 33rd day of the Omer |
| Shavuot | `/shavuot` | May 22 to 23 | flowers and wheat |
| Rosh Hashanah | `/roshhashanah` | September 12 to 13 | apples, honey and pomegranates |
| Yom Kippur | `/yomkippur` | September 21 | one still candle |
| Sukkot | `/sukkot` | September 26 to October 2 | branches hung with fruit |
| Simchat Torah | `/simchattorah` | October 4 | Torah scrolls and flags |
| Hanukkah | `/hanukkah` | December 5 to 12 | the candles, with the right number lit each night |

**Eleven more that are not holidays**

| Type | What happens | What the note says |
| --- | --- | --- |
| `/tomcat` | an F-14 flies over the page, for the ones Grumman finished and tested at Calverton | where to see one: Grumman Memorial Park |
| `/snow` | it snows on the page for twelve seconds, whatever the weather | what the Town's budget sets aside for the real kind |
| `/midnight` | the New Year's ball drops while the last ten seconds are counted, and fireworks go off | how long until the new year, and the size of the budget that starts with it |
| `/duck` | the Big Duck walks along the foot of the page and leaves an egg | the Riverhead duck farmer who had it built in 1931 |
| `/history` | the "RB" at the top puts on a tall silk hat and tips it | the Suffolk County Historical Society, whose museum is on West Main Street |
| `/chamber` | the "RB" puts on a captain's cap made of cardboard, and three cardboard boats race | the Riverhead Chamber of Commerce, which runs the Cardboard Boat Race |
| `/halpin` | a gavel bangs | Supervisor Halpin calls the Town Board's meetings to order |
| `/kern` | a steamroller prints a strip of pictures | the steamroller printing Council Member Kern told residents about |
| `/merrifield` | pumpkins drop and smash | the pumpkin smash Council Member Merrifield reminded residents about |
| `/rothwell` | an ambulance drives by | the ambulance corps' building fund, which Council Member Rothwell spoke about |
| `/waski` | a bag hops along and picks up the litter | the clean-up day Council Member Waski reminds residents about |

The ball also drops by itself, at midnight on New Year's Eve in Riverhead, if you have a page
open and the decorations on Full. That takes five seconds. A hat stays on until you take it
off or close the tab. The last five are one for each member of the Town Board, all in the same
form. What each says is in the minutes it links, and the command stops on the last day of the
member's term. Neither the two groups nor the members have a part in this site.

`web/lib/holidays.ts` works the dates out for any year: the Jewish holidays by the Hebrew
calendar's own arithmetic, the federal ones by the law that names them, and Diwali by the
new moon. `web/scripts/verify-holidays.mjs` checks them against
[Hebcal](https://www.hebcal.com/holidays/), the Office of Personnel Management's
[list](https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/) and
[Drik Panchang](https://www.drikpanchang.com/festivals/lakshmipuja/festivals-lakshmipuja-timings.html).
Published dates for Diwali differ by a day in some years, so its note says "around". Jewish
fast days and days of mourning are left out, because they are not days for decorations. So
is Inauguration Day, a holiday only around Washington, D.C.

What each note says about Riverhead links its source, and is in
`web/lib/holiday-notes.ts`. The languages in the greeting for everyone are Spanish, one
for each ancestry of at least 150 people in the Census Bureau's estimates
(`web/public/data/communities.json`), and Hebrew for Temple Israel's congregation. To add a
holiday, give it a line in `web/lib/holidays.ts`, a note, a drawing in
`web/components/festive-shapes.tsx` and an icon in `web/components/FestiveDecorations.tsx`.

---

## Adjust for inflation

A dollar bought more in 2018 than it does now, so an old figure looks smaller than it was.
Every page that gives an earlier year's dollars has an **Adjust for inflation** button at
its top, and the switch is in [Display settings](#display-settings) on every page. It is
off until you turn it on, and then stays on from page to page.

- **What it adds.** Beside each earlier amount, what it comes to in 2026 dollars, after a
  "≈" sign. At the end of a passage, a line for the amounts in it: "In 2026 dollars: $2,500
  in 1989 is about $6,897." Charts over several years are redrawn in 2026 dollars and say so.
- **What it leaves alone.** The published figure always stays, because it is the one in the
  record. Amounts for 2026 and later, rates, percentages, assessed values, and any amount
  whose year the page doesn't make plain get nothing added.
- **The index.** The Consumer Price Index for All Urban Consumers in the New York area,
  which includes Suffolk County, from the U.S. Bureau of Labor Statistics
  ([series CUURS12ASA0](https://data.bls.gov/timeseries/CUURS12ASA0)). Each year is the
  average of its months. "2026 dollars" use January to November 2026.
- **To link to it,** add `?inflation=on` to a page's address.

The rules for finding an amount and its year are in `web/lib/inflation-find.ts`. The
browser, the build and `web/scripts/verify-inflation.mjs` all use that one set. Where a
page's year isn't in the words around an amount, `data-dollars="2024"` in its markup says
it, and `data-dollars="none"` marks amounts that shouldn't change.

---

## Display settings

The **Aa** button at the top of every page changes how the site looks on your device:

- **Appearance**: automatic, light or dark. Automatic is dark from sunset to sunrise in
  Riverhead, and whenever your device is set to dark. It changes while a page is open.
  `web/lib/sun.ts` works out the times, and `web/scripts/verify-sun.mjs` checks them against
  the U.S. Naval Observatory's [table](https://aa.usno.navy.mil/data/RS_OneYear).
- **Colors**: the site's own, or Riverhead's. Riverhead's are the navy, green and gold of
  the Town seal, as the Town's website shows it. The Town Board adopted a flag of green,
  blue and white with that seal on it in 1984 (Resolution 653, as
  [quoted by RiverheadLOCAL](https://riverheadlocal.com/2019/07/23/qa-on-a-riverhead-town-flag-refresh/)).
  No resolution found so far names exact shades. The site is not the Town's, so its own
  colors are the ones a new reader sees.
- **Text size**: three sizes.
- **Home page photos**: on or off. The top of the home page shows a different place in
  Riverhead each day, from the air. The photos are the U.S. Department of Agriculture's,
  from July and October 2024, and are in the public domain. Each has a caption. Turned
  off, none is downloaded. They start off for anyone whose browser asks to save data or
  for more contrast.
- **Riverhead's weather**: full, a little or off. "A little" keeps the drawing and stops it
  moving. The top of each page shows rain, snow, fog, clouds,
  sun or a clear night, whichever the National Weather Service last saw at Gabreski
  Airport, about five miles from downtown Riverhead. If that report is old, it uses the one
  from Brookhaven Airport, which is closer to Wading River. It also uses Brookhaven's when
  only that airport sees rain or snow, and says "nearby". Your browser asks
  [api.weather.gov](https://api.weather.gov/) itself, at most every 15 minutes, and nothing
  is drawn when there is no recent report. The drawing is pale and stays to the right of a
  page's title. It moves on the first page of a visit, for less than three seconds, and is
  still after that. Snow falls for just under five, on the first page or when it begins, and
  no flake comes to rest behind a word. The line under it gives the weather, or the most
  serious warning, and leads to
  [Weather and warnings](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/weather/).
  The setting gives the report, the time and the station, and turns both off.
- **Adjust for inflation**: on or off, as [above](#adjust-for-inflation).
- **Holiday decorations**: full, a little or off, with today's holiday or the next one.
  "A little" is a few in the corner, and nothing moves. These and the weather start off for
  the same readers as the photos.

To add a photo of your own, follow the note at the top of `web/lib/riverhead-photos.ts`.

---

## Data sources

This project uses publicly available records, including:

**The Town**

- **Financial Reports**, https://www.townofriverheadny.gov/206/Financial-Reports:
  the Tentative, Preliminary and Adopted Budgets, Budget Supplements, Annual
  Financial Reports and audited financial statements.
- **Town Board meeting records** from the Town's CivicClerk portal: minutes,
  agendas and agenda packets, including each resolution's Fiscal Impact
  Statement, and the Town's video of each meeting.
- **Gross Earnings reports** (payroll), the January salary resolutions, and the
  Assessor's 2026 assessment rolls.

**New York State**

- **State Board of Elections** campaign-finance disclosures (data.ny.gov).
- **Office of the State Comptroller**: Financial Data for Local Governments,
  fiscal stress scores, audits and reports.
- **Authorities Budget Office**: each industrial development agency's projects
  (data.ny.gov).
- **NYSDOT** Local Highway Inventory road mileage.
- **Division of Criminal Justice Services** Index crime counts (data.ny.gov).
- **Open Budget** ([openbudget.ny.gov](https://openbudget.ny.gov/userGuide.html)), the State's
  budget website: its User Guide's words, set beside this site's in the glossary.
- **State law**, quoted from the State Senate's text where a page cites it (Town
  Law, General Municipal Law, Public Officers Law, Election Law, Cannabis Law,
  Tax Law), and the
  **Committee on Open Government's** text of the Open Meetings Law and its
  advisory opinions.

**Suffolk County**

- **Board of Elections** results, turnout and contribution limits.
- **County GIS**: election districts and preserved farmland.

**Federal**

- **U.S. Census Bureau**: the 2020 Census count (redistricting data, table P1),
  the latest July 1 estimates (`web/public/data/census-pep.json`), which every
  per-resident figure divides by through `web/lib/population.ts`, ZIP code
  areas, and the American Community Survey's estimates of households with Social
  Security income and of the languages and ancestries people in the Town report
  (`web/public/data/communities.json`).
- **Social Security's trustees**: the 2026 annual report and their message to the
  public.
- **Federal Audit Clearinghouse**: the federal awards in the Town's audits.
- **U.S. Department of Agriculture**: the aerial photos on the home page, from its National
  Agriculture Imagery Program.
- **Bureau of Labor Statistics**: consumer prices in the New York area, asked for from the
  Bureau's own service each month. Years before 2017 come from the copy the St. Louis Fed
  publishes.

**Neighboring towns' own records**: budgets and salary schedules from
Brookhaven, Southold, Southampton, Smithtown and Huntington.

**Unofficial sources, labelled as such on the site**

- **[Riverhead Town Meeting Transcripts](https://riverheadtranscripts.org/)**, a
  volunteer project that transcribes the Town's videos with OpenAI Whisper. The
  site links to its pages and copies nothing from them; it reads the index page
  only to learn which meetings have a page.
- **This site's own transcripts**, made from the Town's videos with the
  open-source Whisper model (faster-whisper, `small.en`). Like the volunteer
  transcripts they can mishear names and figures.
- **OpenElections** and **Benjamin J. Rosenblatt's** compilation, for earlier
  elections by district, used only where their totals equal the County's.
- **News reports**, such as Newsday's 2025 payroll count, cited as news.

Pages built from research, such as Town Square, the Supervisor's promises
and credit ratings, cite each source inline.

---

## Important disclaimer

Riverhead Budget Live is an independent public-information project and is not affiliated with, endorsed by, or operated by the Town of Riverhead.

Financial information is derived from publicly available records and automated parsing systems. While every effort is made to improve transparency and accuracy, users should verify all figures, assumptions, and interpretations against official source documents before relying on them.

Analytics, projections, AI-generated explanations, and scenario modeling are informational tools only and should not be interpreted as official accounting, legal, or financial guidance. The Town employee donor matches and the unusual spending patterns surface disclosure context and statistical flags, not accusations of wrongdoing.

---

## Technology

- Next.js 15 (static export), React 18 and TypeScript, published on GitHub Pages
  by GitHub Actions. There is no server, and readers need no account.
- A Python 3.12 pipeline (PyMuPDF, pypdf, pandas, Beautiful Soup) that parses
  Town PDFs and reconciles them against the official Summary pages.
- Live queries in the browser to New York State's open campaign-finance data
  (data.ny.gov) and to the National Weather Service (api.weather.gov).
- A Content-Security-Policy on every page that lets only the site's own scripts
  and Google Analytics run, added after the build (`web/scripts/add-csp.mjs`,
  checked by `verify-csp.mjs`).
- Checks on the built site (`web/scripts/verify-*.mjs`) that hold its pages,
  figures, quotations, shared data files and source dates to their records.
- Browser checks with Playwright and axe-core on every pull request, with
  screenshots kept for review. `web/scripts/a11y-checks.mjs` holds every page to
  WCAG 2.2 AA as far as a browser can tell, in light and dark mode, at laptop and
  phone width: axe's rules, the contrast of all text and buttons, field outlines,
  a visible keyboard focus, and nothing past the edge at 320px. The others open
  every page as a reader on a later day, in another time zone and language, would,
  and work the menu, the campaign page, the weather, the weather page and the holidays.
  `web/scripts/audit-targets.mjs` measures tap targets when run by hand.
- Three ready-made research packets (ZIP), each with its list of sources and a
  checksum for every file.

### Run it yourself

```bash
# The site, at http://localhost:3000/
cd web
npm install
npm run dev

# Type check, build, and run every check on the built site
npx tsc --noEmit && npm run verify:quiet

# The data pipeline needs Python 3.12 or later. From the repository root:
pip install -e .
for t in etl/test_*.py; do python3 "$t" || break; done
```

The data the pages need is in the repository, so the site runs without the
pipeline.

---

## Repository layout

```text
web/                  Next.js public dashboard (static export to GitHub Pages)
web/lib/site-menu.ts  The menu: every page, its label and its topic
web/public/data/      Parsed datasets the pages read, regenerated by the pipeline
web/scripts/          Checks on the built site, and the copy of data to the apps
etl/                  Financial document ingestion and normalization pipeline
etl/data/             Committed source inputs (payroll CSVs, salary schedules,
                      AFR and Budget Supplement PDFs, meeting-minutes text) and
                      the passages that research pages quote
shared-data/          Which data files the iPhone and Android apps take from here
docs/                 Planning notes, the improvement backlog and these pictures
.github/workflows/    The automated pipeline, release watcher and checks
.claude/              Agents, skills and reference checklists for Claude Code
CLAUDE.md             Working rules for Claude Code in this repository
CONTEXT.md            Where the work stands, for whoever picks it up next
DESIGN.md             The design brief: type, colour, layout, access and words
supabase/             An early database design that nothing uses
```

---

## The automated data pipeline

The site keeps itself current. Eight GitHub Actions workflows do the work
(times are UTC):

| Workflow | When | What it does |
| --- | --- | --- |
| **Deploy GitHub Pages** (`deploy-pages.yml`) | Every push to `main`, and on demand | Re-parses every financial-report PDF. Rebuilds the budget stages, General Fund history, adoption record, department requests, Preliminary and Supplement lines, CPF results, Board attendance, top earners, search index, research packets and freshness stamp, then commits any data that changed. It then typechecks, builds, adds the Content-Security-Policy, verifies the output and deploys, waits for the new build to go live, and checks that key pages and data files load. A failed check stops the deploy, and the live site keeps its last good build. |
| **Parse Financial Reports** (`parse-financial-reports.yml`) | Mondays 09:00; daily at 09:00 and 22:00 in September–November | Nearly the whole pipeline: financial reports, budget lines, history and stages, year-end results, Supplements, pay, the 2027 projection, the buyout, police and crime, road spending, grants, preserved land, campaign finance, the election and donation maps, search and the CSV files. It rebuilds the meeting records from the sources already stored. Commits the results and redeploys. When the State lists a new open campaign committee for Riverhead, it opens an issue naming it. |
| **Sync Town Board Meetings** (`sync-meetings.yml`) | Twice a day, 12:30 and 23:30 | Re-checks CivicClerk minutes and agenda packets and the upcoming-meeting schedule. Re-parses votes, falls back to the agenda packet when the minutes omit them, and reconciles each meeting against its official sources. Records how the Board voted on the resolutions that pages are waiting for, and refreshes attendance, each meeting's video and its transcript links. Redeploys when anything changed. |
| **Transcribe Town Board Meetings** (`transcribe-meetings.yml`) | Weekly, Thursdays at 14:07, and on demand | Transcribes up to three meeting videos a run, newest first, with faster-whisper on the runner's CPU (about 15 minutes for a two-hour meeting). It finds the moment each resolution is read out, and finds them again in saved transcripts when a meeting's record changes. It checks the results, commits them and redeploys. |
| **Watch for budget releases** (`watch-budget-release.yml`) | Every 15 minutes, Sept 24–Oct 6; every 30 minutes, Nov 1–21 | Checks the Town's Financial Reports page for a budget document the site hasn't parsed yet, and starts a deploy the moment one appears. The check itself downloads nothing. It skips while a deploy is already running and limits how often it can start one. |
| **Update the price index** (`update-price-index.yml`) | Daily at 14:40 from the 11th to the 22nd | Asks the Bureau of Labor Statistics for the newest month of New York-area prices, which "Adjust for inflation" uses. Commits it and redeploys. It asks nothing once the month is in, and fails if the index falls more than two months behind. |
| **Draft Board Follow-ups** (`draft-board-followups.yml`) | After each meeting sync or financial parse, and on demand | When the Board decides something a hand-written page depends on, or acts on a topic that has one, a Claude agent drafts the change and opens a draft pull request for the owner to read. It never merges, and it stops at once when there is nothing new. |
| **Quality Gate** (`quality-gate.yml`) | Every pull request, and on demand | Checks ETL syntax, runs the pipeline's tests, rebuilds search and freshness data, and checks every external authority link. Then it typechecks, builds and verifies the output, and runs the browser checks. |

Three more workflows ask Claude to review a pull request, look for security
problems in it, or answer a comment that asks for it (`claude-review.yml`,
`claude-security.yml` and `claude.yml`). They do nothing unless the repository
has an API key or token saved.

Every page shows when its data was last refreshed.

### The scripts

All are in `etl/`. Most scripts that read an outside source keep the last good
file when it can't be reached, and the run shows a warning.

**Budgets and money**

| Script | Produces |
| --- | --- |
| `run_ingestion_safe.py` / `parse_all_pdfs.py` | Downloads every document on the Financial Reports page and extracts its text. A download that fails is tried three times; a document that still cannot be fetched keeps its last parse, and the run shows a warning naming it. `parse_financial_reports.py` is an older name for the same step |
| `watch_budget_release.py` | The release check: has the Town posted a budget document the site hasn't parsed? |
| `parse_subaccounts.py` | Fund → department → category → account line items, with 2020–2026 history |
| `parse_budget_history.py` | Each fund's appropriations and tax levy, 2020–2027 |
| `parse_budget_stages.py` | Fund-level figures for every Tentative, Preliminary and Adopted budget the Town has published |
| `parse_budget_adoption.py` | What the Board changed in each Tentative before adopting it, 2005 on |
| `parse_budget_requests.py` | What each department asked for, against what the budget officer recommended |
| `parse_general_fund.py` | The long-run General Fund history, adding each newly adopted year from the budget-stage data |
| `parse_preliminary_lines.py` | Every expenditure and revenue account in the 2027 Preliminary Budget book, which the Board adopted unchanged, tied to the Preliminary and Tentative Summary fund by fund |
| `parse_budget_supplement.py` / `parse_supplement_history.py` | Every Budget Supplement line, classified, with its multi-year history. The history script reads all eight committed Supplements (2020–2027) for every fund and writes the newest one's lines, outliers and run-rate trims; `web/scripts/verify-supplement.mjs` checks its figures against a second reading of the same PDFs |
| `parse_afr.py` | Actual year-end results for all 14 AFR funds |
| `parse_cpf.py` | Peconic Bay Community Preservation Fund results |
| `predict_2027.py` | The line-by-line 2027 projection |
| `parse_road_spending.py` | Highway spending per maintained mile for the ten Suffolk towns, from State Comptroller filings and NYSDOT's road inventory |
| `parse_police_crime.py` | Police spending next to reported Index crime. The State's figures are fetched at most weekly |
| `fetch_price_index.py` | New York-area consumer prices, a yearly average since 1950, for "Adjust for inflation" |
| `build_grants.py` | Grants and State and federal aid the Town received each year since 2018, by revenue account, from the State Comptroller's data, and each single audit's federal awards from the Federal Audit Clearinghouse. It stops if an audit's federal total differs from the Comptroller's. The award-by-award list (`grants-awards.json`) is hand-curated from Board resolutions |

**Town Board meetings**

`refresh_meeting_records.py` runs the first seven rows below in order. Always run
it, never one of those steps alone: running half the sequence once took 143
resolutions and their votes off the site.

| Script | Produces |
| --- | --- |
| `fetch_meetings.py` / `fetch_vote_packets.py` / `fetch_upcoming.py` | Meeting minutes, agenda packets when the minutes omit votes, and the meetings ahead. The Board's dates come from the Town's schedule page or, until it shows the year, from the resolution that set them |
| `parse_meetings.py` / `apply_vote_packet_fallback.py` / `reconcile_meeting_sources.py` | The voting record, every resolution and vote, checked against its official sources |
| `parse_fiscal_impact.py` | Each meeting's Fiscal Impact Statements and a corrected read, matched to resolutions by printed number, with the dollar figures each resolution states |
| `build_resolution_events.py` | What each adopted personnel resolution did: hires and pay, departures and board seats |
| `build_personnel_actions.py` | The personnel resolutions that name only a payroll file number, matched to the Town's roster, and every agreement with the Town's unions |
| `build_budget_ledger.py` | The 2026 adopted budget with every adopted budget resolution applied, line by line |
| `build_meeting_media.py` | Each meeting's video, its riverheadtranscripts.org page and this site's transcript, with vote times |
| `transcribe_meetings.py` | This site's Whisper transcript of a meeting video, and the moment each resolution is read out |
| `resolve_watched.py` | How the Board voted on each resolution a page is waiting for (`etl/data/watched-resolutions.json`), so the page changes with no one editing it |
| `agent_queue.py` | The Board decisions the drafting agent should work on |
| `build_board_attendance.py` | How many meetings and votes each Board member missed, by term and by year since 2015. Terms come from the hand-entered `office-terms.json`; the meetings from the voting record since 2025 and `etl/data/past-minutes` before that. It says so if someone votes who has no term on file |
| `build_vote_agreement.py` | Each contested resolution since 2025 and how often each pair of Board members voted alike |
| `analyze_consent_calendar.py` | The Board's unanimous-vote rate and other voting patterns |

**Pay and staff**

| Script | Produces |
| --- | --- |
| `parse_salary_schedule.py` / `parse_salary_2026.py` | The salaries the Board set each January, 2018 to 2026, and the raises from 2025 to 2026 |
| `parse_payroll.py` | Per-employee actual pay 2018–2025 (from slimmed CSVs in `etl/data/`) |
| `payroll_titles.py` | Read by the script above: the job each person held that year. The payroll report has no titles before 2022, and from 2022 it gives the title on file when it was made, which can be a later one |
| `build_job_history.py` | Every job each person has held since 2009, with the vote behind it and each year's pay, for `/job-history/` and the details on `/payroll/` |
| `job_records.py` | Read by the two scripts above and the next ones: every January salary list since 2009, and every vote since then that gave someone a job or changed their pay. `january_titles.py` reads four of the lists a second way, to check it |
| `build_top_earners.py` | Who the Town paid the most, counted the way Newsday counts it |
| `build_pay_and_inflation.py` | What each 2026 salary's job paid in 2019, and what each person first earned since 2009, from the Board's salary lists and the union contracts, with the pay proposed for 2027, the hours behind an hourly rate and the pay scales |
| `salary_rows_missed.py` | Read by the two list parsers: the rows they skip or misread, put right from `job_records.py`'s copy |
| `salary_draft_2027.py` / `pay_scale.py` | Read by `build_pay_and_inflation.py`: the draft 2027 lists and raises, and the civilian contract's steps and work weeks |
| `analyze_buyout.py` | Cost and likely savings of the 2026 retirement incentive |

**Elections, campaign money and land**

| Script | Produces |
| --- | --- |
| `build_campaign_filers.py` | Which campaign committees and candidate records are open for Riverhead on the State's list, and any that are new. It never reads the list's addresses or contact names |
| `build_campaign_reports.py` | Each committee's 2026 General Election reports from data.ny.gov, by report and schedule |
| `build_campaign_totals.py` | Each committee's stored figures: what it raised and who gave it, what it refunded and borrowed, its in-kind gifts, and what it still owed at its latest report. The rules match the page's live figures: money that moved in from the same person's other or earlier committee is not counted as raised |
| `build_donation_map.py` | Each committee's itemized contributions (Schedules A to C) by ZIP code and year. No names or addresses are kept |
| `build_election_map.py` | Riverhead's 22 election-district boundaries from the County GIS, each district's votes in the 2026 and 2025 general elections, every Supervisor race and each November's turnout since 2013. A candidate on several party lines is counted once |
| `build_preserved_land.py` | Riverhead's preserved-farmland parcels from the County GIS, with who holds the rights, acres, year and hamlet, never the address |

**The finished site**

| Script | Produces |
| --- | --- |
| `build_search_index.py` | The sharded search index |
| `export_csv.py` | The CSV downloads |
| `build_research_packets.py` | The three research packets on `/downloads/` |
| `write_meta.py` | The sitewide data-freshness stamp |

**Run by hand, when their source changes**

| Script | Produces |
| --- | --- |
| `build_contract_awards.py` | The `/contracts/` list of bid awards and agreements, from freshly downloaded agenda packets |
| `build_ida.py` | The Industrial Development Agency's projects, from the State's yearly data |
| `build_assessment_roll.py` | Town-wide totals from the Assessor's tentative roll (by May 1) and final roll (September). It writes nothing unless the parcel records add to the roll's own section totals. No owner, address or single parcel's value is kept. Needs `pdftotext` |
| `import_past_minutes.py` | The 2015 to 2024 Town Board minutes, cut down to the heading, who attended and the votes. It stops if a transcript's attendance list disagrees with its roll calls, or if a year's resolution numbers have a gap no missing meeting explains. Needs poppler-utils and tesseract |
| `import_2024_results.py` | Riverhead's 2024 President and 1st Congressional District results by district, from Benjamin J. Rosenblatt's statewide compilation. It writes nothing unless Suffolk's totals equal the County's final results exactly and the 2024 districts match today's to 99% |
| `import_past_supervisor.py` | The 2013, 2015 and 2017 Supervisor races by district, from OpenElections' transcription of the County's returns. It writes nothing unless each candidate's Town total equals the County's final page exactly and the Census Bureau's voting-district maps match today's districts |
| `import_zip_areas.py` | The Census Bureau's 2020 ZIP code areas around Riverhead, each with the share of the Town it covers |
| `build_town_shape.py` | The Town's outline and its preserved farmland as drawings, made from the two County GIS files the site already holds |
| `build_management_history.py` | Multi-year management salary history |
| `build_peer_title_pay.py` | The same job title in Riverhead, Southampton and Southold, in 2022, 2024 and 2026 |
| `build_purchasing_power.py` | Each Town salary against New York-area inflation since it was first on file, for the iPhone app. `build_pay_and_inflation.py` replaces it: its 2018 police pay is from 2015 |
| `excerpt_union_agreements.py` | The text of union agreements whose minutes give only a title |
| `xls_to_slim.py` | A year's Gross Earnings workbook, cut down to the nine fields the site uses |
| `ocr_scanned_pdf.py` | The text of a scanned PDF with no text layer, page by page. Needs Tesseract |

Three more files are shared parts rather than steps: `safe_http.py` guards the
addresses and file names the pipeline takes from outside sources,
`pdf_limits.py` lets it read the Town's largest packets, and
`vote_packet_parser.py` reads the vote blocks in an agenda packet.

The pipeline keeps its own copies of some inputs under `etl/data/`: payroll
exports, salary schedules, the AFR, Budget Supplements and meeting-minutes
text. Those datasets rebuild from a clean checkout. Budget documents are
downloaded again from the Town's Financial Reports page on each run.

### What people enter by hand

- **Who holds each elected office, and until when:**
  `web/public/data/office-terms.json`, with its sources. Update it after an
  election, an appointment or a resignation; attendance is counted by it.
- **Who held which Town job since 2009:** `etl/data/salary/january-lists.csv`,
  every line of the salary lists the Board adopts each January, and
  `etl/data/salary/job-changes.json`, every vote in between that gave someone a
  job or changed their pay, each with the resolution, the page and its words.
  Add a list each January, and the year's votes as they come.
- **Other job titles named in resolutions, 2018 to 2021:**
  `etl/data/salary/title-records.json`, for people who were never on a January
  list, such as summer staff.
- **Raises at private companies:** `web/public/data/private-pay.json`, from the
  Bureau of Labor Statistics' New York-area release, four times a year.
- **The 2026 election result:** `web/lib/election-results-2026.ts`, unofficial
  until the County certifies the count.
- **The facts about each official on `/campaign-finance/`** (committees, salary
  and notes), in `campaign-finance.json`. Offices, terms and years served come
  from `office-terms.json`. Donors and each year's reports come from
  data.ny.gov live in the browser when a reader opens someone's Donors or By
  year tab; the pipeline stores only the committee totals, split by who gave,
  and the 2026 General Election reports.
- **Research pages,** such as Town Square, the Supervisor's promises, the Open
  Meetings Law, credit ratings and the Brookhaven comparison. They are written
  from the sources they cite, and change when those sources are reviewed again.

---

## License

This project is licensed under the [Creative Commons Attribution 4.0
International license](https://creativecommons.org/licenses/by/4.0/) (CC BY 4.0).
You may share and adapt it if you give credit, link to the license and say what
you changed. [LICENSE](LICENSE) has the full text. Third-party files keep their
own licenses; `.claude/references/provenance.md` lists the skills and tools taken
from other projects.

---

## Changelog

### December 2026

#### Yearly totals first, then "See details"
- **[Employee pay](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/payroll/),
  [Titles and promotions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/job-history/),
  [Top earners](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/top-earners/) and site
  search** now start with a name and what the Town paid that person each year. "See details"
  opens the rest: every job, date and vote, and what each year's pay was made of.
- **What the law says.** Both pages now quote what New York law makes public about a public
  employee and what it protects. Payroll file numbers are gone from the pay list, from
  search and from the published data: they aren't on the law's list, and the Town Board
  uses them in place of names.
- **Correction: people counted as leaving who never left.** The Town's reports write 44 names
  another way from one year to the next, such as a middle initial added in 2022 or a new
  surname. The site had counted most of them as one person leaving and another being hired.
  Turnover for 2022 is 13.4%, not 18.9%. The Separation Pay tab now looks at 235 departures,
  not 260. It also said overtime falls at the end of a career, from ten police officers.
  Seven of them still worked for the Town, and the other three are too few to show a pattern
  either way, so the tab says that instead.

#### Everyone the Town has hired since 2009
- **[Titles and promotions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/job-history/)**
  now has 1,063 people. It had 857, because it listed only those on a January salary list
  and missed anyone hired and gone between two of them. The page says who is still left out,
  and why.
- **Each year's pay**: what the Board set, what that comes to by December 31, and what the
  Town paid. Seasonal, temporary, call-in and contract jobs are marked, and 480 retirements,
  resignations and moves to another employer have their dates.
- **Corrections.** Six entries rested on votes that were tabled, withdrawn or later undone,
  and four payroll titles cited a resolution that ended the job. Two people with the same
  name shared one entry, and one person had two. All are fixed.

#### Titles and promotions since 2009
- **[Titles and promotions](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/job-history/)**
  is new: 857 people on the Town's January salary lists since 2009, with every job each
  held, the day it began, the vote behind it and the pay. It comes from 16,807
  resolutions at 529 Town Board meetings. The Board voted 150 promotions in that time.
- **Someone can start a year in one job and end it in another.** [Employee
  pay](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/payroll/) now shows both, for every
  year from 2018. For 2022 to 2025 it had shown the title on file when the Town made the
  report, which in 100 cases was another job, nearly always a later one.
- **Corrections.** One 2020 title was on the wrong person: Resolution 2020-379 made Frank
  Greenwood a Fire Marshal, and this site had it under Michael Herold. The Clerk's index
  has the wrong name, and the site had trusted it. The salary files now have the sewer
  district's staff, who were missing. The raises list called 29 people promoted from 2025
  to 2026; 23 were, and the Board gave six jobs a new title.
- **[Downloads](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/downloads/)** has the whole
  record as a spreadsheet.

#### Has Town pay kept up with prices?
- **[Pay and inflation](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/pay-and-inflation/)**
  is new. Of the 307 jobs that can be compared with 2019, 282 pay less today once
  inflation is counted: about 8% less for civilian staff, 5% for a police officer at the
  top step and 20% for a council member. Most people are still ahead, because they moved up steps or were promoted.
- **Beside private companies.** Since 2009, raises for the same jobs at private companies in
  the New York area came to 60%. Civilian staff got 31%, and a police officer at the top step
  55%. Prices rose 52%.
- **Is the Town saving money?** On each job, yes: about $1.8 million a year in all. On the
  total, no. The list has 36 more salaries than in 2019, and costs $1.3 million a year more
  after inflation.
- **Why the jobs start in 2019.** The January 2018 list still had police at 2015 pay, because
  their contract had run out. People hired earlier are followed from their own first salary,
  back to 2009. The page has each contract behind the raises, in its own words.

#### Two open jobs, and what a swearing-in costs
- **[Information and budget officers](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/information-and-budget-officers/)**
  is new. The Town Budget Officer resigned in November, and the Town has no public
  information officer. The page says what each job does, how East Hampton and
  Brookhaven fill them, what one could cost here, and the reasons for care.
- **[Swearing-in ceremonies](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/state-of-the-town/#ceremonies)**
  since 2018, with the Town bills this site could find for them: one, for $225.
  The Supervisor's office says holding January's at a Board meeting saves overtime.
  [Supervisor's promises](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/supervisor-promises/#swearing-in)
  says why that can't be checked yet.
- **[Town Square](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/town-square/)**
  has the hotel tax-break hearing that was set for January 4, then canceled.
- **A correction.** [Supervisor's office pay compared](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/supervisor-office-pay/)
  said the Town Board appoints a budget officer. State law gives that choice to the
  Supervisor.

#### Adjust for inflation
- Every page with an earlier year's dollars has a button that sets each amount beside what
  it comes to in 2026 dollars, and redraws the charts over time. [How it
  works](#adjust-for-inflation).
- **[Spending by year](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/spending-by-year/)** is
  new: one chart of everything the Town spent, from 2018. Spending went from $76.9 million
  in 2018 to $95.6 million in 2025. That is up 24%. After inflation it is down about 2%.
  The idea is from New York State's Open Budget website, whose charts DataMade built and
  [shares](https://github.com/datamade/ny-budget).
- **The glossary** has 13 more words, clearer entries for 11 others, and a table of the
  words the State's budget website uses for the same things.
- The site and this page say "Riverhead, NY" where people first meet them. There are other
  Riverheads, in England and New Zealand.

#### Campaign finance, one person at a time (`/campaign-finance`)
The page had grown to ten screens on a laptop and 131 dollar figures, and still
didn't say who funds anyone until a reader pressed Refresh. It now opens with a
list of people, each with a bar split by who gave. Pick one and four short tabs
have the rest: an overview, donors, each year's reports, and the person's term
and committees.
- **One list of donors** replaces five boxes that repeated the same gifts and
  the same law. It can be filtered and searched. It now names corporations,
  which the old lists left out. Other people who gave are added up and not named.
- **The Town's $1,000 rule** is stated once, in plain words, and marks donors
  only for the officials and the campaigns it covers.
- **The 2026 Supervisor race** has its money beside its votes. The table of
  every committee, the open committees, the limits and how to read a filing are
  folded below, each with its main fact on the closed line.
- **The count of days to an election** was worked out while the page loaded, so
  on most days the whole page was drawn twice. Five other pages did the same for
  readers whose browser writes numbers another way. All are fixed.

#### A look of its own, and a simpler menu
- The menu sorts every page into nine topics, each with its own colour, and its
  search finds a page by what it is about.
- The home page opens with a map of the Town and a search box, then an estimate
  of your Town tax, the latest from Town Hall and the 2027 budget at a glance.
- The site follows your device's light or dark setting. Text and buttons that
  were hard to read in dark mode are fixed, and the checks now measure the contrast
  of every page in both.
- The charts were redrawn so that each says what it shows, and 41 long pages
  open with a list of what is on them.
- The top of the home page shows a place in Riverhead from the air, a different one each
  day, and a choice of colors brings the Town seal's navy, green and gold to every page.
  Both are in [Display settings](#display-settings).

#### New pages
- [Roads that could flash flood](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/flash-flood-roads/)
- [Capital spending, 2019 to 2025](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/capital-spending/) and
  [Three-year outlook, 2028 to 2030](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/three-year-outlook/)
- [WoodSpring Suites rezoning](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/woodspring-hotel/) and
  [Social Security and Riverhead](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/social-security/)
- One page that isn't in the menu. Look for the leaf.
- Decorations for 27 holidays, season's greetings for Riverhead's communities among them, if you
  know [what to type](#holiday-decorations). There is a Tomcat, too, and snow, a New Year's
  ball drop, the Big Duck, hats for two Riverhead groups and one for each Town Board member.
- [Paid parking downtown](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/downtown-parking/),
  [Train station project](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/train-station/) and
  [Downtown Arts District](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/arts-district/)
- [A 90-day communications plan](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/communications-plan/)
- [Board attendance](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/board-attendance/)
  and [Running for Town office](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/run-for-office/)
- [Top earners and overtime](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/top-earners/)
- [Budget reconciliation](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-reconciliation/)
  and [Fiscal history, 2007 onward](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/fiscal-history/)
- [Energy bills and Albany](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/energy-bills/)
- [2003 and 2024 plans compared](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/comprehensive-plans/)

#### Corrected
- **How many "no fiscal impact" answers look wrong** (`/fiscal-impact`). The page said 270 of
  the Town's 752 "no" answers plainly move money, and that 154 of its "yes" answers draw on
  reserves or borrowing. Both counts came from the kind of vote alone, so they took in seats
  on committees and trainings "at no cost to the Town". They also missed a few, such as a bond
  of up to $1,880,000 for a highway garage. Read against each resolution's own words, its
  account codes and its budget table, the counts are 90 and 33.
- **Staff hired in 2026** (`/predict-2027`). The page said the Board had hired 46 people and
  42 had left. It had counted people who only changed Town jobs, and missed six police
  officers. It is 44 hired and 38 gone, which leaves about 333 salaried staff.
- **Savings on the tax cap letter page** (`/tax-cap-letter`). It gave the General Fund's
  savings as 0.4% of the budget and the Town's policy floor as 0.15%. They are 41.7% and 15%.
- **A budget change read backwards** (`/fiscal-impact`). Amendment 3 to the 2027 budget lowers
  the use of savings by $70,000. The October 20 meeting had counted it as a draw, and the page
  had listed its form among those that contradict themselves. There are 39 of them, not 40.
- **Yearly reports called late on New Year's Day** (`/data-quality`). State law gives a town of
  20,000 people or more 120 days after the year ends to file its annual report, so the page now
  waits until after April 30.
- **Job titles from 2018 to 2021.** The Town's payroll report has no titles for those years,
  and the payroll page had filled many in with a job the person held later. They now come from
  the Board's own resolutions at the time, found through the Town Clerk's yearly index: 2,119
  of 2,203, up from 1,128. Another 58 are carried from another year, where the record supports it,
  and 26 are blank. Each says which.
- **Row counts on the downloads page.** Six of the ten were out of date. The page now counts
  each file when the site is built.
- **The $2,550 on top of police pay.** The payroll page called it an unexplained add-on, likely
  holiday pay. It is the pay officers get for wearing body cameras, under an agreement the
  Board approved on August 5, 2025.
- **The list of pages for search engines.** It was typed by hand and named 58 of the site's
  132 public pages. My Tax Bill was one of those left out. It now comes from the site's own
  list of pages, and a check fails if one is missing.
- **Six 2026 salaries.** The Town's schedule gives some people two lines, a
  salary and then a stipend or a second post, and the site kept only the last.
  The Police Chief's salary read $6,000 instead of $237,471.80, and the Town
  Clerk's $5,000 instead of $96,085.
- **Governor Hochul's share on the election map.** It read 0.0% for about a
  week, after the County's site changed how it writes the ticket's name. It is
  46.3%.
- **Speaking time at Board meetings.** Each speaker gets three minutes, not five.
  The five came from rules the Board replaced in March 2025.
- **Six votes** that the meeting parser had misread, including who voted against
  taking 111 East Main Street by eminent domain.
- **Board attendance** counted only 2025 and 2026 at first, and called those the
  years each member had served. It now counts every term since 2015.
- **Pages that stopped before the votes.** About thirty pages still treated the
  November 3 election, the 2027 budget or the police contracts as undecided, or
  missed a later vote. They now say what happened, and the forecast page's
  scorecard (`/predict-2027`) sets the September model beside the Tentative and
  the adopted budget.
- **Contract quotations** (`/contracts`). Two stopped at an initial ("an
  Agreement with P.W.") and six ran on into the vendor's address. Both are
  fixed, and the list now covers the December 15 meeting.
- **Comprehensive Plan tracker.** Hamlet design read "Under way" because of a
  hearing that was only about parking. It now reads "No action found", and the
  shared-parking rule the Board adopted on December 15 has its own entry.
- **Campaign money** (`/campaign-finance`), checked again against the State
  Board of Elections' data:
  - The cards for three former officials gave the wrong years. Yvette Aguiar was
    Supervisor from 2020 to 2023, not from 2012; Laura Jens-Smith served 2018 to
    2019, and Jodi Giglio 2010 to 2020.
  - Laura Jens-Smith's total counted $82,094 raised for a State Assembly race. It
    is now her Town committee's $91,541, and Giglio's gained an early committee.
  - After a refresh, the watch lists read only the newest 5,000 of about 9,200
    contributions, back to May 2017, and left out gifts to former officials in
    2026. They now read every one since 2005.
  - A loan that was partly repaid or forgiven counted at its first amount. The
    page now shows what the filing says is still owed.
  - The yearly list on each card called contributions "donors". One donor who
    gives twice is two contributions. That list and the donation map now also say
    that a year is the year of the report, not of the gift.
- **Place names on the donation map** come from the name most often written with
  each ZIP code, as the page said, not from the largest gift.
- **The next Board meeting.** The home page and both apps said no meeting was
  scheduled after December 15. The Board had set its 2027 dates on December 1
  (Resolution 2026-1063), but the site read only the Town's schedule page, which
  still showed 2026. It now reads the resolution too, and adds a meeting the
  Town's agenda site leaves out, as it does February 17.
- **One vote the Town records two ways.** The minutes of September 15 list the
  school resource officer agreement as adopted. The agenda packet with results
  and the Town's video say it was tabled. The site now shows both.

#### Also this month
- **Campaign finance** (`/campaign-finance`) now covers every elected office: the
  Town Clerk, the Receiver of Taxes, the Superintendent of Highways, the
  Assessors and the Town Justices join the Town Board. A new section lists the
  committees open for Riverhead on the State's list and shows a new one by itself.
- **The former armory** (`/armory`): the Governor signed the law on December 19
  that lets the Town lease it to the YMCA. On December 21 the State awarded the YMCA
  $2 million toward a child care center there. No lease has been signed.
- **Town Square** (`/town-square`): the hotel's tax-break application, and the
  December 7 hearing, which closed with no decision.
- **Credit rating** (`/credit-rating`) shows the State Comptroller's fiscal
  stress score, and **Community Preservation Fund**
  (`/community-preservation-fund`) the Comptroller's audit of the fund.
- **Elected officials and their terms** (`/town-history`) covers all 13 elected
  officials, from one file of terms with its sources.
- **Legal costs** (`/legal-costs`): the $340,000 the Board added for outside
  lawyers in 2026, and the appeal in the Town's cannabis lawsuit.

### November 2026

#### The 2027 budget is adopted
On November 17 the Town Board adopted the 2027 budget, 5–0 (Resolution
2026-995), unchanged from the Preliminary: $120,854,219 across all funds, and a
town-wide levy of $62,238,344, up 1.73% from 2026. Most pages now show the
adopted figures, and the few that measure the Tentative as it was filed say so.
At the same meeting the Board approved new contracts with both police unions for
2027 to 2030, which `/payroll` explains.

#### Campaign finance, rebuilt and corrected (`/campaign-finance`)
The page now reads in order: the November 3 result, then **Every committee
at a glance**, then each committee's card, then the rules and how to read a
filing. The summary table puts every committee side by side, showing what it
raised since 2005 and in 2026, refunds, loans received, what it still owed
at its latest report, and its last contribution. Each card leads with four
figures and folds the rest, the donors, filings and watch lists, under one
heading.

The figures were checked against the State Board of Elections' records and
corrected:
- **Totals are current.** Two cards stopped in June; they now run to each
  committee's latest report, rebuilt from data.ny.gov on every data refresh.
- **Nothing is counted twice.** Money moved between one official's own
  committees is not counted as raised again.
- **Refunds, in-kind gifts and loans are shown.** Each card says what it
  refunded and what in-kind gifts it got. It also shows what it still owed
  at its latest report, rather than "None on file".
- **Limits are the County's own.** The Suffolk County Board of Elections'
  2026 index for Riverhead ($1,219.30 for an individual in the general
  election) replaces 2022 reference figures, and the family-financing panel
  counts as family only the donors a filing names as family.

A new section explains how a filing shows money, in-kind and LLC gifts, and
what to check when a donor's account and the filing differ.

#### The November 3 Supervisor result
The County's unofficial count, 6,779 for Jerry Halpin to 6,152 for Ken
Rothwell, is on the election and campaign pages, labelled unofficial until
the County certifies it. Office terms follow New York's move to even-year
elections. The Supervisor elected this month serves two years from January
1, 2027. The council seats up in November 2027 are for a one-time
three-year term.

#### Account by account
- **Outlier Watch** (`/outliers`) reads the 2027 Preliminary line by line
  and lists the accounts that move most, at least 20% and $100,000 from the
  2026 adopted budget, each with its 2025 actual.
- **Budget Accuracy** (`/budget-accuracy`) adds four year-by-year checks:
  - lines budgeted below what they cost;
  - lines budgeted well above it;
  - lines past their whole 2026 budget by June 30;
  - revenue estimated above what comes in.

#### Legal costs (`/legal-costs`)
What the Town spends on lawyers and claims, 2018 to the 2027 Preliminary,
from the Budget Supplements' own accounts:
- the Town Attorney's outside-counsel line, budget against cost each year.
  It was budgeted at $400,000 and cost $818,961 in 2025. By June 30, 2026, it
  had spent $405,990, more than the year's budget;
- all legal services in four groups: outside lawyers, other departments'
  outside lawyers, the office's staff pay and its other costs;
- the self-insurance fund's payments on claims;
- the Board's resolutions on special counsel, settlements and claims.

`scripts/verify-legal-costs.mjs` rebuilds the groups from the line history
and checks that every Town Attorney or legal account that spent money is in
one.

#### Regional CPF counsel (`/regional-cpf-counsel`)
On November 5 the Board tabled, 5–0, a $400-an-hour retainer for a regional
Community Preservation Fund attorney that a 2024 state law (Chapter 666)
requires the five East End towns to share. The page quotes:
- the statute;
- the contract;
- the Town's December 2025 resolution saying the law passed "without
  requirement for Home Rule Message" and that the Board was "compelled" to
  join.

It also explains the home rule rule and shows what Riverhead's share of a
bill could be.

#### Election map (`/election-map`)
Riverhead's 22 election districts on the County's own boundaries, colored by
how each voted. The map has fifteen contests:
- **2026:** Supervisor, Governor, Congress, State Senate and Assembly.
- **2025:** Supervisor, Town Council, Highway Superintendent, Assessor and
  County Legislator.
- **2024:** President and Congress.
- **2013, 2015 and 2017:** the Supervisor races.

It can show who led, one candidate's share or the votes cast. Every figure
is in a table under the map.

**Compare** sets any candidate against any other, each with a year: for
example, Halpin in 2026 against Jens-Smith in 2017. Each district shows the
gap in their shares of the vote. Ready-made comparisons include Halpin from
2025 to 2026 and Halpin against Hochul and against Harris.

How the earlier years are checked:
- **2024:** from Benjamin J. Rosenblatt's statewide compilation of certified
  results. Its Suffolk totals equal the County's final count exactly.
- **2013 to 2017:** from OpenElections' transcription of the County's
  precinct returns. Each candidate's Town total equals the County's final
  page exactly. The district lines are checked against the Census Bureau's
  2010 and 2020 voting-district maps.
- **2019, 2021 and 2023:** no source publishes these Supervisor races by
  district, so they appear in the table of every race since 2013, not on
  the map.
- **2025:** the County's figures are its election-night count, so the page
  gives the certified totals beside them.

#### Preserved land (`/preserved-land`)
Every Riverhead farm whose development rights have been bought or restricted,
from Suffolk County's GIS: 8,581 acres on 257 parcels, about a fifth of the
Town. The map colors each parcel by who holds the rights (the County holds
5,961 acres, the Town 1,546 and the two jointly 435) or by the decade it was
preserved. A table lists every parcel. Street addresses and tax-map numbers
are left out.

#### Board votes (`/board-votes`)
How each Town Board member voted when the Board did not agree. That happened
on 44 of 2,160 resolutions since January 2025, the period for which the site
holds every meeting. The page shows:
- a grid of how often each pair voted alike;
- each member's yes, no, abstain and absence counts;
- every contested resolution with each member's vote.

Abstentions can be recusals, and the page says so.

#### Grants (`/grants`)
Grants and State and federal aid the Town received from 2018 to 2025:
$26.83 million, rising from $1.65 million in 2018 to $7.42 million
in 2025. The figures come from the Town's own Annual Financial Reports to the
State Comptroller. Mortgage tax and State revenue sharing are left out as
general aid. The page shows:
- the total received each year, State and federal;
- what the money paid for, by fund and revenue code;
- every grant, State aid allocation and County agreement the Town Board
  accepted since January 2025, with the award, what was received where a
  record says, and the cost share where the resolution states one;
- the federal awards in the Town's 2025 single audit, from the Federal Audit
  Clearinghouse, which match the federal aid the Town reported to the dollar.

#### Assessment roll (`/assessment`)
Graphs from the Assessor's 2026 tentative and final assessment rolls, totals
only: 16,562 parcels assessed at $1,136,208,305, about $14.7 billion of
market value at the Town's 7.73% uniform percentage. The page shows market
value by property class, the spread of one-family home values (median
$598,965), exemptions from the Town tax by kind, what changed between the
tentative and final rolls, and the school districts. Every parcel record is
added up by class, and the sums must equal the roll's own section totals.

#### Transfer of development rights (`/tdr`)
How Riverhead's TDR program trades farmland for building room. It covers:
- which land can sell credits (the Agricultural Protection Zone, one credit an acre);
- where credits can be used and what one buys (3,000 sq. ft. on Route 58 since December 2024);
- what a credit costs (about $80,000, the Town's planners say);
- how many are outstanding (about 43 in 2023), and that there is no TDR bank;
- the Walmart expansion, row by row from its site plan: 46.212 credits
  needed, 44.9 held, 1.312 more to buy, with a public hearing on November 19, 2026.

#### Budget flow (`/budget-flow`)
One diagram of the 2027 Preliminary budget. Its $120,854,219 runs from the
kind of revenue, through each fund, to what it pays for. Revenue and spending
are grouped by the State Comptroller's account codes, and every figure is in
tables under the diagram. Money that moves between funds appears on both
sides, and the page says how much.

#### Donation map (`/donation-map`)
Where the itemized contributions to each official and party committee came
from, by ZIP code. Pick a committee and a year, or every year since 2005,
and the map shades the ZIP code areas around Riverhead.

- **Breakdown:** money from ZIP codes that reach into the Town, from elsewhere
  in New York and from other states.
- **Table:** the ZIP codes that gave the most.
- **Comparison:** how much of each committee's money came from Riverhead ZIP
  codes.

The figures are grouped by the ZIP code on each filing, never by name or
address. Each committee's total equals the "direct contributions" on its
campaign-finance card. ZIP codes cross town lines (Wading River, Calverton and
Manorville reach into Brookhaven), and the page says so.

#### Turnout (`/election-map#turnout`)
Riverhead's turnout in every November election since 2013, from the County
Board of Elections' final results pages. Each year's figure is the votes cast
in the Town-wide race that drew the most votes, out of the Town's registered
voters.
- **Odd years**, with only local offices on the ballot: 32.3% to 41.3%.
- **Presidential years:** 63.8% to 71.6%.
- **2025:** 32.3% (7,879 of 24,429), the lowest since 2013.

There are gaps:
- 2014, 2018 and 2022 had no Town race, so the County has no Riverhead page
  for those years.
- The County has not yet published Riverhead's 2026 registered voters. The
  chart adds 2026 when its final page appears.
- Registered voters are not published by district, so there is no turnout
  map. The page links to New York Focus's 2026 county turnout map for the
  State-wide view.

#### More new pages
- **Comprehensive Plan tracker** (`/comprehensive-plan`): the main land use
  recommendations of the plan adopted September 4, 2024 (Resolution 2024-760),
  each checked against Town Board resolutions since.
- **IDA tax breaks** (`/ida`): every Riverhead Industrial Development Agency
  project in the State's data, 2017 to 2024: the taxes each was spared, what it
  paid instead, and the jobs reported against those promised.
- **EPCAL at Calverton** (`/epcal`) and **Downtown Pattern Book**
  (`/pattern-book`).
- **New Justice Court at 200 Howell** (`/justice-court`): the $6,500,000 bond
  (Resolution 2025-856), the steps not yet taken and the grants that could help.
- **The former armory and the YMCA** (`/armory`): what the State's 2011 law
  allowed at 1405 Old Country Road, and the Town's non-binding letter of intent
  with the YMCA (Resolution 2026-520).
- **Optimum cable franchise and Verizon** (`/cable-franchise`): the ten-year
  franchise approved on April 19, 2016 (Resolution #279), what it brings in, and
  why the Town can admit a competitor but cannot make one build.
- **Supervisor's office pay compared** (`/supervisor-office-pay`): five roles
  beside the same roles in five other towns, each quoted from that town's own
  records.
- **State of the Town addresses** (`/state-of-the-town`): what State law requires
  (a yearly financial report, not a speech), and what each Supervisor since 2010
  did.
- **Department efficiency** (`/department-efficiency`): what each
  department costs a day, a month and a year, and how 84 departments and cost
  centers compare, with questions for a review and survey kits to print.
- **Fiscal impact statement helper** (`/fiscal-impact-helper`) and **Resolution
  builder** (`/resolution-builder`), for Town staff.
- **Glossary of terms** (`/glossary`) and **How the Town's books work**
  (`/accounting-basics`).
- **Following how the Town is governed** (`/governance-accountability`).

#### Also this month
- **Cost of Board decisions** (`/fiscal-impact`) counts the adopted resolutions
  whose own statement contradicts itself or the budget table the Board adopted,
  and shows who signed the forms.
- **Payroll** (`/payroll`) shows hire dates, measures each salary against
  inflation, and compares the same job titles in Southampton and Southold.
- **Outlier Watch** (`/outliers`) adds recurring costs by category and patterns
  across funds.
- **Votes reach the pages on their own.** A page that waits on a resolution shows
  how the Board voted after the next meeting sync.
- **License:** since November 11 the project is under CC BY 4.0. It was
  GPL-2.0-only before that.
- **Meeting schedule** (since October 29): when the Town's website does not
  answer, the meeting refresh keeps the last published schedule and hearings
  instead of publishing an empty one.

### October 2026

#### The 2027 Preliminary Budget is in
The Town's 2027 Preliminary Budget was on its Financial Reports page by the
evening of October 28, and the site parsed it that night. Its town-wide levy (General Fund, Highway and
Street Lighting) is $643,858 lower than the Tentative's, the same as the six
amendments the Town Board voted on October 20. The pages that compare budget
stages now compare the Preliminary.
Its account lines are now read too (996 lines, 32 changed from the Tentative, each
matching a resolution), so the fund, revenue, programs and budget accuracy pages
show the Preliminary line by line. Pages that measure the Tentative as filed say so.
**[2027 Budget Amendments](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/budget-amendments-2027/)**
sets out each amendment line by line, the votes, and how RiverheadLOCAL and
Newsday reported them.

#### The 2026 General Election reports (`/campaign-finance`)
A new section shows each committee's 32-Day and 11-Day Pre-General reports
for the November 3 election, and the 27-Day Post-General report once it is
filed: contributions, transfers, spending and the latest transaction. It is
refreshed from the State's open data twice a day and can be refreshed live
on the page.

#### New pages
- **Ambulance Funding** (`/rvac-funding`): the Ambulance District's taxes,
  medical billing, the RVAC contract, and how fees are meant to repay the
  new building's bond.
- **Fringe Benefits** (`/fringe-benefits`): the yearly allowance elected
  officials and a few managers get on top of salary, and why no budget line
  shows it.
- **Contracts & Bids** (`/contracts`): every 2026 resolution that awards a
  bid, buys equipment, changes a construction contract or hires a firm, with
  the vendor and amount in the resolution's own words.
- **Records to Request** (`/records`): records this site could not find
  published, a ready Freedom of Information Law request for each, and the
  deadlines the Town has to meet.
- **The Supervisors' Tax-Cap Letter, Checked** (`/tax-cap-letter`): what
  Suffolk supervisors asked Albany for, and Riverhead's own record.
- **Brookhaven's** and **Southold's 2027 Tentative** (`/brookhaven-2027`,
  `/southold-2027`): each neighbor's budget beside Riverhead's.
- **Zero or 1% for 2027** (`/zero-percent-2027`): what a 1% levy increase,
  or none, would take.

#### Also this month
- **Payroll** shows the text of every union agreement and stipulation, what
  is already set for 2027 pay, and police overtime through the 2027
  Tentative.
- **Board Votes** link each vote to the moment it is read out in the
  meeting video, from this site's own transcripts.
- **Security:** every page carries a Content-Security-Policy that lets only
  the site's own scripts and Google Analytics run, so an injected script is
  refused.
- **Accessibility:** the site aims at WCAG 2.2 AA. Every link and button is
  at least 24 pixels square or has room around it, and when live data fails
  to load the page says what happened and offers to try again.

### September 2026

#### The 2027 budget, as soon as the Town posts it
The Supervisor's 2027 Tentative Budget was presented on September 24: $121.0
million of appropriations across all 19 funds, and a $62.9 million town-wide
levy (General Fund, Highway and Street Lighting), up 2.79% from 2026. With the
special districts the levy is $67.2 million. The Supervisor's letter in the
budget says every taxing district is within the Town's 2.79% tax cap limit.
The site parsed it at 10:07 AM and had it live by 10:29 AM. Adopted as
proposed, it would be the first budget under the levy limit in the audited
record, which begins in 2018. Every budget from 2018 through 2026 was over
the limit: five with no override law, then four with one.

The letter is a scanned image, so the site records what it says by hand and
checks each figure it can against the budget's Summary: the 2.79% limit
against every district's levy, the $116.9 million "town operating" total and
the General Fund's use of fund balance. The Summary can't show the retirement
incentive, so its $819,000 saving and count of ten retirees are set beside the
Board's own resolutions on the Buyout page instead. At the meeting the
Financial Administrator put the retiree health cost that offsets the saving at
$268,000, the difference in the letter's own figures, and said replacements
for the retirees are budgeted (Riverhead News-Review).

When the Tentative is parsed, the pages that forecast 2027 switch to the
Town's own figures on their own, with no hand edits: the prediction
scorecard, the adoption history, the scenario and tax-cap pages, the
candidate pages and the home page.
**[2027 Tentative Budget](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/tentative-2027/)**
sets the Tentative against this site's projection, fund by fund.

Through October 6 a watcher checks the Town's Financial Reports page every
15 minutes. When a new budget document appears, it starts a deploy that
parses it and republishes the site. It runs again every 30 minutes from
November 1 to 21, for the Preliminary and Adopted budgets. GitHub runs
scheduled jobs late or skips them when it is busy, so a posting can take
longer to appear than the schedule suggests.

#### The 2025 audit, in place of the Town's own report
The Town Board accepted the independent audit of 2025 on September 1
(Resolution 2026-834). It is not on the Town's Financial Reports page yet;
it is attached to that meeting's agenda packet, and the site now reads it
from there. The audit puts the General Fund's unassigned balance at
$28,829,513, $841,571 below the Town's own unaudited Annual Financial
Report. The report counts less as Assigned: open purchase orders, and money
set aside for the Teen Center, Senior Day Care, Stotzky Park and community
benefits. Every reserve figure now measures the audited balance: 41.7% of
2026 General Fund appropriations, not 42.9%. The
**[2025 Annual Report](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/annual-report/)**
sets the two side by side, tier by tier.

The audit also shows:
- The General Fund added $4,899,127 in 2025 and ended the year at
  $33,303,051. Revenue grew 7.5% and spending 5.6%.
- Retiree health (OPEB) grew $10.3 million to $142.8 million.
- Debt was 5.48% of the legal limit, down from 6.74%.
- The Recreation Program and PAL funds ended 2023, 2024 and 2025 in deficit.
  Each audit said the deficit would be gone the following year; each year
  it grew. Their fund pages show the record.

Every audited figure is typed in by hand, so `verify-audits.mjs` checks each
one against the text of the page it came from, and fails the build if a
reserve page shows the unaudited figure without saying so.

#### How the budget is adopted (`/budget-adoption`)
Every Riverhead budget since 2005: what the Town Board changed in each
Supervisor's Tentative, whether it did so before or after the public
hearing, and whether it ever voted to adopt the result. Built from the
Town's own budget books.

#### Supervisor's promises (`/supervisor-promises`)
What Supervisor Jerry Halpin promised, and what he says he has done, checked
against the Town's own votes, budgets and resolutions. Also lists the tests
his 2027 budget will answer.

#### The Open Meetings Law in Riverhead (`/open-meetings`)
What New York's Open Meetings Law requires of the Town Board and the Town's
other boards, and how the Board's own rules compare. It covers notice,
documents posted a day ahead, executive sessions, minutes and remote
attendance, plus what residents can do. It includes what this site's own
meeting records show, such as minutes on file and minutes still outstanding.

#### Also this month
- **Search** (`/search`) opens with the page on this site that explains a
  topic, searches the full text of the Town's documents, and reads a
  misspelled name as the nearest one.
- **Payroll** (`/payroll`) tables sort by any column, either way.
- **Every page fits a phone screen**, down to 320 pixels wide, without
  sideways scrolling.
- **General Fund history** (`/general-fund`) now runs through 2026, and
  **Road Spending** (`/road-spending`) uses fiscal 2025 spending and 2025
  road mileage. Both add new years on their own.

#### Also added this month
- **Where the Surplus Went** (`/fund-balance-draws`): every 2026 resolution
  that spent fund balance, beyond what the adopted budget appropriated up
  front.
- **Management Pay** (`/management-compensation`): four appointed positions
  moved to fully employer-paid health premiums "in lieu of merit increases",
  and two of them then got raises in the 2026 salary schedule.
- **Police Spending & Crime** (`/police-crime`) and **School Resource
  Officers** (`/school-resource-officers`).
- **Town Square** (`/town-square`): the land, the lease, the pending IDA
  abatement and the construction schedule.
- **A zero-percent year** (`/zero-percent-2027`): what a 2027 budget with no
  levy increase would take. October's version adds a 1% increase.
- **Resident Answers** (`/answers`), **Where Your Levy Goes**
  (`/taxpayer-impact`), **What Changed** (`/what-changed`) and **Data Quality
  & Freshness** (`/data-quality`).
