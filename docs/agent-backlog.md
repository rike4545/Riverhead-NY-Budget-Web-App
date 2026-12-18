# Agent backlog

The weekly improvement agent works from this file. Each run it reads
`CLAUDE.md`, takes the first item under **Ready** that no open pull request
is already working on, does that one item, and opens a draft pull request
for the owner. It never merges. In the same pull request it moves the item
to **Done** with the date and what changed, and adds anything it found but
did not fix under **Ready** or **Needs the owner**.

To steer it, edit this file: reorder **Ready**, add or delete items, or move
one to **Needs the owner** to hold it.

## Ready

Items 1 to 13 were found on 2026-10-03 and 2026-10-04 while writing the
three practice agents and checking the fund-balance ledger. Each agent's file holds its sources and checks.

**`gfoa-practice-expert`**

1. **Structural balance is never tested.** GFOA's rule is "recurring revenues
   are greater than or equal to recurring expenditures in the adopted budget".
   The General Fund plans $1,250,000 of fund balance in the 2026 adopted
   budget and $950,000 in the 2027 Tentative. That is sound under the rule
   only if it pays for one-time spending. Show what the Budget Supplements
   and budget documents let the site show, and say what the Town would have
   to publish for the rest.
2. **The balance above the policy floor.** GFOA says amounts above a formal
   policy "may reflect a structural trend, in which case governments should
   consider a policy as to how this would be addressed". It also encourages
   "explanation of large changes in fund balance". Check that `/reserves/`
   says this beside the audited figures and the deployment options. Do it
   with item 7, the State's "reasonable amount" rule.
3. **The long-term outlook.** GFOA recommends a plan for "all key funds and
   government operations at least five years into the future".
   `/predict-2027/` looks one year ahead. Look in the Source Library for any
   multi-year plan the Town has published; don't assume there is none. Then
   add the benchmark where the site discusses the outlook.
4. **Then sweep the site with `gfoa-practice-expert`**, one group of pages a
   run, in the order of its map ("Where the site applies them now"),
   starting with fund balance.

**`osc-expert`**

7. **The "reasonable amount" rule.** The Comptroller's manual (p. 24) says
   towns may carry over a "reasonable amount" of fund balance (Chapter 528 of
   the Laws of 2000), measured on unrestricted fund balance since GASB 54.
   Check whether `/reserves/` explains it beside the balance above the floor.
   Do it with item 2.
8. **OSC's other two audits of the Town aren't cited.** *Adequacy of 2021
   Budgets* (S9-21-13, June 4, 2021) and *Allocation of Administrative Costs*
   (2012M-247, March 1, 2013): find their PDFs on OSC's audits page (guessed
   URLs return 404), read each, and decide where it belongs.
**`accounting-expert`**

10. **Get ready for GASB 103's budget variances.** From its 2026 statements
   (fiscal years beginning after June 15, 2025), the Town must present
   "variances between original and final budget amounts" and "variances
   between final budget and actual amounts", and explain significant ones in
   notes to required supplementary information. Make sure `/budget-accuracy/`
   labels which of its figures are budget basis and which GAAP, so the
   Town's own explanations can be added when the 2026 audit is out.
11. **Trace the accrued-leave figures.** `web/lib/reserve-policy.ts` says
    accrued leave "grew from $9,773,700 to $11,608,615 during 2025". Find the
    statement and page each figure comes from, and its basis
    (government-wide, measured under GASB 101). Label them so on the site,
    and check they aren't set against fund balance.
12. **A "No" statement whose adopted table draws fund balance.** 2026-767
    answers "No" fiscal impact and leaves section G blank, while its adopted
    table moves $650,000 out of ES7's fund balance (now counted on
    `/fund-balance-draws/`). `web/lib/statement-contradictions.ts` reads only
    section G, so it does not list it. Decide whether a table-only draw belongs
    among the statements that contradict themselves, and say so on
    `/fiscal-impact/` if it does.
