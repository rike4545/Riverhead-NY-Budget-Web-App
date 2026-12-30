// "Adjust for inflation" (lib/inflation.ts, lib/inflation-find.ts, components/Inflation.tsx).
// - the price index has every year, agrees with the one /fringe-benefits/ keeps, and today's dollars are the right year's;
// - the rules put an amount in its own year, and leave alone what only looks like it belongs to one;
// - a page is marked for the button exactly when it has something to adjust, and then has the button and the explanation;
// - a chart's two versions agree, and the adjusted one says so in its title;
// - a sample of amounts on the built pages comes to what the index gives, worked out here on its own.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { all, byTag, find, has, parse } from './html-tree.mjs'
import { adjustable, view } from './inflation-view.mjs'
import { load } from './load-ts.mjs'

const root = process.cwd()
const fail = (m) => { console.error(`INFLATION VERIFY FAILED: ${m}`); process.exitCode = 1 }
const same = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`) }
const I = load('lib/inflation.ts'), { NY_CPI } = load('lib/fringe-benefits.ts')
const file = JSON.parse(readFileSync(join(root, 'public/data/price-index.json'), 'utf8')), index = (y) => file.years[y].index

// ---- The index
const years = Object.keys(file.years).map(Number)
if (years.some((y, i) => i && y !== years[i - 1] + 1)) fail('the price index skips a year')
for (const [year, value] of Object.entries(NY_CPI)) if (Math.abs(index(year) - value) > 0.0005) fail(`${year}'s index is ${index(year)} here and ${value} on /fringe-benefits/`)
if (I.BASE_YEAR !== Math.max(...years.filter((y) => file.years[y].months >= 6))) fail(`today's dollars are ${I.BASE_YEAR}'s`)
for (const y of years) {
  const f = I.factor(y)
  if (y >= I.BASE_YEAR ? f !== null : Math.abs(f - index(I.BASE_YEAR) / index(y)) > 1e-12) fail(`${y}'s dollars are multiplied by ${f}`)
}
const newest = new Date(Date.UTC(years.at(-1), file.years[years.at(-1)].through, 15))
if (Date.now() - newest > 100 * 864e5) console.error(`inflation: the newest month in price-index.json is over three months old. Run python3 etl/fetch_price_index.py.`)

// ---- The rules. Prices are fixed here, so that a new month's figure doesn't change what is expected.
const times = (n, year) => (n * index(I.BASE_YEAR)) / index(year)
const four = (n) => `$${Number(n.toPrecision(4)).toLocaleString('en-US')}`
same(I.inTodays('$41,203,117', 2019), four(times(41203117, 2019)), 'a whole figure')
same(I.inTodays('$41.2 million', 2019), `$${times(41.2, 2019).toFixed(1)} million`, 'a figure in millions')
same(I.inTodays('$1.2–$1.5 million', 2019), `$${times(1.2, 2019).toFixed(1)}–$${times(1.5, 2019).toFixed(1)} million`, 'a range in millions')
same(I.inTodays('$1,000', I.BASE_YEAR), null, 'an amount of this year')
same(I.inTodays('12 people', 2019), null, 'words with no amount')
for (const [label, want] of [
  ['2024 adopted', 2024], ['Actual, 2019', 2019], ['Dec 31, 2023', 2023], ['Appropriations 2005', 2005], ['General Fund balance at December 31, 2025, by tier', 2025],
  ['Change from 2024', null], ['2019 to 2025', null], ['2024–25', null], ['2025 rate per $1,000', null], ['Up $1.94M from 2025', null], ['Refunding bonds (2018)', null],
  ['Resolution 918 of 2011', null], ['Resolution 2025-230', null], ['A01 1989', null], ['2018 Series B', null], ['Assessed value, 2024', null], ['Raised since 2019', null],
]) same(I.yearOf(label), want, `the year of "${label}"`)
for (const [label, want] of [
  ['2019', 2019], ['2019 (audited)', 2019], ['2023\ntax began April 1: 9 months, not 12', 2023], ['Cash at the end of 2025', 2025], ['2025-07-21', 2025], ['FY2022', 2022],
  ['1989 Other general government', null], ['2012 Recreation concessions', null], ['2025-374', null], ['2024–25', null], ['Budget Adjustment to Pay Down 2018 Series B Bond Refunding', null], ['Savings the 2026 budget uses, not 2025’s', null],
]) same(I.yearOfRow(label), want, `the year of a row named "${label}"`)
const said = (text) => I.amountsSaid(text).map((s) => [s.amount, s.year])
same(said('The Police Chief’s contract states the base: $2,500 in 1989.'), [['$2,500', 1989]], 'an amount that says its year')
same(said('$1,409,969 in 2025, down from $1,705,261 in 2024.'), [['$1,409,969', 2025], ['$1,705,261', 2024]], 'two amounts that each say their year')
same(said('Debt subject to the limit was $34,473,350, in 2025.'), [['$34,473,350', 2025]], 'an amount with a comma after it')
same(said('In 2023 the Town spent $47,089 against a $20,000 budget.'), [['$47,089', 2023], ['$20,000', 2023]], 'a sentence that starts with its year')
for (const text of ['If the rest of the year follows 2025’s timing, it ends near $3,940,000.', 'The Town has raised $26,273 since 2005.', '$7,305,000 toward the 2018 refunding bonds.', 'In 2025 the rate rose, and the budget would cost $2 million now.', 'The law of 2012 sets a $500 fine.'])
  same(said(text), [], `"${text}"`)

