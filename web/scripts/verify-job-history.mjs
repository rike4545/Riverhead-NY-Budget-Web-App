// /job-history/ (lib/job-history.ts, components/JobHistory.tsx, data from etl/build_job_history.py).
//
// etl/test_job_records.py and etl/test_job_history.py hold the data to the Town's lists and resolutions. This checks what a
// reader gets, without the page's library:
// - the file is whole: everyone who was on staff on a January list since 2009 (etl/data/salary/january-lists.csv) is in it,
//   each job in order, each vote in the record for that person on that day (job-changes.json), with a document to open;
// - the counts in the page's words are the file's, counted again here, and what the words claim still holds;
// - every link that sends a reader here with a name (from /payroll/ and its raises) finds that person;
// - nothing private and no word about discipline is in the file or on the page.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '../..')
let failed = 0
const fail = (m) => { console.error(`JOB HISTORY VERIFY FAILED: ${m}`); failed++; process.exitCode = 1 }
const text8 = (p) => readFileSync(join(root, p), 'utf8')
const read = (p) => JSON.parse(text8(p))
const raw = text8('public/data/payroll/job-history.json')
const d = JSON.parse(raw)
const record = read('../etl/data/salary/job-changes.json')

const file = join(root, 'out/job-history/index.html')
if (!existsSync(file)) { fail('no built page'); process.exit(1) }
const html = readFileSync(file, 'utf8')
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
const text = main.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').replace(/ ([.,:;)%”])/g, '$1').replace(/([(“]) /g, '$1')
const has = (phrase) => { if (!text.includes(phrase)) fail(`the page doesn't say “${phrase}”`) }

// Everyone on staff on a January list. Not a board seat, a stipend, or a post of a few hundred dollars kept after leaving.
const cells = (line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2]).replace(/""/g, '"'))
const [head, ...body] = text8('../etl/data/salary/january-lists.csv').trim().split(/\r?\n/).map(cells)
const lines = body.map((c) => Object.fromEntries(head.map((h, i) => [h, c[i]])))
const small = (r) => r.per === 'year' && +r.pay < 1000 && /Stipend|Registrar|Bingo Inspector|Emergency Services|Deputy Building Inspector/.test(r.title)
const staff = new Set(lines.filter((r) => r.group !== 'Boards' && r.per !== 'stipend' && !small(r)).map((r) => r.person))
const people = new Map(d.people.map((p) => [p.id, p]))
if (people.size !== d.people.length) fail('someone is in the file twice')
for (const p of staff) if (!people.has(p)) fail(`${p} was on staff on a January list and isn't in the file`)
for (const p of people.keys()) if (!staff.has(p)) fail(`${p} is in the file and was never on staff on a January list`)

// Each vote is the record's own, for that person and that day.
const votes = new Set([...record.changes, ...record.pay].filter((c) => c.resolution).map((c) => `${c.person}|${c.resolution}|${c.effective ?? c.voted}`))
const START = ['here', 'first', 'listed', 'again']
const jobs = d.people.flatMap((p) => p.j.map((j, i) => ({ p, i, j, move: i > 0 && !START.includes(j.k), title: d.titles[j.t], was: i ? d.titles[p.j[i - 1].t] : null })))
let checked = 0
for (const { p, i, j, title } of jobs) {
  if (!title || !d.kinds[j.k]) fail(`${p.n}: a job with no title or no kind`)
  if (i && j.s < p.j[i - 1].s) fail(`${p.n}: the jobs are out of order`)
  if (!j.r) continue
  checked++
  if (!votes.has(`${p.id}|${j.r}|${j.s}`)) fail(`${p.n}: no vote ${j.r} for ${j.s} in the record`)
}
for (const p of d.people) for (const r of p.r ?? []) { checked++; if (!votes.has(`${p.id}|${r.r}|${r.s}`)) fail(`${p.n}: no pay vote ${r.r} for ${r.s} in the record`) }
for (const v of [...jobs.map((x) => x.j), ...jobs.flatMap((x) => (x.j.fix ? [x.j.fix] : [])), ...d.people.flatMap((p) => [...(p.r ?? []), ...(p.x ?? [])])]) if (v.r && !(d.docs[v.d] && Number.isInteger(d.docs[v.d][0]) && v.g > 0)) fail(`Resolution ${v.r} has no document or page`)
if (checked < 1000) fail(`only ${checked} votes in the file`)
if (d.link !== 'https://riverheadny.portal.civicclerk.com/event/{event}/files') fail('the links no longer go to the Town’s meeting portal')

