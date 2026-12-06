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
for t in etl/test_*.py; do python3 "$t" || break; done
cd web && npm install && npx tsc --noEmit && npm run verify:quiet
```
Expected: every ETL test passes and verify reports no failures (same as `quality-gate.yml`). Meeting-record and tap-target steps are in `CLAUDE.md`.

## Open questions / deferred
- Open dependency PRs #219, #220.

## Pick up here
Merge #219/#220 after the quality gate passes.

_Last updated: 2026-12-06_
