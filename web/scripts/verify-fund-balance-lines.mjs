// Checks that fund-balance draws are split by fund, and that no line is counted
// twice, on /fund-balance-draws/ and in the data behind it.
//
// lib/fund-balance-lines.ts turns a statement's 9999 lines (Appropriated Fund
// Balance) into one entry per fund, at the figure on the budget table the
// Board adopted wherever the ETL read that fund's 9999 row (2026-765: $280,000
// adopted, $150,000 in section G). This script:
//   1. tests that split on made-up statements the published data does not
//      contain yet: two districts in one resolution, a fund named without an
//      amount beside one with an amount, a table that corrects one fund;
//   2. checks every adopted draw in the published data: each resolution is
//      counted once, and its per-fund entries add up to its adopted lines;
//   3. recomputes the built page's totals from the source lines,
//      independently of the page's code. A line counted twice, on the General
//      Fund side or the other-funds side, fails here;
//   4. checks each meeting's "Drawn from fund balance" total, which the ETL
//      computes, against the same lines.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { correctedAmount, drawsByFund, fundBalanceLines } from '../lib/fund-balance-lines.ts'

const web = join(dirname(fileURLToPath(import.meta.url)), '..')
let failures = 0
const fail = (message) => { console.error(`VERIFY FAILED: ${message}`); failures += 1 }
const cents = (n) => Math.round(n * 100)
const GENERAL_FUND = 'General Fund'

/**
 * The draw by fund, worked out here without lib/fund-balance-lines.ts: section
 * G's 9999 lines grouped by fund, each group replaced by the adopted table's
 * rows in the same fund where the ETL read any (a row read as a return or a
 * swap aside), then each fund section G does not name where the table moves a
 * 9999 row into spending (reads "draw"). null where nothing is priced. A fund
 * whose rows in the table are all returns or swaps is not drawn on (2026-937).
 */
function adoptedByFund(r) {
  const names = r.funding?.fundBalanceFunds ?? []
  const groups = new Map()
  const named = new Set()
  ;(r.funding?.accounts ?? [])
    .filter((a) => a.kind === 'revenue' && a.code.split('-')[1] === '9999')
    .forEach((a, i) => {
      const fund = names[i] ?? a.fund
      const g = groups.get(fund) ?? { codes: new Set(), amounts: [] }
      g.codes.add(a.fund)
      named.add(a.fund)
      if (a.amount != null) g.amounts.push(a.amount)
      groups.set(fund, g)
    })
  const out = new Map()
  for (const [fund, g] of groups) {
    const printed = (r.tableFundBalance ?? []).filter((t) => g.codes.has(t.fund))
    const rows = printed.filter((t) => t.reads !== 'return' && t.reads !== 'swap').map((t) => t.amount)
    if (printed.length && !rows.length) continue
    const used = rows.length ? rows : g.amounts
    out.set(fund, used.length ? used.reduce((s, n) => s + n, 0) : null)
  }
  for (const t of r.tableFundBalance ?? []) {
    if (t.reads !== 'draw' || named.has(t.fund)) continue
    const fund = t.fundName ?? t.fund
    out.set(fund, (out.get(fund) ?? 0) + t.amount)
  }
  return out
}
/** An adopted draw, by section G or by the adopted table alone. */
const isDraw = (r) => adoptedByFund(r).size > 0

// ── 1. The split, on made-up statements ──────────────────────────────────────
const line = (code, amount, kind = 'revenue') => ({ code, kind, fund: code.split('-')[0], amount })
/** A statement whose 9999 lines draw on the named funds, in order. */
const statement = (lines, funds) => ({ accounts: lines, fundBalanceFunds: funds, fundBalanceClasses: funds.map(() => null) })
/** A 9999 row of the adopted budget table, as the ETL writes it, with what the table reads it as. */
const row = (code, amount, reads, fundName) => ({
  code, fund: code.split('-')[0], amount, row: `${code} Appropriated Fund Balance $${amount.toLocaleString('en-US')}`,
  ...(reads !== undefined ? { reads, fundName: fundName ?? code.split('-')[0] } : {}),
})
const shape = (entries) => entries.map(({ fund, amount, unpricedLines }) => ({ fund, amount, unpricedLines }))