// ---- The built pages
const pages = {}
;(function walk(dir) {
  for (const f of readdirSync(join(root, 'out', dir), { withFileTypes: true })) {
    if (f.isDirectory()) { if (f.name !== '_next' && f.name !== 'data') walk(join(dir, f.name)) } else if (f.name === 'index.html') pages[`/${dir}${dir && '/'}`] = readFileSync(join(root, 'out', dir, f.name), 'utf8')
  }
})('')
const words = (n) => (n.tag === '#text' ? n.text : n.kids.map(words).join('')).replace(/\s+/g, ' ')
let amounts = 0, charts = 0, marked = 0
for (const [path, html] of Object.entries(pages)) {
  const mark = html.match(/<html data-amounts="(\d+)"/)?.[1], found = adjustable(html), count = found.notes.length + found.charts.length
  if ((mark !== undefined) !== (count > 0 || found.later)) fail(`${path} ${mark === undefined ? `has ${count} amounts to adjust and no mark for the button` : 'is marked for the button and has nothing to adjust'}`)
  else if (mark !== undefined && Number(mark) !== count) fail(`${path} is marked with ${mark} amounts and has ${count}`)
  if (mark === undefined) continue
  marked++; amounts += found.notes.length; charts += found.charts.length
  if (path !== '/' && !/class="rbl-inflation-button"/.test(html)) fail(`${path} has no "Adjust for inflation" button`)
  if (path !== '/' && !/class="rbl-inflation-note"/.test(html)) fail(`${path} doesn't say how amounts are adjusted`)
  for (const note of found.notes) {
    if (!note.text.includes('$')) fail(`${path} has a note with no amount: ${note.text}`)
    if (note.year !== null && I.factor(note.year) === null) fail(`${path} adjusts an amount of ${note.year}`)
  }
  for (const chart of found.charts) {
    const siblings = chart.parent.kids, before = siblings[siblings.indexOf(chart) - 1], title = words(find(chart, (n) => has(n, 'rbl-fig-title')))
    if (before?.attrs['data-view'] !== 'published') { fail(`${path}: "${title}" has no published version beside it`); continue }
    if (!title.endsWith(`, in ${I.TODAYS}`)) fail(`${path}: "${title}" doesn't say it is in ${I.TODAYS}`)
    const rows = (f) => { const t = byTag(f, 'table'); return t ? all(t, (n) => n.tag === 'tr').map((r) => r.kids.map(words)) : [] }
    const was = rows(before), now = rows(chart)
    if (now[0]?.includes('As published')) for (const [i, r] of now.entries()) if (i && r[1] !== was[i][1]) fail(`${path}: "${title}" gives ${r[0]} as ${r[1]}, published as ${was[i][1]}`)
  }
}
if (marked < 60) fail(`only ${marked} pages have the button`)

// A sample worked out on its own: the General Fund's published figures, year by year.
const gf = JSON.parse(readFileSync(join(root, 'public/data/history/general-fund.json'), 'utf8')), rows = gf.years ?? gf.rows ?? gf
const page = adjustable(pages['/general-fund/']).notes
for (const r of (Array.isArray(rows) ? rows : Object.values(rows)).filter((x) => x.year < I.BASE_YEAR && x.appropriations)) {
  const want = four(times(r.appropriations, r.year))
  if (!page.some((n) => n.year === r.year && n.text === want)) fail(`/general-fund/ doesn't put ${r.year}'s appropriations at ${want}`)
}
// And one amount that must have no note: an account code that reads like a year, and bonds named for theirs.
for (const [path, amount] of [['/programs/', '+$50K'], ['/community-preservation-fund/', '$9,756,470']]) {
  const wrong = adjustable(pages[path]).notes.find((n) => words(n.at).trim() === amount && n.year !== 2025)
  if (wrong) fail(`${path} puts ${amount} in ${wrong.year}`)
}

// ---- The switch, before any script of ours runs, and the two readers' shared list
if (!/inflation=on/.test(pages['/general-fund/']) || !/rbl-inflation/.test(pages['/general-fund/'])) fail('the page does not read the switch before it is drawn')
const css = readFileSync(join(root, 'app/site.css'), 'utf8')
for (const rule of ['html:not([data-inflation]) :is(.rbl-now,[data-view=today]),html[data-inflation] [data-view=published]{display:none}', '[data-amounts] .rbl-inflation-button{display:inline-flex}']) if (!css.includes(rule)) fail(`site.css has lost the rule ${rule}`)
const skip = readFileSync(join(root, 'components/inflation-pass.ts'), 'utf8').match(/const SKIP = '([^']+)'/)[1].split(',')
for (const s of skip) {
  const [, tag, cls, attr, value] = s.match(/^([a-z]+)$|^\.([\w-]+)$|^\[([\w-]+)(?:=(\w+))?\]$/)
  if (!view.skip({ tag: tag ?? 'div', attrs: { ...(cls && { class: cls }), ...(attr && { [attr]: value ?? '' }) }, kids: [], parent: null })) fail(`the browser passes over ${s} and the build does not`)
}

if (!process.exitCode) console.log(`inflation: ${amounts.toLocaleString('en-US')} amounts and ${charts} charts adjust to ${I.TODAYS} on ${marked} pages; prices to ${file.years[years.at(-1)].through}/${years.at(-1)}.`)
