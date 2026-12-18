Dr. Unslopovich's diagnosis
Verdict: Two good tools hidden under their own introductions: the payroll search sat five phone screens down, below a second copy of its own tabs.
Stack: Next.js static export (web only); DESIGN.md is the brief.
Reviewed: /payroll/ (task: look an employee up) and /meetings/ (task: open a meeting and see the votes), from the built site at 375 and 1280; axe-core at both widths.
Score: 19/24 Outpatient  Task path 2 · Truth 4 · Native fit 3 · States ~3 · Access 4 · Specificity 3
Performance: Not profiled.

Noticeable
- web/app/payroll/page.tsx and web/components/PayrollExplorer.tsx: the search box was the last control, after four reference notes, a navy question panel, a context block, eight stat tiles and two trend charts: 4,535 px down on a phone, 2,208 at 1280. -> Notes and context after the explorer; search first, then filters, then the table; totals after the table.
- web/components/PayrollTabs.tsx:42-58: the navy "What do you want to know" panel offered the same four choices as the tabs right below it. -> Drop it; keep its authorized-vs-actual sentence above the tabs.
- web/components/PayrollExplorer.tsx (search input): placeholder as the only visible label, 15 px text (iOS zooms on focus). -> Visible "Find an employee" label, 16 px.
- web/app/meetings/page.tsx:57: the 2027 budget-process forecast, now history, sat between the timeline and the meeting picker (picker 2,988 px down on a phone). -> Move it below the explorer.

Minor
- web/components/PayrollTabs.tsx (Tab): the selected tab had no aria-pressed and a drop shadow the brief rules out. -> aria-pressed, no shadow.

Worth keeping
- The meeting timeline, the explorer's per-row pay breakdown with its own labelled button, and the column guide.

Not checked
- Performance; the payroll tabs other than Employees & Pay; the meetings page's live transcript loading and error states; a real screen reader.

## After treatment

- /payroll/: search at 1,769 px on a phone (was 4,535) and 1,073 at 1280 (was 2,208). The navy panel is gone, its sentence kept; the four reference notes and "Put payroll in context" follow the explorer; totals and trends follow the table. Tabs report aria-pressed and lost their shadow. The search has a visible label and 16 px text.
- /meetings/: the meeting picker at 1,822 px on a phone (was 2,988) and 1,273 at 1280 (was 1,788).
- Checks: all 78 verify checks; tap targets 0 failing at 390 and 1280; axe no violations on both pages at 375 and 1280. The detector's one hit (PayrollExplorer.tsx:220, a row click) has its own labelled keyboard button, so it is not a finding.

Score after: 22/24 Discharged  Task path 4 · Truth 4 · Native fit 4 · States ~3 · Access 4 · Specificity 3
Task path 2 -> 4
Native fit 3 -> 4
