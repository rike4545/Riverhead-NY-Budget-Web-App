// /flash-flood-roads/ (lib/flash-flood-roads.ts, public/data/flash-flood-roads.json and flash-flood-check.json).
// - the ten places are the plan's ten, in its order, and every quotation, date and dollar figure is in the kept records
//   (etl/data/flood-roads/records.txt) or in a Board packet;
// - every sentence that counts or compares is still true of the data: eight of the nine mapped beside farmland, the flood zones, the
//   basins, how many the check misses, bare fields against covered ones;
// - the costs are worked out here again, from the prices in the kept records;
// - the built page shows the answer, every place and every source, and no one's address, name or tax-map number.
// etl/test_flood_roads.py checks how the water is followed.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`FLASH FLOOD ROADS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
const whole = (n) => Math.round(n).toLocaleString('en-US')
const DATA = JSON.parse(read('public/data/flash-flood-roads.json')), CHECK = JSON.parse(read('public/data/flash-flood-check.json'))
const lib = read('lib/flash-flood-roads.ts'), page = read('app/flash-flood-roads/page.tsx'), parts = ['FloodMap', 'FloodLookup', 'FloodCosts'].map((f) => read(`components/${f}.tsx`)).join('\n')
const records = squash(read('../etl/data/flood-roads/records.txt'))
const packet = (name) => squash(read(`../etl/data/meetings/${name}.txt`))
const says = (ok, what) => { if (!ok) fail(`no longer true, so the page needs rewording: ${what}`) }
const has = (text, where = records, name = 'the kept records') => { if (!where.includes(squash(text))) fail(`"${text}" is not in ${name}`) }

// ── The places ────────────────────────────────────────────────────────────────
const at = JSON.parse(read('../etl/data/flood-roads/places.json')).places, spots = new Map(CHECK.places.map((p) => [p.id, p]))
const ids = (places) => places.map((p) => p.id).sort().join()
if (ids(at) !== ids(DATA.places) || ids(at) !== ids(CHECK.places)) fail('the three lists of places differ: run etl/flood_roads/roads.py again')
if (at.some((p) => !!p.town_list !== !!DATA.places.find((q) => q.id === p.id)?.townList)) fail('the two files disagree about which places are on the Town’s list')
const listed = DATA.places.filter((p) => p.townList), others = DATA.places.filter((p) => !p.townList), mapped = listed.filter((p) => 'acres' in spots.get(p.id)).map((p) => ({ ...p, ...spots.get(p.id) }))
const plan = [...read('../etl/data/flood-roads/records.txt').matchAll(/^- (.+)$/gm)].map((m) => squash(m[1]))
if (plan.length !== 10 || listed.length !== 10 || listed.some((p, i) => !plan[i].startsWith(p.road))) fail(`the Town’s ten are not the plan’s, in its order: ${plan.join(' | ')}`)
says(others.length === 17, 'the README says 17 more places')
const farm = (p) => (spots.get(p.id).farm ?? 0) >= 0.2
says(mapped.length === 9, 'nine of the ten could be mapped')
says(mapped.filter(farm).length === 8, 'eight of the nine we could map run beside farmland')
says(listed.every((p) => mapped.some((q) => q.road === p.road && q.owner === 'Town')), 'all ten places are on Town roads')
says(mapped.filter((p) => p.high_risk >= 0.05).map((p) => p.id).join() === 'peconic-bay', 'only Peconic Bay Boulevard is in a high-risk flood zone')
says(mapped.filter((p) => p.inches.hundred >= 6).length < 9, 'the check misses some of the Town’s own places')
says(mapped.filter((p) => p.basin <= 100).length === 2, 'two of the nine have a Town basin beside the road')
says(Math.abs(CHECK.farm_acres / CHECK.land_acres - 1 / 3) < 0.02, 'farm parcels cover about a third of Riverhead')
says(CHECK.storms['ten-bare'].farm_feet > CHECK.storms.ten.farm_feet, 'bare fields put more farm-side road under water')
says(CHECK.check.every((s) => s.inches >= 6 && s.feet >= 40), 'every stretch in the check has six inches or more over 40 feet')
says(new Set(CHECK.check.map((s) => `${s.road}|${s.hamlet}`)).size === CHECK.storms.hundred.roads && CHECK.check.length === CHECK.storms.hundred.stretches, 'the list of roads and its count agree')

