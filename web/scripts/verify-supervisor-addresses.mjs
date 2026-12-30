// Checks for /state-of-the-town/:
//   - every inauguration and address names at least one source, each marked
//     town, news, video or transcript, with a link;
//   - each Supervisor's addressYears includes the year of every address listed,
//     and inaugurationYears includes the year of the inauguration;
//   - the Supervisors are in order and their terms do not overlap;
//   - each swearing-in ceremony is in order, names a Supervisor in the file and
//     its source, and agrees with that Supervisor's record of the same day; the
//     one Town bill found equals its hours times its rate;
//   - the built page states the count of years with an address and names every
//     Supervisor, and labels machine transcripts and news; its ceremony section
//     says how many bills were found, gives the overtime from the Budget
//     Supplements, and says that none found doesn't mean none spent; and the
//     Supervisor's promises page says the savings claim can't be checked.

import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'

const root = resolve(process.cwd())
const repo = resolve(root, '..')
const path = (...parts) => {
  const target = resolve(root, ...parts)
  const rel = relative(repo, target)
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error(`refusing to read outside ${repo}: ${target}`)
  return target
}
const fail = (m) => { console.error(`SUPERVISOR ADDRESSES VERIFY FAILED: ${m}`); process.exitCode = 1 }

const d = JSON.parse(readFileSync(path('public', 'data', 'supervisor-addresses.json'), 'utf8'))
const kinds = new Set(['town', 'news', 'video', 'transcript'])
const year = (s) => Number(s.slice(0, 4))
const checkEvent = (who, label, e) => {
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(e.date)) fail(`${who} ${label}: bad date ${e.date}`)
  if (!e.summary || e.summary.length < 20) fail(`${who} ${label}: no summary`)
  if (!e.sources?.length) fail(`${who} ${label}: no source`)
  for (const s of e.sources ?? []) {
    if (!kinds.has(s.kind)) fail(`${who} ${label}: source kind ${s.kind}`)
    if (!s.title || !(s.url?.startsWith('https://') || s.url?.startsWith('/'))) fail(`${who} ${label}: source without a title or link`)
  }
}
let prevStart = 0
let years = 0
for (const s of d.supervisors) {
  checkEvent(s.name, 'inauguration', s.inauguration)
  const start = year(s.inauguration.date)
  if (start <= prevStart) fail(`${s.name}: out of order`)
  prevStart = start
  if (!s.inaugurationYears.includes(start)) fail(`${s.name}: inaugurationYears leaves out ${start}`)
  for (const a of s.addresses) {
    checkEvent(s.name, `address ${a.date}`, a)
    if (!s.addressYears.includes(year(a.date))) fail(`${s.name}: addressYears leaves out ${year(a.date)}`)
  }
  for (const y of [...s.addressYears, ...s.inaugurationYears]) if (y < start) fail(`${s.name}: year ${y} before the term began`)
  years += s.addressYears.length
}
for (let i = 0; i + 1 < d.supervisors.length; i++) {
  const next = year(d.supervisors[i + 1].inauguration.date)
  for (const y of [...d.supervisors[i].addressYears, ...d.supervisors[i].inaugurationYears]) if (y >= next) fail(`${d.supervisors[i].name}: year ${y} falls in the next term`)
}
if (!d.law?.governor?.url || !d.law?.townReport?.url) fail('law section is missing a citation')

