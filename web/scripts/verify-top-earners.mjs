// /top-earners/ (lib/top-earners.ts, data from etl/build_top_earners.py).
// - every year's counts and totals, recounted here from the payroll files the
//   site keeps (etl/data/payroll/gross-earnings-<year>.csv), match
//   top-earners.json, so the file can't go stale. Titles are the ones /payroll/
//   shows for the year (records.json), not the reports' own, which are blank
//   before 2022 and can be a later job after that;
// - the people listed are the year's highest paid, highest overtime and largest
//   buy-outs, and each one's parts add up to gross pay;
// - the police department's figures (everyone paid in its units) recount too,
//   and no police title sits outside those units, so a renamed unit can't drop
//   officers from the group quietly;
// - each Newsday figure (newsday-2025.json, hand-entered) appears in the sentence
//   it is quoted from, and Newsday's Riverhead police average is the Town's;
// - the built page shows every year and every person, Newsday's figures beside
//   Riverhead's, the shares worked out from them, and links its sources.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`TOP EARNERS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const d = JSON.parse(readFileSync(join(root, 'public/data/payroll/top-earners.json'), 'utf8'))
const nd = JSON.parse(readFileSync(join(root, 'public/data/payroll/newsday-2025.json'), 'utf8'))
const dir = join(root, '../etl/data/payroll')
const POLICE = /\b(police|detective)\b/i
// The same units as etl/build_top_earners.py's POLICE_UNITS.
const POLICE_UNITS = /\b(police|detectives?|squad)\b|^(headquarters|k-9)$/i
const PART_TIME = 'Police Part Time'
const LEFT = new Set(['Retired', 'Terminated', 'Deceased'])
// The job each person held longest that year. A title carried into 2022 or later from an earlier year isn't counted.
const jobs = new Map(JSON.parse(readFileSync(join(root, 'public/data/payroll/records.json'), 'utf8')).records
  .map((r) => [`${r.y}|${r.n}`, { title: r.t.split(/\s+/).join(' '), job: r.y >= 2022 && (r.i ?? '').includes('t') ? '' : r.j ?? r.t }]))

// A small CSV reader: the files quote names ("Acevedo, Camille") and nothing else needs it.
const parse = (text) => {
  const [head, ...lines] = text.trim().split(/\r?\n/)
  const cols = head.split(',')
  return lines.map((line) => {
    const cells = []
    let cur = '', quoted = false
    for (const ch of line) {
      if (ch === '"') quoted = !quoted
      else if (ch === ',' && !quoted) { cells.push(cur); cur = '' }
      else cur += ch
    }
    cells.push(cur)
    return Object.fromEntries(cols.map((c, i) => [c, cells[i] ?? '']))
  })
}
const money = (v) => Number(v || 0)
const close = (a, b) => Math.abs(a - b) < 0.6