13. **Then sweep the site with `accounting-expert`**, one library a run,
    starting with the consumers of `web/lib/audits.ts`.

**Other items**

14. **Audit one meeting a run with `data-auditor`**, newest first, starting
    with September 15, 2026. Fix what it finds with packet evidence, one
    meeting per pull request.
15. **Run `silent-failure-hunter` over `etl/`**, and fix its top finding with
    a test that would have caught it.
16. **Run `comment-analyzer` over `etl/parse_fiscal_impact.py` and
    `README.md`**, and fix the stale claims it can show.
17. **2026-486's stated amount.** "S-Power agreed to pay the sum of
    $150,000.00, of which $91,165.00 remains" is labelled a cost. Check the
    packet: it may be money coming in or background.
19. **Recheck GFOA's award criteria when its online application opens.** GFOA
    expects it in January 2027. On 2026-10-03 its criteria page and its draft
    application form (dated October 1, 2026) disagreed: the page gives
    Department Budget the same four questions as Program / Services Budget,
    while the form asks them of each department; the form names three
    categories differently ("Budget-in-Brief / Newsletter", "Budget Website /
    Dashboard", "Other / Media Campaign (social media, etc.)"); and it gives
    the 0 to 5 score "per question", where the scoring page gives it per
    category. Fetch the pages again, update
    `etl/data/policies/gfoa-budget-award.json` and `web/lib/gfoa.ts` together,
    and let `verify-gfoa-criteria.mjs` show what moved.

20. **Keep `/contracts/` current.** `etl/build_contract_awards.py` downloads
    every 2026 agenda packet itself, so it isn't in
    `etl/refresh_meeting_records.py`: `parse_fiscal_impact.py` already
    downloads the same packets there, and a second pass would double the run.
    Have `parse_fiscal_impact.py` hand the text it extracts to the contracts
    build in the same run (identical text, so not the `--packet-dir` cache the
    rules forbid), then add the step, with a test that the two read the same
    packets.

## Needs the owner

- **What "Identified dollars in play" counts.** Every meeting except July 7
  adds up all its amounts, including grant pass-throughs, donations and
  developer escrow: $2.9 million of May 5's $4.79 million, and all $153,200
  of July 21's. July 7 counts only amounts on resolutions read as understated
  or drawing reserves. The tile says "cost items we could price". Should
  every meeting use July 7's definition?
- **`/gfoa/`'s self-scores against GFOA's own scale.** GFOA's scoring page
  (https://www.gfoa.org/eval-process-2026) gives each category a score from 0
  to 5 (0 to 2 for completeness, 0 to 3 for quality), divides it by 5 and
  multiplies by the category's points. Nine of the site's 14 self-scores could
  not come from that: Value and Long-Term Outlook at 15 of 20, for example,
  where GFOA's steps run 12 or 16. The page now says so instead of claiming
  GFOA has no rubric. Re-score on GFOA's scale, or keep the site's own
  judgment with that caveat? If re-scoring, also reread the Department Budget
  gap note ("no accountability-for-results reporting"), which was written
  against a question GFOA's page does not ask.
- **The Town's own budget against the criteria it would have faced.** A 2026
  budget submitted on time would have been judged against GFOA's existing
  criteria, which mark 15 of their 25 "Mandatory". Should `/gfoa/` (or another
  page) read the Town's own 2026 budget book against them, as a likely
  concern for residents rather than a GFOA determination?

## Done

- 2026-12-18: Fund-balance rows section G leaves out are read from the adopted
  table (Ready item 12). `table_row_reads` in `etl/parse_fiscal_impact.py`
  says what each 9999 row does, from the balanced FROM and TO blocks
  `budget_tables` reads: a "draw" into spending lines, a "return" to the
  balance, or a "swap" into another revenue line. Rows the table cannot read
  are left to section G. A draw in a fund section G does not name now counts:
  2026-284, 2026-285 and 2026-286 (three Highway trucks, $904,290) and 2026-767
  (the $650,000 Vactor truck from ES7). That adds $1,554,290 to the other-funds
  total on `/fund-balance-draws/`, lists the three truck purchases on
  `/budget-changes/`, and gives each a read from the adopted table instead of a
  guess from its title. 2026-471 reads as a swap (a lot cleanup's cost moved to
  the property-tax line that recovers it), and 2026-569 and 2026-577 as
  returns: none of the three is counted. Where section G does name the fund,
  the table reads a draw on every row (31 rows in 29 resolutions), so the rule
  agrees with the Town's own forms. Tests on both sides.
  A "No" answer whose fund-balance draw this read corrects now counts among
  the "No" answers that commit money (`understatedMarkedNo`) and can be a
  meeting's "clearest example", instead of among those the Town "did mark as
  having an impact": 2026-774, whose own section G draws a fund balance, had
  been counted there, and 2026-767 would have joined it.
- 2026-12-18: The Town's fiscal stress result and OSC's CPF audit are on the
  site (Ready items 6 and 8). `/credit-rating/` gives the Fiscal Stress
  Monitoring System result: a fiscal score of 0 for 2023, 2024 and 2025, with
  no designation (data as of August 31, 2026). `/community-preservation-fund/`
  gives audit P7-23-25: nine collections totaling $5.3 million deposited late,
  seven totaling $5.3 million with no date received, disbursements proper. It
  also gives the Town's December 19, 2023 response. The records are kept in
  `etl/data/osc/`, and `verify-osc-findings.mjs` checks every quote against
  them. Both are in `osc-guidance.ts` and `authority-audit.ts`. The other two
  audits stay in Ready.
- 2026-12-18: ES7 is named in the Town's words, "Sewer Denitrification Reserve
  (ES7)": 2026-473 calls it "the Riverhead Sewer Denitrification Reserve Fund
  Balance" and 2026-767 "the No-Net Nitrogen fund" (Ready item 9). Neither
  names a GASB 54 tier, so none is assumed. `riverhead-domain-expert` now
  points to the data files for budgets, audited balances, tax rates and
  voters, instead of figures that had gone stale (Ready item 18).
- 2026-10-05: Adopted the 25 skills from addyosmani/agent-skills (commit
  1401c8b, MIT License) into `.claude/skills/`, with the checklists they link
  to in `.claude/references/`. They are unchanged copies. `CLAUDE.md` says
  this file's rules win where a skill disagrees: `ci-cd-and-automation`
  recommends auto-merging, `shipping-and-launch` walks through deploying, and
  `git-workflow-and-versioning` suggests `git reset --hard` to recover.
- 2026-10-05: The data workflows no longer fail when another run pushes first.
  Both of Parse Financial Reports' schedules matched Monday 09:00 UTC, so two
  runs started 35 seconds apart; the second run's rebase stopped on
  `web/public/data/meta.json` and its push failed. The workflow now runs one
  at a time (a concurrency group), its weekly schedule skips September to
  November, which the twice-daily one covers, and it and the meeting sync push
  through `.github/scripts/push-data.sh`. That script takes main's copy of a
  derived file that conflicts (the freshness stamp, the search index, the CSV
  downloads, the shared-data manifest), rebuilds them all on top of main, and
  fails with the file named only when two runs changed the same source data.
  `etl/test_push_data.py` replays the race and checks the schedules.
- 2026-10-04: A fund-balance line section G leaves blank no longer doubles a
  resolution's amount when the adopted table prices it. The amount was moved
  by the table's figure less section G's, with a blank counted as $0, so a
  $25,000 appropriation whose blank 9999 line the table prices at $25,000
  read $50,000. A blank line's table figure now stands beside section G's
  other figures, and the larger is the amount (`corrected_amount`, and
  `correctedAmount` in `web/lib/fund-balance-lines.ts`). No published figure
  changes: 2026-765, the one correction so far, was priced.
- 2026-10-04: `/fund-balance-draws/` no longer says appropriated fund balance
  "is recorded as a revenue line", or that a draw "credits A01-9999 and debits
  whatever is being bought". The Comptroller's *Accounting and Reporting
  Manual* (April 2024) keeps "599 Appropriated Fund Balance" as a budget
  account apart from "510 Estimated Revenues" (p. 28). Entry 3b (p. 50),
  "To record the appropriation of fund balance to increase existing or to meet
  additional appropriations", debits A599 and credits A960 Appropriations. The
  page now says so, notes that the Town's own codes give the account a
  revenue-shaped number (A01-9999), and lists the manual among its sources
  (Ready item 5, pull request #94).
- 2026-10-04: 2026-765 is counted from the budget table the Board adopted,
  everywhere.
  - Its section G charges A01-9999 $150,000. The table it adopts moves
    "A01-9999-000-00000-0 Appropriated Fund Balance $280,000". The $280,000
    had been typed into `ADOPTED_TABLE` in `web/lib/fiscal-commitments-2027.ts`,
    so only the ledger pages used it. `/fiscal-impact/`, its verdict and the
    August 18 totals still said $150,000.
  - `etl/parse_fiscal_impact.py` now records each table's 9999 rows
    (`tableFundBalance`). Where one puts a different figure on a fund's draw
    than section G, the table's figure is used (`adopted_draws`), and section
    G's is shown beside it. `ADOPTED_TABLE` is gone.
  - The build compares section G with the vote for every draw. 2026-765 is
    the only one that differs.
  - The accounts panel on `/fiscal-impact/` said the General Fund's 2026
    adopted budget "appropriated no fund balance". Its summary (p. 3) planned
    $1,250,000, and the Water District's $1,850,000. The line-item extract
    simply has no 9999 lines. The panel now gives the planned figure from
    `web/lib/all-funds.ts`.
- 2026-10-04: `/fund-balance-draws/` splits other-fund draws by fund.
  - A resolution drawing on two non-General funds had been listed under each
    with their combined amount, overstating both subtotals, and a fund named
    without an amount could look priced. Each fund now carries only its own
    lines, and votes are counted by resolution.
  - `scripts/verify-fund-balance-lines.mjs` tests the split on made-up
    multi-fund statements. It also recomputes the page's General Fund and
    other-fund totals from the source lines, so a line counted twice fails
    the build.
  - All 23 adopted draws were checked against their packets (Ready item 12).

- 2026-10-03: `/gfoa/` now says GFOA's revised criteria take effect on
  January 1, 2027 (either set during 2027, only the revised set from 2028), so
  a 2026 budget submitted on time would have been judged against the existing
  criteria. Its category names, points and primary questions now match GFOA's
  page word for word, and `web/scripts/verify-gfoa-criteria.mjs` checks them
  and every GFOA quote against the saved pages in
  `etl/data/policies/gfoa-budget-award.json`.
- 2026-10-03: July 7's hand-curated amounts corrected against the packet
  (pull request #89).
- 2026-10-03: Capital-project closeouts no longer read as "Understated".
  All 32 on June 16 (2026-566 to 2026-597) were checked against the packet:
  each returns its unspent balance, had it moved by an earlier resolution, or
  has none left, and none covers an overrun. A resolution whose RESOLVED
  clause closes a capital project, with no deficit, appropriated fund balance
  or move to another project in its text, now reads "No direct cost" when
  the Town answered "No". June 16 went from 39 understated "No" statements
  to 7 (pull request #90).
- 2026-10-03: The one-off script that first wrote July 7's file
  (`etl/parse_agenda_packet.py`) is retired: rerunning it restored amounts the
  packet contradicts, and the merge kept them. 2026-641 is now described the
  same way everywhere: the Town Square note paid from rent and the sale of 127
  East Main Street, with fund balance only from 2026-762's interim switch on
  August 4 (pull request #90).