// ── Quotations and notes ──────────────────────────────────────────────────────
const october6 = packet('2026-10-06-vote-packet'), october20 = packet('2026-10-20-vote-packet'), december15 = packet('2026-12-15-vote-packet'), january21 = packet('2026-01-21-minutes')
const everything = [records, october6, october20, december15, january21].join(' ')
const notes = DATA.places.flatMap((p) => p.notes.map((n) => n.text)).join('\n')
for (const [where, text] of [['the records file', notes], ['the page', page.replace(/^\s*\/\/.*$/gm, '')]]) for (const m of text.matchAll(/“([^”]{9,})”/g)) {
  const q = squash(m[1]).replace(/[.,?]$/, '').replace(/^A lot/, 'a lot')
  if (!everything.includes(q)) fail(`${where} quotes "${m[1]}", which is not in the kept records`)
}
const keys = new Set([...lib.slice(lib.indexOf('export const SOURCES'), lib.indexOf('} as const')).matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]))
for (const p of DATA.places) for (const n of p.notes) for (const k of n.from) if (!keys.has(k)) fail(`${p.id} cites "${k}", which is not a source`)
if (others.some((p) => !p.notes.some((n) => n.from.length))) fail('a place that is not on the Town’s list has no source')
has('drainage system in that area was overwhelmed by the volume of rain', october6, 'the October 6 packet'); has('Misc –R&M – Drainage $70,000', october6, 'the October 6 packet')
has('Franklin Street in Riverhead, as well as Beach Road and North Country Road in Wading River', october20, 'the October 20 packet'); has('Misc –R&M – Drainage $100,000', october20, 'the October 20 packet')
has('has suffered years of chronic flooding', december15, 'the December 15 packet'); has('Misc –R&M – Drainage $60,000', december15, 'the December 15 packet')
has('A Study and Plan to Address Flooding Issues on Creek Road and Sound Road in Wading River', january21, 'the January 21 minutes')
for (const t of ['Calverton was hit with 5.48 inches', 'Sound Avenue was closed near Gregory Way', 'closed between Hulse Landing Rd. and Fresh Pond Rd.', 'poured for three days straight', '10 building locations; total $2,291,690; federal share $1,718,767.50', 'as it was Wednesday morning', 'partial collapse of the westbound lane of Hulse Landing Rd. between Route 25A and Sound Ave.', "New York State's 24 hour rainfall record was broken", 'A portion of Church Lane was closed', 'Some vehicles were unable to pass', 'Photo of flooded car', 'Route 58 was closed at Kroemer Ave.', 'Peconic Bay Boulevard was closed due to flooding']) has(t)
// The five other places: every 2026 change to the drainage line, and what was adopted.
const ledger = JSON.parse(read('public/data/budget-ledger-2026.json')).accounts.find((a) => a.code === 'DA1-5-5140-408-000-00000')
const line = JSON.parse(read('public/data/budget-2027-preliminary-lines.json')).lines.find((l) => l.account === 'DA1-5-5140-408-000-00000')
const drainage = Object.fromEntries([...lib.match(/DRAINAGE = \{([^}]+)\}/)[1].matchAll(/(\w+): ([\d_]+)/g)].map((m) => [m[1], +m[2].replace(/_/g, '')]))
if (ledger.adopted !== drainage[2026] || ledger.netChange !== drainage.moved2026 || ledger.changes.map((c) => c.number).join() !== '2026-879,2026-934,2026-1071') fail(`the 2026 drainage line has changed: ${JSON.stringify(ledger)}`)
if (line.preliminary !== drainage[2027] || line.request !== drainage[2026]) fail(`the 2027 drainage line is ${line.preliminary}, asked for at ${line.request}`)

// ── Prices ────────────────────────────────────────────────────────────────────
for (const t of ['1,500 C.Y. $15.00 / C.Y. $22,500.00', '730 L.F. $75.00 / L.F. $54,750.00', '78 Each $125.00 / Each $9,750.00', '900 S.Y. $9.50 / S.Y. $8,550.00', 'Fifteen Percent (15%)', '3,300 CY 105.77 349,041.00; Grand Total 931,617.38', 'cleaning drainage structures, $500 each', 'Unclassified excavation $30 a cubic yard', 'topsoil and seed $20 a square yard', 'catch basin Type A $5,000, Type B $4,500', '12-inch $40 a foot', '36-inch and 48-inch $90', 'approximately 2,300 catch basins; the Highway Department cleans about 200', 'Maximum Payment $65/acre', "This year's base payment is $35/acre", 'STORAGE VOLUME BASED ON A 2-INCH RAINFALL', '= 0.30']) has(t)
if (!/ESTIMATE = \{ yards: 1500, fence: 54_750, plants: 9_750, grass: 8_550, spare: 1\.15 \}/.test(lib) || !/DIG = \{ low: 15, high: 105\.77 \}/.test(lib)) fail('a price the basins are worked out from is not the one in the kept records')
const quote = october20.slice(october20.indexOf('Franklin St Riverhead')), jobs = ['$12,900.00', '$36,300.00', '$11,700.00']
for (const j of jobs) has(j, quote, 'the October 2 quote')
if (Math.round((12_900 + 36_300 + 11_700 * 2) / 6) !== 12_100 || !/cost: 12_100, holds: 628/.test(lib) || Math.floor(Math.PI * 25 * 8) !== 628) fail('the price or size of a buried pool is off')
if (350_000 + 600_000 + 50_000 + 235_000 !== 1_235_000 || 2_291_690 / 10 !== 229_169) fail('the grants or the buyout do not add up')
if (Math.round((((500 * 10) / 27) * 30 + ((500 * 10) / 9) * 20) / 1000) !== 17) fail('the grass channel no longer costs about $17,000')
const cost = (yards, dig) => 1.15 * (dig * yards + (8550 / 1500) * yards + (54_750 + 9750) * Math.sqrt(yards / 1500))
const about = (n) => (n >= 995_000 ? `$${(n / 1e6).toFixed(1)} million` : `$${whole(Math.round(n / 10_000) * 10_000)}`)
const sum = (key, dig) => mapped.reduce((n, p) => n + cost(p[key], dig), 0)
const low = sum('cubic_yards', 15), high = sum('cubic_yards', 105.77)
says(low / drainage[2027] >= 50 && low / drainage[2027] < 60, 'the low total is more than 50 years of the 2027 drainage budget')
// Bare soil against winter grain, for soil groups A and B, which hold nearly all the fields.
const runoff = (cn, p = 2) => { const s = 1000 / cn - 10; return (p - 0.2 * s) ** 2 / (p + 0.8 * s) }
has('Fallow, bare soil: 77 86 91 94. Small grain, straight row, good: 63 75 83 87')
says(runoff(77) > 2 * runoff(63) && runoff(86) > 2 * runoff(75), 'bare soil sheds more than twice as much of a two-inch rain as winter grain')

