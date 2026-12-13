# CONTEXT

Short working state for the next session (person or AI). Read this first, then `README.md`.
Keep it under ~40 lines. Update it at the end of every working session. This repo is public: keep this file technical — no credentials, business plans or private notes.

## Current focus
- Riverhead Budget Live: Town budgets, taxes, payroll and Board decisions in plain English, traced to official records.
- Lighthouse and accessibility pass (2026-12-13). Home page on a local static build, mobile median of 3 runs: Performance 91 (runs 85 to 93), Accessibility 100, Best Practices 100, SEO 100. Desktop: 100 in all four.

## Decisions locked
- 2027 budget adoption reflected (PR #224).
- Site prose edited for machine-writing tells (humanizer skill).
- Canonical links are written at build time by `web/scripts/add-canonical.mjs`, not in per-page metadata, which would give every page the homepage address.
- Pressed color-swatch text uses `--rbl-on-fill` (white in light mode, navy in dark) so it meets contrast in both themes.

## Verify (run before calling anything done)
```bash
fail=0; for t in etl/test_*.py; do python3 "$t" || { fail=1; break; }; done; test $fail -eq 0
cd web && npm install && npx tsc --noEmit && npm run verify:quiet
```
Expected: every ETL test passes and verify reports no failures (a subset of `quality-gate.yml`, which also rebuilds ETL data, verifies authority sources and runs browser accessibility checks). Meeting-record steps are in `CLAUDE.md`.
Tap targets: `node scripts/audit-targets.mjs --width 390`, then `--width 1280` (from `web/`).
CI's browser check (`scripts/verify-browser.mjs`) runs light mode only. Dark mode has no CI check yet.

## Open questions / deferred
- Open dependency PRs #219, #220: check they pass the quality gate; merging is the owner's call.
- Add a dark-mode axe pass to `scripts/verify-browser.mjs`.
- Figures the UNSLOP detector flagged as `invented-stat` (11 hits in `web/app` and `web/components`) need source checks.
- No page has an `og:image` (needs an image asset). 62 pages have titles over 70 characters.
- Render-blocking CSS (70 to 140 ms), legacy JavaScript (about 12 KiB) and Google Analytics main-thread cost: product and analytics decisions.

## Pick up here
Add the dark-mode axe pass to CI, then the source checks for the flagged figures.

_Last updated: 2026-12-13_