// The counts in the page's words.
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const num = (n) => n.toLocaleString('en-US'), say = (n) => words[n] ?? num(n), Say = (n) => say(n).replace(/^./, (c) => c.toUpperCase())
const moves = jobs.filter((x) => x.move)
const kind = (...k) => moves.filter((x) => k.includes(x.j.k)).length
const down = moves.filter((x) => x.j.down)
has(`This page puts the two together for ${num(d.people.length)} people`)
has(`voted ${kind('promoted')} promotions, given staff another job ${kind('appointed', 'transferred')} times and reclassified ${kind('retitled')} positions under a new title. ${Say(down.length)} moves were to lower pay`)
has(`That happened ${num(new Set(moves.filter((x) => !x.j.s.endsWith('-01-01')).map((x) => `${x.p.id} ${x.j.s.slice(0, 4)}`)).size)} times`)
has(`${num(d.read.resolutions)} resolutions from ${d.read.meetings} Town Board meetings`)
has(`the ${d.last - d.first + 1} January salary lists`)
has(`Of the ${num(d.read.indexed)} personnel votes in the indexes, ${d.read.unread} have no readable text on file`)
has(`${num(jobs.filter((x) => ['list', 'listed'].includes(x.j.k)).length)} jobs show up on a January list with no vote behind them that we could find`)
has(`For ${num(jobs.filter((x) => x.j.about).length)} jobs the resolution gives none, so the day of the vote is shown`)
if (d.first !== 2009 || d.last !== Math.max(...lines.map((r) => +r.year))) fail(`the file covers ${d.first} to ${d.last}`)

// What the words claim.
for (const x of down) if (!(x.j.p < x.j.w && !x.j.u)) fail(`${x.p.n}: marked as a move to lower pay, from ${x.j.w} to ${x.j.p}`)
for (const job of ['Fire Marshal', 'Bay Constable']) if (!down.some((x) => x.was.includes(job) && /Police Officer/.test(x.title))) fail(`no ${job.toLowerCase()} on file became a police officer at lower pay`)
if ([...record.changes, ...record.pay].some((c) => /demot/i.test(c.words ?? ''))) fail('a resolution on file calls a move a demotion, and the page says none does')
for (const x of moves) if (x.j.k === 'promoted' && !record.changes.some((c) => c.person === x.p.id && c.resolution === x.j.r && /promot/i.test(c.words))) fail(`${x.p.n}: Resolution ${x.j.r} is shown as a promotion and its words don't say so`)

// A link that names someone has to find them: every whole word of the name in one of theirs.
const parts = (s) => s.toLowerCase().split(/[\s,.]+/).filter(Boolean)
const named = d.people.map((p) => [p.n, ...(p.a ?? [])].map((n) => new Set(parts(n))))
const finds = (name) => named.filter((all) => all.some((n) => parts(name).every((w) => n.has(w)))).length
const linked = new Set([
  ...read('public/data/payroll/records.json').records.filter((r) => r.l === 1).map((r) => r.n),
  ...read('public/data/salary/comparison-2025-2026.json').records.filter((r) => r.resolution).map((r) => r.name),
])
let several = 0
for (const name of linked) { const n = finds(name); if (n === 0) fail(`“${name}” is linked from /payroll/ and isn't found here`); else if (n > 1) several++ }
if (linked.size < 600) fail(`only ${linked.size} names link here`)
if (several > 3) fail(`${several} linked names find more than one person`)
// The three examples under the search box each find people who held the job.
for (const title of ['Town Engineer', 'Chief of Police', 'Building Inspector']) {
  if (!text8('components/JobHistory.tsx').includes(`'${title}'`)) fail(`the example “${title}” has changed: change it here too`)
  if (jobs.filter((x) => x.title.includes(title)).length < 2) fail(`fewer than two people held “${title}”`)
}

// Nothing private, nothing about discipline, and no paragraph of a resolution.
if (/@|\(\d{3}\) ?\d{3}-\d{4}|\bP\.? ?O\.? Box\b|"words"/.test(raw)) fail('an address, a phone number or a resolution’s text is in the file')
for (const [where, what] of [['file', raw], ['page', text]]) if (/disciplin|suspen|terminat|hearing officer|misconduct/i.test(what)) fail(`a word about discipline is in the ${where}`)
if (/demot/i.test(raw)) fail('a move is called a demotion in the file')

if (!failed) console.log(`job-history: ${d.people.length} people, ${moves.length} changes of job (${kind('promoted')} promotions, ${down.length} to lower pay) and ${checked} votes match the record; all ${linked.size} linked names are found.`)
