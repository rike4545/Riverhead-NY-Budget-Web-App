// /pay-and-inflation/ (lib/pay-and-inflation.ts, data from etl/build_pay_and_inflation.py).
//
// etl/test_pay_and_inflation.py holds the data to the Town's lists and contracts. This works out the page's own results
// again, from the January lists since 2009 (etl/data/salary/january-lists.csv), the price index and the private-pay index,
// without the page's library, and looks for them on the built page:
// - every 2026 salary is in the lookup, with the 2026 pay the Town's list gives, and what the same job paid in 2019;
// - the raises since 2019 and since 2009, in the table, in the words and in the chart, beside prices and private companies;
// - each person's own first salary since 2009, and the counts of who is ahead;
// - the bars, the cost of the jobs and of the whole list, and the break-even rates;
// - the 2027 section's raises, counts and totals, from the draft agenda's own pages;
// - each hourly rate is the yearly pay over the hours of the week payroll gives, and every pay-scale step is even and complete;
// - the claims made in words still hold, the contracts are quoted and linked, and no amount is one the inflation button would
//   change again.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '../..')
let failed = 0
const fail = (m) => { console.error(`PAY AND INFLATION VERIFY FAILED: ${m}`); failed++; process.exitCode = 1 }
const text8 = (p) => readFileSync(join(root, p), 'utf8')
const read = (p) => JSON.parse(text8(p))
const d = read('public/data/salary/pay-and-inflation.json')
const index = read('public/data/price-index.json').years
const companies = read('public/data/private-pay.json')

const sum = (rows, f = (x) => x) => rows.reduce((s, r) => s + f(r), 0)
const count = (rows, test) => rows.filter(test).length
const middleOf = (n) => { const s = [...n].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const pct = (n, places = 0) => `${(Math.abs(n) * 100).toFixed(places)}%`
const signed = (n) => `${n < 0 ? '−' : '+'}${pct(n, 1)}`
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const four = (n) => usd(Number(n.toPrecision(4)))
const million = (n) => `$${(n / 1e6).toFixed(1)} million`

// The page as a reader gets it.
const file = join(root, 'out/pay-and-inflation/index.html')
if (!existsSync(file)) { fail('no built page'); process.exit(1) }
const html = readFileSync(file, 'utf8')
const words = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const text = words(html.slice(html.indexOf('<main'), html.indexOf('</main>'))).replace(/ ([.,:;)%”])/g, '$1').replace(/([(“]) /g, '$1')
const has = (phrase) => { if (!text.includes(phrase)) fail(`the page doesn't say “${phrase}”`) }

// The January lists, one line a job. A quoted cell can hold a comma.
const cells = (line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2]).replace(/""/g, '"'))
const [head, ...body] = text8('../etl/data/salary/january-lists.csv').trim().split(/\r?\n/).map(cells)
const lines = body.map((c) => Object.fromEntries(head.map((h, i) => [h, c[i]]))).map((r) => ({ ...r, year: +r.year, pay: +r.pay })).filter((r) => r.per === 'year' && r.group !== 'Boards' && !r.since)
if (lines.length < 5500) fail(`only ${lines.length} yearly salaries in the January lists`)
/** One yearly salary a person: the best paid line, with the Calverton half of the sewer superintendent's added to it. */
const listOf = (y) => {
  const by = new Map()
  for (const r of lines.filter((l) => l.year === y)) by.set(r.person, [...(by.get(r.person) ?? []), r])
  return new Map([...by].map(([p, rows]) => {
    const main = rows.reduce((a, b) => (b.pay > a.pay ? b : a))
    return [p, { ...main, pay: main.pay + sum(rows.filter((r) => r !== main && r.title === 'Calverton Sewer Superintendent'), (r) => r.pay) }]
  }).filter(([, r]) => r.pay >= 20000))
}
const YEARS = Array.from({ length: 18 }, (_, i) => 2009 + i)
const lists = Object.fromEntries(YEARS.map((y) => [y, listOf(y)]))
const then = [...lists[2019].values()], now = lists[2026]
const onStep = (r) => /^\d+\/(\d+A?|P)$/.test(r.step)
const officer = (r) => /^(Police Officer|Detective, Grade)/i.test(r.title)
/** A January salary with the raise the Board approved for the same year after the list came out. */
const settled = (r) => (onStep(r) && r.year === 2019 ? r.pay * 1.0125 : onStep(r) && r.year === 2023 ? r.pay * 1.05 + 1500 : officer(r) && r.year === 2023 ? r.pay * 1.06 : r.pay)

