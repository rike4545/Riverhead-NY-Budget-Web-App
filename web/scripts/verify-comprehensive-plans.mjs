// /comprehensive-plans/ (lib/comprehensive-plans.ts).
// - every quote from either plan is in the kept excerpt of that plan, on the page it gives;
// - each kept excerpt names the URL the page links for it, and the 2024 plan is the one the tracker cites;
// - every theme quotes both plans, and names only quotes that exist;
// - the built page links both plans and the Town's page, and labels its summaries as this site's reading.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PLANS, Q03, Q24, TERMS, THEMES, TOWN_PAGE } from '../lib/comprehensive-plans.ts'

const root = process.cwd()
const fail = (m) => { console.error(`COMPREHENSIVE PLANS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const squash = (s) => s.replace(/\s+/g, ' ').replace(/[’‘']/g, "'").replace(/[“”"]/g, '"')
const dir = join(root, '../etl/data/comprehensive-plans')

for (const [key, quotes] of [['p03', Q03], ['p24', Q24]]) {
  const raw = readFileSync(join(dir, PLANS[key].excerpt), 'utf8')
  if (!raw.includes(PLANS[key].url)) fail(`the ${key} excerpt does not name ${PLANS[key].url}`)
  const pages = {}
  for (const block of raw.split(/^## /m).slice(1)) {
    const m = block.match(/^PDF page (\d+) \(([^)]+)\)\n([\s\S]*)$/)
    if (m) pages[m[2]] = { page: Number(m[1]), text: squash(m[3]) }
  }
  for (const [k, q] of Object.entries(quotes)) {
    const kept = pages[k]
    if (!kept) fail(`${key}.${k} has no kept passage`)
    else if (!kept.text.includes(squash(q.text))) fail(`${key}.${k} is not in its kept passage`)
    else if (kept.page !== q.page) fail(`${key}.${k} gives page ${q.page}, the kept passage is from page ${kept.page}`)
  }
}

const tracker = JSON.parse(readFileSync(join(root, 'public/data/comprehensive-plan.json'), 'utf8'))
if (!tracker.plan.url.startsWith(PLANS.p24.url)) fail('the 2024 plan is not the file the Comprehensive Plan tracker cites')
if (tracker.plan.adopted.resolution !== '2024-760' || !PLANS.p24.date.includes('2024-760')) fail('the 2024 adoption resolution differs from the tracker')
const pb = tracker.items.find((i) => i.id === 'pattern-book')
if (!pb || !pb.quote.startsWith(Q24.patternBook.text)) fail('the Pattern Book quote differs from the tracker')

for (const t of THEMES) {
  if (!t.then.length || !t.now.length) fail(`theme ${t.id} does not quote both plans`)
  for (const k of t.then) if (!Q03[k]) fail(`theme ${t.id} names an unknown 2003 quote ${k}`)
  for (const k of t.now) if (!Q24[k]) fail(`theme ${t.id} names an unknown 2024 quote ${k}`)
}
const housing = THEMES.find((t) => t.id === 'housing')
const wf = TERMS.find((r) => r.term === 'workforce housing')
if (!housing.change.includes(`${wf.now} times`) || !/against once/.test(housing.change) || wf.then !== 1) fail('the housing summary does not match the workforce housing count')

const out = join(root, 'out/comprehensive-plans/index.html')
if (!existsSync(out)) fail('out/comprehensive-plans/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  for (const u of [PLANS.p03.url, PLANS.p24.url, TOWN_PAGE]) if (!html.includes(u)) fail(`the page does not link ${u}`)
  for (const s of ['this site’s reading', 'What changed:', 'Comprehensive Plan tracker']) if (!html.includes(s)) fail(`the page does not say "${s}"`)
  if (!process.exitCode) console.log(`Comprehensive plans: ${Object.keys(Q03).length} quotes from 2003 and ${Object.keys(Q24).length} from 2024 match their kept pages; ${THEMES.length} themes quote both plans.`)
}