const c = d.ceremonies
if (!/^\d{4}-\d{2}-\d{2}$/.test(c?.searchedOn ?? '') || !c.oath?.url || !c.billsPaid?.url) fail('the ceremonies are missing a search date, the law or the bill-paying example')
for (const [i, r] of c.rows.entries()) {
  if (i && r.date <= c.rows[i - 1].date) fail(`ceremony ${r.date} is out of order`)
  const who = d.supervisors.find((s) => s.name === r.supervisor)
  if (!who) fail(`ceremony ${r.date}: no Supervisor named ${r.supervisor}`)
  else if (r.date <= c.searchedOn) {
    if (!who.inaugurationYears.includes(year(r.date))) fail(`${r.supervisor}: inaugurationYears leaves out ${year(r.date)}`)
    if (r.term === 'first term' && who.inauguration.date !== r.date) fail(`${r.supervisor}: the ceremony and the inauguration are on different days`)
  }
  if (!r.where || !r.source?.title || !r.source.url?.startsWith('https://') || !kinds.has(r.source.kind)) fail(`ceremony ${r.date}: no place or source`)
  if (r.bill && (r.bill.hours * r.bill.rate !== r.bill.amount || !/^\d{4}-\d+$/.test(r.bill.resolution) || !r.bill.url?.startsWith('https://'))) fail(`ceremony ${r.date}: the bill is ${r.bill.amount}, but ${r.bill.hours} hours at $${r.bill.rate} is ${r.bill.hours * r.bill.rate}`)
}
const held = c.rows.filter((r) => r.date <= c.searchedOn), bills = held.filter((r) => r.bill)
const number = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const overtime = JSON.parse(readFileSync(path('public', 'data', 'budget-supplement', 'line-history.json'), 'utf8')).accounts.find((a) => a.account === c.overtime.account)
if (!/^B&G - Personal Services OT$/.test(overtime?.name ?? '')) fail(`${c.overtime.account} is not the Buildings and Grounds overtime line`)
const spent = c.overtime.years.map((y) => `$${Math.round(overtime?.actual?.[y] ?? NaN).toLocaleString('en-US')} in ${y}`).join(' and ')

const html = path('out', 'state-of-the-town', 'index.html')
if (!existsSync(html)) fail('out/state-of-the-town/index.html is missing; run the build first')
else {
  const text = readFileSync(html, 'utf8').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&')
  const span = year(d.asOf) - year(d.supervisors[0].inauguration.date) + 1
  if (!text.includes(`${years} of the ${span} years`)) fail(`page does not say "${years} of the ${span} years"`)
  for (const s of d.supervisors) if (!text.includes(s.name)) fail(`page does not name ${s.name}`)
  if (!text.includes('Machine transcript') || !text.includes('News coverage')) fail('page does not label transcripts and news')
  if (!text.includes('What makes an address useful to residents') || !text.includes('suggestions, not a rule')) fail('page is missing the useful-address practices, or no longer labels them as suggestions')
  const pastWith = d.supervisors.slice(0, -1).filter((s) => s.addresses.length > 0).length
  if (!text.includes(`${pastWith} of the ${d.supervisors.length - 1} Supervisors before the current one`)) fail('page miscounts the past Supervisors who gave an address')
  if (!text.includes(`each of the last ${number[held.length]} ceremonies and found ${number[bills.length]}`)) fail('page miscounts the ceremonies or the bills found')
  if (!text.includes(`spent ${spent} on overtime`)) fail(`page does not give the overtime as ${spent}`)
  if (!text.includes('None found doesn’t mean none spent')) fail('page no longer says that a bill not found may still exist')
  for (const r of c.rows) if (!text.includes(r.where)) fail(`page leaves out the ceremony at ${r.where}`)
}
const promises = path('out', 'supervisor-promises', 'index.html')
if (!existsSync(promises)) fail('out/supervisor-promises/index.html is missing')
else {
  const text = readFileSync(promises, 'utf8').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  const at = text.indexOf('A claim from his office: the January 2027 swearing-in')
  const section = at < 0 ? '' : text.slice(at, at + 3200)
  if (!section.includes('Not in the records we check') || !section.includes('because the Town gave no amount')) fail('the promises page does not say the savings claim can’t be checked')
  if (!section.includes('isn’t in the count at the top of the page')) fail('the promises page does not set this claim apart from the campaign’s')
  if (!section.includes(spent)) fail('the promises page gives other overtime figures')
}
if (!process.exitCode) console.log(`supervisor addresses: ${d.supervisors.length} Supervisors, ${years} years with an address, ${c.rows.length} ceremonies, all sourced`)