const cases = [
  {
    name: 'two districts in one resolution, both priced',
    funding: statement([line('SL1-9999-000-00000-0', 98000), line('EW1-9999-000-00000-0', 35000), line('SL1-5-5182-412-000-00000', 133000, 'appropriation')], ['Street Lighting District', 'Water District']),
    want: [{ fund: 'Street Lighting District', amount: 98000, unpricedLines: 0 }, { fund: 'Water District', amount: 35000, unpricedLines: 0 }],
  },
  {
    name: 'a district named without an amount beside a priced one',
    funding: statement([line('ES7-9999-000-00000-0', 800000), line('CM5-9999-000-00000-8', null)], ['Sewer Denitrification Reserve (ES7)', 'Community Preservation — capital']),
    want: [{ fund: 'Sewer Denitrification Reserve (ES7)', amount: 800000, unpricedLines: 0 }, { fund: 'Community Preservation — capital', amount: null, unpricedLines: 1 }],
  },
  {
    name: 'the General Fund beside a district',
    funding: statement([line('A01-9999-000-00000-0', 10000), line('DA1-9999-000-00000-0', 20000)], [GENERAL_FUND, 'Highway Fund']),
    want: [{ fund: GENERAL_FUND, amount: 10000, unpricedLines: 0 }, { fund: 'Highway Fund', amount: 20000, unpricedLines: 0 }],
  },
  {
    name: 'two lines in one fund',
    funding: statement([line('A01-9999-000-00000-0', 48128.53), line('A01-9999-000-00000-0', 31871.47)], [GENERAL_FUND, GENERAL_FUND]),
    want: [{ fund: GENERAL_FUND, amount: 80000, unpricedLines: 0 }],
  },
  {
    name: 'a priced and an unpriced line in one fund',
    funding: statement([line('EW1-9999-000-00000-0', 30000), line('EW1-9999-000-00000-0', null)], ['Water District', 'Water District']),
    want: [{ fund: 'Water District', amount: 30000, unpricedLines: 1 }],
  },
  {
    name: 'other revenue and appropriation lines are not fund balance',
    funding: statement([line('A01-9999-000-00000-0', 1874218), line('A01-2410-357-00000-1', 122500), line('A01-9-9901-900-V01-00000', 1996718, 'appropriation')], [GENERAL_FUND]),
    want: [{ fund: GENERAL_FUND, amount: 1874218, unpricedLines: 0 }],
  },
  {
    name: 'the adopted table outranks section G (2026-765)',
    funding: statement([line('A01-9999-000-00000-0', 150000), line('A01-1-1420-433-000-00000', 150000, 'appropriation')], [GENERAL_FUND]),
    table: [row('A01-9999-000-00000-0', 280000)],
    want: [{ fund: GENERAL_FUND, amount: 280000, unpricedLines: 0 }],
  },
  {
    name: 'a table corrects only the fund it names',
    funding: statement([line('A01-9999-000-00000-0', 100), line('DA1-9999-000-00000-0', 50)], [GENERAL_FUND, 'Highway Fund']),
    table: [row('A01-9999-000-00000-0', 120)],
    want: [{ fund: GENERAL_FUND, amount: 120, unpricedLines: 0 }, { fund: 'Highway Fund', amount: 50, unpricedLines: 0 }],
  },
  {
    name: 'a table row in a fund section G does not draw on is not counted',
    funding: statement([line('DA1-9999-000-00000-0', 171284.25)], ['Highway Fund']),
    table: [row('DA1-9999-000-00000-0', 171284.25), row('A01-9999-000-00000-0', 17972.55)],
    want: [{ fund: 'Highway Fund', amount: 171284.25, unpricedLines: 0 }],
  },
  {
    name: 'the table prices a line section G names without an amount',
    funding: statement([line('CM5-9999-000-00000-8', null)], ['Community Preservation — capital']),
    table: [row('CM5-9999-000-00000-8', 25000)],
    want: [{ fund: 'Community Preservation — capital', amount: 25000, unpricedLines: 0 }],
  },
  {
    name: 'two table rows in one fund add up',
    funding: statement([line('A01-9999-000-00000-0', 5000), line('A01-9999-000-00000-0', 108613)], [GENERAL_FUND, GENERAL_FUND]),
    table: [row('A01-9999-000-00000-0', 5000), row('A01-9999-000-00000-0', 108613)],
    want: [{ fund: GENERAL_FUND, amount: 113613, unpricedLines: 0 }],
  },
  { name: 'no section G, and a row the table did not read', funding: null, table: [row('ES7-9999-000-00000-0', 650000)], want: [] },
  {
    name: 'no section G, and a row the table moves into spending (2026-767)',
    funding: null,
    table: [row('ES7-9999-000-00000-0', 650000, 'draw', 'Sewer Denitrification Reserve (ES7)')],
    want: [{ fund: 'Sewer Denitrification Reserve (ES7)', amount: 650000, unpricedLines: 0 }],
  },
  {
    name: 'a return and a swap are not draws, in any fund (2026-569, 2026-471)',
    funding: statement([line('A01-9999-000-00000-0', 100)], [GENERAL_FUND]),
    table: [row('A01-9999-000-00000-0', 100, null), row('A01-9999-000-00000-0', 17972.55, 'return', GENERAL_FUND), row('DA1-9999-000-00000-0', 7677.64, 'swap', 'Highway Fund')],
    want: [{ fund: GENERAL_FUND, amount: 100, unpricedLines: 0 }],
  },
  {
    name: 'a fund only the table draws on, beside one section G names',
    funding: statement([line('DA1-9999-000-00000-0', 171284.25)], ['Highway Fund']),
    table: [row('DA1-9999-000-00000-0', 171284.25, 'draw', 'Highway Fund'), row('ES7-9999-000-00000-0', 650000, 'draw', 'Sewer Denitrification Reserve (ES7)')],
    want: [{ fund: 'Highway Fund', amount: 171284.25, unpricedLines: 0 }, { fund: 'Sewer Denitrification Reserve (ES7)', amount: 650000, unpricedLines: 0 }],
  },
  {
    name: 'a fund balance line the adopted table lowers (2026-937)',
    funding: statement([line('A01-9999-000-00000-0', 70000)], [GENERAL_FUND]),
    table: [row('A01-9999-000-00000-0', 70000, 'return', GENERAL_FUND)],
    want: [],
  },
  {
    name: 'the State code for unassigned fund balance (2026-23)',
    funding: null,
    table: [row('A01-917-000-00000', 500, 'draw', GENERAL_FUND)],
    want: [{ fund: GENERAL_FUND, amount: 500, unpricedLines: 0 }],
  },
]
for (const c of cases) {
  const entries = drawsByFund(c.funding, c.table ?? [])
  const got = shape(entries)
  if (JSON.stringify(got) !== JSON.stringify(c.want)) fail(`split, ${c.name}: got ${JSON.stringify(got)}, want ${JSON.stringify(c.want)}`)
  const want = cents(Array.from(adoptedByFund({ funding: c.funding, tableFundBalance: c.table }).values()).reduce((s, n) => s + (n ?? 0), 0))
  const sum = cents(entries.reduce((s, e) => s + (e.amount ?? 0), 0))
  if (want !== sum) fail(`split, ${c.name}: entries add to ${sum / 100}, its adopted lines to ${want / 100}`)
}

