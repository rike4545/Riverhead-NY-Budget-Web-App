# CONTEXT

Short working state for the next session (person or AI). Read this first, then `README.md`.
Keep it under ~40 lines. Update it at the end of every working session. This repo is public: keep this file technical — no credentials, business plans or private notes.

## Current focus
- Riverhead, NY Budget Live: Town budgets, taxes, payroll and Board decisions in plain English, traced to official records.
- Live since December 23, 2026 (PR #256, with Android PR #68 and iOS PR #94): the nine-topic menu, the new look, Board attendance since 2015, terms of office, and pages on downtown parking, a communications plan and the train station. `DESIGN.md` has the look's rules.
- Live since December 24, 2026 (PR #264, with Android PR #74 and iOS PR #102): dark mode by the sun, decorations by themselves, Riverhead's weather and `/weather/`, every page held to WCAG 2.2 AA, and pages on vacant homes, the Town's website and this site's accessibility.
- Live since December 25, 2026 (PR #268): snow that looks like snow, `/snow`, and the weather from both airports.
- Live since December 30, 2026 (PR #269, with Android PR #79 and iOS PR #106): "Adjust for inflation" on every page with earlier years' dollars, the State's child care grant on `/armory/`, `/spending-by-year/`, the State's budget words in the glossary, and "Riverhead, NY" where people first meet the site.
- Live since December 30, 2026 (PR #271, with Android PR #80 and iOS PRs #107 and #108): what each department costs a day, a month and a year, on `/department-efficiency/` (`components/DepartmentRates.tsx`) and in both apps' department screens. The whole Town's figure is `/spending-by-year/`'s; departments' own lines leave out benefits.
- Live since December 30, 2026 (PR #272, with Android PR #81 and iOS PR #111): `/information-and-budget-officers/` (`lib/key-town-jobs.ts`; its source text is in `etl/data/key-town-jobs/records.txt`), the swearing-in ceremonies and the Town bills found for them on `/state-of-the-town/#ceremonies`, the overtime claim on `/supervisor-promises/#swearing-in`, the card that asks how much decoration a reader wants, and the punctuation check.
- Live since December 30, 2026 (PR #273): four more surprises in the search box, `/midnight`, `/duck`, `/history` and `/chamber`. Website only: the iPhone app shows none of them, and Android's web view has the website's own.
- In review: a sitemap with every public page. It had 58 of 132.

## Decisions locked
- 2027 budget adoption reflected (PR #224).
- Site prose edited for machine-writing tells (humanizer skill).
- Canonical links are written at build time by `web/scripts/add-canonical.mjs`, not in per-page metadata, which would give every page the homepage address.
- Elected officials' terms live in `web/public/data/office-terms.json`; attendance, history, pensions, campaign finance and election pages read them. Older minutes for attendance (2015 to 2024) are kept, cut down, in `etl/data/past-minutes`.
- `app/sitemap.ts` is made from `SITE_PAGES` (`lib/site-pages.ts`) and the fund pages, never typed by hand. `verify-sitemap.mjs` compares it with the pages that were built.
- The menu lives in `web/lib/site-menu.ts`. A page's topic, colour and last list all come from it. The README's page list follows it: when a page is added, renamed or moved, change both.
- All three repos are under CC BY 4.0 since November 11, 2026.
- Dark mode is automatic: from sunset to sunrise in Riverhead (`lib/sun.ts`) and on a dark device. Holiday decorations go up by themselves on each holiday's own days (`onItsOwn` in `lib/holidays.ts`, rules in `DESIGN.md`), and a card asks each reader once how much they want: Full, A little or Off, for the weather drawing too (`components/AskEffects.tsx`; the levels are in `lib/display.ts`); `/festive` in a search box shows the full set, and `/tomcat`, `/snow`, `/midnight`, `/duck`, `/history` and `/chamber` each do one thing more (README). At midnight on New Year's Eve the ball drops by itself. Its budget figure is in `lib/new-year.ts`: change it when the 2028 budget is adopted. The top of each page draws Riverhead's weather from api.weather.gov (`lib/weather.ts`: station KFOK, or KHWV when KFOK is silent or when only KHWV sees rain or snow, which the page calls "nearby"), kept slight on purpose, with a line under it that leads to `/weather/`. Browser checks run at midday with decorations and weather off (`scripts/steady.mjs`), so they pass at any hour and never ask the Weather Service.
- "Adjust for inflation" never changes a published figure: it adds a second amount in 2026 dollars and redraws year charts. One set of rules finds an amount and its year (`lib/inflation.ts`, `lib/inflation-find.ts`) and the browser, the build (`scripts/mark-inflation.mjs`) and `verify-inflation.mjs` all use it. Mark an amount the rules read wrongly with `data-dollars` (CLAUDE.md). Prices are the Bureau of Labor Statistics' for the New York area, in `web/public/data/price-index.json`; `update-price-index.yml` adds each month. The base year moves by itself to the newest year with six months of prices, so 2027 becomes "today" in mid-July 2027.
- `/spending-by-year/` adds up every line of the Town's Budget Supplements (`lib/spending-by-year.ts`): what was spent from 2018, which each Supplement prints two years later, then the adopted budgets since. The file says what is left out, and why. The page follows New York State's Open Budget site (ideas only; see `.claude/references/provenance.md`).
- "Riverhead, NY" goes in page titles, the header, the home page's heading, the footer and the README's title; running text says "Riverhead".
- `/weather/` shows the National Weather Service's own words, live (`lib/nws.ts`): zone NYZ079 for land, ANZ331 and ANZ340 for the water, and a county warning only when its shape is over the Town. It never says there are no warnings unless the Service has just said so. The checks play back its answers from the storm of December 24, 2026 (`scripts/weather-service.mjs`).
- Inside the iPhone app's web view the theme follows the app and there are no decorations, commands or weather. Neither app has a native copy.
- Riverhead's colors (Display settings) are the Town seal's, read from the Town's website. No resolution found so far names exact shades. The home page's photos are the USDA's 2024 aerial ones, in the public domain (`lib/riverhead-photos.ts`). Both are website only; neither app has them.
- `/campaign-finance/` shows one person at a time (`components/CampaignExplorer.tsx`). Donors and years are read live from the State for that person only. People who gave are added up and not named, except the candidate, relatives a filing marks and anyone whose name matches a Town project (`lib/campaign-donors.ts`). The Town's $1,000 rule there was read in the IDA's copy of the ethics code, because ecode360 refuses automated reading: check it by hand if the code changes.
- `/town-website/` reports a test made on the night of December 23 to 24, 2026 (`web/public/data/town-website-test.json`; the quotations are in `etl/data/town-website`). It says what was found, never that a law was broken: the federal rule starts for Riverhead on April 26, 2028. The Town's robots file asks for 10 seconds between pages and keeps visitors out of its calendar, news, bids and FAQs; DocAccess and YouTube allow no automated reading.
- `/flash-flood-roads/` joins two files by id: roads on record, typed by hand (`flash-flood-roads.json`), and this site's own check of the ground (`flash-flood-check.json`, made by `etl/flood_roads/`; its `common.py` says how to run it). The check can't see drains or pipes and misses some roads that do flood, and the page says so. The words and prices behind it are in `etl/data/flood-roads/records.txt`. Suffolk County's and NRCS's websites refuse automated reading: link only. No private owner or address is looked up or shown.
- `/housing-vacancy/` is built by `etl/build_housing_vacancy.py` from the Census tables the State Comptroller used. Suffolk's row must match the report's.
- Never link grummanpark.org: the domain now belongs to a gambling site.
- Pressed color-swatch text uses `--rbl-on-fill` (white in light mode, navy in dark) so it meets contrast in both themes.

## Verify (run before calling anything done)
```bash
fail=0; for t in etl/test_*.py; do python3 "$t" || { fail=1; break; }; done; test $fail -eq 0
cd web && npm install && npx tsc --noEmit && npm run verify:quiet
```
Expected: every ETL test passes and verify reports no failures (a subset of `quality-gate.yml`, which also rebuilds ETL data, verifies authority sources and runs browser accessibility checks). Meeting-record steps are in `CLAUDE.md`.
Tap targets: `node scripts/audit-targets.mjs --width 390`, then `--width 1280` (from `web/`).
CI's browser check (`scripts/verify-browser.mjs`) holds every page to WCAG 2.2 AA in light and dark mode, at laptop and phone width (`a11y-checks.mjs`; run it alone with a page pattern), and measures the words over each home page photo and the weather. It opens every page 400 days on, in Tokyo, in German (`wake-checks.mjs`), and works `/campaign-finance/` with made-up filings (`campaign-checks.mjs`).

## Open questions / deferred
- The County had not certified the November 3, 2026 count by December 22. When it does: `lib/election-results-2026.ts`, `office-terms.json`, `board-elections.json` and both apps.
- The Town's minutes list Resolution 2026-856 (school resource officers, September 15) as adopted; its agenda packet with results and its video say tabled. `etl/reconcile_meeting_sources.py` marks such a vote `recordConflict` and the site shows both. If the Clerk corrects the minutes, the mark goes on the next sync; then simplify `/school-resource-officers/`.
- Meeting dates: 2027's come from Resolution 2026-1063 until the Town's schedule page shows 2027, and then from the page. `etl/fetch_upcoming.py` adds a meeting CivicClerk leaves out (February 17, 2027). January's nine hearings came in with the sync of December 25.
- Search engines may not know where the sitemap is. They read `robots.txt` only at the root of a host, and this site is in a folder of rike4545.github.io, which has nothing at its root. The owner can submit `sitemap.xml` in Google Search Console: the home page already has the Google Analytics tag that proves ownership.
- `/contracts/` is not rebuilt by the meeting sync: rerun `etl/build_contract_awards.py` after new meetings (last run: December 15's).
- `/capital-spending/`: spending for every project needs the Town's ledger (the request is on the page). Add 2026 to `lib/capital-spending.ts` when its audit is accepted. The 2021 audit is a scan; its cited pages are kept as OCR text in `etl/data/audits`.
- `/three-year-outlook/` starts from the adopted 2027 budget. Move its base year when the 2028 budget is adopted, and its pension rates each September.
- `/woodspring-hotel/`: no vote or hearing as of December 23, 2026. Update after the Planning Board's recommendation or any Town Board action (`agent-topics.json` lists it).
- `/campaign-finance/`: Denise Merrifield's new committee (filer 602664) had nothing itemized on December 23, 2026. When `build_campaign_filers.py` finds a new committee it opens an issue: decide whether to add it to someone's committees (`campaign-finance.json`). No section yet on what the two police unions' committees give. January's periodic reports come under 2027: once they are in, raise the last year (2026) in `campaign-finance.json` (`campaignFilingEndYear`) and in both apps (`CouncilScorecardView.swift`, `ScorecardRepository.kt`).
- `/cannabis/` is left out of the menu on purpose (`HIDDEN_PAGE` in `lib/site-menu.ts`). It stays off the apps' menus: Apple's rules bar hidden features. Update it after the appeal or the 2,500-foot case.
- `/housing-vacancy/`: when the Census Bureau releases the 2021–2025 five-year survey, add 2025 to `YEARS`, run the script with `--fetch` and reread the page.
- `/flash-flood-roads/`: the State's Green Resiliency Grant closes January 29, 2027. After that, say whether the Town applied and reword "Who could pay". Its water quality grants open in May 2027. The Town's contract prices run to February 19, 2027. No list of roads flooded in the December 24, 2026 storm had been published by December 25: add any the Town or the Weather Service names (a new place needs a position in `places.json` and a rerun of `roads.py`).
- `/town-website/`: test again after the Town changes its site, and before April 2028. No one who uses a screen reader has tested our own site yet. Accessibility problems with the site or either app are reported at https://rb98.xyz/index.html#support: use that address wherever accessibility contact information appears.
- `/social-security/` quotes the 2026 Trustees Report. The next report is due in 2027.
- `/armory/`: update when a lease with the YMCA comes to the Board. The State's $2 million for child care (December 21, 2026) is in `armory.json`, quoted from `etl/data/armory/state-grant.txt`.
- `/information-and-budget-officers/`: rewrite it when the Town names a new Budget Officer or creates the communications job. `verify-key-town-jobs.mjs` fails, and `agent-topics.json` queues it, if a new resolution looks like either. East Hampton sets its 2027 pay at its January 5 meeting.
- `/state-of-the-town/`: after the January 5, 2027 swearing-in, add 2027 to Halpin's `inaugurationYears`, say what happened, and look for a bill in the packets that follow. Overtime slips for January 1, 2024 and 2026 would settle what a ceremony costs.
- `/town-square/`: the IDA canceled its January 4, 2027 hearing on the hotel's tax breaks. Update `idaAssistance` in `lib/town-square.ts`, and both apps' copies (`RBTownSquareHubView.swift`, `ProcurementWatchScreen.kt`), when it posts a payment schedule or a new date (next regular meeting: February 1). Its notices can run in the News-Review without being on its website.
- Watch for a Board vote or hearing on paid parking (`agent-topics.json` lists it).
- Figures the UNSLOP detector flagged as `invented-stat` (11 hits in `web/app` and `web/components`) need source checks.
- No page has an `og:image` (needs an image asset). 62 pages have titles over 70 characters.
- Render-blocking CSS (70 to 140 ms), legacy JavaScript (about 12 KiB) and Google Analytics main-thread cost: product and analytics decisions.

## Pick up here
Review and merge the open website pull request (the sitemap). It has no app pull requests. After January 5, update `/state-of-the-town/`. After that, look at next month's prices when they come in (about January 13): the workflow should commit December and leave 2026 as the base year. Still ahead: the County's certified count when it comes, and the State's flood grant deadline (January 29).

_Last updated: 2026-12-30_
