// /energy-bills/ (lib/energy-bills.ts).
// - every quote from the Comptroller's report is in the kept passage for its key, on the page it gives;
// - the Long Island bill increases and LIPA's 2025 bill match the report's Figure 10 and page 16 text;
// - each suggestion quotes the report, and names only quotes that exist;
// - Riverhead's Assembly and Senate districts match the election data: both contests cover all 22 districts,
//   with the named member on the ballot; the Assembly member matches the site's other pages;
// - the built page links the report, labels the suggestions as this site's, and carries the LIPA caveat.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LEGISLATORS, LIPA_2025, LONG_ISLAND, Q, REPORT, SUGGESTIONS } from '../lib/energy-bills.ts'

const root = process.cwd()
const fail = (m) => { console.error(`ENERGY BILLS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const squash = (s) => s.replace(/\s+/g, ' ').replace(/[’‘']/g, "'").replace(/[“”"]/g, '"').replace(/–/g, '-')

const raw = readFileSync(join(root, '../etl/data/energy-bills', REPORT.excerpt), 'utf8')
if (!raw.includes(REPORT.url)) fail(`the kept excerpt does not name ${REPORT.url}`)
const kept = {}
for (const block of raw.split(/^## /m).slice(1)) {
  const m = block.match(/^PDF page (\d+) \(([^)]+)\)\n([\s\S]*)$/)
  if (m) kept[m[2]] = { page: Number(m[1]), text: m[3] }
}
for (const [k, q] of Object.entries(Q)) {
  const p = kept[k]
  if (!p) fail(`quote ${k} has no kept passage`)
  else if (!squash(p.text).includes(squash(q.text))) fail(`quote ${k} is not in its kept passage`)
  else if (p.page !== q.page) fail(`quote ${k} gives page ${q.page}, the kept passage is from page ${p.page}`)
}

const fig = kept.figure10?.text ?? ''
if (kept.figure10?.page !== 18) fail('Figure 10 is not kept from page 18')
const rows = { 'LIPA': LONG_ISLAND[0], 'Grid LI': LONG_ISLAND[1] }
for (const [label, r] of Object.entries(rows)) {
  const m = fig.match(new RegExp(`^ ${label}\\s+(\\d+)%\\s+\\$([\\d.,]+)\\s+\\$([\\d.,]+)`, 'm'))
  if (!m) fail(`Figure 10 has no ${label} row`)
  else if (Number(m[1]) !== r.pct || Number(m[2]) !== r.monthly || Number(m[3].replace(',', '')) !== r.yearly) fail(`${label}: the page gives ${r.pct}% ${r.monthly} ${r.yearly}, Figure 10 ${m[1]}% ${m[2]} ${m[3]}`)
}
if (!Q.lipaBill.text.endsWith('LIPA') || !squash(kept.lipaBill.text).includes(`LIPA 11 ($${LIPA_2025})`)) fail(`LIPA's 2025 bill is not $${LIPA_2025} on page 16`)

for (const s of SUGGESTIONS) {
  if (!s.quotes.length) fail(`suggestion "${s.title}" quotes nothing from the report`)
  for (const k of s.quotes) if (!Q[k]) fail(`suggestion "${s.title}" names an unknown quote ${k}`)
}

const map = JSON.parse(readFileSync(join(root, 'public/data/elections/riverhead-map.json'), 'utf8'))
const contests = map.elections.flatMap((e) => e.contests ?? [])
for (const [key, seat] of [['assembly-2026', LEGISLATORS.assembly], ['senate-2026', LEGISLATORS.senate]]) {
  const c = contests.find((x) => x.key === key)
  const last = seat.member.split(' ').pop()
  if (!c) fail(`no ${key} contest in the election data`)
  else {
    if (c.name !== seat.district) fail(`${key} is "${c.name}", the page says "${seat.district}"`)
    if (Object.keys(c.districts).length !== 22) fail(`${key} covers ${Object.keys(c.districts).length} of Riverhead's 22 districts`)
    if (!c.candidates.some((x) => x.name.endsWith(last))) fail(`${seat.member} is not on the ${key} ballot`)
  }
}
if (!readFileSync(join(root, 'lib/tax-cap-letter.ts'), 'utf8').includes(`Assembly Member ${LEGISLATORS.assembly.member}, whose district includes Riverhead`)) fail('the Assembly member differs from the tax cap page')

const out = join(root, 'out/energy-bills/index.html')
if (!existsSync(out)) fail('out/energy-bills/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  for (const s of [REPORT.url, REPORT.release, 'this site’s reading of the report', 'does not regulate LIPA', 'Help paying a bill now', LEGISLATORS.assembly.member]) if (!html.includes(s)) fail(`the page does not show "${s}"`)
  if (!process.exitCode) console.log(`Energy bills: ${Object.keys(Q).length} quotes match the kept report pages; Long Island rows match Figure 10; ${SUGGESTIONS.length} suggestions each quote the report; both districts cover Riverhead's 22 election districts.`)
}
