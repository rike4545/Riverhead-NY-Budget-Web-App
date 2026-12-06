# CONTEXT

Short working state for the next session (person or AI). Read this first, then `README.md`.
Keep it under ~40 lines. Update it at the end of every working session. This repo is public: keep this file technical — no credentials, business plans or private notes.

## Current focus
- Riverhead Budget Live: Town budgets, taxes, payroll and Board decisions in plain English, traced to official records.

## Decisions locked
- 2027 budget adoption reflected (PR #224).
- Site prose edited for machine-writing tells (humanizer skill).

## Verify (run before calling anything done)
```bash
fail=0; for t in etl/test_*.py; do python3 "$t" || { fail=1; break; }; done; test $fail -eq 0
cd web && npm install && npx tsc --noEmit && npm run verify:quiet
```
Expected: every ETL test passes and verify reports no failures (a subset of `quality-gate.yml`, which also rebuilds ETL data, verifies authority sources and runs browser accessibility checks). Meeting-record and tap-target steps are in `CLAUDE.md`.

## Open questions / deferred
- Open dependency PRs #219, #220.

## Pick up here
Check #219/#220 pass the quality gate; merging is the owner's call.

_Last updated: 2026-12-06_
