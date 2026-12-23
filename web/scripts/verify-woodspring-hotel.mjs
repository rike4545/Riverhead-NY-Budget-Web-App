// /woodspring-hotel/ (lib/woodspring-hotel.ts).
// - every figure and quotation is in the excerpts kept in etl/data/woodspring-hotel/records.txt;
// - the same five members did vote 5-0 for the downtown hotel, and who moved and seconded it is right;
// - the distances to the landfill are worked out from the coordinates kept with the excerpts;
// - the 2027 budget has no hotel tax line, and the downtown sale's figures match the Town Square page's;
// - the built page gives each question an answer, says no one has voted, labels its suggestions and links its sources.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as h from '../lib/woodspring-hotel.ts'

const root = process.cwd()
const fail = (s) => { console.error(`WOODSPRING HOTEL VERIFY FAILED: ${s}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
const whole = (n) => n.toLocaleString('en-US')
const records = squash(read('../etl/data/woodspring-hotel/records.txt'))
const lib = read('lib/woodspring-hotel.ts')
const needs = (...ss) => { for (const s of ss) if (!records.includes(squash(s))) fail(`the kept excerpts do not say "${s}"`) }

const P = h.PLAN
needs(`a ${P.rooms}-room extended-stay hotel`, `about ${whole(P.squareFeet)} square feet on ${P.acres} acres`, `${whole(P.water)} gallons of water a day`, `${whole(P.retail.squareFeet)}-square-foot retail development would require about ${whole(P.retail.water)} gallons a day`,
  `roughly ${whole(P.approved.squareFeet)}-square-foot outlet center for the site in ${P.approved.when}`, `valid through ${P.approved.until}`, `about ${P.credits} development rights`,
  `${h.ROOMS.residenceInn}-suite Residence Inn`, `${h.ROOMS.hiltonGarden}-key Hilton Garden Inn`, `an ${h.OCCUPANCY.july2025}% occupancy rate`, `averaged ${h.OCCUPANCY.year2024.toFixed(1)}%`, `at ${h.OCCUPANCY.developer}% occupancy`,
  'a 322-acre mixed-use development', '146-key Home2 Suites', '300,000 square feet', '535 rental apartments', '350 Horseblock Road', 'Hotels are excluded.', 'at or near capacity', 'Ed Densieski said he supported the rezoning', 'The Town Board has the final say',
  'hold off on further hotel approvals while other applications are pending', 'would compete for the longer-stay guests other hotels rely on in winter')
if (h.ROOMS.residenceInn + h.ROOMS.hiltonGarden !== 245 || Math.abs(P.rooms / 245 - 0.5) > 0.01) fail('"245 rooms" and "half as many again" no longer hold')
// Every quotation in the library is in the excerpts, word for word.
for (const m of lib.replace(/^\s*\/\/.*$/gm, '').matchAll(/“([^”]{12,})”/g)) { const q = squash(m[1]).replace(/[.?,]$/, '').replace(/"/g, "'"); if (!records.replace(/"/g, "'").includes(q)) fail(`"${m[1]}" is not in the kept excerpts`) }

// ── The downtown vote ─────────────────────────────────────────────────────────
const meeting = JSON.parse(read('public/data/meetings/2026-08-04.json'))
const vote = meeting.resolutions.find((r) => r.number === h.DOWNTOWN.resolution)
if (!vote || !/PECONIC RIVER HOTEL/i.test(vote.title) || Object.keys(vote.votes).sort().join() !== 'Halpin,Kern,Merrifield,Rothwell,Waski' || !Object.values(vote.votes).every((v) => v === 'aye')) fail('the downtown hotel was not approved 5-0 by these five members')
else if (vote.mover !== 'Denise Merrifield' || vote.seconder !== 'Joann Waski') fail('the mover or seconder of the downtown vote is wrong')
if (h.MEMBERS.map((m) => m.who.replace('Supervisor ', '').split(' ').at(-1)).sort().join() !== Object.keys(vote?.votes ?? {}).sort().join()) fail('the page does not cover the five members')
if (h.SOURCES.downtown.url !== meeting.officialRecord.minutes.sourceUrl) fail('the August 4 link is not that meeting’s minutes')
const square = read('lib/town-square.ts')
for (const s of ['$2,625,000', 'March 14, 2027', 'It has not closed', '94-room']) if (!square.includes(s)) fail(`lib/town-square.ts no longer says "${s}", so check the downtown answer`)

// ── Distances ─────────────────────────────────────────────────────────────────
const at = (name) => { const m = records.match(new RegExp(`${name} (\\d+\\.\\d+), (-\\d+\\.\\d+)`)); if (!m) { fail(`no coordinates for ${name}`); return [0, 0] } return [+m[1], +m[2]] }
const miles = ([a, b], [c, d]) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * 3958.8 * Math.asin(Math.sqrt(x)) }
const landfill = at('Brookhaven Town Landfill'), blvd = at('Meadows Boulevard West, Yaphank \\(The Boulevard\\)'), lot = at('2009 Old Country Road, Riverhead')
if (Math.round(miles(landfill, blvd)) !== 4 || Math.round(miles(landfill, lot)) !== 14) fail(`the landfill is ${miles(landfill, blvd).toFixed(1)} and ${miles(landfill, lot).toFixed(1)} miles away`)

const { lines } = JSON.parse(read('public/data/budget-2027-preliminary-lines.json'))
if (lines.some((l) => l.kind === 'revenue' && /hotel|motel|occupancy|lodging/i.test(l.name))) fail('the 2027 budget has a hotel tax line now')
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(lib + read('app/woodspring-hotel/page.tsx') + records)) fail('the page or its records contain an email address')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/woodspring-hotel/index.html')
if (!existsSync(out)) fail('out/woodspring-hotel/index.html was not built')
else {
  const html = readFileSync(out, 'utf8'), t = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'))
  for (const a of h.ANSWERS) for (const s of [a.q, a.verdict, a.text[0]]) if (!t.includes(squash(s))) fail(`the page does not show "${s.slice(0, 60)}"`)
  for (const s of ['No one has voted, and positions can change', "It has not voted or set a public hearing", "These are this site's suggestions, not the Town's", ...h.MEMBERS.map((m) => m.who), ...h.SETTLE.map((x) => x.title)]) if (!t.includes(squash(s))) fail(`the page does not say "${s}"`)
  for (const s of Object.values(h.SOURCES)) if (!html.includes(s.url)) fail(`the page does not link ${s.short}`)
}
if (!process.exitCode) console.log(`WoodSpring hotel verified: ${h.ANSWERS.length} answers, the August vote, the distances and every quotation.`)
