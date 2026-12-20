// /top-earners/ (lib/top-earners.ts, data from etl/build_top_earners.py).
// - every year's counts and totals, recounted here from the payroll files the
//   site keeps (etl/data/payroll/gross-earnings-<year>.csv), match
//   top-earners.json, so the file can't go stale;
// - the people listed are the year's highest paid, highest overtime and largest
//   buy-outs, and each one's parts add up to gross pay;
// - the built page shows every year and every person, and links its sources.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`TOP EARNERS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const d = JSON.parse(readFileSync(join(root, 'public/data/payroll/top-earners.json'), 'utf8'))
const dir = join(root, '../etl/data/payroll')
const POLICE = /\b(police|detective)\b/i

// A small CSV reader: the files quote names ("Acevedo, Camille") and nothing else needs it.
const parse = (text) => {
  const [head, ...lines] = text.trim().split('\n')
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
  if (p.police !== POLICE.test(p.title)) fail(`${p.name}: police is ${p.police} for “${p.title}”`)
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
  for (const url of [d.source.url, 'https://www.newsday.com/long-island/towns/newsday-towns-payroll-2025-data-mh6sv54q']) if (!html.includes(url)) fail(`the page doesn't link ${url}`)
}

if (!process.exitCode) {
  const now = d.years[d.years.length - 1]
  console.log(`Top earners: ${d.years.length} years recount from the payroll report (${d.latest}: ${now.paid} paid, ${now.over['100000']} at $100,000+, ${now.over['200000']} at $200,000+); ${d.top.length + d.topOvertime.length + d.topBuyouts.length} listed people check out.`)
}
