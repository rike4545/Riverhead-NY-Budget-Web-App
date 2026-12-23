// /campaign-finance/ covers all 13 elected officials, both town party committees
// and everyone who has left the Town Board since 2019, and lists the State's open
// committees for Riverhead. This checks, without the page's own code:
//   - the list of people against office-terms.json, both ways, so a new official
//     or a departure cannot be missed. It asks for a new official when their term
//     is entered, never on the day it starts: a date alone must not stop a deploy;
//   - that no term, year or office is typed on the page's data, and that the years
//     shown for former members are the ones they served;
//   - that the published list of filers holds no address or contact name, covers
//     every committee with a card, and shows every open entry on the page.
// An open committee that carries a serving official's name but is on nobody's card
// is a warning: the State's list changes without us, and must not stop a deploy.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const fail = (message) => { console.error(`CAMPAIGN FILERS VERIFY FAILED: ${message}`); process.exitCode = 1 }
const read = (p) => JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', p), 'utf8'))

const { officials } = read('campaign-finance.json')
const { terms, boardSince } = read('office-terms.json')
const list = read('campaign-filers.json')
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
const BOARD = ['supervisor', 'council']

// ── Who is on the page ──
const people = officials.filter((o) => !o.isPartyCommittee)
const lasts = new Set(people.map((o) => o.last))
if (lasts.size !== people.length) fail('two entries share a last name')
const serving = terms.filter((t) => t.starts <= today && today <= t.ends)
const started = terms.filter((t) => t.starts <= today)
const left = terms.filter((t) => BOARD.includes(t.office) && t.ends >= '2019' && t.ends < today && !serving.some((s) => s.last === t.last))
for (const t of terms.filter((t) => t.ends >= today)) if (!lasts.has(t.last)) fail(`${t.name} has a term in office-terms.json until ${t.ends} and is not on the page`)
for (const t of left) if (!lasts.has(t.last)) fail(`${t.name} left the Town Board in ${t.ends.slice(0, 4)} and is not on the page`)
for (const o of people) if (!terms.some((t) => t.last === o.last)) fail(`${o.name} has no term in office-terms.json`)
for (const o of officials) {
  const typed = ['termStarts', 'termEnds', 'termYears', 'nextElection', 'nextTermStarts', 'currentlyServing'].filter((k) => k in o)
  if (typed.length) fail(`${o.name}: ${typed.join(', ')} typed in campaign-finance.json; terms come from office-terms.json`)
  if (/\b(COMMCAND|TERMINATED)\b/.test(o.note)) fail(`${o.name}: the note uses the State's file names instead of plain words`)
  if (o.office && /\d{4}/.test(o.office)) fail(`${o.name}: years typed in the office, “${o.office}”`)
}

// ── The State's list ──
const KEYS = new Set(['id', 'name', 'kind', 'type', 'office', 'open', 'riverhead', 'latest', 'added'])
const byID = new Map(list.filers.map((f) => [f.id, f]))
if (byID.size !== list.filers.length) fail('a filer is on the list twice')
for (const f of list.filers) {
  const extra = Object.keys(f).filter((k) => !KEYS.has(k))
  if (extra.length) fail(`filer ${f.id} carries ${extra.join(', ')}; the list holds no addresses or contact names`)
  if (/^\d+ |\b(street|avenue|road|lane|drive|p\.? ?o\.? box)\b/i.test(f.name)) fail(`filer ${f.id}'s name looks like an address: ${f.name}`)
  if (!/^\d+$/.test(f.id) || !f.name) fail(`filer ${JSON.stringify(f)} has no number or name`)
  if (f.latest && f.latest > list.fetchedOn) fail(`filer ${f.id}'s latest entry, ${f.latest}, is after the list was read`)
}
const carded = new Set(officials.flatMap((o) => o.filerIDs.map((f) => f.filerID)))
for (const id of carded) if (!byID.has(id)) fail(`filer ${id} has a card but is not in campaign-filers.json; run etl/build_campaign_filers.py`)
const open = list.filers.filter((f) => f.open && f.riverhead)
for (const f of open) {
  if (carded.has(f.id) || f.kind !== 'committee') continue
  const whose = serving.find((t) => f.name.toLowerCase().includes(t.last.toLowerCase()))
  if (whose) console.warn(`campaign filers: ${f.name} (filer ${f.id}) is open and on nobody's card; is it ${whose.name}'s?`)
}

// ── The built page ──
const built = join(process.cwd(), 'out', 'campaign-finance', 'index.html')
if (!existsSync(built)) fail('out/campaign-finance/index.html is missing; run the build first')
else {
  const text = readFileSync(built, 'utf8').replace(/<script[\s\S]*?<\/script>|<!-- -->/g, '').replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
  const table = text.slice(text.indexOf('Every committee at a glance', text.indexOf('Itemized money each') - 60), text.indexOf('Anyone who raises money for a Town race'))
  // The years each former member served, worked out here from the terms.
  const years = (last, office) => {
    const mine = started.filter((t) => t.last === last && t.office === office)
    const first = [...started.filter((t) => t.last === last && BOARD.includes(t.office))].sort((a, b) => a.starts.localeCompare(b.starts))[0]
    const starts = mine.map((t) => t.starts.slice(0, 4)).sort()[0]
    const from = first?.office === office && boardSince[last] ? boardSince[last].slice(0, 4) : starts
    return `${from}–${mine.map((t) => t.ends.slice(0, 4)).sort().at(-1)}`
  }
  for (const o of people) {
    const name = o.name.replace(/^Honorable /, '')
    const at = table.indexOf(` ${name} `)
    if (at < 0) { fail(`the summary table does not list ${name}`); continue }
    const row = table.slice(at, at + 420)
    if (o.filerIDs.length === 0 && !row.includes("No committee on the State’s list")) fail(`${name}'s row does not say there is no committee`)
    if (serving.some((t) => t.last === o.last && BOARD.includes(t.office))) continue
    for (const [office, word] of [['supervisor', 'Supervisor'], ['council', 'council member']]) {
      if (!started.some((t) => t.last === o.last && t.office === office)) continue
      const want = years(o.last, office)
      if (!new RegExp(`${word} \\(?${want}\\)?`).test(row)) fail(`${name}'s row does not say ${word} ${want}: “${row.slice(0, 150)}…”`)
    }
  }
  const section = text.slice(text.indexOf('Anyone who raises money for a Town race'), text.indexOf('The 2026 election reports, then a card'))
  const committees = open.filter((f) => f.kind === 'committee')
  if (!section.includes(`${committees.length} open committees`) || !section.includes(`${open.length - committees.length} open candidate records`)) fail('the page does not give the number of open committees and candidate records')
  for (const f of open) if (!section.includes(f.name)) fail(`the page does not list the open entry ${f.name}`)
  for (const f of open.filter((f) => f.added)) if (!section.slice(0, section.indexOf('All ')).includes(f.name)) fail(`${f.name} is new and the page does not say so`)
}

if (!process.exitCode) console.log(`Campaign filers verified: ${serving.length} in office and ${new Set(left.map((t) => t.last)).size} former Board members on the page; ${open.length} open Riverhead filers, ${open.filter((f) => f.added).length} new since ${list.watchBegan}; no addresses.`)
