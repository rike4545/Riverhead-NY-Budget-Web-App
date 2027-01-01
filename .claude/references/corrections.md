# Lessons from corrections

Each lesson here came from the owner, or a reviewer, correcting the work. Apply
every lesson on every run. When you are corrected again, fix the work, then add
the lesson below in the same pull request: one line saying what to do, with the
date and what went wrong. Edit an existing lesson rather than adding a near
copy.

## Apps

- Every website change gets its iOS and Android counterpart in the same piece
  of work: a draft PR in each app repo, opened with the web PR and merged after
  it. A page the apps show only in a web view needs no native change, but
  search both apps for native copies of the same figures and copy (`grep` for
  the topic, e.g. Petrocelli, PILOT) and update them. (2026-11-21: the 2027
  budget update reached iOS before Android. 2026-12-07: the Town Square IDA
  update reached the website only, while iOS's hotel section and Android's
  PILOT row went stale.)
- Write Swift that compiles in Swift 6 language mode, as the owner's Xcode
  does: a file-level function uses a `FormatStyle`
  (`value.formatted(.currency(code: "USD"))`), never a `static` formatter on a
  view. (2026-11-21: `FundDetailView.swift` failed with "Main actor-isolated
  static property 'moneyFormatter0'".)

- Before rewording text in many files at once, find the code that looks something up by those
  words, such as a column's name, and leave them as they are. (2026-12-30, from the review of
  iOS #111: "vs" became "vs." in two of the salary file's column names, and every
  year-over-year figure would have disappeared.)

## Data

