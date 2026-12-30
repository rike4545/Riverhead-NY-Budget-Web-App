// /pay-and-inflation/ (lib/pay-and-inflation.ts, data from etl/build_pay_and_inflation.py).
//
// etl/test_pay_and_inflation.py holds the data to the Town's lists and contracts. This works out the page's own results
// again, from the salary lists and the price index and without the page's library, and looks for them on the built page:
// - every 2026 salary is in the lookup, with the 2026 pay the Town's list gives;
// - a few jobs are followed from the 2019 list to the 2026 list by hand, one of each kind;
// - the counts, the gap, the whole list's cost and the break-even rates are the ones the page states;
// - the claims made in words still hold: which jobs lost most and least, when the ground was lost, that the total rose;
// - the contracts are quoted and linked, and no amount on the page is one the inflation button would change again;
// - the payroll page explains the body-camera pay the same way.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '../..')
let failed = 0
const fail = (m) => { console.error(`PAY AND INFLATION VERIFY FAILED: ${m}`); failed++; process.exitCode = 1 }
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const d = read('public/data/salary/pay-and-inflation.json')
const index = read('public/data/price-index.json').years
const list = (y) => read(`public/data/salary/authorized-${y}.json`).records.filter((r) => !r.isStipend && r.group !== 'Boards' && r.annual >= 20000 && !/\d/.test(r.name))
const [then, now] = [list(2019), list(2026)]