// The resolution's amount once a table corrects its draw. A priced 9999 line
// moves section G's figure by the difference; a blank one is the same money as
// section G's other lines, so its table figure replaces rather than adds.
const fix = (amount, ...funds) => correctedAmount(amount, funds.map(([statement, table]) => ({ statement, table })))
for (const [name, got, want] of [
  ['2026-765', fix(150000, [150000, 280000]), 280000],
  ['a table below section G', fix(300000, [300000, 280000]), 280000],
  ['a draw beside another source', fix(99322, [80000, 90000]), 109322],
  ['a blank 9999 line priced at section G\'s figure', fix(25000, [null, 25000]), 25000],
  ['a blank 9999 line priced above it', fix(25000, [null, 30000]), 30000],
  ['no correction', fix(25000), 25000],
]) if (got !== want) fail(`corrected amount, ${name}: got ${got}, want ${want}`)

// ── 2. Every adopted draw in the published data ──────────────────────────────
const meetingDir = join(web, 'public/data/meetings')
const index = JSON.parse(readFileSync(join(meetingDir, 'fiscal-index.json'), 'utf8'))
const draws = []
for (const slug of index.meetings) {
  for (const r of JSON.parse(readFileSync(join(meetingDir, `${slug}-fiscal.json`), 'utf8')).resolutions ?? []) {
    if (!isDraw(r) || r.vote?.adopted !== true) continue
    draws.push({ slug, r })
  }
}
const counted = new Map()
for (const { slug, r } of draws) {
  const key = r.number ?? `${slug}:${r.title}`
  if (counted.has(key)) fail(`resolution ${key} is an adopted draw in both ${counted.get(key)} and ${slug}`)
  counted.set(key, slug)
  const lines = fundBalanceLines(r.funding)
  const entries = drawsByFund(r.funding, r.tableFundBalance)
  const funds = entries.map((e) => e.fund)
  if (new Set(funds).size !== funds.length) fail(`${r.number}: a fund appears twice in its split`)
  const adopted = adoptedByFund(r)
  if (adopted.size !== entries.length) fail(`${r.number}: ${entries.length} entries for ${adopted.size} funds`)
  const namedFunds = new Set(lines.map((l) => l.fundName).filter((fund) => adopted.has(fund))).size
  if (entries.filter((e) => e.named).length !== namedFunds) fail(`${r.number}: ${entries.filter((e) => e.named).length} entries marked as named for ${namedFunds} section G funds`)
  for (const t of r.tableFundBalance ?? []) {
    if (!['draw', 'return', 'swap', null].includes(t.reads)) fail(`${r.number}: table row ${t.code} has no read (${t.reads})`)
  }
  for (const e of entries) {
    if ((e.amount === null ? null : cents(e.amount)) !== (adopted.get(e.fund) == null ? null : cents(adopted.get(e.fund)))) {
      fail(`${r.number}: ${e.fund} is counted at ${e.amount}, its adopted lines add to ${adopted.get(e.fund)}`)
    }
  }
  for (const t of r.tableFundBalance ?? []) {
    if (!t.row.startsWith(t.code) || !t.row.replace(/[\s,]/g, '').includes(String(t.amount).replace(/\.0+$/, ''))) {
      fail(`${r.number}: table row "${t.row}" does not carry its account ${t.code} and figure ${t.amount}`)
    }
  }
}

