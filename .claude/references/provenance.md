# Where this repo's skills, references and plugins come from

CLAUDE.md keeps only the rules for using these. This file records their sources
and licences. Read it when adding, updating or removing one of them.

## Skills

`.claude/skills/` holds 25 general engineering skills copied unchanged from
addyosmani/agent-skills at commit 1401c8b (MIT License, kept in
`.claude/skills/LICENSE-agent-skills`). They cover specs, planning,
incremental implementation, test-driven development, debugging, code review,
simplification, security, performance and documentation. The checklists they
link to are in `.claude/references/`, with two more from the Open Design Agent
Kit (feimacode/open-design-agent-kit at commit dd8c43f): `accessibility-baseline.md`
(Apache-2.0, from Open Design) and `ux-writing.md` (MIT). Their licences are in
`.claude/references/LICENSE-open-design.md`.

Four more are copied unchanged from other collections, for gaps the 25 leave:

- `verification-before-completion` (obra/superpowers at 22f0b46, MIT): run the
  check and read its output before saying anything passes or is done. This is
  the site's accuracy rule applied to the work itself.
- `receiving-code-review` (obra/superpowers at 22f0b46, MIT): verify a review
  comment, including a bot's, against the code before acting on it.
- `writing-for-agents` (mattpocock/skills at 4ae2317, MIT): use it when editing
  this file, a skill or an agent definition.
- `handoff` (mattpocock/skills at 4ae2317, MIT): run as `/handoff` to write a
  summary a fresh session can pick up.

From leonxlnx/taste-skill (v2.5.1, commit f6b7657, MIT), the copy layer only,
copied unchanged:

- `.claude/references/copy-tells.md`: what makes copy read as machine-written.
- `.claude/references/copy.md`, `copy-voice.md`, `copy-moves.md` and
  `copy-registers.md`: its rules for headings, buttons, voice and register.
- `.claude/tools/taste-skill/copy-lint.mjs`: counts the tells in built pages.
  Node only; it opens no browser and makes no network calls. Run it with
  `cd web && npm run copy-lint` after a build, or on one page with
  `node ../.claude/tools/taste-skill/copy-lint.mjs out/<page>/index.html`.

The rest of that skill (its design kit, photographs, effects, browser checks
and Stop hook) was read on November 16, 2026 and not adopted: it is built for
marketing sites and contradicts `DESIGN.md` (one typeface, lucide icons, flat
cards, sources under figures). Its copy files still name those parts
(`sections.md`, `cards.md`, `--kind`, the gate); ignore them here. Its word
budgets were set for short marketing pages, so on long data pages treat its
findings as advice, and fix a FAIL only where the sentence is better for it.
To update, copy the same files from a newer commit, unchanged, and change the
commit here.

Licences are in `.claude/skills/LICENSE-superpowers`,
`.claude/skills/LICENSE-mattpocock-skills` and
`.claude/references/LICENSE-taste-skill`.

`DESIGN.md` follows the nine-section layout collected in
VoltAgent/awesome-claude-design (commit 8f746b5, MIT). Nothing was copied: that
repository is a README listing DESIGN.md files that imitate other companies'
sites, and none of those is used here.

They are general practice. Where a skill conflicts with this file, this file
wins: never merge, auto-merge, push to `main` or deploy; open draft pull
requests; and keep every figure traced to an official record.

`app-security-review` is not copied from anywhere: it was written for the
owner's repos on 2026-12-07 as a defensive checklist, one tailored copy per
repo, in place of the offensive SnailSploit/claude-red collection, which was
reviewed and not adopted.

## Learned skills (autoharness)

`.claude/plugins/autoharness/` is tigerless-labs/autoharness copied unchanged
at commit 84f1840 (MIT License, in that folder), offered through the local
catalog in `.claude/plugins/.claude-plugin/` and turned on in
`.claude/settings.json`. Every 50 tool calls it starts a background
session that reads a redacted slice of the conversation and proposes skills;
it writes them to `.claude/skills/`, each marked `self-authored` in its
ledger, and retires the ones that go unused. `/learn` asks it to distill the
current session now. `AUTOHARNESS_DISABLE_GLOBAL=1` keeps it to this project,
and it reflects every 50 tool calls and consolidates every 250, its defaults.
It was set to 20 and 100 until November 11, 2026, when the background
sessions were made less frequent to save tokens. It was seeded on November 10, 2026 with five `riverhead-*`
skills distilled from that day's work (merging, adding a page, the
outdated-information review, checks, adopting outside tools); its ledger and
sidecar files beside each skill mark them as its own, so commit them too.