// ── Grants, warnings and insurance ────────────────────────────────────────────
for (const t of ['up to 90 percent of eligible project costs with grants ranging from a minimum of $1 million to a maximum of $10 million', 'Friday, January 29, 2027 at 4:00 P.M.', '10-year, 6-hour storm event', 'ownership interest (e.g., fee simple ownership, easement)', 'Six hours: 3.88 once in 10 years', 'One hour: 1.95 once in 10 years on average, 3.04 once in 100', 'Round 23 application period in May 2027', 'Vacuum Trucks in Municipal Separate Storm Sewer System (MS4) Areas (25%)', '$178,819 awarded to work with 8 farms', 'request $5,000,000 in Fiscal Year 2027', 'provides $250 million', '349 recorded as "Accumulation of rainfall or snowmelt"', '332 as tidal water overflow', '153 of the rain claims', 'begins within 6 hours, and often within 3 hours', '631-727-3200, ext. 338']) has(t)
for (const t of ['whole(349)', 'the 332 for tides', '153 were for buildings', 'by January 29, 2027', 'day="2027-01-29"', '$178,819', '3.88-inch storm', '$105.77', 'tel:+16317273200']) if (!page.includes(t)) fail(`the page no longer says "${t}"`)
if (/[\w.+-]+@[\w-]+\.[a-z]{2,}|0600-\d|\b\d{2,4} Beach R(?:oa)?d/i.test(lib + page + parts + notes + records)) fail('an email address, a tax-map number or a house address is on the page or in its records')
if (!JSON.parse(read('../etl/data/agent-topics.json')).topics.some((t) => t.pages.includes('/flash-flood-roads/'))) fail('etl/data/agent-topics.json has no topic for /flash-flood-roads/')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/flash-flood-roads/index.html')
if (!existsSync(out)) fail('out/flash-flood-roads/index.html was not built')
else {
  const html = readFileSync(out, 'utf8'), t = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')).replace(/ ([.,:;)])/g, '$1').replace(/\( /g, '(')
  const show = [
    'names ten places where roads flood again and again', 'Eight of the nine we could map run beside farmland', 'at 17 more', `$${Math.round(low / 1e6)} million to $${Math.round(high / 1e6)} million`, `drainage budget for 2027 is $${whole(drainage[2027])}`,
    ...DATA.places.map((p) => `${p.road} ${p.where}`), ...mapped.map((p) => `${about(cost(p.cubic_yards, 15))} to ${about(cost(p.cubic_yards, 105.77))}`), `${about(low)} to ${about(high)}`,
    "Our check can't see drains or pipes", `Beside farmland (${CHECK.storms.hundred.farm_roads})`, `Every road (${CHECK.storms.hundred.roads})`, `${CHECK.basins.lots} flood-control lots, ${CHECK.basins.acres} acres`,
    `$${whole(Math.round((CHECK.town_list.fields * 35) / 1000) * 1000)} to $${whole(Math.round((CHECK.town_list.fields * 65) / 1000) * 1000)} a year`, `between ${whole(CHECK.town_list.between[0])} and ${whole(CHECK.town_list.between[1])} acres`,
  ]
  for (const s of show) if (!t.includes(squash(s))) fail(`the page does not show "${s}"`)
  for (const m of lib.slice(lib.indexOf('export const SOURCES'), lib.indexOf('} as const')).matchAll(/url: '([^']+)'/g)) if (!html.includes(`href="${m[1].replace(/&/g, '&amp;')}"`)) fail(`the page does not link ${m[1]}`)
  if ((html.match(/class="flood-no" style/g) ?? []).length !== mapped.length) fail('the map does not number each of the nine places')
}
if (!process.exitCode) console.log(`Flash flood roads verified: the Town’s ten places, ${others.length} more on record, ${CHECK.storms.hundred.roads} roads in the check, and basins at ${about(low)} to ${about(high)}.`)
