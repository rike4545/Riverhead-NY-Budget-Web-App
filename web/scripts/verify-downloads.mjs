// /downloads/ says how many rows each file has. This counts every linked CSV
// again on the finished site, so a count can't go stale: the page once gave
// 5,993 rows for a payroll file that had 4,444.
//
// It also holds the payroll file's title_source to the records the site shows:
// each title is from the Town's payroll report, the January salary list, a named
// resolution or another year, and a blank title has no source. The payroll page
// links to the Town Clerk's index of each year's resolutions. The titles and
// promotions file is checked job by job against the data its page reads.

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
const late = new Set(JSON.parse(readFileSync(join(root, '../etl/data/salary/job-changes.json'), 'utf8')).behind.map((b) => `${b.resolution}|${b.year}`))
const named = /^(January salary list and )?Resolution \d{4}-\d+(, \d{4}-\d+)*$/
records.forEach((r, i) => {
  const row = payroll[i] ?? {}
  const at = `${r.n}, ${r.y}`
  if (row.name !== r.n || Number(row.year) !== r.y || row.title !== r.t) return fail(`${at}: the payroll file and the site's records disagree`)
  const flags = r.i ?? ''
  const source = !r.t ? '' : flags.includes('t') ? 'carried from another year' : flags.includes('L') ? `January salary list and Resolution ${r.q}` : flags.includes('T') ? (r.q ? `Resolution ${r.q}` : 'January salary list') : 'payroll export'
  if (row.title_source !== source) fail(`${at}: the file says "${row.title_source}", the records "${source}"`)
  if (row.title_held_longest !== (r.j ?? r.t) || row.export_title_if_different !== (r.x ?? '')) fail(`${at}: the job held longest, or the export's own title, differs from the records`)
  if (r.j && !r.t.split('; ').includes(r.j)) fail(`${at}: "${r.j}" is not one of the jobs in "${r.t}"`)
  if (r.q && !named.test(source)) fail(`${at}: "${r.q}" is not a resolution number`)
  // A December vote can fill a post from January, and a January one can ratify December's. An older vote is behind a title only
  // where the January list was still printing the one before it, and the record names each of those.
  if (r.q && !r.q.split(', ').every((n) => Math.abs(Number(n.slice(0, 4)) - r.y) <= 1 || late.has(`${n}|${r.y}`))) fail(`${at}: Resolution ${r.q} is more than a year away`)
})

// ── Every job, in order, as /job-history/ has them ────────────────────────────
const history = JSON.parse(readFileSync(join(root, 'public/data/payroll/job-history.json'), 'utf8'))
const jobRows = files[`titles_and_promotions_${history.first}_${history.last}.csv`] ?? []
const jobs = history.people.flatMap((p) => p.j.map((j, i) => ({ p, j, i })))
if (jobRows.length !== jobs.length) fail(`The titles and promotions file has ${jobRows.length} rows; the site has ${jobs.length} jobs`)
jobs.forEach(({ p, j, i }, n) => {
  const row = jobRows[n] ?? {}
  const [event, meeting] = j.d === undefined ? ['', ''] : history.docs[j.d]
  const want = { name: p.n, job_number: String(i + 1), title: history.titles[j.t], began: j.s, pay_before: j.w === undefined ? '' : j.w, to_lower_pay: j.down ? 'yes' : '', resolution: j.r ?? '', meeting_date: meeting, page: String(j.g ?? ''), link: event && history.link.replace('{event}', event) }
  for (const [key, value] of Object.entries(want)) {
    if (key === 'pay_before' && value !== '' ? Number(row[key]) !== value : row[key] !== value) return fail(`${p.n}, job ${i + 1}: ${key} is "${row[key]}" in the file and "${value}" on the site`)
  }
  if (j.p === undefined ? row.pay !== '' : Number(row.pay) !== j.p) fail(`${p.n}, job ${i + 1}: pay is "${row.pay}" in the file and "${j.p ?? ''}" on the site`)
})

const { documents, link } = JSON.parse(readFileSync(join(root, '../etl/data/salary/title-records.json'), 'utf8'))
const payrollPage = readFileSync(join(root, 'out/payroll/index.html'), 'utf8')
const indexes = Object.values(documents).filter((d) => /^The Town Clerk’s index of \d{4} resolutions$/.test(d.title))
if (indexes.length !== 4) fail(`title-records.json has ${indexes.length} of the Clerk's yearly indexes, not four`)
for (const { title, event } of indexes) {
  const url = link.replace('{event}', event)
  if (!new RegExp(`href="${url}"[^>]*>${title.match(/\d{4}/)[0]}</a>`).test(payrollPage)) fail(`/payroll/ does not link to ${title}, ${url}`)
}

if (!process.exitCode) console.log(`Downloads hold: ${cards.length} files counted, ${records.length.toLocaleString()} payroll titles matched to their source, ${jobs.length.toLocaleString()} jobs since ${history.first} to the site's.`)
