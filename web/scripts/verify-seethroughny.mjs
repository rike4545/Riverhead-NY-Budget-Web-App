// /payroll/ sets the Town's own payroll beside SeeThroughNY and says who
// SeeThroughNY leaves out. This holds that section to its sources:
//   - every phrase the page quotes, and the years it gives, are in
//     etl/data/salary/seethroughny-notes.txt, copied from the pages it links to;
//   - the part-time staff count and shares match the payroll records, counted
//     here again rather than taken from the page's own code;
//   - the page links only to the addresses SeeThroughNY's robots file leaves
//     open, and nothing in the site's scripts fetches from it, so no figure of
//     its can have been copied.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { SEETHROUGHNY } from '../lib/seethroughny.ts'

const root = process.cwd()
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8')
const fail = (message) => { console.error(`SEETHROUGHNY VERIFY FAILED: ${message}`); process.exitCode = 1 }

// ── The quoted words ──────────────────────────────────────────────────────────
const notes = read('../etl/data/salary/seethroughny-notes.txt')
for (const key of ['mission', 'pay', 'noGuarantee']) {
  if (!notes.includes(SEETHROUGHNY[key])) fail(`The page quotes "${SEETHROUGHNY[key]}", which is not in the notes kept from its pages`)
}
for (const url of [SEETHROUGHNY.search, SEETHROUGHNY.notes, SEETHROUGHNY.whoMustJoin]) {
  if (!notes.includes(`===== ${url}\n`)) fail(`The page links to ${url}, which the notes do not quote`)
}
const years = Array.from(notes.matchAll(/^FY(\d{4}) data reflects/gm), (m) => Number(m[1]))
if (Math.min(...years) !== SEETHROUGHNY.years[0] || Math.max(...years) !== SEETHROUGHNY.years[1]) {
  fail(`The page gives the years ${SEETHROUGHNY.years.join(' to ')}; the notes run ${Math.min(...years)} to ${Math.max(...years)}`)
}
if (!notes.includes(`Read ${SEETHROUGHNY.read}`)) fail(`The page says the notes were read on ${SEETHROUGHNY.read}; the notes give another day`)

// ── The count of part-time staff ──────────────────────────────────────────────
const { records } = JSON.parse(read('public/data/payroll/records.json'))
const year = records.reduce((latest, r) => Math.max(latest, r.y), 0)
const paid = records.filter((r) => r.y === year)
const classes = ['NON-TIME', 'PART TIME', 'PART-TIME', 'PARTTIME', 'SEASONAL']
const part = paid.filter((r) => classes.some((c) => r.c.toUpperCase().includes(c)))
const sum = (rows) => rows.reduce((total, r) => total + r.g, 0)
const text = (html) => html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const html = read('out/payroll/index.html')
const start = html.indexOf('data-seethroughny')
if (start < 0) fail('/payroll/ has no SeeThroughNY section')
const section = html.slice(start, html.indexOf('</details>', start))
const words = text(section)
const expect = [
  `${paid.length} people in ${year}, part-time and seasonal staff included`,
  `In ${year} the Town paid ${part.length} people in pay classes it marks part-time, seasonal or NON-TIME`,
  `That is ${Math.round((100 * part.length) / paid.length)}% of the people it paid and ${Math.round((100 * sum(part)) / sum(paid))}% of the pay`,
  'No figure on this page comes from SeeThroughNY',
]
for (const e of expect) if (!words.includes(e)) fail(`The section should say "${e}"`)

// ── Its links, and the way in from the top of the page ────────────────────────
const allowed = new Set([SEETHROUGHNY.search, SEETHROUGHNY.notes, SEETHROUGHNY.whoMustJoin])
const links = Array.from(section.matchAll(/href="([^"]+)"/g), (m) => m[1])
for (const l of links) if (!allowed.has(l)) fail(`The section links to ${l}, which is not one of its three sources`)
if (links.length !== allowed.size) fail(`The section has ${links.length} links; it should have ${allowed.size}`)
if (!html.includes('href="#seethroughny"')) fail('The top of /payroll/ does not lead to the SeeThroughNY section')
if (!section.includes('id="seethroughny"')) fail('The address #seethroughny is not inside its section')

// ── Nothing fetches from it ───────────────────────────────────────────────────
const folders = [['../etl', '.py'], ['../.github/workflows', '.yml'], ['scripts', '.mjs']]
for (const [folder, end] of folders) {
  for (const file of readdirSync(join(root, folder)).filter((f) => f.endsWith(end) && f !== 'verify-seethroughny.mjs')) {
    if (/seethroughny\.net/i.test(read(folder, file))) fail(`${folder}/${file} names seethroughny.net. Its search results are off limits to automated visitors, so link to it and copy nothing.`)
  }
}

if (!process.exitCode) console.log(`SeeThroughNY section holds: ${part.length} of ${paid.length} people part-time or seasonal in ${year}, ${links.length} links, ${years.length} dated notes.`)
