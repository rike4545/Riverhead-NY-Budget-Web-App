// /housing-vacancy/ (lib/housing-vacancy.ts, public/data/housing-vacancy.json).
// - Suffolk's figures, built from the Census tables, are the ones the Comptroller's report prints, and so are the Long Island
//   and State rows and the reasons homes are empty (all kept in etl/data/housing-vacancy/records.txt);
// - every sentence that compares is still true of the figures: "1 in 7", half are second homes, twice Suffolk's share, the
//   order of the towns and hamlets, and a drop bigger than the survey could be off by;
// - quotations and the Town's fees, fines and costs are in the kept records, word for word;
// - the built page shows the answer, every row and every source, and no one's name, address or tax-map number.
// etl/test_housing_vacancy.py checks how the figures are built.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`HOUSING VACANCY VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
const whole = (n) => n.toLocaleString('en-US')
const DATA = JSON.parse(read('public/data/housing-vacancy.json')), lib = read('lib/housing-vacancy.ts'), page = read('app/housing-vacancy/page.tsx'), chart = read('components/VacancyCompare.tsx')
const records = squash(read('../etl/data/housing-vacancy/records.txt'))
const now = DATA.riverhead.at(-1), before = DATA.riverhead.at(-2), { suffolk, towns } = DATA.survey, { hamlets, riverhead: counted } = DATA.count