const files = readdirSync(dir).filter((f) => /^gross-earnings-20\d\d\.csv$/.test(f)).sort()
if (files.length !== d.years.length) fail(`${files.length} payroll files but ${d.years.length} years in top-earners.json`)
let latestRows = []
for (const f of files) {
  const year = Number(f.slice(15, 19))
  const rows = parse(readFileSync(join(dir, f), 'utf8')).filter((r) => money(r.gross) > 0)
  const y = d.years.find((x) => x.year === year)
  if (!y) { fail(`${year} is missing from top-earners.json`); continue }
  for (const r of rows) {
    const held = jobs.get(`${year}|${r.name.trim()}`)
    if (!held) fail(`${year}: ${r.name} is paid but isn't in the payroll records`)
    r.title = held?.job ?? ''
    r.titles = held?.title ?? ''
  }
  const over = (t, list = rows) => list.filter((r) => money(r.gross) >= t).length
  if (y.paid !== rows.length) fail(`${year}: ${y.paid} paid in the file, ${rows.length} in the payroll report`)
  for (const t of [100000, 200000, 300000]) if (y.over[t] !== over(t)) fail(`${year}: ${y.over[t]} at $${t}+ in the file, ${over(t)} in the report`)
  for (const k of ['gross', 'regular', 'overtime']) {
    const sum = rows.reduce((s, r) => s + money(r[k]), 0)
    if (!close(y[k], sum)) fail(`${year}: ${k} is ${y[k]} in the file, ${sum.toFixed(2)} in the report`)
  }
  if (!close(y.buyouts, rows.reduce((s, r) => s + money(r.buyout), 0))) fail(`${year}: buy-outs differ from the report`)
  const titled = rows.some((r) => r.title.trim())
  if (titled !== Boolean(y.police)) fail(`${year}: police figures ${y.police ? 'given' : 'missing'} but titles ${titled ? 'are' : 'are not'} on file`)
  if (y.police) {
    const cops = rows.filter((r) => POLICE.test(r.title))
    if (y.police.over['200000'] !== over(200000, cops)) fail(`${year}: police at $200,000+ is ${y.police.over['200000']}, the report has ${over(200000, cops)}`)
    if (!close(y.police.overtime, cops.reduce((s, r) => s + money(r.overtime), 0))) fail(`${year}: police overtime differs from the report`)
  }
  const unitOf = (r) => r.department.split(/\s+/).join(' ').trim()
  const departments = rows.some((r) => unitOf(r))
  if (departments !== Boolean(y.policeDept)) fail(`${year}: police department figures ${y.policeDept ? 'given' : 'missing'} but departments ${departments ? 'are' : 'are not'} on file`)
  if (y.policeDept) {
    const unit = rows.filter((r) => POLICE_UNITS.test(unitOf(r)))
    for (const r of rows) if (POLICE.test(r.title) && !POLICE_UNITS.test(unitOf(r))) fail(`${year}: ${r.name} (${r.title}) is in “${r.department}”, outside the police units; add the unit to POLICE_UNITS here and in build_top_earners.py`)
    const sum = (list, k) => list.reduce((s, r) => s + money(r[k]), 0)
    const regular = unit.filter((r) => r.pay_class.trim() !== PART_TIME)
    const full = regular.filter((r) => POLICE.test(r.title))
    const p = y.policeDept
    const counts = { paid: unit.length, civilians: regular.length - full.length, partTime: unit.length - regular.length, over200k: over(200000, unit) }
    for (const [k, v] of Object.entries(counts)) if (p[k] !== v) fail(`${year}: police department ${k} is ${p[k]} in the file, ${v} in the report`)
    for (const [k, col] of [['gross', 'gross'], ['regular', 'regular'], ['overtime', 'overtime'], ['buyouts', 'buyout'], ['holiday', 'holiday'], ['longevity', 'longevity'], ['stipend', 'stipend'], ['retro', 'retro']]) {
      if (!close(p[k], sum(unit, col))) fail(`${year}: police department ${k} is ${p[k]} in the file, ${sum(unit, col).toFixed(2)} in the report`)
    }
    if (p.fullTime.paid !== full.length || !close(p.fullTime.gross, sum(full, 'gross')) || p.fullTime.left !== full.filter((r) => LEFT.has(r.status.trim())).length) fail(`${year}: the full-time officers' figures differ from the report`)
  }
  if (year === d.latest) latestRows = rows
}

// The lists are the right people, and each one adds up.
const ranked = (key) => [...latestRows].sort((a, b) => money(b[key]) - money(a[key]))
const same = (list, key, label) => {
  const want = ranked(key).slice(0, list.length).map((r) => money(r[key]))
  list.forEach((p, i) => { if (!close(p[key === 'buyout' ? 'buyouts' : key], want[i])) fail(`${label} #${i + 1} (${p.name}) is not the report's #${i + 1}`) })
}
same(d.top, 'gross', 'highest paid')
same(d.topOvertime, 'overtime', 'most overtime')
same(d.topBuyouts, 'buyout', 'largest buy-outs')
for (const p of [...d.top, ...d.topOvertime, ...d.topBuyouts]) {
  if (!close(p.regular + p.overtime + p.buyouts + p.other, p.gross)) fail(`${p.name}: the parts don't add up to gross pay`)
  if (p.police !== POLICE.test(p.job)) fail(`${p.name}: police is ${p.police} for “${p.job}”`)
  const held = latestRows.find((r) => r.name.trim() === p.name)
  if (held && (held.titles !== p.title || held.title.split(/\s+/).join(' ') !== p.job)) fail(`${p.name}: listed as “${p.title}”, but the payroll records have “${held.titles}”`)
}

