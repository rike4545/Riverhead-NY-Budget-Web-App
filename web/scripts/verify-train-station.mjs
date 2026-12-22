// /train-station/ (lib/train-station.ts).
// - every quote is in the kept excerpt of its document (etl/data/train-station/, or the kept
//   minutes for Resolution 2025-240), and each excerpt names the document it came from;
// - every figure in a statement that rests on the Town's documents alone is in the words it cites,
//   and the figures the page works out (garage cost, the 2022 land price) start from quoted ones;
// - the Board votes named in the timeline match the meeting data, and the title matcher finds
//   exactly the votes read by hand up to CHECKED_THROUGH and none of the look-alikes;
// - a vote after that date never fails the build: the page must add it to the timeline and show its
//   "newer vote" notice;
// - the drafting agent's topic (etl/data/agent-topics.json) would queue such a vote;
// - links stay on known domains, and the page carries no email address or tax-map number;
// - the built page links every source, lists all 11 of the Town's files, and says what it could not read.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  CHECKED_THROUGH, COMPARISON, COURT_SPACES, DOCS, FACTS, GARAGE_SPACE_COST, LAND_2022, NEWS, QUESTIONS, QUOTES, RECORDS_LAW, ROUNDS,
  STATION_VOTE, TIMELINE, TOWN_DOCS, TOWN_DOC_URL, TOWN_PAGES,
} from '../lib/train-station.ts'

const root = process.cwd()
const fail = (m) => { console.error(`TRAIN STATION VERIFY FAILED: ${m}`); process.exitCode = 1 }
const squash = (s) => s.replace(/\s+/g, ' ').replace(/[’‘']/g, "'").replace(/[“”"]/g, '"')
const dir = join(root, '../etl/data/train-station')

// Quotes against their documents.
const excerpts = {}
for (const [k, d] of Object.entries(DOCS)) {
  const raw = readFileSync(join(dir, d.excerpt), 'utf8')
  if (!raw.includes(d.url ?? d.number)) fail(`the ${k} excerpt does not name ${d.url ?? d.number}`)
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(raw) && !d.excerpt.startsWith('../meetings/')) fail(`the ${k} excerpt contains an email address`)
  excerpts[k] = squash(raw)
}
for (const [k, q] of Object.entries(QUOTES)) {
  if (!excerpts[q.doc]) fail(`quote ${k} names an unknown document ${q.doc}`)
  else if (!excerpts[q.doc].includes(squash(q.text))) fail(`quote ${k} is not in the kept ${q.doc} excerpt`)
}

// Every statement has a basis, and a figure resting on the Town's documents alone is in the words cited.
const statements = [
  ...FACTS.map((f) => ({ at: `fact "${f.label}"`, text: f.text, ...f })),
  ...TIMELINE.flatMap((g) => g.events.map((e) => ({ at: `timeline ${e.when}`, text: e.what, ...e }))),
  ...COMPARISON.flatMap((c) => c.answers.map((a, i) => ({ at: `${c.row}, ${ROUNDS[i]}`, ...a }))),
  ...QUESTIONS.map((q) => ({ at: `question "${q.q}"`, text: `${q.q} ${q.why}`, ...q })),
  ...TOWN_DOCS.map((d) => ({ at: `document ${d.id}`, text: d.says, ...d })),
]
const digits = (s) => (squash(s).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, '')))
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const undated = (s) => s.replace(new RegExp(`(?:${MONTHS})(?: \\d{4}\\b| \\d{1,2}\\b(?:, \\d{4})?)?`, 'g'), '').replace(/\b(?:19|20)\d{2}(?:-\d+)?\b/g, '')
for (const s of statements) {
  for (const k of s.quotes ?? []) if (!QUOTES[k]) fail(`${s.at} cites an unknown quote ${k}`)
  for (const k of s.news ?? []) if (!NEWS[k]) fail(`${s.at} cites an unknown report ${k}`)
  const bare = s.at.startsWith('document') || s.text === 'Not stated' || s.text.startsWith('No developer named')
  if (!s.quotes?.length && !s.news?.length && !bare) fail(`${s.at} has no source`)
  if (s.news?.length || bare) continue
  const cited = new Set((s.quotes ?? []).flatMap((k) => digits(QUOTES[k].text)))
  const text = undated(s.text).replace(/\b[45] to 0\b/g, '') // votes are checked below
  for (const n of digits(text)) if (!cited.has(n)) fail(`${s.at} says ${n}, which is not in the words it cites`)
}
const num = (k, re) => Number((squash(QUOTES[k].text).match(re)?.[1] ?? 'NaN').replace(/,/g, ''))
if (num('spaces', /(\d+) spaces/) !== COURT_SPACES) fail('COURT_SPACES is not the number in the 2021 request')
if (num('spaceCost', /\$([\d,]+)-/) !== GARAGE_SPACE_COST.low || num('spaceCost', /-\$([\d,]+)/) !== GARAGE_SPACE_COST.high) fail('GARAGE_SPACE_COST is not the MTA report’s range')
if (num('price2022', /\$([\d.]+)MM/) !== LAND_2022.price || num('toGarage2022', /\$([\d.]+)MM/) !== LAND_2022.toGarage) fail('LAND_2022 does not match slide 34')
for (const d of TOWN_DOCS) if (d.id === 459 && !d.says.includes('12.5')) fail('the MTA line lost its length')

