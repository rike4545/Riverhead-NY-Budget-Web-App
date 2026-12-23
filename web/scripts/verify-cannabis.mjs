// /cannabis/ (lib/cannabis.ts), the page left out of the menu on purpose.
// - each quotation and reported fact is in the excerpts kept in etl/data/cannabis/records.txt;
// - the Board's four votes are the ones in the meeting records and the 2021 minutes;
// - the cannabis tax is the State report's and the budgets', and the parks' costs follow from the
//   resolutions that closed them;
// - the tax split adds up, and the built page names no way to buy, says it is hidden, and links its sources.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as c from '../lib/cannabis.ts'

const root = process.cwd()
const fail = (m) => { console.error(`CANNABIS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const squash = (t) => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
const records = squash(read('../etl/data/cannabis/records.txt')), lib = read('lib/cannabis.ts')
const needs = (...ss) => { for (const s of ss) if (!records.includes(squash(s))) fail(`the kept excerpts do not say "${s}"`) }

needs('December thirty-first, two thousand twenty-one', 'No local law may be adopted after', 'within five hundred feet of a building containing a school', 'a tax of nine percent of the amount charged', 'at the rate of four percent', 'retain twenty-five percent', 'remaining seventy-five percent',
  'Riverhead is one of four towns on Long Island that did not opt out', 'The board voted 4-1 to adopt the code', 'a minimum distance of 1,000 feet from schools', 'within 2,500 feet of another marijuana business', 'generally require 1,000 feet between retail dispensaries', 'about 1,845 feet apart',
  'have operated since late 2024', '720 Main Road in Aquebogue', "upheld the town's residential setback rules", 'remains unresolved by the appellate court', 'preempted by state law', 'about 3 in 10 people', 'reaction time', 'no marijuana equivalent of a Breathalyzer', 'nearly 30 arrests for drugged driving', 'dismissed the lawsuit Nov. 25', 'up to $475 an hour', 'lacked legal capacity', 'Aboff\'s Paints', 'former bank building')
for (const m of (lib + read('app/cannabis/page.tsx')).replace(/^\s*\/\/.*$/gm, '').matchAll(/“([^”]{14,})”/g)) { const q = squash(m[1]).replace(/[.?,]$/, ''); if (!records.includes(q)) fail(`"${m[1]}" is not in the kept excerpts`) }

// ── The votes ─────────────────────────────────────────────────────────────────
const minutes = squash(read('../etl/data/past-minutes/2021-07-07.txt'))
if (!/2021-472 Adopts a Local Law to Opt Out of Allowing Cannabis Retail Dispensaries .{0,140}RESULT: NOT ADOPTED \[2 TO 3\].{0,140}AYES: Yvette Aguiar, Kenneth Rothwell NAYS: Tim Hubbard, Catherine Kent, Frank Beyrodt/.test(minutes)) fail('the 2021 minutes do not show the opt-out law failing 2 to 3')
const vote = (date, number) => JSON.parse(read(`public/data/meetings/${date}.json`)).resolutions.find((r) => r.number === number)
const sue = vote('2025-10-21', '2025-888'), appeal = vote('2026-12-15', '2026-1122'), hearing = vote('2025-08-05', '2025-688')
if (!sue?.adopted || !/Cannabis/.test(sue.title)) fail('2025-888 is not the vote to sue the State')
if (!appeal?.adopted || Object.values(appeal.votes).filter((v) => v === 'aye').length !== 4) fail('2026-1122 was not adopted 4 to 0')
if (!hearing?.adopted) fail('the August 2025 hearing on a pause was not set')
const later = ['2025-08-19', '2025-09-03', '2025-09-16', '2025-10-07', '2025-10-21'].filter((d) => existsSync(join(root, `public/data/meetings/${d}.json`)))
for (const d of later) for (const r of JSON.parse(read(`public/data/meetings/${d}.json`)).resolutions) if (/moratorium/i.test(r.title) && /cannabis/i.test(r.title) && r.adopted) fail(`${d}: ${r.number} adopts a pause, and the page says there is none`)
for (const s of c.STEPS) if (s.resolution && !['2021-472', '2025-888', '2026-1122'].includes(s.resolution)) fail(`${s.resolution} is not checked here`)

// ── The money ─────────────────────────────────────────────────────────────────
const index = JSON.parse(read('public/data/financial-reports/index.json')).documents
const afr = JSON.parse(read('public/data/financial-reports', index.find((d) => d.url === c.SOURCES.report.url).json)).pages.find((p) => p.page === 11)?.text ?? ''
if (!squash(afr).includes('1116 - Tax on Adult-Use Cannabis $801,128.25 - -') || c.REVENUE.actual2025 !== 801128.25) fail('the 2025 State report does not give $801,128.25, with nothing for the two years before')
const line = JSON.parse(read('public/data/budget-2027-preliminary-lines.json')).lines.find((l) => l.account.startsWith('A01-1116-'))
if (line.adopted !== c.REVENUE.budget2026 || line.request !== c.REVENUE.asked2027 || line.preliminary !== c.REVENUE.budget2027 || line.page !== 47) fail('the budgeted cannabis tax does not match')
if (c.TAX.local * 0.75 !== c.TAX.town || c.TAX.town + c.TAX.county !== c.TAX.local) fail('the local tax does not split 75 and 25')
const closed = JSON.parse(read('../etl/data/capital-projects/closures-2026-06-16.json')).resolutions
const park = closed['2026-580'], courts = closed['2026-579']
if (!/\$256,000 of the General Fund’s Tax on Adult-Use Cannabis balance and \$67,000/.test(park.whereas) || !park.adjustments.includes('Transfers from Other Funds-A01 $ 29,132.05') || !park.adjustments.includes('Transfers from Other Funds-CM3 $ 67,000.00') || Math.abs(256_000 - 29_132.05 - c.SPENT[0].amount) > 0.005) fail('Bayberry Park’s cost was not all cannabis tax')
if (!/final cost of \$16,220/.test(courts.whereas) || !/Cannabis/.test(courts.whereas) || c.SPENT[1].amount !== 16_220) fail('the pickleball courts’ cost is not the resolution’s')
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(lib + read('app/cannabis/page.tsx') + records)) fail('the page or its records contain an email address')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/cannabis/index.html')
if (!existsSync(out)) fail('out/cannabis/index.html was not built')
else {
  const html = readFileSync(out, 'utf8'), t = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&'))
  for (const s of ["You found the page that isn't in the menu", '$801,128 in 2025', '$226,868', '$16,220', 'Buyers must be 21 or older', "Three things worth asking the Town", ...c.SHOPS.map((x) => x.name), ...c.RULES.map((r) => r.now), ...c.STEPS.map((s) => s.what), ...[...c.BENEFITS, ...c.DRAWBACKS].map((p) => p.title)]) if (!t.includes(squash(s))) fail(`the page does not say "${s}"`)
  for (const s of Object.values(c.SOURCES)) if (!html.includes(s.url)) fail(`the page does not link ${s.short}`)
}
if (!process.exitCode) console.log(`Cannabis verified: ${c.SHOPS.length} shops, ${c.RULES.length} rules, the votes, the tax and what it paid for.`)