// ── 3. The built page, against the source lines ──────────────────────────────
// A vote amending a later year's budget ("Amendment #3 to the 2027 Preliminary
// Budget") changes that budget's planned use of fund balance, not this year's
// balance, so the page leaves it out. The same rule as amendsLaterBudget in
// lib/fiscal-commitments-2027.ts, written again here so the two are checked
// against each other rather than one against itself.
const COMMITMENT_YEAR = 2026
const amendsLaterBudget = (r) => {
  const m = (r.title ?? '').match(/\b(20\d\d)\s+(?:Tentative|Preliminary|Adopted)?\s*Budget\b/i)
  return !!m && Number(m[1]) > COMMITMENT_YEAR
}
const laterBudget = draws.filter(({ r }) => amendsLaterBudget(r))
let generalFund = 0
let otherFunds = 0
for (const { r } of draws.filter(({ slug, r }) => slug.startsWith(`${COMMITMENT_YEAR}-`) && !amendsLaterBudget(r))) {
  for (const [fund, amount] of adoptedByFund(r)) {
    if (fund === GENERAL_FUND) generalFund += amount ?? 0
    else otherFunds += amount ?? 0
  }
}

const pageFile = join(web, 'out/fund-balance-draws/index.html')
if (!existsSync(pageFile)) {
  fail('out/fund-balance-draws/index.html is missing; build the site first')
} else {
  const html = readFileSync(pageFile, 'utf8')
  const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1]
  const tags = (name) => Array.from(html.matchAll(new RegExp(`<[^>]*\\b${name}="[^"]*"[^>]*>`, 'g'))).map((m) => m[0])
  const amount = (v) => (v === undefined || v === '' ? null : Number(v))

  // Other funds: one group per fund, each adding up to its own rows.
  const groups = tags('data-other-fund').map((t) => ({ fund: attr(t, 'data-other-fund'), total: amount(attr(t, 'data-other-fund-total')) }))
  const rows = tags('data-other-fund-row').map((t) => ({ fund: attr(t, 'data-other-fund-row'), amount: amount(attr(t, 'data-amount')) }))
  const pageOther = amount(tags('data-other-funds-total').map((t) => attr(t, 'data-other-funds-total'))[0])
  if (!groups.length) fail('/fund-balance-draws/ shows no other-fund groups; the markup may have changed')
  if (new Set(groups.map((g) => g.fund)).size !== groups.length) fail('/fund-balance-draws/ lists a fund twice')
  for (const g of groups) {
    const own = rows.filter((r) => r.fund === g.fund)
    const priced = own.filter((r) => r.amount !== null)
    const sum = priced.length ? cents(priced.reduce((s, r) => s + r.amount, 0)) : null
    if ((g.total === null ? null : cents(g.total)) !== sum) fail(`/fund-balance-draws/: ${g.fund} shows ${g.total}, its rows add to ${sum === null ? null : sum / 100}`)
  }
  const groupSum = cents(groups.reduce((s, g) => s + (g.total ?? 0), 0))
  if (pageOther === null || groupSum !== cents(pageOther)) fail(`/fund-balance-draws/: the fund subtotals add to ${groupSum / 100}, the page's total is ${pageOther}`)
  if (pageOther === null || cents(pageOther) !== cents(otherFunds)) fail(`/fund-balance-draws/: other funds total ${pageOther}, the source lines add to ${otherFunds}`)

  // General Fund: the documented and other-tier totals together are every
  // General Fund 9999 line, once.
  const ledger = Object.fromEntries(tags('data-ledger').map((t) => [attr(t, 'data-ledger'), amount(attr(t, 'data-ledger-total'))]))
  const documented = ledger['Charged to A01-9999']
  const otherTier = ledger['other-tier'] ?? 0
  if (documented == null) fail('/fund-balance-draws/: the "Charged to A01-9999" total is missing')
  else if (cents(documented + otherTier) !== cents(generalFund)) {
    fail(`/fund-balance-draws/: General Fund draws on the page add to ${documented + otherTier}, the source lines to ${generalFund}`)
  }
  if (!failures) {
    console.log(
      `Fund-balance lines: ${cases.length} split cases pass; ${draws.length} adopted draws each counted once; ` +
      `/fund-balance-draws/ matches its source lines (General Fund ${generalFund.toLocaleString('en-US')}, ` +
      `other funds ${otherFunds.toLocaleString('en-US')} in ${groups.length} funds; ` +
      `${laterBudget.length} vote${laterBudget.length === 1 ? '' : 's'} amending a later year's budget left out: ${laterBudget.map(({ r }) => r.number).join(', ') || 'none'}).`,
    )
  }
}

// ── 4. Each meeting's "Drawn from fund balance", against the same lines ──────
// etl/parse_fiscal_impact.py computes the total /fiscal-impact/ shows for each
// meeting (adopted_draws). It must count every draw as section 3 does.
let meetingTotals = 0
for (const slug of index.meetings) {
  const data = JSON.parse(readFileSync(join(meetingDir, `${slug}-fiscal.json`), 'utf8'))
  const want = (data.resolutions ?? []).reduce(
    (s, r) => s + Array.from(adoptedByFund(r).values()).reduce((n, a) => n + (a ?? 0), 0), 0)
  const got = data.summary?.fundBalanceDrawTotal ?? 0
  if (cents(got) !== cents(want)) fail(`${slug}: summary.fundBalanceDrawTotal is ${got}, its draws at the adopted figures add to ${want}`)
  else meetingTotals += 1
}
if (!failures) console.log(`Fund-balance lines: ${meetingTotals} meeting totals count each draw at its adopted figure.`)

if (failures) process.exit(1)