// The Town Square lines repeat figures the Town Square page keeps.
const square = readFileSync(join(root, 'lib/town-square.ts'), 'utf8')
for (const s of ['76 hotel rooms and 12 condominium units', '94 rooms: approved']) if (!square.includes(s)) fail(`lib/town-square.ts no longer says "${s}"; check documents 2344 and 2345`)

// Votes.
const meetings = join(root, 'public/data/meetings')
const all = readdirSync(meetings).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).flatMap((f) => JSON.parse(readFileSync(join(meetings, f), 'utf8')).resolutions.map((r) => ({ ...r, date: f.slice(0, 10) })))
if (!all.some((r) => r.date === CHECKED_THROUGH)) fail(`no meeting record for ${CHECKED_THROUGH}, the date the page says it was checked through`)
const found = all.filter((r) => r.number && STATION_VOTE.test(r.title))
const READ_BY_HAND = ['2025-240', '2025-837', '2026-552', '2026-587', '2026-668']
const old = found.filter((r) => r.date <= CHECKED_THROUGH).map((r) => r.number).sort()
if (old.join() !== READ_BY_HAND.join()) fail(`the vote matcher finds ${old.join(', ')} up to ${CHECKED_THROUGH}, not ${READ_BY_HAND.join(', ')}`)
const newer = found.filter((r) => r.date > CHECKED_THROUGH)
const tally = (n, v) => Object.values(all.find((r) => r.number === n)?.votes ?? {}).filter((x) => x === v).length
for (const [when, n, ayes, absent] of [['March 4, 2025', '2025-240', 4, 1], ['October 7, 2025', '2025-837', 5, 0], ['June 2, 2026', '2026-552', 5, 0], ['June 16, 2026', '2026-587', 5, 0], ['July 7, 2026', '2026-668', 5, 0]]) {
  const e = TIMELINE.flatMap((g) => g.events).find((x) => x.when === when)
  if (tally(n, 'aye') !== ayes || tally(n, 'nay') !== 0 || tally(n, 'absent') !== absent) fail(`Resolution ${n} was not ${ayes} to 0 with ${absent} absent in the meeting data`)
  if (!e?.what.includes(`${ayes} to 0`)) fail(`the timeline for ${when} does not give the vote as ${ayes} to 0`)
}
// Titles a future vote could plausibly carry, and look-alikes that are not about these lots.
const LIKELY = ['Designates a Qualified and Eligible Sponsor for the Railroad Street Property', 'Resolution Calling for a Public Hearing on the Railroad Street TOD', 'Authorizes a Master Developer Agreement for Transit-Oriented Development', 'Authorizes the Sale of 246 Griffing Avenue']
const LOOKALIKE = ['Traffic Signal Design Plans at South Jamesport Avenue and Railroad Avenue', 'Request for Proposals for the Sale of 214 Griffing Avenue', 'The Railroad Museum of Long Island (Riverhead Railroad Festival 2026)']
const topic = JSON.parse(readFileSync(join(root, '../etl/data/agent-topics.json'), 'utf8')).topics.find((t) => t.pages.includes('/train-station/'))
const queued = (title) => topic?.phrases.some((p) => title.toLowerCase().includes(p))
if (!topic) fail('etl/data/agent-topics.json has no topic for /train-station/')
for (const t of [...LIKELY, ...all.filter((r) => READ_BY_HAND.slice(1).includes(r.number)).map((r) => r.title)]) if (!queued(t)) fail(`the drafting agent would miss "${t}"`)
for (const t of LOOKALIKE) if (queued(t) || STATION_VOTE.test(t)) fail(`"${t}" is not about these lots but matches`)