// Newsday's figures: each one is in the sentence it is quoted from.
const words = { seven: 7, thirteen: 13 }
const valueOf = (text) => {
  const t = text.toLowerCase()
  const word = Object.keys(words).find((w) => t === w)
  if (word) return words[word]
  const n = Number((t.match(/[\d,.]+/) ?? [''])[0].replace(/,/g, ''))
  return t.includes('million') ? n * 1e6 : n
}
for (const [key, fig] of Object.entries(nd.figures)) {
  const quote = nd.quotes[fig.quote]
  if (!quote) { fail(`Newsday ${key}: no quote "${fig.quote}"`); continue }
  if (!quote.includes(fig.text)) fail(`Newsday ${key}: “${fig.text}” is not in its quote`)
  if (Math.abs(valueOf(fig.text) - fig.value) > 1e-6 * Math.max(1, fig.value)) fail(`Newsday ${key}: value ${fig.value} doesn't match “${fig.text}”`)
}
if (!/^https:\/\/www\.newsday\.com\//.test(nd.url)) fail(`Newsday's story URL is not on newsday.com: ${nd.url}`)
const ny = d.years.find((y) => y.year === nd.year)
const dept = ny?.policeDept
if (!dept) fail(`no ${nd.year} police department figures to set beside Newsday's`)
else if (Math.round(dept.gross / dept.paid) !== nd.figures.riverheadPoliceAverage.value) {
  fail(`Newsday's Riverhead police average (${nd.figures.riverheadPoliceAverage.text}) is no longer the Town's report's ($${Math.round(dept.gross / dept.paid).toLocaleString('en-US')}); check the payroll file and the page's "same figure" wording`)
}

// The built page.
const out = join(root, 'out/top-earners/index.html')
if (!existsSync(out)) fail('out/top-earners/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
  for (const y of d.years) if (!html.includes(`data-year="${y.year}"`)) fail(`the page has no row for ${y.year}`)
  for (const p of d.top) if (!html.includes(p.name)) fail(`the page doesn't list ${p.name}`)
  const now = d.years[d.years.length - 1]
  for (const s of [`$${Math.round(now.gross).toLocaleString('en-US')}`, `$${Math.round(d.top[0].gross).toLocaleString('en-US')}`]) if (!html.includes(s)) fail(`the page doesn't show ${s}`)
  for (const url of [d.source.url, nd.url]) if (!html.includes(url)) fail(`the page doesn't link ${url}`)

  // Newsday beside Riverhead, row by row, formatted as the page formats them.
  const num = (n) => n.toLocaleString('en-US')
  const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
  const millions = (n) => `$${(n / 1e6).toFixed(1)} million`
  const share = (part, whole) => { const p = (part / whole) * 100; return `${p < 10 ? p.toFixed(1) : Math.round(p)}%` }
  const before = d.years.find((y) => y.year === nd.year - 1)
  const y2020 = d.years.find((y) => y.year === 2020)
  const f = nd.figures
  const rowOf = (key) => (html.match(new RegExp(`<tr[^>]*data-measure="${key}"[^>]*>([\\s\\S]*?)</tr>`)) ?? [])[1] ?? ''
  if (ny && before && y2020 && ny.police) {
    const expect = {
      employees: [num(f.employees.value), num(ny.paid)],
      pay: [f.pay.text, millions(ny.gross)],
      overtime: [`more than ${f.overtime.text}`, millions(ny.overtime)],
      over200k: [num(f.over200k.value), num(ny.over['200000'])],
      police200k: [num(f.police200k.value), num(ny.police.over['200000'])],
      'over200k-prior': [num(f.over200kPrior.value), num(before.over['200000'])],
      'over200k-2020': [num(f.over200k2020.value), num(y2020.over['200000'])],
      over300k: [num(f.over300k.value), num(ny.over['300000'])],
    }
    for (const [key, [region, town]] of Object.entries(expect)) {
      const row = rowOf(key)
      if (!row) fail(`the comparison has no ${key} row`)
      else if (!row.includes(`>${region}<`) || !row.includes(`>${town}<`)) fail(`the ${key} row should show ${region} (Newsday) and ${town} (Riverhead)`)
    }
    const shares = (html.match(/<p[^>]*data-shares[^>]*>([\s\S]*?)<\/p>/) ?? [])[1] ?? ''
    for (const s of [share(ny.paid, f.employees.value), share(ny.gross, f.pay.value), share(ny.over['200000'], f.over200k.value), share(ny.police.over['200000'], f.police200k.value), share(y2020.over['200000'], f.over200k2020.value)]) {
      if (!shares.includes(s)) fail(`the shares sentence doesn't give ${s}`)
    }
  }
  if (dept) {
    for (const s of [f.riverheadPoliceAverage.text, f.nextPoliceAverage.text, usd(dept.gross), usd(dept.fullTime.gross / dept.fullTime.paid)]) if (!html.includes(s)) fail(`the page doesn't show ${s}`)
    if (!html.includes("The Town's report gives the same figure for Riverhead.")) fail("the page doesn't say the Town's report gives Newsday's police average")
    for (const y of d.years.filter((x) => x.policeDept)) if (!html.includes(`data-dept-year="${y.year}"`)) fail(`the police department table has no row for ${y.year}`)
  }
  for (const key of ['riverheadAverage', 'halpinContext', 'halpin']) if (!html.includes(nd.quotes[key])) fail(`the page doesn't quote Newsday's “${nd.quotes[key].slice(0, 40)}…” word for word`)
}

if (!process.exitCode) {
  const now = d.years[d.years.length - 1]
  console.log(`Top earners: ${d.years.length} years recount from the payroll report (${d.latest}: ${now.paid} paid, ${now.over['100000']} at $100,000+, ${now.over['200000']} at $200,000+); ${d.top.length + d.topOvertime.length + d.topBuyouts.length} listed people check out; ${Object.keys(nd.figures).length} Newsday figures are in their quotes, and its Riverhead police average (${nd.figures.riverheadPoliceAverage.text}) is the Town's.`)
}
