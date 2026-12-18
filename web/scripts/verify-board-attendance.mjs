// /board-attendance/ (lib/board-attendance.ts, data from etl/build_board_attendance.py).
// - each member's meetings, missed meetings and missed votes, recounted here from
//   the voting record, match board-attendance.json, so the file can't go stale;
// - every quote is in the minutes it comes from;
// - the six misreadings the page says were corrected stay corrected in the data;
// - the built page lists every absence and every member, and links its sources.
// Notes the builder raises (a Board that isn't five people, a roll call that
// disagrees with the votes) are printed as warnings for a person to look at.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DEPUTY_2026, MINUTES_SAY, RULE_QUOTES, SOURCES } from '../lib/board-attendance-notes.ts'
import { SOURCES as OPEN_MEETINGS } from '../lib/open-meetings.ts'

const root = process.cwd()
const d = JSON.parse(readFileSync(join(root, 'public/data/board-attendance.json'), 'utf8'))
const fail = (m) => { console.error(`BOARD ATTENDANCE VERIFY FAILED: ${m}`); process.exitCode = 1 }
const squash = (s) => s.replace(/\s+/g, '').replace(/[’']/g, "'").replace(/[“”]/g, '"')
const meetingsDir = join(root, 'public/data/meetings')
const minutes = (date) => squash(readFileSync(join(root, `../etl/data/meetings/${date}-minutes.txt`), 'utf8'))
const VOTED = new Set(['aye', 'nay', 'abstain'])

// Recount from the voting record.
const files = readdirSync(meetingsDir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f >= '2025-01-01').sort()
const meetings = files.map((f) => JSON.parse(readFileSync(join(meetingsDir, f), 'utf8')))
const board = {}
for (const m of meetings) for (const r of m.resolutions) for (const last of Object.keys(r.votes ?? {})) {
  const y = m.slug.slice(0, 4)
  board[y] ??= new Set()
  board[y].add(last)
}
const count = {}
let held = 0, resolutions = 0
for (const m of meetings) {
  const voted = m.resolutions.filter((r) => r.votes && Object.keys(r.votes).length)
  if (!voted.length) continue
  held++
  resolutions += voted.length
  for (const last of board[m.slug.slice(0, 4)]) {
    const missed = voted.filter((r) => !VOTED.has(r.votes[last])).length
    const c = (count[last] ??= { meetings: 0, missed: 0, partly: 0, votes: 0, votesMissed: 0 })
    c.meetings++
    c.votes += voted.length
    c.votesMissed += missed
    if (missed === voted.length) c.missed++
    else if (missed) c.partly++
  }
}
if (d.meetings !== held || d.resolutions !== resolutions) fail(`board-attendance.json has ${d.meetings} meetings and ${d.resolutions} resolutions; the voting record has ${held} and ${resolutions}. Run etl/build_board_attendance.py`)
for (const m of d.members) {
  const c = count[m.last]
  if (!c) { fail(`${m.last} is not in the voting record`); continue }
  for (const k of ['meetings', 'missed', 'partly', 'votes', 'votesMissed']) if (c[k] !== m[k]) fail(`${m.last}: ${k} is ${m[k]} in board-attendance.json, ${c[k]} in the voting record`)
}
if (Object.keys(count).length !== d.members.length) fail(`the voting record has ${Object.keys(count).length} members, board-attendance.json ${d.members.length}`)

// The sources this page shares with /open-meetings/ must say the same thing there.
for (const key of ['portal', 'rules2025', 'town63', 'videoLaw']) {
  if (JSON.stringify(SOURCES[key]) !== JSON.stringify(OPEN_MEETINGS[key])) fail(`source ${key} differs from lib/open-meetings.ts`)
}

// Quotes.
for (const [date, q] of Object.entries(MINUTES_SAY)) if (!minutes(date).includes(squash(q.quote))) fail(`the ${date} minutes don't say “${q.quote}”`)
for (const date of Object.keys(MINUTES_SAY)) if (!d.absences.some((a) => a.date === date)) fail(`${date} has a quote but no absence`)
if (!minutes(DEPUTY_2026.date).includes(squash(`${DEPUTY_2026.resolution} ${DEPUTY_2026.title}`))) fail(`the ${DEPUTY_2026.date} minutes don't list ${DEPUTY_2026.resolution}`)
for (const q of Object.values(RULE_QUOTES)) if (!minutes('2025-03-04').includes(squash(q))) fail(`the 2025 rules don't say “${q}”`)

// The corrections the page describes.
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
if (!existsSync(out)) fail('out/board-attendance/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  for (const a of d.absences) if (!html.includes(`data-absence="${a.date}"`)) fail(`the page does not list the absence of ${a.date}`)
  for (const m of d.members) if (!html.includes(`data-member="${m.last}"`)) fail(`the page has no row for ${m.name}`)
  for (const s of Object.values(SOURCES)) if (!html.includes(s.url.replace(/&/g, '&amp;'))) fail(`the page does not link ${s.url}`)
  const unchanged = d.implications.couldHaveChanged.length === 0
  if (unchanged !== html.includes('No absence changed a result')) fail('the summary about results does not match the data')
  if (/@[a-z0-9-]+\.[a-z]{2,}/i.test(JSON.stringify(d))) fail('board-attendance.json contains an email address')
}

for (const n of d.notes) console.warn(`board attendance: ${n}`)
if (!process.exitCode) console.log(`Board attendance: ${d.members.length} members over ${held} meetings recount from the voting record; ${d.absences.length} absences listed; ${Object.keys(MINUTES_SAY).length + Object.keys(RULE_QUOTES).length + 1} quotes match the minutes; ${corrections.length} corrected votes hold.`)
