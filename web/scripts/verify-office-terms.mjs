// Who holds each elected office, and until when (public/data/office-terms.json, lib/office-terms.ts).
// etl/test_office_terms.py checks the file; this checks the built pages that read it:
// - /town-history/ lists everyone in office on the day it was built, and nobody else, with the term, the
//   election, the next ballot and a link to each source, and says "Since" only of the Board's own members;
// - /officials/ counts only people in office, and /board-elections/ gives each Board member's term;
// - no page calls a past election the next one.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`OFFICE TERMS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const json = (p) => JSON.parse(readFileSync(join(root, 'public/data', p), 'utf8'))
const html = (p) => readFileSync(join(root, 'out', p, 'index.html'), 'utf8').replace(/<!-- -->/g, '')
const text = (s) => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const office = json('office-terms.json')
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
const now = office.terms.filter((t) => t.starts <= today && today <= t.ends)
const date = (iso, month) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month, day: 'numeric', year: 'numeric' })
/** The Tuesday after the first Monday in November of the term's last year. */
const ballot = (t) => {
  const d = new Date(`${t.ends.slice(0, 4)}-11-01T12:00:00Z`)
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

const page = html('town-history')
const rows = new Map([...page.matchAll(/<tr data-official="([^"]+)"[^>]*>(.*?)<\/tr>/gs)].map((m) => [m[1], text(m[2])]))
if ([...rows.keys()].sort().join() !== now.map((t) => t.last).sort().join()) fail(`/town-history/ lists ${[...rows.keys()]} in office; the terms say ${now.map((t) => t.last)}`)
for (const t of now) {
  const row = rows.get(t.last) ?? ''
  const next = office.terms.find((n) => n.last === t.last && n.office === t.office && n.starts > t.ends)
  const says = [t.name, office.offices[t.office].title, `${date(t.starts, 'short')} to ${date(t.ends, 'short')}`, date(t.elected ?? t.appointed, 'short'), date(ballot(next ?? t), 'short')]
  if (next) says.push(`then ${date(next.starts, 'short')} to ${date(next.ends, 'short')}`)
  for (const s of says) if (!row.includes(s)) fail(`/town-history/'s row for ${t.name} doesn't say “${s}”: ${row}`)
  for (const s of t.sources) if (!page.includes(office.sources[s].url.replace(/&/g, '&amp;'))) fail(`/town-history/ doesn't link the source for ${t.name}: ${office.sources[s].label}`)
}
// In the first days after an election year, a seat's new holder may not be on file yet. The page says so; a person has to add them.
const seats = Object.values(office.offices).reduce((n, o) => n + o.seats, 0)
if (now.length < seats) console.warn(`office terms: ${seats - now.length} of ${seats} seats have no term on file for ${today}. Add them to public/data/office-terms.json`)
const board = now.filter((t) => t.office === 'supervisor' || t.office === 'council')
const history = json('town-history.json')
const serving = [...history.supervisors, ...history.councilMembers].filter((p) => p.termEnd === null).map((p) => p.name.split(' ').pop())
if (now.length === seats && serving.sort().join() !== board.map((t) => t.last).sort().join()) fail(`town-history.json has ${serving} still serving; the terms say ${board.map((t) => t.last)}`)
if (/Council Scorecard|Currently serving/.test(text(page))) fail('/town-history/ sends readers to a page that is not here, or says “Currently serving” without the term')

const officials = text(html('officials'))
const pensions = json('officials-pensions.json').officials
const inOffice = pensions.filter((o) => now.some((t) => o.name.endsWith(t.last)))
if (now.length === seats && inOffice.length !== now.length) fail(`officials-pensions.json covers ${inOffice.length} of the ${now.length} in office`)
for (const want of [`Elected officials in office now ${inOffice.length} `, `collecting a public pension ${inOffice.filter((o) => o.status === 'pension').length} `]) if (!officials.includes(want)) fail(`/officials/ doesn't say “${want.trim()}”`)
const elections = text(html('board-elections'))
for (const t of board) if (!elections.includes(`Term ends ${date(t.ends, 'long')}`)) fail(`/board-elections/ doesn't give the end of ${t.name}'s term`)
// A row is about one election. Once the term a later one won has begun, the row names that election too.
for (const m of json('board-elections.json').members) {
  const t = board.find((b) => m.name.endsWith(` ${b.last}`))
  if (!t?.elected) continue
  const won = new Date(`${t.elected}T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const later = Number(won.slice(-4)) > Number(m.electionLabel.slice(-4)), said = elections.includes(`Elected ${m.electionLabel} and again in ${won}`)
  if (later && !said) fail(`/board-elections/ doesn't say ${m.name} was elected again in ${won}`)
  if (!later && said) fail(`/board-elections/ calls ${m.name}'s ${won} election a later one than ${m.electionLabel}'s`)
}
for (const [name, body] of [['officials', officials], ['board-elections', elections], ['town-history', text(page)]]) {
  for (const m of body.matchAll(/next Supervisor election is in \D*(\d{4})/g)) if (`${m[1]}-11-08` < today) fail(`/${name}/ calls ${m[1]}'s election the next one`)
}

if (!process.exitCode) console.log(`Office terms: ${now.length} elected officials in office on ${today}, each with the term, election, next ballot and sources; ${office.terms.length} terms on file.`)