- Match job titles across salary lists only after spelling out abbreviations
  ("Equip", "Maint", "Sr", "Asst", a trailing "Hwy"), then check each count
  against the raw records. (2026-11-21: Riverhead's 2022 "Automotive Equip
  Operator" rows were left out, so the count read 2 instead of 19.)
- When a figure counts people who qualify for a benefit, include every title
  that qualifies, department heads too. (2026-11-21: the police longevity count
  left out the Chief.)
- Take a Town rule, policy or yearly schedule from the latest resolution
  adopting it in the meeting records (`etl/data/meetings`), not only from a copy
  on the Town's website, which can be a superseded version. The Board's rules are
  Resolution 2025-230 (March 4, 2025). When two pages state the same rule, make
  them agree. (2026-12-18: /meetings/ gave speakers five minutes from the void
  2019 rules; the 2025 rules give three, as /open-meetings/ already said.
  2026-12-25: the site and both apps said no meeting was ahead, 24 days after the
  Board had set its 2027 dates.)

- Count a record of service (attendance, votes, pay) by each person's real term
  and by year, and give the dates they served, never the span the data happens
  to cover. Terms are in `web/public/data/office-terms.json`; a page that names
  someone in office takes the dates from it. When asked how a group has done,
  cover everyone who has held the seat over the period, not only today's
  members. (2026-12-22: /board-attendance/ said Kenneth Rothwell "served
  2025–2026", the years counted, when the seat had been theirs since January
  2021, and it left out everyone before 2025.)

- Count only over what was measured, and name that number: "eight of the nine we
  could map", never "eight of the ten" when one could not be checked. Test any
  other sentence about the whole set the same way. (2026-12-25, from the review of
  #266: /flash-flood-roads/ said eight of the Town's ten flooded places run beside
  farmland, but one of the ten was never found on a map.)

- When a second source stands in for the first, say so wherever its words are
  shown, and test both ways the first can fail: no answer, and an answer without
  the part you need. (2026-12-25, from the review of #268: snow that only
  Brookhaven Airport reported would have read as Riverhead's own when Gabreski's
  report said nothing about the sky.)

- Take a person's title for an earlier year from that year's own Board records: the January
  salary list, hourly staff included, then the Town Clerk's index of the year's resolutions.
  Carry one from another year only where the years on either side agree, never back from a
  later job, and check that an office with one holder shows one person in it. (2026-12-31: the
  owner sent three of the Clerk's indexes because titles for 2018 to 2020 were wrong. Later
  jobs had been written into earlier years, and the lists' hourly staff had been skipped.)

- Read the resolution before putting anything on a person: its own words, in the packet or the
  minutes. The Town Clerk's index can name the wrong one. (2026-12-31: the index gives Resolution
  2020-379 to Michael Herold. The resolution makes Frank Greenwood a Fire Marshal, and the site had
  shown Herold as one.)

- A person's jobs come from every vote, whether or not they are already on the January list, and one
  year can hold two. Look for each vote that made, corrected or undid a job, agreements and
  stipulations included, and give the day it took effect. (2026-12-31: the owner asked for every
  meeting since 2009 to be read, because the titles showed one job a year and missed who was
  promoted, or moved back, in the middle of it.)

- A payroll report gives the title on file on the day it was made, and a January list can lag a vote
  or leave out a raise voted the same night. Say which day a title or a salary is for, and check it
  against the votes. (2026-12-31: 100 of the payroll's titles for 2022 to 2025 were not the job held
  that year.)

- Compare a job across years by what its title means, never by its spelling, and check that its pay
  group is the same. (2026-12-31: "Asst Comm Dev Pro Sup" in group 7 was compared with "Asst Community
  Dev Project Super" in group 9 as if the job had always paid that.)

- Match people by who they are, with a list of the other names the records use. A misspelling, a
  married name or a missing suffix is not a new person, and two people can share a name.
  (2026-12-31: the sewer district's staff and several misspelled names were missing from the salary
  files.)

- Check every figure a machine read, and whether it is by the year or by the hour, against the page
  it came from. (2026-12-31: a $41,500 salary went in as $22.62 an hour, from another line of the
  same resolution.)

- Check how a vote came out before resting anything on it: tabled, withdrawn, failed, or undone later. Never cite a
  resolution that ended a job as the source of someone's title. Two resolutions can share a number in the files, so go by
  the text. (2026-12-31: six job records on the live page rested on votes that never took effect, and four payroll titles
  cited the vote that ended the job.)

- Don't build a list of people from a yearly snapshot alone. Set it beside another source that would have the ones it
  misses, and say on the page who is left out and why. (2026-12-31: the owner pointed out that the January lists miss
  everyone hired during a year. 206 people had been left out.)

- Label a seasonal, temporary, call-in, part-time or contract job as one, and never assume it ran to December 31. A seat on
  an appointed board isn't a staff job. (2026-12-31: the owner asked how such hires were handled.)

- Before counting people across years, join the ones whose name is written two ways: a new surname, or an initial one year
  and not the next. Father and son can share a name, so look at the hire date and the jobs. (2026-12-31: 36 people had been
  counted as leaving and being hired, which put 2022's turnover at 18.9% when it was 13.4%.)

- Call a move what its resolution calls it: "promotes", "appoints", "reclassifies". Say "lower pay"
  where the pay is lower, and never "demoted" or why, unless the record does. (2026-12-31: six
  reclassified jobs had been counted as promotions.)

- Set a comparison beside the ones a reader will ask about: private companies as well as prices, and
  people hired before the first year shown. (2026-12-31: the owner asked for both on
  /pay-and-inflation/, and for plainer words.)

- When one status stands for several votes, give it words for the night when only some
  are on record, and test that state as well as all and none. (2026-12-31, from the
  review of #275: with five of eight salary lists recorded, the pages would have said
  that no 2027 salary was official.)

- Show an hourly rate of pay to four decimals, as the Town prints one ($31.0611), on
  the website and in both apps: `perHour` in `web/lib/pay-and-inflation.ts` and in the
  iPhone app's `PayAndInflationView.swift`. A rate quoted from a resolution stays as the
  resolution has it. (2026-12-31: the salary lookup rounded each rate to the cent.)

## Design

- Check every new or changed control in dark mode as well as light, and put
  text on a fill only through the token made for it (`--rbl-on-fill`,
  `--rbl-on-series`), never white: fills that are dark in light mode turn light
  in dark mode. `web/scripts/verify-browser.mjs` measures every page's controls
  in both modes. (2026-12-18: in dark mode the home page's "Search the records"
  button read 1.24:1, white on near-white, and the map view buttons 1.99:1.)

- Keep decoration slight from the start: a few shapes close to the ground's color,
  away from the words, still after the first page of a visit.
  `web/scripts/weather-checks.mjs` holds the weather to a limit; give any new
  decoration one too. (2026-12-24: the first weather drawing covered up to 12% of
  the top of a page and moved on every page, and the owner asked for one that isn't
  too distracting.)

- Start any list of employees with a name and yearly totals, and put the job, dates and kinds of pay behind "See details".
  Don't publish an identifier the Town uses to keep a name out of a vote. (2026-12-31: the owner asked for this level of
  privacy, following New York's public records law.)

- When one answer sets several saved choices, leave alone any the reader has already made.
  (2026-12-30, from the review of #272: the answer to the decorations card also changed the
  weather setting of a reader who had chosen one.)

## Writing

- Before opening a pull request, read the finished copy for missing punctuation, as
  a reader sees it. `cd web && npm run verify:punctuation` finds the common kinds;
  read the changed pages for the rest, and search both apps for the same sentences.
  (2026-12-30: the owner asked for a check. It found about 100 dates with no comma
  after the year, sentences run together on two pages, and quotations and list
  entries with no period.)

## Merging

- When the owner says "merge", carry each pull request through to merged in the
  same turn: green CI, `draft: false`, then `merge_pull_request` with the head
  SHA, one after another. Report each result. (2026-11-21: the PRs were marked
  ready but not merged, and the owner had to say "try again".)