- A learned skill is a draft. Read it before committing it, and commit it only
  if it is right for this repo. Never commit `.claude/autoharness/` (its
  state, gitignored).
- A learned skill never overrides this file, the accuracy rules or the design
  brief. If one does, fix or delete it.
- To update autoharness, copy a newer commit over the folder unchanged and
  record the commit here; don't edit its code in place.

## GitHub Actions

`.github/workflows/draft-board-followups.yml` runs
anthropics/claude-code-action (MIT License, Anthropic) pinned to commit
4411a9e9b0283becf4b924f7bce360fd7756c78c, release v1.0.290 of November 25,
2026, reviewed December 13, 2026 (Dependabot's bump from v1.0.276, PR #219).
The changes since v1.0.276 tighten security: pull requests and `workflow_run`
events from forks are skipped unless `allow_fork_prs` is set, and the run step
uses `exec` so a session cannot add to the running script. No new hosts are
contacted. This repository's automation runs on its own workflow, not forks. It is used in automation mode only (a fixed
prompt, no @claude mentions), with the tool list in the workflow's
`claude_args`. Its docs/security.md describes the write-access check on
`workflow_run` triggers. To update it, read the newer release's action.yml and
docs/security.md, then change the pinned commit and this entry; never point it
at a moving tag such as `@v1`.

## unslop-anything

`.claude/skills/unslop-anything/` is erkamyaman/unslop-anything (MIT License,
Erkam Yaman), copied unchanged from commit 476314f (release v3.4.0), with its `LICENSE` and a `SOURCE.md`. Reviewed December 1, 2026: no
hooks and nothing that runs on its own; its detector
(`scripts/detect.js`) is plain Node using only `fs` and `path`, with no
network calls or child processes. Its own test suite passed (461 tests, 2
skipped). It reviews and fixes generic, AI-looking UI with `/unslop-anything`.
Where its advice conflicts with `DESIGN.md` or CLAUDE.md, those win. To update
it, copy `skills/unslop-anything/` from a newer commit over the folder and
record that commit here.

## humanizer

`.claude/skills/humanizer/SKILL.md` is blader/humanizer (MIT License, Siqi
Chen), copied unchanged from commit a32f244 (v4.0.0), with its `LICENSE` and a
`SOURCE.md`. Reviewed December 6, 2026: one instructions file, with no hooks,
scripts or network calls. It rewrites prose that reads as machine-written,
working from Wikipedia's "Signs of AI writing" list, with `/humanizer`. It
overlaps `.claude/references/copy-tells.md`; for site copy, `copy-tells.md`,
`ux-writing.md` and CLAUDE.md's writing rules win where they differ.

## Ideas from the State's budget website

`/spending-by-year/` and the "Adjust for inflation" button follow
[Open Budget](https://openbudget.ny.gov/), New York State's budget website, whose
charts are datamade/ny-budget (MIT License, DataMade). It was read on December 26,
2026 at commit 8d5c171e7. Taken as ideas: one chart of every year, a year picked by
clicking it, the same money sorted several ways, rows that open, an address that
keeps the view, and a switch for inflation. No code was copied. It runs on jQuery,
Backbone and Highcharts, which has its own licence and which this site doesn't use.
Two things were done differently: its inflation figures are typed in by hand and
include a projected year, and ours come from the Bureau of Labor Statistics and stop
at the last month published.

zgu-usgaap-fr/GAAP-Implementation-Toolkit (MIT License, commit 21ab9d39c) was read
the same day and not adopted. It tracks how companies on the stock market apply the
Financial Accounting Standards Board's rules in their SEC filings. A town follows the
Governmental Accounting Standards Board and files with the State Comptroller.