// Links and personal details.
const urls = [...Object.values(DOCS).map((d) => d.url).filter(Boolean), ...Object.values(NEWS).map((n) => n.url), ...TOWN_DOCS.map((d) => TOWN_DOC_URL(d.id)), TOWN_PAGES.list.url, TOWN_PAGES.station.url, RECORDS_LAW.url]
for (const u of urls) if (!['www.townofriverheadny.gov', 'riverheadlocal.com', 'newyork.public.law'].includes(new URL(u).hostname)) fail(`link to an unexpected domain: ${u}`)
const lib = readFileSync(join(root, 'lib/train-station.ts'), 'utf8')
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(lib)) fail('the data contains an email address')
if (/\b0?600-\d{3}|\b\d{3}\.\d{2}-\d{2}\.\d{2}-\d{3}/.test(lib)) fail('the data contains a tax-map number')
if (TOWN_DOCS.length !== 11 || new Set(TOWN_DOCS.map((d) => d.id)).size !== 11) fail(`the Town's page lists 11 files; the data has ${TOWN_DOCS.length}`)

// The built page.
const out = join(root, 'out/train-station/index.html')
if (!existsSync(out)) fail('out/train-station/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'")
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
  for (const u of urls) if (!main.includes(u)) fail(`the page does not link ${u}`)
  for (const s of statements) if (!main.includes(s.text.startsWith(s.q ?? '\0') ? s.why : s.text)) fail(`the page does not show ${s.at}`)
  const timeline = main.slice(main.indexOf('id="history"'), main.indexOf('id="rounds"'))
  for (const r of found) if (!timeline.includes(`/meetings/?meeting=${r.date}&q=${r.number}`)) fail(`the timeline leaves out Resolution ${r.number}`)
  const notice = main.includes('There is a newer vote.')
  if (notice !== newer.length > 0) fail(newer.length ? 'the Board has voted since the page was checked, and the page does not say so' : 'the page warns of a newer vote, but there is none')
  const m = (n) => `$${n.toFixed(1)} million`
  for (const s of [
    `${COURT_SPACES} spaces would cost about ${m((COURT_SPACES * GARAGE_SPACE_COST.low) / 1e6)} to ${m((COURT_SPACES * GARAGE_SPACE_COST.high) / 1e6)}. That is this site’s own arithmetic.`,
    `In the 2022 plan, ${m(LAND_2022.toGarage)} of the ${m(LAND_2022.price)} land price was to pay for the garage`,
    'What this page could not read', 'preliminary and subject to change(s)', TOWN_PAGES.station.stillSays, 'It is not legal advice',
  ]) if (!main.includes(s)) fail(`the page does not say "${s}"`)
  if (!process.exitCode) console.log(`Train station: ${Object.keys(QUOTES).length} quotes match ${Object.keys(DOCS).length} kept excerpts; ${found.length} Board votes in the timeline${newer.length ? ` (${newer.length} newer than the page)` : ''}; ${TOWN_DOCS.length} Town files and ${urls.length} links on the page.`)
}
