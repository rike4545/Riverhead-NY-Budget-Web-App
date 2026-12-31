// Employee pay in two steps, and what is never shown (lib/payroll-privacy.ts, components/PayrollPrivacy.tsx):
//   - no payroll file number is beside anyone's name in the files the site publishes. The Town Board uses the numbers in place of
//     names, so a file that pairs them says who a vote was about. The numbers the Board's own votes cite stay in the vote records;
//   - each thing the pages quote or say the law says is in its text, kept in etl/data/open-records/new-york-law.txt;
//   - /payroll/ and /job-history/ both carry the rules, with a way to ask for a correction;
//   - the pages as built name nobody's job or kind of pay before "See details". scripts/privacy-checks.mjs works the lists in a browser.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PRIVACY, PRIVACY_REQUEST_URL } from '../lib/payroll-privacy.ts'

const root = resolve(process.cwd())
const read = (p) => readFileSync(join(root, p), 'utf8')
const fail = (m) => { console.error(`PAYROLL PRIVACY VERIFY FAILED: ${m}`); process.exitCode = 1 }

// The Town's roster of file numbers, which the ETL uses to join a person's years and never publishes.
const roster = read('../etl/data/payroll/gfz-code-lookup.csv').trim().split(/\r?\n/).slice(1).map((l) => l.match(/^([^,]*),"?([^"]*)"?,(\d+)\s*$/)).filter(Boolean)
const names = new Map(roster.map((m) => [m[3], m[2].trim()]))
if (names.size < 900) fail(`only ${names.size} numbers read from the roster, so this check would find nothing`)
// Search words are kept in lowercase and can run the letters and the number together.
const NUMBER = /(?<!\d)(0\d{5}|9000\d\d)(?!\d)/g

const files = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
const published = ['public/data/payroll', 'public/data/salary', 'public/data/search', 'public/downloads'].flatMap(files).filter((f) => /\.(json|csv)$/.test(f))
let looked = 0
for (const f of published) {
  const text = read(f)
  if (f.endsWith('.json') && f.includes('/search/')) {
    const entries = JSON.parse(text).entries ?? []
    for (const e of entries) if (e.t === 'payroll' || e.t === 'salary') { looked++; if ([...JSON.stringify(e).matchAll(NUMBER)].some((m) => names.has(m[1]))) fail(`${f}: ${e.n} is found by a payroll file number`) }
    continue
  }
  for (const m of text.matchAll(NUMBER)) {
    if (!names.has(m[1])) continue
    // A number that happens to be a roster one, such as an account code, is only a pairing near that person's surname. A
    // person's record can run to several hundred characters.
    const near = text.slice(Math.max(0, m.index - 800), m.index + 800)
    if (near.includes(names.get(m[1]).split(',')[0])) fail(`${f} has ${names.get(m[1])}'s payroll file number`)
  }
  looked++
}
if (looked < 1000) fail(`only ${looked} files and search results were read`)
for (const r of JSON.parse(read('public/data/payroll/records.json')).records) if ('f' in r) { fail('records.json has file numbers again'); break }
// Nor how payroll files someone who left: "Terminated" is its word for anyone gone, and "Deceased" says more than a pay list should.
for (const f of files('public/data/payroll')) if (/"(?:Terminated|Deceased|Leave)"/.test(read(f))) fail(`${f} publishes payroll's position status`)

// The law, word for word.
const law = read('../etl/data/open-records/new-york-law.txt')
for (const [key, r] of Object.entries(PRIVACY)) {
  const words = r.quote ?? r.says
  if (!words || !law.includes(words)) fail(`${key}: “${words}” is not in the text kept of ${r.cite}`)
  if (!/^https:\/\/(www\.nysenate\.gov\/legislation\/laws\/|docsopengovernment\.dos\.ny\.gov\/coog\/)/.test(r.url)) fail(`${key}: ${r.url} is not the State's own page`)
}

const plain = (html) => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ')
for (const page of ['payroll', 'job-history']) {
  const at = `out/${page}/index.html`
  if (!existsSync(join(root, at))) { fail(`${at} was not built`); continue }
  const html = read(at), i = html.indexOf('data-payroll-privacy'), section = i < 0 ? '' : html.slice(i, html.indexOf('</section>', i)), text = plain(section)
  if (!section) { fail(`/${page}/ doesn't say what is public and what is left out`); continue }
  for (const r of Object.values(PRIVACY)) {
    if (!text.includes(r.cite)) fail(`/${page}/ no longer cites ${r.cite}`)
    if (r.quote && !text.includes(r.quote.replace(/'/g, '’'))) fail(`/${page}/ no longer quotes ${r.cite}`)
  }
  if (!section.includes(PRIVACY_REQUEST_URL.replace(/&/g, '&amp;'))) fail(`/${page}/ has no way to ask for a correction`)
  if (!text.includes('not legal advice')) fail(`/${page}/ no longer says it is not legal advice`)
  // Four people are named beside a number, in one table, after a review. The page says so for as long as it is true.
  const named = new Set(JSON.parse(read('public/data/meetings/personnel-actions.json')).actions.flatMap((a) => a.people.map((p) => p.name))).size
  if ((named > 0) !== text.includes('The one exception is a table of those votes')) fail(`/${page}/ ${named ? 'doesn’t say' : 'still says'} that a table names people the Board gave only a number for`)
}

if (!process.exitCode) console.log(`Payroll privacy: no file number is beside a name in ${published.length} published files, ${Object.keys(PRIVACY).length} points of law match their text, and both pages carry them.`)
