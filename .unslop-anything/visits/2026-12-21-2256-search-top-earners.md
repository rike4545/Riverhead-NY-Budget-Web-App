Dr. Unslopovich's diagnosis
Verdict: A search that left first-time visitors to guess what to type, wore the browser's gray in dark mode, and tinted its payroll results the warning yellow.
Stack: Next.js static export (web only), inline styles plus web/app/site.css; DESIGN.md is the brief and wins where the skill disagrees.
Reviewed: the shared page frame (masthead and menu, page header and its status line, footer) on /search/ (task: find a record by a name, a topic or a meeting date) and /top-earners/ (task: see who the Town paid most and how Riverhead compares), from the built site at 375, 768, 1280 and 1920 wide in light and dark, and at 200% zoom; the menu open at 375 and 1280; a search with results; Ask AI mode; the tab order on /search/; axe-core (WCAG 2.2 AA tags) at 375 and 1280 on both pages and the home page.
Score: 21/24 Discharged  Task path 3 · Truth 4 · Native fit 4 · States 3 · Access 4 · Specificity 3
Performance: Not profiled. Static lead: /search/ fetches its index (a manifest and six JSON shards) on the first focus of the box; nothing measured.

Noticeable
- web/components/UnifiedSearch.tsx:355 The search box had no visible label. Its placeholder held the examples and was cut off on a 375 px phone ("Try: police overtime · Hegermiller · sew"). The examples became buttons only after a search found nothing (:468), and the line under the box repeated the page's subtitle (:357). -> A visible label ("Search for a name, a topic or a meeting date"), no placeholder, and the six examples as one-tap buttons before anything is typed, in place of the repeated line.
- web/app/site.css:5 (with web/app/layout.tsx:169) Text fields set no colours, so under the dark palette's color-scheme: dark the browser painted them #3b3b3b, a gray outside the palette: the search box, the Ask AI box and the /payroll/ search among them. -> A field with no colours of its own takes --rbl-surface and --rbl-text, at zero specificity; placeholders take --rbl-text-muted.
- web/components/UnifiedSearch.tsx:357 When the search index failed to load, the status line said "Could not load the search index. Check your connection and try again." with nothing to press (typing again did retry, without saying so). CLAUDE.md asks for LoadError. -> LoadError with the reason and a "Try again" button that reloads the index.

Minor
- web/components/UnifiedSearch.tsx:24-33 Result labels and kind filters borrowed the status colours (payroll in the warning yellow, budget lines in the success green) plus teal and violet. DESIGN.md keeps status colours for status. -> One neutral label for every kind; a selected filter in the info tint with the accent border.
- web/components/DisclaimerBanner.tsx:17-24 The status line under every page title separated its parts with "·" items, which were left hanging at the end of a line whenever it wrapped (on a phone, and at 768 px). -> Space the parts with the flex gap alone.
- web/components/UnifiedSearch.tsx:362 The Ask AI box's placeholder ran to three lines in a two-line box on a phone and lost its last word. -> A visible label ("Ask a question in a sentence") and no placeholder; the examples under the box stay.

Ask first
- Sixteen page headings are in title case, against the brief's sentence case: "Search Everything", "Capital & Debt", "Data Downloads", "Data Quality & Freshness", "Evidence & Sources", "Explore the Riverhead Town Budget", "Funds Explorer", "Know Your Rights", "Outlier Watch", "Riverhead Financial Health", "Riverhead Governance & Accountability", "Riverhead Payroll Explorer", "2026 Candidate Watch", "2027 Spending Reduction", "2026 Early Retirement Buyout" and "Budget Changes, Live". Several are feature names reused in links, the search index, verify scripts and the apps' page lists. -> Sentence case on the page headings, or keep them as names; the owner's call.

Suggested, not changed
- /top-earners/ is 21,383 px tall on a 375 px phone (8,909 at 1280): each of the 35 people in its three lists stacks into six lines (web/app/site.css:35, .rbl-stack). Setting two figures to a line on a phone would save about 1,900 px. The "On this page" list already reaches every section in one tap, so this stays a suggestion.

Waived
- The freshness dot in the status line (components/DisclaimerBanner.tsx:22) is a status with its words beside it ("Recently refreshed", "Refresh may be delayed", "Refresh overdue"), the same on every page, so the detector's status-dot hit is not a finding.
- The detector's invented-stat at app/top-earners/page.tsx:237 is the total row of a breakdown whose parts sum to 100%.

Worth keeping
- The menu: a page search, quick links, groups with the current page marked, in both modes and at 375 px.
- Results: the match highlighted, kind filters with counts, and the query kept in the URL (?q=), so back and sharing work.
- axe-core: no WCAG 2.2 AA violations on any of the three pages at 375 and 1280; no sideways scroll from 375 to 1920 or at 200% zoom; a 3 px focus ring on every tab stop, in reading order.
- /top-earners/: every figure beside its source, Newsday's labelled as Newsday's.

Not checked
- Performance (not profiled).
- A real screen reader; Ask AI with a real key; the operating system's largest text size beyond 200% browser zoom.
- The other 116 pages, except that the field colours were measured on /payroll/ and /tax-bill/ in dark mode.

## After treatment (light case: the findings only)

- /search/: the box has a visible label and no placeholder; the six examples sit under it as buttons until something is typed (Tab reaches the first, Enter runs it); the line repeating the subtitle is gone. A failed index shows LoadError ("The search couldn’t load its index. This site’s own data file did not load. Your connection may have dropped. The menu still lists every page on the site.", then "Try again"), checked by blocking the index and retrying. Result labels and kind filters are neutral. The Ask AI box has a visible label. The search box sits 28 px lower on a phone, for the label (504 px).
- Every page: text fields take the palette in dark mode (the search, Ask AI and /payroll/ fields measured #172331 with #e6edf4 text; they were #3b3b3b); the status line under each title wraps without hanging separators.
- Checks: all 81 verify checks; verify-browser: axe 0 on 11 routes, and the controls on 118 pages in both modes with none below AA; tap targets 0 failing at 390 and 1280 on 119 pages; axe no violations on /search/, /top-earners/ and / at 375 and 1280; no sideways scroll from 375 to 1920 or at 200% zoom; copy-lint 0 FAIL and 0 WARN on /search/; detector on the changed files: the two status dots above, kept.
- Self-check: cover the logo: the examples are Riverhead's own (Hegermiller, Island Water Park, September 15). Neighbour test: the kind labels carry the kind in words, not borrowed colours. Containers: unchanged; tints down from five families to one. Colours: each one left marks a status, a link or a match. Dots: the freshness dot, with its words. Task: the box is still the first field, the examples one Tab after it.
- Not done: the fresh-context look by a sub-agent (this session starts agents only when asked).

Score after: 24/24 Discharged  Task path 4 · Truth 4 · Native fit 4 · States 4 · Access 4 · Specificity 4
Task path 3 -> 4
States 3 -> 4
Specificity 3 -> 4