// The two yardsticks. Private companies' raises come as four changes over 12 months a year: each quarter is followed by itself,
// and the quarters out so far for the latest year are averaged.
const worth = (y) => index[2026].index / index[y].index
const quarters = companies.years[2026].length
const privately = (from, to = 2026) => { let all = 0; for (let q = 0; q < quarters; q++) { let up = 1; for (let y = from + 1; y <= to; y++) up *= 1 + companies.years[y][q] / 100; all += up } return all / quarters }
if (YEARS.some((y) => !companies.years[y] || companies.years[y].length < (y < 2026 ? 4 : 1))) fail('a year of private-company raises is missing')
if (YEARS.some((y) => companies.years[y].some((n) => !(n > 0 && n < 8)))) fail('a private-company raise is not a yearly percentage')
has(`private companies in the New York area, through ${companies.quarters[quarters - 1]} 2026`)

// Every 2026 salary is in the page's lookup, at the Town's figure.
const row = Object.fromEntries(d.salaries.map((s) => [s.person, s]))
if (d.salaries.length !== now.size) fail(`${d.salaries.length} salaries in the file, ${now.size} on the Town's list`)
for (const [p, r] of now) {
  if (row[p]?.pay !== r.pay) fail(`${r.name}: ${row[p]?.pay} in the file, ${r.pay} on the Town's list`)
  if (!html.includes(r.name.replace(/'/g, '&#x27;')) && !html.includes(r.name)) fail(`${r.name} isn't on the page`)
}

// The civilian raises, list by list: what each adds to the one before. Every title and step on two lists running has to agree.
const added = Object.fromEntries(YEARS.map((y) => [y, []]))
for (const r of d.long.raises) added[r.list] = r.percent.map((p) => [p, 0])
const CSEA = Object.fromEntries(d.raises.map((r) => [r.year, [r.percent, r.flat]]))
Object.assign(added, { 2019: [], 2020: [CSEA[2019], CSEA[2020]], 2021: [CSEA[2021]], 2022: [CSEA[2022]], 2023: [], 2024: [CSEA[2023], CSEA[2024]], 2025: [CSEA[2025]], 2026: [CSEA[2026]] })
let direct = 0, misfits = 0
for (const y of YEARS.slice(1)) {
  const key = (r) => `${r.title.replace(/ Typist$/, '')}|${r.step}`
  const before = new Map([...lists[y - 1].values()].filter(onStep).map((r) => [key(r), r.pay]))
  const after = [...new Map([...lists[y].values()].filter((r) => onStep(r) && before.has(key(r))).map((r) => [key(r), r.pay]))]
  const apart = count(after, ([k, pay]) => Math.abs(added[y].reduce((p, [percent, flat]) => p * (1 + percent / 100) + flat, before.get(k)) - pay) > 0.35)
  direct += after.length
  // A misprint on one list, or a title that is on two pay schedules, is one of them; a wrong raise would be all of them.
  if (after.length < 15 || apart > 2) fail(`the ${y} civilian raise fits ${after.length - apart} of the ${after.length} titles and steps on both lists`)
  misfits += apart
}
/** What a 2026 step paid in 2019, with that year's raise. */
const in2019 = (pay) => [2026, 2025, 2024, 2023, 2022, 2021, 2020].reduce((p, y) => (p - CSEA[y][1]) / (1 + CSEA[y][0] / 100), pay)
const in2009 = (pay) => [...d.long.raises].reverse().reduce((p, r) => r.percent.reduce((a, x) => a / (1 + x / 100), p), in2019(pay) / (1 + CSEA[2019][0] / 100))

// What the same job paid in 2019, for each one the page compares, and why the others aren't.
const plain = (t) => t.replace(/ Typist$/, '')
const groupThen = new Map()
for (const y of [2018, 2019]) for (const r of lists[y].values()) if (onStep(r)) groupThen.set(plain(r.title), (groupThen.get(plain(r.title)) ?? new Set()).add(r.step.split('/')[0]))
const rates = (rows, title) => [...new Set(rows.filter((r) => r.title === title).map((r) => r.pay))].sort((a, b) => a - b)
const sevenThen = rates(then, 'Police Officer')
// The seven officer rates for 2026 are the first column of the contract the Board approved in November 2026.
const record = text8('../etl/data/meetings/2026-11-17-police-stipulations-excerpt.txt')
const contract = [...record.matchAll(/(?:ACADEMY[^$\n]*|\dT?[SNRTH][TDH] YEAR OFFICER)\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)\s+\$ ([\d,.]+)/g)].map((m) => m.slice(1).map((x) => Number(x.replace(/,/g, ''))))
if (sevenThen.length !== 7 || contract.length !== 7) fail(`${sevenThen.length} officer rates on the 2019 list and ${contract.length} in the 2026 contract, expected seven of each`)
const oldTitle = { 'Town Budget Officer': 'Budget Officer', 'Asst Wastewater District Superintendent': 'Assistant Wastewater District Superintendent' }
let compared = 0
for (const [p, r] of now) {
  const s = row[p]
  let was = null
  if (onStep(r)) {
    const group = groupThen.get(plain(r.title)), here = r.step.split('/')[0]
    // The list pays one man in his new job's group and prints his old title; the page gives the job (Resolution 2025-29).
    const moved = group && !group.has(here) && s.title === plain(r.title)
    if (moved !== (s.note === 'Moved to a different pay group since 2019.') && !(!group && s.then !== null)) fail(`${r.name}, ${r.title} ${r.step}: “${s.note ?? 'compared'}” in the file`)
    if (!moved) was = in2019(r.pay)
  } else if (r.title === 'Police Officer') {
    was = sevenThen[contract.findIndex((c) => Math.abs(c[0] - r.pay) < 0.02)] ?? NaN
  } else if (s.kind === 'police') {
    was = Math.max(...rates(then, r.title)) // a new sergeant's first year is lower, so the full rate is the higher one
  } else if (s.then !== null) {
    const held = then.filter((x) => x.title === r.title || x.title === oldTitle[r.title] || (r.title === 'Councilwoman' && x.title === 'Councilman') || (r.title === 'Councilman' && x.title === 'Councilwoman'))
    was = held.length && held.every((x) => x.pay === held[0].pay) ? held[0].pay : NaN
  }
  if ((was === null) !== (s.then === null)) fail(`${r.name}: ${s.then === null ? 'not compared' : 'compared'} on the page`)
  else if (was !== null && !(Math.abs(was - s.then) < 0.03)) fail(`${r.name}, ${r.title}: $${s.then} for 2019 in the file, $${was.toFixed(2)} from the lists`)
  if (was !== null) compared++
}

// The counts and the money.
const real = (a, b, y = 2019) => b / (a * worth(y)) - 1
const jobs = d.salaries.filter((s) => s.then !== null).map((s) => ({ ...s, change: real(s.then, s.pay) }))
if (jobs.length !== compared) fail(`${jobs.length} jobs compared on the page, ${compared} here`)
const less = count(jobs, (j) => j.change < -0.02)
has(`So the pay for ${less} of the ${jobs.length} Town jobs we could compare buys less than it did in 2019`)
const upTo = sum(jobs, (j) => j.then) * worth(2019), paid = sum(jobs, (j) => j.pay)
has(`The ${jobs.length} jobs cost ${million(upTo - paid)} a year less than if their pay had kept up with prices, and ${million(sum(jobs, (j) => j.then) * privately(2019) - paid)} less than if it had matched private companies’ raises`)

// How much each went up since 2019 and since 2009.
const best = (y, ...titles) => Math.max(...[...lists[y].values()].filter((r) => titles.includes(r.title)).map(settled))
const steps = jobs.filter((j) => j.kind === 'civilian')
const OFFICE = 118919 // the Supervisor's office for 2026, more than the Supervisor took of it
if (!text8('../etl/data/salary/agenda-packet-2026.txt').replace(/\s/g, '').includes('118,919')) fail('the 2026 packet no longer gives the Supervisor’s office $118,919')
const went = (from) => ({
  Prices: worth(from) - 1,
  'Raises at private companies': privately(from) - 1,
  'Police sergeant': best(2026, 'Police Sergeant') / best(from, 'Police Sergeant') - 1,
  'Police officer, top step': best(2026, 'Police Officer') / best(from, 'Police Officer') - 1,
  'Civilian staff': sum(steps, (j) => j.pay) / sum(steps, (j) => (from === 2019 ? in2019 : in2009)(j.pay)) - 1,
  'Council member': best(2026, 'Councilman', 'Councilwoman') / best(from, 'Councilman', 'Councilwoman') - 1,
  'Town Supervisor': OFFICE / best(from, 'Town Supervisor') - 1,
})
const [recent, long] = [went(2019), went(2009)]
const at = html.indexOf('class="pi-rises"'), rises = words(html.slice(html.indexOf('<tbody', at), html.indexOf('</tbody>', at))).trim()
const expected = Object.keys(recent).map((k) => `${k} ${pct(recent[k], 1)} ${pct(long[k], 1)}`).join(' ')
if (rises !== expected) fail(`the raises table reads “${rises}”, worked out as “${expected}”`)
has(`prices in the New York area have gone up ${pct(recent.Prices, 1)}, and raises at private companies came to ${pct(recent['Raises at private companies'], 1)}. Town jobs got less: ${pct(recent['Civilian staff'], 1)} for civilian staff, ${pct(recent['Police officer, top step'], 1)} for a police officer at the top step and ${pct(recent['Council member'], 1)} for a council member`)
has(`Their jobs’ pay went up ${pct(long['Civilian staff'], 1)}. Private companies’ raises came to ${pct(long['Raises at private companies'], 1)}, almost twice as much. Police pay went up more than prices`)
const twice = long['Raises at private companies'] / long['Civilian staff']
if (!(twice > 1.75 && twice < 2)) fail(`private raises since 2009 are ${twice.toFixed(2)} times civilian staff's, which isn't “almost twice”`)
if (!(long['Police sergeant'] > long.Prices && long['Police officer, top step'] > long.Prices)) fail('police pay since 2009 no longer leads prices')
if (!Object.entries(recent).every(([k, v]) => k === 'Prices' || k === 'Raises at private companies' || v < Math.min(recent.Prices, recent['Raises at private companies']))) fail('a Town job’s raise since 2019 is no longer below both yardsticks')
// The chart's own table of numbers.
const chart = words(html.slice(html.indexOf('How much each has gone up since 2009'), html.indexOf('This compares raises, not pay'))).trim()
const numbers = chart.slice(chart.lastIndexOf('Council member'))
for (const y of [2009, 2015, 2018, 2022, 2025, 2026]) {
  const level = (id) => d.long.series.find((s) => s.id === id).pay
  const line = [worth(2009) / worth(y) - 1, (privately(2009) / (y === 2026 ? 1 : privately(y))) - 1, best(y, 'Police Officer') / best(2009, 'Police Officer') - 1, level('civilian')[y] / level('civilian')[2009] - 1, best(y, 'Councilman', 'Councilwoman') / best(2009, 'Councilman', 'Councilwoman') - 1]
  if (!numbers.includes(`${y} ${line.map((n) => `${(n * 100).toFixed(0)}%`).join(' ')}`)) fail(`the chart's figures for ${y} are not ${line.map((n) => (n * 100).toFixed(1)).join(', ')}`)
}
// The civilian line in the chart is the same steps on every list.
for (const y of [2009, 2019]) if (Math.abs(d.long.series.find((s) => s.id === 'civilian').pay[y] - sum(steps, (j) => (y === 2019 ? in2019 : in2009)(j.pay))) > 3) fail(`the civilian total for ${y} isn't the 2026 jobs' own steps`)

// Each person's own first yearly salary since 2009.
const people = []
for (const [p, r] of now) {
  const from = YEARS.find((y) => lists[y].has(p)), first = lists[from].get(p), s = row[p]
  if (from === 2026) { if (s.began) fail(`${r.name} is first on the 2026 list, and the page starts them in ${s.began.year}`); continue }
  if (s.began?.year !== from || Math.abs(s.began.pay - settled(first)) > 0.02) fail(`${r.name}: first salary ${JSON.stringify(s.began)}, $${settled(first).toFixed(2)} on the ${from} list`)
  people.push({ from, pay: r.pay, first: settled(first), change: real(settled(first), r.pay, from), beat: r.pay / (settled(first) * privately(from)) - 1 })
}
const ahead = (rows) => count(rows, (x) => x.change > 0.02)
has(`Of ${people.length} people, ${ahead(people)} can buy more now than with their first Town salary on file. The file goes back to 2009`)
has(`${count(people, (x) => x.from < 2019)} of today’s staff were already on a Town salary list before 2019, and ${count(people, (x) => x.from === 2009)} of them were on the oldest one we have, from January 2009`)
for (const [label, a, b] of [['2009 or before', 2009, 2009], ['2010 to 2014', 2010, 2014], ['2015 to 2018', 2015, 2018], ['2019 to 2025', 2019, 2025]]) {
  const g = people.filter((x) => x.from >= a && x.from <= b), mid = middleOf(g.map((x) => x.change))
  has(`${label} ${g.length} ${ahead(g)} ${count(g, (x) => x.beat > 0.02)} buys ${pct(mid)} ${mid < 0 ? 'less' : 'more'}`)
}
if (ahead(people) < people.length * 0.75) fail('“most are ahead” no longer holds')
const both = [...now].filter(([p]) => lists[2019].has(p)).map(([p, r]) => { const a = lists[2019].get(p); return { stayed: plain(a.title) === plain(r.title) && a.step === r.step && (r.title !== 'Police Officer' || a.pay === sevenThen[6]), title: r.title, change: real(settled(a), r.pay) } })
const [stayed, moved] = [both.filter((x) => x.stayed), both.filter((x) => !x.stayed)]
has(`${moved.length} people changed step, rank or job The middle one buys ${pct(middleOf(moved.map((x) => x.change)))} more than in 2019`)
has(`${stayed.length} people stayed where they were Most were at the top police step already. The middle one buys ${pct(middleOf(stayed.map((x) => x.change)))} less than in 2019`)
has(`The two boxes are the ${both.length} people on both the 2019 and 2026 lists`)
if (count(stayed, (x) => x.title === 'Police Officer') * 2 <= stayed.length) fail('most who stayed at one step are no longer top-step officers')

// The bars: one job of each kind, followed by hand from list to list.
const hours = { 35: 261 * 7, 40: 261 * 8 }
const post = (a, b = a) => real(best(2019, a), best(2026, b))
const together = (kind) => { const g = jobs.filter((j) => j.kind === kind); return [g.length, sum(g, (j) => j.pay) / (sum(g, (j) => j.then) * worth(2019)) - 1] }
const bars = {
  'Town Supervisor The office’s full salary': real(best(2019, 'Town Supervisor'), OFFICE),
  'Council member': post('Councilman'),
  'Superintendent of Highways': post('Superintendent of Highways'),
  'Town Clerk, justices and assessors': post('Town Clerk'),
  'Receiver of Taxes': post('Receiver of Taxes'),
  'Police officer, top step': post('Police Officer'),
  'Police sergeant': post('Police Sergeant'),
  'Police lieutenant': post('Police Lieutenant'),
  'Chief of Police': post('Chief of Police'),
  [`Civilian staff ${together('civilian')[0]} jobs together`]: together('civilian')[1],
  [`Managers ${together('manager')[0]} jobs together`]: together('manager')[1],
}
const barsText = words(html.slice(html.indexOf('class="pi-bars"'), html.indexOf('</ul>', html.indexOf('class="pi-bars"')))).replace(/\s/g, '')
for (const [label, change] of Object.entries(bars)) if (!barsText.includes(`${label}${signed(change)}`.replace(/\s/g, ''))) fail(`${label}: the page's bar doesn't say ${signed(change)}`)
const inOrder = [...html.slice(html.indexOf('class="pi-bars"'), html.indexOf('</ul>', html.indexOf('class="pi-bars"'))).matchAll(/<strong>([−+])([\d.]+)%<\/strong>/g)].map((m) => (m[1] === '−' ? -1 : 1) * Number(m[2]))
if (inOrder.length !== 14 || inOrder.some((b, i) => i && b < inOrder[i - 1])) fail(`the bars are not 14 in order: ${inOrder.join(' ')}`)
// The heading over them: elected offices furthest behind, police sergeants and lieutenants least.
const elected = jobs.filter((j) => j.kind === 'elected'), union = jobs.filter((j) => j.kind === 'police' && !/Chief|Captain/.test(j.title))
if (Math.max(...elected.map((j) => j.change)) > together('civilian')[1] - 0.0005 && Math.max(...elected.map((j) => j.change)) > together('civilian')[1]) fail('elected offices no longer lost the most')
const leastLost = Math.max(...union.map((j) => j.change))
if (!union.filter((j) => j.change > leastLost - 0.002).every((j) => /Sergeant|Lieutenant/.test(j.title))) fail('sergeants and lieutenants are no longer the ones who lost least')
const managers = jobs.filter((j) => j.kind === 'manager').sort((a, b) => a.change - b.change)
has(`it runs from ${pct(managers[0].change)} less (${managers[0].title}) to ${pct(managers[managers.length - 1].change)} more (${managers[managers.length - 1].title})`)

// The lookup's first rows, as they are before any script runs: biggest loss first, and every figure right.
const table = html.slice(html.indexOf('pi-table'), html.indexOf('</table>', html.indexOf('pi-table')))
const shown = table.split('<tr').slice(2).map((r) => ({ name: words(/<th[\s\S]*?<\/th>/.exec(r)[0]).trim(), cells: [...r.matchAll(/<td[\s\S]*?<\/td>/g)].map((c) => words(c[0]).replace(/ %/g, '%').trim()) }))
if (shown.length !== 10) fail(`the lookup opens with ${shown.length} rows, expected 10`)
let before = -Infinity
for (const r of shown) {
  const j = jobs.find((x) => r.name.startsWith(x.title) && usd(x.then) === r.cells[0] && r.cells[1] === `${usd(x.pay)}${x.week ? ` $${(x.pay / hours[x.week]).toFixed(4)} an hour` : ''}`)
  if (!j) { fail(`the lookup’s “${r.name}” row matches no salary: ${r.cells.join(', ')}`); continue }
  const said = [four(j.then * worth(2019)), four(j.then * privately(2019)), `${pct(j.change, 1)} behind ${usd(Math.round(Math.abs(j.pay - j.then * worth(2019)) / 100) * 100)} a year`]
  if (r.cells.slice(2).join('; ') !== said.join('; ')) fail(`${r.name}: “${r.cells.slice(2).join('; ')}”, worked out as “${said.join('; ')}”`)
  if (j.change < before - 1e-9) fail(`${r.name} is out of order in the lookup`)
  before = j.change
}
if (shown.length && !jobs.some((j) => shown[0].name.startsWith(j.title) && j.change === Math.min(...jobs.map((x) => x.change)))) fail('the lookup doesn’t open with the biggest loss')

// The whole list.
const was = sum(then, settled) * worth(2019), is = sum([...now.values()], (r) => r.pay)
has(`It had ${then.length} salaries in 2019 and has ${now.size} now. It costs ${million(is - was)} a year more, after inflation`)
for (const [name, a, b] of [[`The ${jobs.length} jobs compared At 2019 pay, then at 2026 pay`, upTo, paid], [`The whole list ${then.length} salaries, then ${now.size}`, was, is], ['The average salary On the whole list. More officers on the lower steps also pull it down.', was / then.length, is / now.size]]) has(`${name} ${four(a)} ${four(b)} ${signed(b / a - 1)}`)
const climbing = (rows) => { const all = rows.filter((r) => r.title === 'Police Officer').map((r) => r.pay); return count(all, (p) => p < Math.max(...all)) / all.length }
if (!(climbing([...now.values()]) > climbing(then) + 0.1)) fail('there are no longer more officers on the lower steps than in 2019')

// The next contracts, from the terms the site keeps for its budget model and the approved police schedule.
const middle = middleOf(steps.map((j) => j.pay))
const terms = [...text8('lib/raises-2027.ts').matchAll(/\{ year: (\d+), pct: ([\d.]+), flat: ([\d_]+) \}/g)].map((m) => ({ year: +m[1], pct: +m[2], flat: +m[3].replace('_', '') })).filter((t) => t.year > 2026)
const by2029 = terms.reduce((p, t) => p * (1 + t.pct) + t.flat, middle), top = contract[contract.length - 1]
if (top[0] !== best(2026, 'Police Officer')) fail('the police schedule for 2027 starts from another 2026 rate')
if (terms.length !== 3) fail(`${terms.length} civilian raises after 2026, expected three`)
has(`break even if prices rise about ${pct((by2029 / middle) ** (1 / 3) - 1, 1)} a year for civilian staff and ${pct((top[4] / top[0]) ** (1 / 4) - 1, 1)} for police`)
has(`The middle civilian salary is ${usd(middle)}`)
for (const r of [0.02, 0.05]) {
  const [c, p] = [by2029 / middle / (1 + r) ** 3 - 1, top[4] / top[0] / (1 + r) ** 4 - 1]
  has(`${pct(r)} a year ${pct(c, 1)} ${c < 0 ? 'less' : 'more'} ${pct(p, 1)} ${p < 0 ? 'less' : 'more'}`)
}

// Pay by the hour: payroll's own week for each person, from the Town's 2025 export, and the count and range the page gives.
if (d.hours[35] !== hours[35] || d.hours[40] !== hours[40]) fail('the hours in a work year are not 261 days of seven and eight hours')
const pay2025 = text8('../etl/data/payroll/gross-earnings-2025.csv').split('\n').slice(1)
const weekOf = new Map(pay2025.map((l) => /^\d{4},"([^"]+)",(?:"[^"]*"|[^,]*),(?:"[^"]*"|[^,]*),(?:\S+ )*?(?:CSEA|PSD|PBA|SOA) \d+-(35|40)\b/.exec(l)).filter(Boolean).map((m) => [m[1].replace(/ [A-Z]\.?$/, ''), Number(m[2])]))
let weeksSeen = 0
for (const s of d.salaries) { const w = weekOf.get(s.name); if (w) { weeksSeen++; if (s.week !== w) fail(`${s.name}: a ${s.week}-hour week in the file, ${w} in payroll`) } }
if (weeksSeen < 200) fail(`only ${weeksSeen} work weeks could be checked against payroll`)
const hourly = d.salaries.filter((s) => s.week).map((s) => s.pay / hours[s.week])
const unset = d.salaries.filter((s) => !s.week)
has(`${hourly.length} salaries, from $${Math.min(...hourly).toFixed(4)} to $${Math.max(...hourly).toFixed(4)}`)
has(`The ${count(unset, (s) => s.kind === 'elected')} elected offices, the police chief and captain, and three managers have no set hours on record`)
if (unset.length !== count(unset, (s) => s.kind === 'elected') + 5) fail('other salaries now have no set hours')

// The pay scales: 33 even steps a group, as the contract prints them, and everyone on one of them.
const groups = d.scale.schedules.flatMap((s) => s.groups)
if (groups.length !== 61 || d.scale.steps.length !== 33 || groups.some((g) => !(g.start > 30000 && g.half > 300 && g.half < 2500))) fail('the pay scales are not 61 groups of 33 steps')
has(`with ${groups.length} groups and ${d.scale.steps.length} steps in each`)
const opens = d.scale.schedules[0], stepTable = html.slice(html.indexOf('class="ps-table"'), html.indexOf('</table>', html.indexOf('class="ps-table"')))
const paysAt = [...stepTable.matchAll(/\$([\d,]+)<span/g)].map((m) => Number(m[1].replace(/,/g, '')))
if (paysAt.length !== 33 || paysAt.some((c, i) => i && c <= paysAt[i - 1])) fail(`the first pay scale shows ${paysAt.length} steps, expected 33, each above the last`)
if (!opens.groups.some((g) => Math.round(g.start) === paysAt[0] && Math.round(g.start + 32 * g.half) === paysAt[32])) fail('the pay scale the page opens with is not one of the contract’s')

// The draft 2027 lists, from the agenda's own pages: what each part of the section says.
const draft = text8('../etl/data/salary/draft-packet-2027-01-05.txt').split(/^===== packet page (\d+)$/m)
const page = Object.fromEntries(draft.slice(1).reduce((a, x, i, all) => (i % 2 ? a : [...a, [x, all[i + 1]]]), []))
const listPages = [120, 123, 124, 125, 126, 127, 128, 129, 132, 135, 136, 137, 141, 144, 147]
const amounts = listPages.flatMap((p) => page[p].split('\n')).filter((l) => !/Page \d+ of|Stipend/.test(l)).map((l) => /\$?\s*([\d,]+\.\d{2})\*?\s*$/.exec(l)).filter(Boolean).map((m) => Number(m[1].replace(/,/g, ''))).filter((n) => n >= 20000)
const N = d.next.salaries, ends = (s) => s.raised ?? s.list
if (amounts.length !== N.length || Math.abs(sum(amounts) - sum(N, (s) => s.list)) > 0.02) fail(`${N.length} draft salaries in the file, ${amounts.length} in the agenda`)
const lifted = index[2026].index / index[2025].index - 1
has(`Prices in 2026 were ${pct(lifted, 1)} higher than in 2025`)
const pair = N.filter((s) => s.was).map((s) => ends(s) / s.was - 1)
has(`Of the ${pair.length} people on both lists, ${count(pair, (x) => x >= lifted)} would get at least ${pct(lifted, 1)}, ${count(pair, (x) => x < lifted && x > 0)} would get less and ${count(pair, (x) => x <= 0)} would get nothing`)
const extra = N.filter((s) => s.raised)
has(`${extra.length} people would get a raise on top of the lists, about ${four(sum(extra, (s) => s.raised - s.list))} a year in all`)
has(`${N.length} salaries would come to ${million(sum(N, ends))}, ${pct(sum(N, ends) / is - 1, 1)} more than in 2026`)
has(`“recognizes the increased need to attract and retain employees.”`)
if (!/recognizes the increased need to attract and retain\s+employees/.test(page[324])) fail('the agenda doesn’t give the reason the page quotes')
const civ27 = N.filter((s) => s.kind === 'civilian'), sameStep = civ27.flatMap((s) => { const a = d.salaries.find((x) => x.scale === s.scale && x.step === s.step); return a ? [Math.abs(a.pay * 1.025 + 1000 - s.list)] : [] })
if (sameStep.length < 60 || Math.max(...sameStep) > 0.03) fail(`the civilian raise isn't 2.5% plus $1,000 on every shared step (${sameStep.length} compared)`)
const raise27 = d.salaries.filter((s) => s.next).map((s) => ({ ...s, up: s.next / s.pay - 1 })), range = (rows) => [Math.min(...rows.map((r) => r.up)), Math.max(...rows.map((r) => r.up))]
const [cl, ch] = range(raise27.filter((s) => s.kind === 'civilian')), [pl, ph] = range(raise27.filter((s) => s.kind === 'police' && !/Chief|Captain/.test(s.title)))
has(`2.5% plus $1,000, which is ${pct(cl, 1)} to ${pct(ch, 1)}`)
has(`3.75% plus $500, which is ${pct(pl, 1)} to ${pct(ph, 1)} Only officers on the 1st and 2nd year steps`)
const keepUp = [...new Set(raise27.filter((s) => s.title === 'Police Officer' && s.up >= lifted).map((s) => s.step))].sort().join('; ')
if (keepUp !== '1st year; 2nd year') fail(`the police steps that keep up with prices are ${keepUp}`)
if (raise27.some((s) => s.kind === 'elected' && s.up !== 0)) fail('an elected office has a 2027 raise, and the page says none does')
has(`${count(raise27, (s) => s.kind === 'manager' && Math.abs(s.up - 0.0378) < 0.0002)} other managers 3.8% No`)

// The contracts, in their own words, and the two federal figures' own pages.
for (const c of d.contracts) {
  has(c.words)
  if (!html.includes(`event/${c.event}/files/agenda/${c.file}`)) fail(`no link to Resolution ${c.resolution}`)
}
for (const url of [read('public/data/price-index.json').url, companies.url]) if (!html.includes(`href="${url}"`)) fail(`no link to ${url}`)
if (!html.includes('/job-history/"')) fail('no link to titles and promotions')

// The page is its own inflation view: the site's button has to leave it alone.
if (/data-now=|class="rbl-now"/.test(html.slice(html.indexOf('<main'), html.indexOf('</main>')))) fail('the inflation button would change an amount on this page')

// The payroll page and this one give the body-camera pay the same source.
const payroll = text8('components/PoliceStepSchedule.tsx') + text8('lib/pba-step-schedule.ts')
if (/unexplained|likely a holiday/i.test(payroll) || !payroll.includes('2025-674')) fail('the payroll page no longer gives the source of the body-camera pay')
if (2000 * 1.025 + 500 !== 2550 || !text.includes('the $2,550 for wearing body cameras')) fail('the body-camera pay isn’t explained here')

if (!failed) console.log(`pay-and-inflation: ${jobs.length} jobs and ${people.length} people compared; ${less} jobs behind prices; ${direct - misfits} of ${direct} civilian titles and steps rise by the raises on file from one list to the next since 2009. All figures on the page check out.`)
