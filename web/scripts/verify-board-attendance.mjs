// /board-attendance/ (lib/board-attendance.ts, data from etl/build_board_attendance.py).
// - every member's meetings, missed meetings and missed votes, for each term and
//   each year since 2015, recounted here from the minutes themselves (their text
//   up to 2024, the voting record after), match board-attendance.json;
// - every quote is in the minutes it comes from;
// - six votes the site once misread stay corrected;
// - the built page shows every term with its dates, every year's count and every
//   absence, says "in office now" of the people whose terms cover the day it was
//   built, and links its sources.
// Notes the builder raises (a Board that isn't five people, someone with no term
// on file, a member away for a long run) are printed for a person to look at.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DEPUTY_2026, MINUTES_SAY, RULE_QUOTES, SOURCES } from '../lib/board-attendance-notes.ts'
import { SOURCES as OPEN_MEETINGS } from '../lib/open-meetings.ts'

const root = process.cwd()
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const d = readJson('public/data/board-attendance.json')
const office = readJson('public/data/office-terms.json')
const fail = (m) => { console.error(`BOARD ATTENDANCE VERIFY FAILED: ${m}`); process.exitCode = 1 }
const squash = (s) => s.replace(/\s+/g, '').replace(/[’']/g, "'").replace(/[“”]/g, '"')
const meetingsDir = join(root, 'public/data/meetings')
const minutesText = (date) => readFileSync(join(root, `../etl/data/meetings/${date}-minutes.txt`), 'utf8')
const minutes = (date) => squash(minutesText(date))

const TERMS = office.terms.filter((t) => t.office === 'supervisor' || t.office === 'council')
const seated = (date) => TERMS.filter((t) => t.starts <= date && date <= t.ends)
const names = (last) => new RegExp(`\\b${last.replace('-', '[- ]')}\\b`)

// One record a meeting: who the Board was, who was away, and how many votes each member missed.
const held = []
const add = (date, special, status, votes) => {
  const board = seated(date)
  const missed = Object.fromEntries(board.map((t) => [t.last, votes ? votes.filter((v) => !names(t.last).test(v)).length : 0]))
  const away = board.filter((t) => (status ? status(t.last) === 'Absent' : votes.length && missed[t.last] === votes.length)).map((t) => t.last)
  held.push({ date, special, board, votes, missed, away })
}
/** "Tim Hubbard Councilman Absent" in an attendance table. */
const table = (text) => {
  const at = text.search(/Attendee Name\s+Title\s+Status/)
  if (at < 0) return null
  const rows = text.slice(at).split('\n').slice(1, 9).filter((l) => /\s(Present|Absent|Late|Remote)\b/.test(l) && !/Deputy Supervisor/.test(l))
  return (last) => rows.find((l) => names(last).test(l))?.match(/\s(Present|Absent|Late|Remote)\b/)[1]
}

// Before 2025: the minutes' own text, read here a different way from the builder.
const past = JSON.parse(readFileSync(join(root, '../etl/data/past-minutes/manifest.json'), 'utf8')).meetings
let without = 0
for (const [slug, m] of Object.entries(past)) {
  if (!m.minutes || m.minutes.layout === 'agenda') { without++; continue }
  const text = readFileSync(join(root, `../etl/data/past-minutes/${slug}.txt`), 'utf8')
  const date = slug.slice(0, 10)
  if (m.minutes.layout === 'list') {
    // A transcript: whoever isn't between PRESENT and the next heading was away.
    const present = text.split(/^[\s\d]*(?:MEMBERS )?PRESENT:?\s*$/m)[1].split(/^[\s\d]*ABSENT:?\s*$|\[Left out/m)[0].split('\n').filter((l) => !/Deputy Supervisor/.test(l)).join('\n')
    add(date, m.special, (last) => (names(last).test(present) ? 'Present' : 'Absent'), null)
    continue
  }
  // Each vote is the names under every label but ABSENT. A recusal can be printed after it.
  const votes = text.split(/^\s*RESULT\s*:/m).slice(1)
    .map((b) => b.split(/^\s*\d{1,3}\.\s+20\d\d-\d+\s/m)[0])
    .filter((b) => /^\s*(AYES|NAYS|ABSTAIN)/m.test(b))
    .map((b) => b.slice(b.search(/^\s*(AYES|NAYS|ABSTAIN)/m)).split(/^(?=\s*(?:AYES|NAYS|ABSTAIN|ABSENT|RECUSED)\b)/m).filter((l) => !/^\s*ABSENT/.test(l)).join('\n'))
  const status = table(text)
  if (!status && !votes.length) { without++; continue }
  add(date, m.special, status, votes)
}
// From 2025: the voting record, which the site publishes.
const VOTED = new Set(['aye', 'nay', 'abstain'])
for (const f of readdirSync(meetingsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f >= '2025-01-01').sort()) {
  const m = JSON.parse(readFileSync(join(meetingsDir, f), 'utf8'))
  const votes = m.resolutions.filter((r) => r.votes && Object.keys(r.votes).length).map((r) => Object.keys(r.votes).filter((k) => VOTED.has(r.votes[k])).join(', '))
  const status = existsSync(join(root, `../etl/data/meetings/${m.slug}-minutes.txt`)) ? table(minutesText(m.slug)) : null
  if (!votes.length && !status) { without++; continue }
  add(m.slug, m.type === 'Special Meeting', status, votes)
}

const KEYS = ['meetings', 'missed', 'missedSpecial', 'partly', 'votes', 'votesMissed']
const zero = () => Object.fromEntries(KEYS.map((k) => [k, 0]))
const count = {}
for (const m of held) for (const t of m.board) {
  const c = ((count[`${t.last} ${t.starts}`] ??= {})[m.date.slice(0, 4)] ??= zero())
  const away = m.away.includes(t.last)
  c.meetings++
  if (away) { c.missed++; if (m.special) c.missedSpecial++ } else if (m.missed[t.last]) c.partly++
  c.votes += m.votes?.length ?? 0
  c.votesMissed += m.missed[t.last]
}
if (d.meetings !== held.length) fail(`board-attendance.json has ${d.meetings} meetings; the minutes have ${held.length}. Run etl/build_board_attendance.py`)
const listedWithout = Object.values(d.years).reduce((n, y) => n + y.notCounted.length, 0)
if (listedWithout !== without) fail(`board-attendance.json lists ${listedWithout} meetings it can't count; there are ${without}`)
if (d.terms.length !== Object.keys(count).length) fail(`board-attendance.json has ${d.terms.length} terms; the minutes cover ${Object.keys(count).length}`)
let figures = 0
for (const r of d.terms) {
  const mine = count[`${r.last} ${r.starts}`]
  if (!mine) { fail(`no meeting falls in the term of ${r.last} from ${r.starts}`); continue }
  const whole = zero()
  if (Object.keys(mine).join() !== Object.keys(r.byYear).join()) fail(`${r.last} from ${r.starts}: the years are ${Object.keys(r.byYear)}, not ${Object.keys(mine)}`)
  for (const [y, c] of Object.entries(mine)) for (const k of KEYS) {
    figures++
    whole[k] += c[k]
    if (r.byYear[y]?.[k] !== c[k]) fail(`${r.last} in ${y}: ${k} is ${r.byYear[y]?.[k]} in board-attendance.json, ${c[k]} in the minutes`)
  }
  for (const k of KEYS) if (r[k] !== whole[k]) fail(`${r.last} from ${r.starts}: ${k} is ${r[k]} in board-attendance.json, ${whole[k]} in the minutes`)
}
for (const m of held) {
  const a = d.absences.filter((x) => x.date === m.date && (x.type === 'Special Meeting') === Boolean(m.special))
  if ((a[0]?.missedAll ?? []).slice().sort().join() !== m.away.slice().sort().join()) fail(`${m.date}: ${a[0]?.missedAll ?? 'nobody'} listed as away; the minutes say ${m.away}`)
}

// The sources this page shares with /open-meetings/ must say the same thing there.
for (const key of ['portal', 'rules2025', 'town63', 'videoLaw']) {
  if (JSON.stringify(SOURCES[key]) !== JSON.stringify(OPEN_MEETINGS[key])) fail(`source ${key} differs from lib/open-meetings.ts`)
}

// Quotes.
for (const [date, q] of Object.entries(MINUTES_SAY)) if (!minutes(date).includes(squash(q.quote))) fail(`the ${date} minutes don't say “${q.quote}”`)
for (const date of Object.keys(MINUTES_SAY)) if (!d.absences.some((a) => a.date === date)) fail(`${date} has a quote but no absence`)
if (!minutes(DEPUTY_2026.date).includes(squash(`${DEPUTY_2026.resolution} ${DEPUTY_2026.title}`))) fail(`the ${DEPUTY_2026.date} minutes don't list ${DEPUTY_2026.resolution}`)
for (const q of Object.values(RULE_QUOTES)) if (!minutes('2025-03-04').includes(squash(q))) fail(`the 2025 rules don't say “${q}”`)

// Votes the site had misread when this page was first built, now right in the voting record.
const vote = (date, number, last) => JSON.parse(readFileSync(join(meetingsDir, `${date}.json`), 'utf8')).resolutions.find((r) => r.number === number)?.votes?.[last]
const corrections = [
  ['2025-09-29', '2025-806', 'Kern', 'nay'],
  ['2025-12-30', '2025-1036', 'Kern', 'nay'],
  ['2026-03-17', '2026-257', 'Halpin', 'abstain'],
  ['2026-06-02', '2026-553', 'Halpin', 'nay'],
  ['2026-06-02', '2026-553', 'Kern', 'abstain'],
  ['2026-12-15', '2026-1085', 'Halpin', 'absent'],
  ['2026-12-15', '2026-1089', 'Halpin', 'absent'],
  ['2026-12-15', '2026-1096', 'Halpin', 'absent'],
  ['2022-01-04', '2022-19', 'Beyrodt', 'aye'],
  ['2023-01-04', '2023-39', 'Beyrodt', 'aye'],
]
for (const [date, number, last, want] of corrections) {
  const got = vote(date, number, last)
  if (got !== want) fail(`${number} (${date}): ${last} is recorded ${got ?? 'nowhere'}, the minutes say ${want}`)
}

// The built page.
const out = join(root, 'out/board-attendance/index.html')
const long = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
if (!existsSync(out)) fail('out/board-attendance/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
  for (const a of d.absences) if (!html.includes(`data-absence="${a.date}"`)) fail(`the page does not list the absence of ${a.date}`)
  for (const r of d.terms) {
    const at = html.indexOf(`data-term="${r.last} ${r.starts}"`)
    const block = at < 0 ? '' : text(html.slice(at, html.indexOf('</section>', at)))
    if (!block.includes(`${long(r.starts)} to ${long(r.ends)}`)) fail(`the page does not give the dates of ${r.last}'s term from ${r.starts}`)
    const total = r.meetings === 1 ? (r.missed ? 'Missed the only meeting' : 'At the only meeting') : `Missed ${r.missed || 'none'} of ${r.meetings} meetings`
    if (!block.includes(total)) fail(`the page does not give ${r.last}'s total from ${r.starts}: ${block.slice(0, 160)}`)
  }
  // The year table, cell by cell.
  const years = Object.keys(d.years)
  const rows = new Map([...html.slice(html.indexOf('class="rbl-years"')).split('</table>')[0].matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((r) => [text(r[1].match(/<th.*?<\/th>/s)?.[0] ?? '').replace(/^.* (?=\S+$)/, ''), [...r[1].matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map((c) => text(c[1]))]))
  for (const last of new Set(d.terms.map((r) => r.last))) {
    const want = years.map((y) => {
      const mine = Object.entries(count).filter(([k, c]) => k.startsWith(`${last} `) && c[y]).map(([, c]) => c[y].missed)
      return mine.length ? String(mine.reduce((a, b) => a + b, 0)) : ''
    })
    if ((rows.get(last) ?? []).join('|') !== want.join('|')) fail(`the year table's row for ${last} reads ${rows.get(last)}, not ${want}`)
  }
  // Who is in office now, on the day the page was built.
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
  const now = html.slice(html.indexOf('id="now"'), html.indexOf('id="years"'))
  const shown = [...now.matchAll(/data-member="([^"]+)"/g)].map((m) => m[1]).sort()
  const serving = seated(today).map((t) => t.last).filter((last) => d.terms.some((r) => r.last === last)).sort()
  if (shown.join() !== serving.join()) fail(`the page has ${shown} in office now; the terms say ${serving}`)
  for (const s of Object.values(SOURCES)) if (!html.includes(s.url.replace(/&/g, '&amp;'))) fail(`the page does not link ${s.url}`)
  const unchanged = d.implications.couldHaveChanged.length === 0
  if (unchanged !== html.includes('No result turned on an absence')) fail('the summary about results does not match the data')
  for (const c of d.implications.couldHaveChanged) if (!text(html).includes(`${c.number}`)) fail(`the page does not name ${c.number}, which failed with members away`)
  if (/@[a-z0-9-]+\.[a-z]{2,}/i.test(JSON.stringify(d))) fail('board-attendance.json contains an email address')
}

for (const n of d.notes) console.warn(`board attendance: ${n}`)
for (const u of d.unlisted) console.warn(`board attendance: ${u.last} is recorded on ${u.date} but has no term in office-terms.json`)
if (!process.exitCode) console.log(`Board attendance: ${d.terms.length} terms over ${held.length} meetings recount from the minutes (${figures} figures); ${d.absences.length} absences listed; ${Object.keys(MINUTES_SAY).length + Object.keys(RULE_QUOTES).length + 1} quotes match the minutes; ${corrections.length} corrected votes hold.`)
