// /budget-reconciliation/ (lib/budget-reconciliation.ts, public/data/budget-ledger-2026.json).
// - each operating fund's adopted spending in the ledger equals the 2026 Adopted Budget Summary (lib/all-funds.ts);
// - each fund's adopted total equals the sum of its lines in the baseline the ledger names;
// - each changed account's amended figure is its adopted figure plus its changes, and fund changes are the sum of their accounts;
// - a resolution replaced by a later one is not also applied, and the counts match the lists;
// - the built page shows the totals, links the baseline and the data, and says it is not an official amended budget.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`BUDGET RECONCILIATION VERIFY FAILED: ${m}`); process.exitCode = 1 }
const near = (a, b) => Math.abs(a - b) < 0.01
const ledger = JSON.parse(readFileSync(join(root, 'public/data/budget-ledger-2026.json'), 'utf8'))
const baseline = JSON.parse(readFileSync(join(root, 'public/data/budget-supplement/current-lines.json'), 'utf8'))

if (ledger.baseline.url !== baseline.source.url) fail('the ledger names a different baseline from current-lines.json')
const summary = readFileSync(join(root, 'lib/all-funds.ts'), 'utf8')
const adoptedBySummary = Object.fromEntries([...summary.matchAll(/code: '([A-Z0-9]+)', name: '[^']+', appropriations2026: (\d+)/g)].map((m) => [m[1], Number(m[2])]))
const byLines = {}
for (const l of baseline.lines) if (l.kind === 'expenditure') byLines[l.account.split('-')[0]] = (byLines[l.account.split('-')[0]] ?? 0) + (l.adopted ?? 0)

const operating = ledger.funds.filter((f) => f.operating)
if (operating.length !== Object.keys(adoptedBySummary).length) fail(`${operating.length} operating funds in the ledger, ${Object.keys(adoptedBySummary).length} in the Adopted Budget Summary`)
for (const f of operating) {
  if (!near(f.adoptedAppropriations, adoptedBySummary[f.fund] ?? NaN)) fail(`${f.fund}: ledger adopted ${f.adoptedAppropriations}, Adopted Budget Summary ${adoptedBySummary[f.fund]}`)
  if (!near(f.adoptedAppropriations, byLines[f.fund] ?? NaN)) fail(`${f.fund}: adopted ${f.adoptedAppropriations} is not the sum of its baseline lines (${byLines[f.fund]})`)
  if (!near(f.amendedAppropriations, f.adoptedAppropriations + f.appropriationChange)) fail(`${f.fund}: amended is not adopted plus change`)
}

const change = {}
for (const a of ledger.accounts) {
  const net = a.changes.reduce((s, c) => s + c.delta, 0)
  if (!near(net, a.netChange)) fail(`${a.code}: net change ${a.netChange} is not the sum of its changes (${net})`)
  if (!near(a.amended, (a.adopted ?? 0) + a.netChange)) fail(`${a.code}: amended is not adopted plus net change`)
  const k = `${a.fund}:${a.kind}`
  change[k] = (change[k] ?? 0) + a.netChange
}
for (const f of ledger.funds) {
  if (!near(f.appropriationChange, change[`${f.fund}:appropriation`] ?? 0)) fail(`${f.fund}: spending change is not the sum of its accounts`)
  if (!near(f.revenueChange, change[`${f.fund}:revenue`] ?? 0)) fail(`${f.fund}: revenue change is not the sum of its accounts`)
}

const applied = new Set(ledger.resolutions.map((r) => r.number))
for (const s of ledger.superseded) {
  if (applied.has(s.number)) fail(`${s.number} is applied although ${s.replacedBy} replaced it`)
  if (!applied.has(s.replacedBy)) fail(`${s.number} is replaced by ${s.replacedBy}, which is not applied`)
}
const c = ledger.counts
for (const [k, list] of [['applied', 'resolutions'], ['needsReview', 'needsReview'], ['otherBudgets', 'otherBudgets'], ['superseded', 'superseded'], ['issues', 'issues'], ['accountsChanged', 'accounts']]) {
  if (c[k] !== ledger[list].length) fail(`counts.${k} is ${c[k]} but ${list} has ${ledger[list].length}`)
}

const out = join(root, 'out/budget-reconciliation/index.html')
if (!existsSync(out)) fail('out/budget-reconciliation/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  const general = ledger.funds.find((f) => f.fund === 'A01')
  const money = (n) => `$${Math.abs(Math.round(n)).toLocaleString('en-US')}`
  for (const s of [ledger.baseline.url, '/data/budget-ledger-2026.json', 'not an official amended budget', 'Resolutions to check', money(general.adoptedAppropriations), money(general.amendedAppropriations)]) {
    if (!html.includes(s)) fail(`the page does not show "${s}"`)
  }
  for (const r of ledger.needsReview) if (!html.includes(r.title)) fail(`the review queue does not list ${r.number}`)
  if (!process.exitCode) console.log(`Budget reconciliation: ${operating.length} operating funds match the Adopted Budget Summary and their lines; ${ledger.accounts.length} accounts and ${ledger.funds.length} funds add up; ${c.applied} resolutions applied, ${c.superseded} replaced, ${c.needsReview} to review.`)
}
