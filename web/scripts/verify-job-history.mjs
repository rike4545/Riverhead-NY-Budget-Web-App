// /job-history/ (lib/job-history.ts, components/JobHistory.tsx, data from etl/build_job_history.py).
//
// etl/test_job_records.py and etl/test_job_history.py hold the data to the Town's lists and resolutions. This checks what a
// reader gets, without the page's library:
// - the file is whole: everyone who was on staff on a January list since 2009 (etl/data/salary/january-lists.csv) or was given a
//   job by a vote is in it, each job in order, each vote, raise and departure in the record for that person on that day
//   (job-changes.json), with a document to open;
// - everyone in the Town's pay reports is here or counted among those who are not, and each person's pay is the reports';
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
const hired = new Set(record.changes.filter((c) => c.resolution && !c.second).map((c) => c.person))
const people = new Map(d.people.map((p) => [p.id, p]))
if (people.size !== d.people.length) fail('someone is in the file twice')
for (const p of staff) if (!people.has(p)) fail(`${p} was on staff on a January list and isn't in the file`)
for (const p of hired) if (!people.has(p)) fail(`${p} was given a job by a vote and isn't in the file`)
for (const p of people.keys()) if (!staff.has(p) && !hired.has(p)) fail(`${p} is in the file and was never on staff on a January list or given a job`)

// Each vote is the record's own, for that person and that day, and none of them failed.
const votes = new Set([...record.changes, ...record.pay, ...record.left].filter((c) => c.resolution).map((c) => `${c.person}|${c.resolution}|${c.effective ?? c.voted}`))
const undone = new Set(record.failed.map((x) => x.resolution))
const START = ['here', 'first', 'listed', 'again'], SHORT = /^(Seasonal|Temporary|Call-In)\b/
const jobs = d.people.flatMap((p) => p.j.map((j, i) => ({ p, i, j, title: d.titles[j.t], was: i ? d.titles[p.j[i - 1].t] : null }))).map((x) => ({ ...x, move: x.i > 0 && !START.includes(x.j.k) && !SHORT.test(x.title) }))
let checked = 0
for (const { p, i, j, title } of jobs) {
  if (!title || !d.kinds[j.k]) fail(`${p.n}: a job with no title or no kind`)
  if (i && j.s < p.j[i - 1].s) fail(`${p.n}: the jobs are out of order`)
  if (SHORT.test(title) && j.k === 'promoted') fail(`${p.n}: a seasonal or temporary job is shown as a promotion`)
}
const kept = (p, what, v) => { checked++; if (!votes.has(`${p.id}|${v.r}|${v.s}`)) fail(`${p.n}: no ${what} ${v.r} for ${v.s} in the record`); if (undone.has(v.r)) fail(`${p.n}: Resolution ${v.r} didn’t stand`); if (!(d.docs[v.d] && Number.isInteger(d.docs[v.d][0]) && v.g > 0)) fail(`Resolution ${v.r} has no document or page`) }
for (const { p, j } of jobs) { for (const v of [j, ...(j.z ?? [])]) if (v.r) kept(p, 'vote', v); if (j.fix && !(d.docs[j.fix.d] && j.fix.g > 0)) fail(`Resolution ${j.fix.r} has no document or page`) }
for (const p of d.people) { for (const r of p.r ?? []) kept(p, 'pay vote', r); for (const q of p.q ?? []) kept(p, 'departure', q); for (const x of p.x ?? []) if (x.r) kept(p, 'second post', x) }
if (checked < 1900) fail(`only ${checked} votes in the file`)

// The Town's pay reports: everyone in them is here or counted, and each year's pay is theirs, under every name the person had.
const paid = read('public/data/payroll/records.json').records
const whose = new Map(record.people.filter((p) => people.has(p.id)).flatMap((p) => (p.payroll ?? []).map((n) => [n, p.id])))
for (const [year, c] of Object.entries(d.covered)) {
  const names = new Set(paid.filter((r) => String(r.y) === year).map((r) => r.n)), here = [...names].filter((n) => whose.has(n)).length
  if (c.paid !== names.size || c.here !== here || c.program + c.boards + c.other !== names.size - here) fail(`${year}: ${names.size} people paid and ${here} on the page, and the file says ${JSON.stringify(c)}`)
  if (c.other > (year === '2018' ? 3 : 0)) fail(`${year}: ${c.other} people paid are not placed`)
}
const gross = new Map()
for (const r of paid) { const id = whose.get(r.n); if (id) gross.set(`${id} ${r.y}`, (gross.get(`${id} ${r.y}`) ?? 0) + r.g) }
const years = d.people.flatMap((p) => p.y.map((y) => ({ who: p, ...y })))
for (const y of years) if (Math.abs((y.g ?? 0) - (gross.get(`${y.who.id} ${y.y}`) ?? 0)) > 0.51) fail(`${y.who.n}, ${y.y}: the Town paid ${gross.get(`${y.who.id} ${y.y}`)}, and the file says ${y.g}`)
// The year-end figure is never given where it can't be worked out, and never more than a year at the best pay on record around it.
for (const y of years) {
  if (y.e === undefined) continue
  if (y.u || y.o) fail(`${y.who.n}, ${y.y}: a year-end figure for pay by the hour, or for someone with no leaving date`)
  const rates = [y.p, ...y.who.y.filter((x) => Math.abs(x.y - y.y) < 2).map((x) => x.p), ...y.who.j.map((j) => j.p), ...(y.who.r ?? []).map((r) => r.p)].filter((n) => n > 1000)
  if (y.e > Math.max(...rates) + 1) fail(`${y.who.n}, ${y.y}: ${y.e} by December 31 is more than any yearly pay on record`)
}
if (d.link !== 'https://riverheadny.portal.civicclerk.com/event/{event}/files') fail('the links no longer go to the Town’s meeting portal')