// ── The report's own rows ─────────────────────────────────────────────────────
const printed = (name, r) => `${name}: ${whole(r.homes)} housing units; ${whole(r.vacant)} vacant, ${r.percent.vacant.toFixed(1)}%; ${whole(r.seasonal)} seasonal, ${r.percent.seasonal.toFixed(1)}%; ${whole(r.market)} in-market, ${r.percent.market.toFixed(1)}%; ${whole(r.other)} other vacant, ${r.percent.other.toFixed(1)}%; ${whole(r.migrant)} migrant`
if (!records.includes(printed('Suffolk County', suffolk))) fail(`Suffolk's row is not the report's: ${printed('Suffolk County', suffolk)}`)
const rows = [...lib.matchAll(/\{ name: '([^']+)', homes: (\d+), vacant: (\d+), seasonal: (\d+), market: (\d+), other: (\d+), migrant: (\d+), percent: \{ vacant: ([\d.]+), seasonal: ([\d.]+), market: ([\d.]+), other: ([\d.]+)/g)]
  .map(([, name, homes, vacant, seasonal, market, other, migrant, a, b, c, d]) => ({ name, homes: +homes, vacant: +vacant, seasonal: +seasonal, market: +market, other: +other, migrant: +migrant, percent: { vacant: +a, seasonal: +b, market: +c, other: +d } }))
if (rows.length !== 2) fail(`expected the report's Long Island and State rows in the library, found ${rows.length}`)
for (const r of rows) {
  if (!records.includes(printed(r.name === 'Long Island' ? 'Long Island' : 'Statewide Total', r))) fail(`the ${r.name} row is not the report's`)
  if (r.seasonal + r.market + r.other + r.migrant !== r.vacant) fail(`the ${r.name} row does not add up`)
}
const figure7 = records.match(/Figure 7,[^:]*: ([^"]+?) p\. 11/)?.[1] ?? ''
const reasons = [...lib.slice(lib.indexOf('export const REASONS'), lib.indexOf('export const SOURCES')).matchAll(/label: '([^']+)', value: ([\d.]+)/g)].map((m) => +m[2])
const shares = [...figure7.matchAll(/([\d.]+)%/g)].map((m) => +m[1])
if (shares.length !== 11 || reasons.join() !== shares.join()) fail(`the reasons homes are empty are not figure 7's: ${reasons.join()} against ${shares.join()}`)
if (Math.abs(reasons.reduce((n, r) => n + r, 0) - 100) > 0.3) fail('the reasons do not add up to 100%')

// ── What the page says about the figures ──────────────────────────────────────
const says = (ok, what) => { if (!ok) fail(`no longer true, so the page needs rewording: ${what}`) }
says(Math.round(now.homes / now.vacant) === 7, '“1 in 7”')
says(Math.abs(now.seasonal / now.vacant - 0.5) < 0.02, '“Half of those are second homes”')
says(Math.abs(now.percent.market / suffolk.percent.market - 2) < 0.15, 'the share on the market is “about twice Suffolk’s”')
says(now.sold / now.market > 0.5, '“Most of these homes … had already been sold”')
says(now.percent.vacant > suffolk.percent.vacant && rows.every((r) => now.percent.vacant > r.percent.vacant), 'Riverhead has a larger share than Suffolk or the State')
says(towns.findIndex((t) => t.name === 'Riverhead') === 4 && towns.slice(0, 4).map((t) => t.name).sort().join() === 'East Hampton,Shelter Island,Southampton,Southold', 'Riverhead is fifth, after the four towns to its east')
says(hamlets.slice().sort((a, b) => b.percent.seasonal - a.percent.seasonal).slice(0, 3).map((h) => h.name).join() === 'Jamesport,Baiting Hollow,Northville', 'second homes are most common in Jamesport, Baiting Hollow and Northville')
says(hamlets.reduce((n, h) => n + h.homes, 0) > counted.homes, 'the hamlets hold slightly more homes than the Town')
const drop = before.percent.vacant - now.percent.vacant
says(drop > Math.hypot(before.percentMargin.vacant, now.percentMargin.vacant), 'the drop is bigger than the survey could be off by')
says(before.seasonal - now.seasonal >= before.vacant - now.vacant, 'the drop was in second homes')
says(now.years === '2020–2024' && before.years === '2015–2019', 'the years named on the page')
if (!records.includes(`${whole(2665)} vacant units out of 16,540`) || !page.includes('about 16% in 2021')) fail('the Town’s own 2021 figure is missing')

// ── Quotations and the Town's own records ─────────────────────────────────────
for (const [where, text] of [['the library', lib], ['the page', page]]) for (const m of text.replace(/^\s*\/\/.*$/gm, '').matchAll(/“([^”]{9,})”/g)) {
  const q = squash(m[1]).replace(/[.,?]$/, ''); if (q === 'rental vacancy rate') continue
  if (!records.includes(q)) fail(`${where} quotes "${m[1]}", which is not in the kept records`)
}
for (const [said, kept] of [['$2,500 fee', '$2,500 registration fee'], ['$26,000 and $46,009', '$26,000.00'], ['$26,000 and $46,009', '$46,009.00'], ['Fines start at $3,000', 'three thousand dollars ($3,000)'], ['29 days or less', 'ban short-term rentals for 29 days or less'], ['after May 31', 'After May 31st, the County of Suffolk assumes enforcement responsibility'], ['first declared blighted in 2022', '2022-2023 tax year']])
  if (!lib.includes(said) || !records.includes(squash(kept))) fail(`"${said}" is not backed by "${kept}" in the kept records`)
if (/[\w.+-]+@[\w-]+\.[\w.]+|0600-\d|\b\d+ (?:17th Street|Pye Lane|Baywood)/.test(lib + page + chart + records)) fail('an email address, a tax-map number or a private address is on the page or in its records')
if (!JSON.parse(read('../etl/data/agent-topics.json')).topics.some((t) => t.pages.includes('/housing-vacancy/'))) fail('etl/data/agent-topics.json has no topic for /housing-vacancy/')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/housing-vacancy/index.html')
if (!existsSync(out)) fail('out/housing-vacancy/index.html was not built')
else {
  const html = readFileSync(out, 'utf8'), t = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'))
  const low = (now.percent.vacant - now.percentMargin.vacant).toFixed(1), high = (now.percent.vacant + now.percentMargin.vacant).toFixed(1)
  for (const s of ['About 1 in 7 homes in Riverhead is vacant', `${now.percent.vacant}%`, `or ${whole(now.vacant)} of ${whole(now.homes)}`, `between ${low}% and ${high}%`, `it found ${whole(counted.vacant)} of ${whole(counted.homes)} homes vacant`, 'gives no figure for Riverhead', "These questions are this site's", `${whole(suffolk.vacant)} (${suffolk.percent.vacant}%)`, ...shares.map((n) => `${n.toFixed(1)}%`)]) if (!t.includes(squash(s))) fail(`the page does not show "${s}"`)
  for (const m of lib.slice(lib.indexOf('export const SOURCES'), lib.indexOf('} as const')).matchAll(/url: '([^']+)'/g)) if (!html.includes(m[1].replace(/&/g, '&amp;'))) fail(`the page does not link ${m[1]}`)
}
if (!process.exitCode) console.log(`Housing vacancy verified: Riverhead ${now.percent.vacant}% (±${now.percentMargin.vacant}), Suffolk's row as printed, ${towns.length} towns, ${hamlets.length} hamlets and every quotation.`)
