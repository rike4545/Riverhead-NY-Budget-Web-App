// /downloads/ says how many rows each file has. This counts every linked CSV
// again on the finished site, so a count can't go stale: the page once gave
// 5,993 rows for a payroll file that had 4,444.
//
// It also holds the payroll file's last column, title_source, to the records the
// site shows: each title is from the Town's payroll report, the January salary
// list, a named resolution or another year, and a blank title has no source. The
// payroll page links to the Town Clerk's index of each year's resolutions.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseCsv } from '../lib/download-files.ts'

const root = process.cwd()
const fail = (message) => { console.error(`DOWNLOADS VERIFY FAILED: ${message}`); process.exitCode = 1 }
const html = readFileSync(join(root, 'out/downloads/index.html'), 'utf8')
const cards = html.split('<article').slice(1).filter((a) => a.includes('.csv"'))
if (cards.length < 10) fail(`Only ${cards.length} CSV files are listed`)

// The number each card leads with is its rows, unless it counts something else.
const counted = {
  'board_member_voting_records.csv': 'member',
  'afr_actual_results_2023_2025.csv': 'fund_code',
}
const files = {}
for (const card of cards) {
  const file = card.match(/downloads\/([^"]+\.csv)"/)[1]
  const path = join(root, 'out/downloads', file)
  if (!existsSync(path)) { fail(`${file} is linked but not published`); continue }
  const [header, ...rows] = parseCsv(readFileSync(path, 'utf8'))
  files[file] = rows.map((r) => Object.fromEntries(header.map((name, i) => [name, r[i]])))
  const uneven = rows.findIndex((r) => r.length !== header.length)
  if (uneven >= 0) fail(`${file}, record ${uneven + 1}, has ${rows[uneven].length} fields for ${header.length} columns`)
  const want = counted[file] ? new Set(files[file].map((r) => r[counted[file]])).size : rows.length
  const shown = card.replace(/<!--.*?-->/g, '').match(/font-size:12\.5px[^>]*>([^<]*)</)?.[1] ?? ''
  if (Number(shown.replace(/,/g, '').match(/^\d+/)?.[0]) !== want) fail(`${file} has ${want.toLocaleString()}; the page says "${shown}"`)
}

// ── Where each payroll title is from ──────────────────────────────────────────
const { records } = JSON.parse(readFileSync(join(root, 'public/data/payroll/records.json'), 'utf8'))
const payroll = files[Object.keys(files).find((f) => f.startsWith('payroll_actual_'))] ?? []
if (payroll.length !== records.length) fail(`The payroll file has ${payroll.length} rows; the site's records have ${records.length}`)
const named = /^Resolution \d{4}-\d+(, \d{4}-\d+)*$/
records.forEach((r, i) => {
  const row = payroll[i] ?? {}
  const at = `${r.n}, ${r.y}`
  if (row.name !== r.n || Number(row.year) !== r.y || row.title !== r.t) return fail(`${at}: the payroll file and the site's records disagree`)
  const flags = r.i ?? ''
  const source = !r.t ? '' : flags.includes('t') ? 'carried from another year' : flags.includes('T') ? (r.q ? `Resolution ${r.q}` : 'January salary list') : 'payroll export'
  if (row.title_source !== source) fail(`${at}: the file says "${row.title_source}", the records "${source}"`)
  if (r.q && !named.test(source)) fail(`${at}: "${r.q}" is not a resolution number`)
  // A December vote can fill a post from January, and a January one can ratify December's.
  if (r.q && !r.q.split(', ').every((n) => Math.abs(Number(n.slice(0, 4)) - r.y) <= 1)) fail(`${at}: Resolution ${r.q} is more than a year away`)
})

const { documents, link } = JSON.parse(readFileSync(join(root, '../etl/data/salary/title-records.json'), 'utf8'))
const payrollPage = readFileSync(join(root, 'out/payroll/index.html'), 'utf8')
const indexes = Object.values(documents).filter((d) => /^The Town Clerk’s index of \d{4} resolutions$/.test(d.title))
if (indexes.length !== 4) fail(`title-records.json has ${indexes.length} of the Clerk's yearly indexes, not four`)
for (const { title, event } of indexes) {
  const url = link.replace('{event}', event)
  if (!new RegExp(`href="${url}"[^>]*>${title.match(/\d{4}/)[0]}</a>`).test(payrollPage)) fail(`/payroll/ does not link to ${title}, ${url}`)
}

if (!process.exitCode) console.log(`Downloads hold: ${cards.length} files counted, ${records.length.toLocaleString()} payroll titles matched to their source.`)