// The page as a reader gets it.
const file = join(root, 'out/pay-and-inflation/index.html')
if (!existsSync(file)) { fail('no built page'); process.exit(1) }
const html = readFileSync(file, 'utf8')
const words = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const text = words(html.slice(html.indexOf('<main'), html.indexOf('</main>'))).replace(/ ([.,:;)%”])/g, '$1').replace(/([(“]) /g, '$1')
const has = (phrase) => { if (!text.includes(phrase)) fail(`the page doesn't say “${phrase}”`) }

const rise = index[2026].index / index[2019].index
const pct = (n, places = 0) => `${(Math.abs(n) * 100).toFixed(places)}%`
const signed = (n) => `${n < 0 ? '−' : '+'}${pct(n, 1)}`
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const four = (n) => usd(Number(n.toPrecision(4)))
const sum = (rows, f) => rows.reduce((s, r) => s + f(r), 0)

// One salary of each kind, followed by hand from the Town's own lists.
const one = (rows, title, pick = Math.max) => pick(...rows.filter((r) => r.title === title).map((r) => r.annual))
const real = (a, b) => b / (a * rise) - 1
const follow = {
  'Superintendent of Highways': real(one(then, 'Superintendent of Hwys'), one(now, 'Superintendent of Hwys')),
  'Council member': real(one(then, 'Councilman'), one(now, 'Councilman')),
  'Receiver of Taxes': real(one(then, 'Receiver of Taxes'), one(now, 'Receiver of Taxes')),
  'Police officer, top step': real(one(then, 'Police Officer'), one(now, 'Police Officer')),
  'Police sergeant': real(one(then, 'Sergeant'), one(now, 'Sergeant')),
  'Police lieutenant': real(one(then, 'Lieutenant'), one(now, 'Lieutenant')),
  'Chief of Police': real(one(then, 'Chief'), one(now, 'Chief')),
}
for (const [label, change] of Object.entries(follow)) if (!text.replace(/\s/g, '').includes(`${label}${signed(change)}`.replace(/\s/g, ''))) fail(`${label}: the page's bar doesn't say ${signed(change)}`)

// Civilian staff: two people on the same title and step in both years (by title and step, from the Town's lists alone).
const step = (r) => /^\d+\/(\d+A?|P)$/.test((r.grade || '').trim())
const kindOf = Object.fromEntries(d.salaries.map((s) => [s.name, s]))
let direct = 0
for (const b of now.filter(step)) {
  const a = then.find((x) => step(x) && x.grade.trim() === b.grade.trim() && x.title === b.title)
  const row = kindOf[b.name]
  if (!a || row?.then == null) continue
  direct++
  // The January 2019 list came out before that year's 1.25% raise.
  if (Math.abs(row.then - a.annual * 1.0125) > 0.2) fail(`${b.name}, ${b.title} ${b.grade}: $${row.then} in the file, $${(a.annual * 1.0125).toFixed(2)} from the 2019 list`)
}
if (direct < 3) fail(`only ${direct} civilian salaries could be followed directly from list to list`)

// Every salary is in the page's lookup, at the Town's figure.
if (d.salaries.length !== now.length) fail(`${d.salaries.length} salaries in the file, ${now.length} on the Town's list`)
for (const r of now) {
  if (kindOf[r.name]?.pay !== r.annual) fail(`${r.name}: ${kindOf[r.name]?.pay} in the file, ${r.annual} on the Town's list`)
  if (!html.includes(r.name.replace(/'/g, '&#x27;')) && !html.includes(r.name)) fail(`${r.name} isn't on the page`)
}

// The counts and totals the page gives.
const jobs = d.salaries.filter((s) => s.then != null).map((s) => ({ ...s, change: real(s.then, s.pay) }))
const count = (rows, test) => rows.filter(test).length
const less = count(jobs, (j) => j.change < -0.02), more = count(jobs, (j) => j.change > 0.02), even = jobs.length - less - more
has(`Of the ${jobs.length} jobs that can be compared, ${less} pay less than they did once inflation is counted. Another ${even} are about even and ${more} pay more`)
has(`Prices in the New York area are up ${pct(rise - 1)} since 2019`)
const people = d.salaries.filter((s) => s.first).map((s) => ({ ...s, change: s.pay / (s.first.pay * index[2026].index / index[s.first.year].index) - 1 }))
has(`Of ${people.length} people, ${count(people, (p) => p.change > 0.02)} can buy more`)
const kept = sum(jobs, (j) => j.then) * rise, paid = sum(jobs, (j) => j.pay)
has(`${`$${((kept - paid) / 1e6).toFixed(2)} million`} a year less`)
has(`${`$${((kept - paid) / 1e6).toFixed(1)} million`} more a year`)
for (const [kind, phrase] of [['civilian', 'Civilian staff account for'], ['police', 'police for'], ['elected', 'elected offices for']]) {
  const rows = jobs.filter((j) => j.kind === kind)
  has(`${phrase} ${four(sum(rows, (r) => r.then) * rise - sum(rows, (r) => r.pay))}`)
}
const civilian = jobs.filter((j) => j.kind === 'civilian')
has(`${civilian.length} jobs together ${signed(sum(civilian, (j) => j.pay) / (sum(civilian, (j) => j.then) * rise) - 1)}`)

// The lookup's first rows, as they are before any script runs: biggest loss first, and every figure right.
const table = html.slice(html.indexOf('pi-table'), html.indexOf('</table>', html.indexOf('pi-table')))
const rows = table.split('<tr').slice(2).map((r) => ({ name: words(/<th[\s\S]*?<\/th>/.exec(r)[0]).trim(), cells: [...r.matchAll(/<td[\s\S]*?<\/td>/g)].map((c) => words(c[0]).replace(/ %/g, '%').trim()) }))
if (rows.length !== 10) fail(`the lookup opens with ${rows.length} rows, expected 10`)
let before = -Infinity
for (const r of rows) {
  const j = jobs.find((x) => r.name.startsWith(x.title) && usd(x.then) === r.cells[0] && usd(x.pay) === r.cells[2])
  if (!j) { fail(`the lookup’s “${r.name}” row matches no salary: ${r.cells.join(', ')}`); continue }
  if (r.cells[1] !== four(j.then * rise)) fail(`${r.name}: ${r.cells[1]} in 2026 dollars, worked out as ${four(j.then * rise)}`)
  const said = `${pct(j.change, 1)} less ${usd(Math.round(Math.abs(j.pay - j.then * rise) / 100) * 100)} a year`
  if (r.cells[3] !== said) fail(`${r.name}: “${r.cells[3]}”, worked out as “${said}”`)
  if (j.change < before - 1e-9) fail(`${r.name} is out of order in the lookup`)
  before = j.change
}
if (rows.length && !jobs.some((j) => rows[0].name.startsWith(j.title) && j.change === Math.min(...jobs.map((x) => x.change)))) fail('the lookup doesn’t open with the biggest loss')

// The whole list, without the sewer district, which the 2026 list leaves out.
const inTown = then.filter((r) => !/^Sewer/.test(r.group))
if (now.some((r) => /^Sewer/.test(r.group))) fail('the 2026 list now has sewer staff: compare the whole list with them in')
const listed2019 = d.lists.find((l) => l.year === 2019)
if (listed2019.salaries !== inTown.length) fail(`${listed2019.salaries} salaries for 2019 in the file, ${inTown.length} on the list`)
has(`the Town’s list has grown by ${now.length - inTown.length} salaries`)
has(`had ${inTown.length} salaries in 2019 and has ${now.length} now`)
const whole = sum(now, (r) => r.annual) - listed2019.pay * rise
has(`so the whole list costs $${(whole / 1e6).toFixed(1)} million a year more than in 2019, after inflation`)

// What the page says in words has to stay true as prices change.
if (!(whole > kept - paid - 1e6 && whole > 0)) fail('the whole list no longer costs more than in 2019: rewrite “not on the total”')
const bars = [...html.slice(html.indexOf('class="pi-bars"'), html.indexOf('</ul>', html.indexOf('class="pi-bars"'))).matchAll(/<strong>([−+])([\d.]+)%<\/strong>/g)].map((m) => (m[1] === '−' ? -1 : 1) * Number(m[2]))
if (bars.length !== 14 || bars.some((b, i) => i && b < bars[i - 1])) fail(`the bars are not 14 in order: ${bars.join(' ')}`)
const elected = jobs.filter((j) => j.kind === 'elected'), others = jobs.filter((j) => j.kind === 'civilian' || j.kind === 'police')
if (Math.max(...elected.map((j) => j.change)) > sum(civilian, (j) => j.pay) / (sum(civilian, (j) => j.then) * rise) - 1) fail('elected offices no longer lost the most')
const union = others.filter((j) => j.kind === 'police' && !/Chief|Captain/.test(j.title))
const best = Math.max(...union.map((j) => j.change))
if (!union.filter((j) => j.change > best - 0.002).every((j) => /Sergeant|Lieutenant/.test(j.title))) fail('sergeants and lieutenants are no longer the ones who lost least')
const civ = d.series.find((s) => s.id === 'civilian').pay, level = (y) => (civ[y] / index[y].index) / (civ[2019] / index[2019].index)
if (!(level(2020) - level(2022) > (1 - level(2026)) * 0.8)) fail('most of the ground is no longer lost in 2021 and 2022')
if (!d.series.find((s) => s.id === 'council' && [2019, 2020, 2021, 2022, 2023, 2024].every((y) => s.pay[y] === 48955))) fail('a council member’s salary was not $48,955 every year to 2024')
has(`Prices in 2022 were ${pct(index[2022].index / index[2021].index - 1, 1)} higher than the year before`)
const climbing = (rows, top) => count(rows.filter((r) => r.title === 'Police Officer'), (r) => r.annual < top) / count(rows, (r) => r.title === 'Police Officer')
if (!(climbing(now, one(now, 'Police Officer')) > climbing(then, one(then, 'Police Officer')) + 0.1)) fail('there are no longer more officers on the lower steps than in 2019')
const stayed = people.filter((p) => p.first.year === 2019 && p.first.same)
if (count(stayed, (p) => p.title === 'Police Officer') * 2 <= stayed.length) fail('most who stayed at one step are no longer top-step officers')

// The next contracts, from the terms the site keeps for its budget model and the approved police schedule.
const mid = civilian.map((j) => j.pay).sort((a, b) => a - b)
const middle = mid.length % 2 ? mid[(mid.length - 1) / 2] : (mid[mid.length / 2 - 1] + mid[mid.length / 2]) / 2
const terms = [...readFileSync(join(root, 'lib/raises-2027.ts'), 'utf8').matchAll(/\{ year: (\d+), pct: ([\d.]+), flat: ([\d_]+) \}/g)].map((m) => ({ year: +m[1], pct: +m[2], flat: +m[3].replace('_', '') })).filter((t) => t.year > 2026)
const by2029 = terms.reduce((p, t) => p * (1 + t.pct) + t.flat, middle)
const record = readFileSync(join(root, '../etl/data/meetings/2026-11-17-police-stipulations-excerpt.txt'), 'utf8')
const top = /6TH YEAR OFFICER\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)/.exec(record).slice(1).map((x) => Number(x.replace(/,/g, '')))
if (top[0] !== one(now, 'Police Officer')) fail('the police schedule for 2027 starts from another 2026 rate')
if (terms.length !== 3) fail(`${terms.length} civilian raises after 2026, expected three`)
has(`break even if prices rise about ${pct((by2029 / middle) ** (1 / 3) - 1, 1)} a year for civilian staff and ${pct((top[4] / top[0]) ** (1 / 4) - 1, 1)} for police`)
for (const r of [0.02, 0.05]) {
  const [c, p] = [by2029 / middle / (1 + r) ** 3 - 1, top[4] / top[0] / (1 + r) ** 4 - 1]
  has(`${pct(r)} a year ${pct(c, 1)} ${c < 0 ? 'less' : 'more'} ${pct(p, 1)} ${p < 0 ? 'less' : 'more'}`)
}

// The contracts, in their own words.
for (const c of d.contracts) {
  has(c.words)
  if (!html.includes(`event/${c.event}/files/agenda/${c.file}`)) fail(`no link to Resolution ${c.resolution}`)
}

// The page is its own inflation view: the site's button has to leave it alone.
if (/data-now=|class="rbl-now"/.test(html.slice(html.indexOf('<main'), html.indexOf('</main>')))) fail('the inflation button would change an amount on this page')

// The payroll page and this one give the body-camera pay the same source.
const payroll = readFileSync(join(root, 'components/PoliceStepSchedule.tsx'), 'utf8') + readFileSync(join(root, 'lib/pba-step-schedule.ts'), 'utf8')
if (/unexplained|likely a holiday/i.test(payroll) || !payroll.includes('2025-674')) fail('the payroll page no longer gives the source of the body-camera pay')
if (2000 * 1.025 + 500 !== 2550 || !text.includes('$2,550 for wearing body cameras')) fail('the body-camera pay isn’t explained here')

if (!failed) console.log(`pay-and-inflation: ${jobs.length} jobs and ${people.length} people compared; ${less} jobs behind prices, ${direct} civilian salaries followed directly. All figures on the page check out.`)