// The counts in the page's words.
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const num = (n) => n.toLocaleString('en-US'), say = (n) => words[n] ?? num(n), Say = (n) => say(n).replace(/^./, (c) => c.toUpperCase())
const moves = jobs.filter((x) => x.move), full = moves.filter((x) => x.j.ft)
const kind = (...k) => moves.filter((x) => k.includes(x.j.k)).length
const down = moves.filter((x) => x.j.down)
has(`This page puts the two together for ${num(d.people.length)} people`)
has(`voted ${kind('promoted')} promotions, given staff another job ${kind('appointed', 'transferred')} times and reclassified ${kind('retitled')} positions under a new title. ${Say(full.length)} people went from part-time or hourly work to a full-time salary. ${Say(down.length)} moves were to lower pay`)
if (new Set(full.map((x) => x.p.id)).size !== full.length) fail('someone went to a full-time salary twice, so the page’s “people” is wrong')
has(`That happened ${num(new Set(moves.filter((x) => !x.j.s.endsWith('-01-01')).map((x) => `${x.p.id} ${x.j.s.slice(0, 4)}`)).size)} times`)
has(`${num(d.read.resolutions)} resolutions from ${d.read.meetings} Town Board meetings`)
has(`the ${d.last - d.first + 1} January salary lists`)
has(`Of the ${num(d.read.indexed)} personnel votes in the indexes, ${d.read.unread} have no readable text on file`)
has(`${num(jobs.filter((x) => ['list', 'listed'].includes(x.j.k)).length)} jobs show up on a January list with no vote behind them that we could find`)
has(`For ${num(jobs.filter((x) => x.j.about).length)} jobs the resolution gives none, so the day of the vote is shown`)
has(`The Board accepted ${num(d.people.flatMap((p) => p.q ?? []).length)} retirements, resignations and moves to another employer`)
has(`${num(record.failed.length)} votes on jobs or pay were put off, withdrawn, voted down or later undone`)
has(`puts ${num(d.people.filter((p) => p.c).length)} staff, such as department heads and attorneys, in a “Contractual” class`)
const [year, last] = Object.entries(d.covered).at(-1)
has(`Of the ${num(last.paid)} people paid in ${year}, ${num(last.here)} are on this page, and we can say why each of the other ${num(last.paid - last.here)} is not`)
for (const [y, c] of Object.entries(d.covered)) has(`${y} ${[c.paid, c.here, c.program, c.boards, c.other].map(num).join(' ')}`)
const ratio = years.filter((y) => y.e && y.g && !y.a && !y.m && !y.f && !y.t).map((y) => y.g / y.e).sort((a, b) => a - b)
has(`the typical person was paid ${Math.round((ratio[Math.floor(ratio.length / 2)] - 1) * 100)}% more than the salary`)
// The years with an extra paycheck: how many workdays of pay staff with individual contracts got, by the calendar year, where
// the salary is by the weekday and the year's first check is still at the old rate.
const weekdays = (y) => { let n = 0; for (let t = new Date(Date.UTC(y, 0, 1)); t.getUTCFullYear() === y; t.setUTCDate(t.getUTCDate() + 1)) if (t.getUTCDay() % 6) n++; return n }
const own = new Map(read('public/data/payroll/records.json').records.filter((r) => r.c.includes('Contractual')).map((r) => [`${r.n} ${r.y}`, r.r]))
const paidDays = (y) => {
  const all = d.people.flatMap((p) => {
    const [was, now] = [y - 1, y].map((x) => p.y.find((z) => z.y === x && z.e && !z.a && !z.m && !z.f && !z.t && !z.u))
    const regular = own.get(`${p.k} ${y}`)
    if (!was || !now || !regular) return []
    const [old, day] = [was.e / weekdays(y - 1), now.e / weekdays(y)]
    return [(regular - 10 * old) / day + 10]
  }).sort((a, b) => a - b)
  return { n: all.length, median: all[Math.floor(all.length / 2)] }
}
const reports = Object.keys(d.covered).map(Number).slice(1).map((y) => ({ y, ...paidDays(y) }))
for (const r of reports) if (r.n < 10 || Math.abs(r.median - 260) > 1.5 && Math.abs(r.median - 270) > 1.5) fail(`${r.y}: ${r.n} staff with contracts were paid ${r.median?.toFixed(1)} workdays, neither 26 nor 27 paychecks`)
has(`${reports.filter((r) => r.median > 265).map((r) => r.y).join(' and ')} run high. Pay in those years comes to 270 workdays for staff with individual contracts, where other years come to about 260. That is 27 two-week paychecks instead of 26, or about 4% more in the year`)
if (!ratio.some((r) => r < 0.9)) fail('nobody was paid less than their salary, and the page says some were')
if (d.first !== 2009 || d.last !== Math.max(...lines.map((r) => +r.year))) fail(`the file covers ${d.first} to ${d.last}`)

// What the words claim.
for (const job of ['Town Attorney', 'Superintendent']) if (!d.people.some((p) => p.c && d.titles[p.j.at(-1).t].includes(job))) fail(`no ${job} is in payroll’s “Contractual” class`)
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
