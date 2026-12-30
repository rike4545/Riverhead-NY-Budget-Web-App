// The holiday decorations, and the easter eggs in the search boxes: /festive, the shows, the hats and the Town Board's
// (lib/holidays.ts, lib/holiday-notes.ts, lib/board-eggs.ts and components/Festive.tsx, which names the file of each).
// - the Jewish holidays' dates are Hebcal's, the federal ones the Office of Personnel Management's, and Diwali's Drik Panchang's;
// - the right one goes up by itself at the right hour, each on its own days, and none on a solemn day;
// - /festive has something to put up on every day of five years, and each season starts and ends when it should;
// - a command needs its slash and belongs to one thing, and the README lists them all;
// - every Town Board member has one until the last day of their term, and what it says is in the Town's minutes;
// - every holiday has a greeting, a drawing and an icon, and every fact in a note links its source;
// - every ancestry the Census data lists, with a language of its own, is greeted in it;
// - the commands stay a surprise, and the drawings cost nothing until they are wanted: no built page mentions or loads them.
// How it behaves is tested in a browser by scripts/holiday-checks.mjs, which verify-browser.mjs runs.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { load } from './load-ts.mjs'

const root = process.cwd()
const fail = (m) => { console.error(`HOLIDAYS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (p) => readFileSync(join(root, p), 'utf8')
const H = load('lib/holidays.ts'), N = load('lib/holiday-notes.ts'), { DECOR } = load('components/festive-shapes.tsx')
const of = (group) => H.HOLIDAYS.filter((h) => h.group === group).map((h) => h.key)
const same = (a, b) => [...a].sort().join() === [...b].sort().join()

// ── The dates ──
// From Hebcal's calendar for the diaspora (https://www.hebcal.com/holidays/), read December 23, 2026: the first day of
// each holiday, and for Hanukkah the evening of its first candle.
const ORDER = ['tu-bishvat', 'purim', 'passover', 'lag-baomer', 'shavuot', 'rosh-hashanah', 'yom-kippur', 'sukkot', 'simchat-torah', 'hanukkah']
const HEBCAL = {
  2026: '02-02 03-03 04-02 05-05 05-22 09-12 09-21 09-26 10-04 12-04',
  2027: '01-23 03-23 04-22 05-25 06-11 10-02 10-11 10-16 10-24 12-24',
  2028: '02-12 03-12 04-11 05-14 05-31 09-21 09-30 10-05 10-13 12-12',
  2029: '01-31 03-01 03-31 05-03 05-20 09-10 09-19 09-24 10-02 12-01',
  2030: '01-19 03-19 04-18 05-21 06-07 09-28 10-07 10-12 10-20 12-20',
}
const LENGTH = { passover: 8, shavuot: 2, 'rosh-hashanah': 2, sukkot: 7, hanukkah: 8 }
let compared = 0
for (const [year, dates] of Object.entries(HEBCAL)) {
  dates.split(' ').forEach((date, i) => {
    const key = ORDER[i], [first, last] = H.holiday(key).days(Number(year)), eve = H.dayOf(`${year}-${date}`)
    const want = key === 'hanukkah' ? eve + 1 : eve // the first candle is lit on the evening its first day begins
    compared++
    if (first !== want) fail(`${key} ${year} starts ${H.isoOf(first)}; Hebcal says ${H.isoOf(want)}`)
    if (last - first + 1 !== (LENGTH[key] ?? 1)) fail(`${key} is ${last - first + 1} days long, not ${LENGTH[key] ?? 1}`)
    if (key === 'hanukkah') for (let night = 1; night <= 8; night++) if (N.candles('hanukkah', eve + night - 1) !== night) fail(`${H.isoOf(eve + night - 1)} is night ${night} of Hanukkah, with ${N.candles('hanukkah', eve + night - 1)} candles`)
  })
}
if (!same(of('jewish'), ORDER)) fail('a Jewish holiday here is not checked against Hebcal')

// The days federal offices close, from the Office of Personnel Management's list, read December 23, 2026:
// https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/. A holiday on a weekend closes them a day early or late.
const FEDERAL = ['new-year', 'mlk-day', 'presidents-day', 'memorial-day', 'juneteenth', 'independence-day', 'labor-day', 'columbus-day', 'veterans-day', 'thanksgiving', 'christmas']
const OPM = {
  2026: '2026-01-01 2026-01-19 2026-02-16 2026-05-25 2026-06-19 2026-07-03 2026-09-07 2026-10-12 2026-11-11 2026-11-26 2026-12-25',
  2027: '2027-01-01 2027-01-18 2027-02-15 2027-05-31 2027-06-18 2027-07-05 2027-09-06 2027-10-11 2027-11-11 2027-11-25 2027-12-24',
  2028: '2027-12-31 2028-01-17 2028-02-21 2028-05-29 2028-06-19 2028-07-04 2028-09-04 2028-10-09 2028-11-10 2028-11-23 2028-12-25',
  2029: '2029-01-01 2029-01-15 2029-02-19 2029-05-28 2029-06-19 2029-07-04 2029-09-03 2029-10-08 2029-11-12 2029-11-22 2029-12-25',
  2030: '2030-01-01 2030-01-21 2030-02-18 2030-05-27 2030-06-19 2030-07-04 2030-09-02 2030-10-14 2030-11-11 2030-11-28 2030-12-25',
}
const FIXED = { 'new-year': '01-01', juneteenth: '06-19', 'independence-day': '07-04', 'veterans-day': '11-11', christmas: '12-25' }
for (const [year, dates] of Object.entries(OPM)) dates.split(' ').forEach((date, i) => {
  const key = FEDERAL[i], [first, last] = H.holiday(key).days(Number(year)); compared++
  if (first !== last) fail(`${key} is more than a day long`)
  if (H.isoOf(N.officesClose(first)) !== date) fail(`${key} ${year} closes federal offices on ${H.isoOf(N.officesClose(first))}; the government's list says ${date}`)
  if (FIXED[key] && H.isoOf(first) !== `${year}-${FIXED[key]}`) fail(`${key} ${year} is ${H.isoOf(first)}`)
})
if (!same(of('federal'), FEDERAL)) fail('the federal holidays here are not the eleven in 5 U.S.C. 6103(a)')

// Diwali's main night in New York, from Drik Panchang, read December 23, 2026. Other published dates differ by a day in
// some years, so the note says "around", and a day either way passes.
for (const night of ['2026-11-08', '2027-10-28', '2028-10-17', '2029-11-05', '2030-10-25']) { compared++; if (Math.abs(H.diwali(+night.slice(0, 4)) - H.dayOf(night)) > 1) fail(`Diwali ${night.slice(0, 4)} is around ${H.isoOf(H.diwali(+night.slice(0, 4)))}, not ${night}`) }
for (const [day, lit] of [['2026-12-25', 7], ['2026-12-26', 1], ['2026-12-28', 3], ['2027-01-01', 7], ['2027-01-02', 7]]) if (N.candles('kwanzaa', H.dayOf(day)) !== lit) fail(`${N.candles('kwanzaa', H.dayOf(day))} of Kwanzaa's candles are lit on ${day}, not ${lit}`)

// ── What is on ──
const on = (iso) => H.onNow(H.dayOf(iso)).map((h) => h.key).join(' ')
for (const [day, want] of [
  ['2026-11-30', ''], ['2026-12-01', 'christmas greetings'], ['2026-12-04', 'hanukkah christmas greetings'], ['2026-12-12', 'hanukkah christmas greetings'], ['2026-12-13', 'christmas greetings'],
  ['2026-12-26', 'kwanzaa christmas greetings'], ['2026-12-31', 'new-year kwanzaa christmas greetings'], ['2027-01-01', 'new-year kwanzaa christmas greetings'], ['2027-01-02', 'christmas greetings'],
  ['2027-01-07', 'greetings'], ['2027-01-08', ''], ['2027-01-15', 'mlk-day'], ['2026-03-01', ''], ['2026-03-02', 'purim'], ['2026-03-04', ''], ['2026-05-25', 'memorial-day'], ['2026-05-26', ''],
  ['2026-06-19', 'juneteenth'], ['2026-06-20', ''], ['2026-07-04', 'independence-day'], ['2026-07-05', ''], ['2027-07-05', 'independence-day'], ['2026-09-20', 'yom-kippur'], ['2026-10-02', 'sukkot'], ['2026-10-03', 'simchat-torah'],
  ['2027-10-11', 'yom-kippur columbus-day'], ['2026-11-06', 'diwali'], ['2026-11-10', 'diwali veterans-day'], ['2026-11-26', 'thanksgiving'], ['2028-01-01', 'new-year kwanzaa hanukkah christmas greetings'],
]) if (on(day) !== want) fail(`on ${day}: “${on(day)}”, not “${want}”`)
// ── What goes up by itself, by the clock in Riverhead ──
const itself = (when) => H.onItsOwn(Date.parse(when))?.key ?? ''
for (const [when, want] of [
  ['2026-07-15T12:00-04:00', ''], ['2026-07-03T12:00-04:00', ''], ['2026-07-04T00:01-04:00', 'independence-day'], ['2026-07-04T23:59-04:00', 'independence-day'], ['2026-07-05T00:01-04:00', ''],
  // A Jewish holiday runs from sundown to sundown: 4:23 on the first night of Hanukkah, 2026.
  ['2026-12-04T16:00-05:00', 'greetings'], ['2026-12-04T16:40-05:00', 'hanukkah'], ['2026-12-05T00:30-05:00', 'hanukkah'], ['2026-12-12T16:00-05:00', 'hanukkah'], ['2026-12-12T16:40-05:00', 'greetings'],
  ['2026-04-01T18:00-04:00', ''], ['2026-04-01T19:40-04:00', 'passover'], ['2026-04-09T18:00-04:00', 'passover'], ['2026-04-09T19:40-04:00', ''],
  // After midnight in summer, before the sun's own midnight, it is still the day the calendar says.
  ['2026-05-24T00:20-04:00', ''], ['2026-05-23T00:20-04:00', 'shavuot'],
  // December: each holiday on its own days, and the greeting for everyone between them.
  ['2026-11-30T23:59-05:00', ''], ['2026-12-01T00:01-05:00', 'greetings'], ['2026-12-23T12:00-05:00', 'greetings'], ['2026-12-24T12:00-05:00', 'christmas'], ['2026-12-25T12:00-05:00', 'christmas'], ['2026-12-26T12:00-05:00', 'kwanzaa'],
  ['2026-12-31T12:00-05:00', 'new-year'], ['2027-01-01T12:00-05:00', 'new-year'], ['2027-01-02T12:00-05:00', 'greetings'], ['2027-01-08T00:01-05:00', ''],
  // Hanukkah and Kwanzaa together, in 2027, take turns. Christmas and New Year's, a day each, come first.
  ['2027-12-24T18:00-05:00', 'christmas'], ['2027-12-26T12:00-05:00', 'kwanzaa'], ['2027-12-27T12:00-05:00', 'hanukkah'], ['2027-12-28T12:00-05:00', 'kwanzaa'], ['2027-12-29T12:00-05:00', 'hanukkah'], ['2027-12-31T12:00-05:00', 'new-year'],
  // Solemn days: nothing, even when another holiday falls on one, as Columbus Day does in 2027.
  ['2026-05-25T12:00-04:00', ''], ['2026-09-20T20:00-04:00', ''], ['2026-09-21T12:00-04:00', ''], ['2027-10-11T12:00-04:00', ''], ['2027-10-11T20:00-04:00', 'columbus-day'],
]) if (itself(when) !== want) fail(`at ${when}, “${itself(when)}” goes up by itself, not “${want}”`)
for (const [when, key, day] of [['2026-07-15T12:00-04:00', 'labor-day', '2026-09-07'], ['2026-05-25T12:00-04:00', 'juneteenth', '2026-06-19'], ['2026-11-28T12:00-05:00', 'greetings', '2026-12-01'], ['2026-09-21T12:00-04:00', 'sukkot', '2026-09-26']]) {
  const [next, on] = H.nextUp(Date.parse(when)); if (next.key !== key || H.isoOf(on) !== day) fail(`after ${when} the next is ${next.key} on ${H.isoOf(on)}, not ${key} on ${day}`)
}
// Over ten years every holiday that is not solemn has its turn, and the three with no season are never up by themselves.
const turns = new Map()
for (let d = H.dayOf('2026-01-01'); d <= H.dayOf('2035-12-31'); d++) { const h = H.onItsOwn(H.middayOf(d)); if (h) turns.set(h.key, (turns.get(h.key) ?? new Set()).add(H.yearOf(d))) }
for (const h of H.HOLIDAYS) {
  const years = turns.get(h.key)?.size ?? 0, never = h.solemn || !h.season
  if (never ? years > 0 : years < 9) fail(`${h.key} goes up by itself in ${years} of ten years`)
}

for (let d = H.dayOf('2026-01-01'); d <= H.dayOf('2030-12-31'); d++) {
  if (!H.inSeason(d).length) fail(`/festive has nothing to put up on ${H.isoOf(d)}`)
  for (const h of H.HOLIDAYS) if (/undefined|NaN|Invalid/.test(N.when(h, d))) fail(`${h.key} on ${H.isoOf(d)}: ${N.when(h, d)}`)
}
for (const h of H.HOLIDAYS) if (/undefined|NaN|Invalid/.test(N.datesIn(h, 2026))) fail(`${h.key}'s dates read “${N.datesIn(h, 2026)}”`)
for (const [key, day, want] of [
  ['hanukkah', '2026-12-06', 'Tonight is the third night: three candles, and the shamash that lights them.'],
  ['hanukkah', '2026-12-23', 'In 2026 it ran from sundown on December 4 to nightfall on December 12. The next begins at sundown on December 24, 2027.'],
  ['purim', '2027-03-22', 'It begins at sundown tonight and ends at nightfall on March 23.'],
  ['christmas', '2026-12-23', 'Christmas Day is Friday, December 25.'], ['christmas', '2027-01-03', 'Christmas Day was Friday, December 25. The next is Saturday, December 25, 2027.'],
  ['christmas', '2027-12-20', 'Christmas Day is Saturday, December 25. Federal offices close on Friday, December 24.'],
  ['independence-day', '2026-07-01', 'Independence Day is Saturday, July 4. Federal offices close on Friday, July 3.'],
  ['independence-day', '2027-07-05', 'Independence Day was Sunday, July 4. Federal offices close on Monday, July 5. The next is Tuesday, July 4, 2028.'],
  ['new-year', '2026-12-31', 'New Year’s Day is Friday, January 1.'], ['memorial-day', '2026-05-25', 'Today is Memorial Day.'],
  ['kwanzaa', '2026-12-28', 'Today is the third day, and its principle is Ujima, collective work and responsibility.'],
  ['polish-town', '2026-12-23', 'That is “Merry Christmas” in Polish. Wigilia, the Christmas Eve supper, is Thursday, December 24.'],
  ['polish-town', '2027-01-02', 'That is “Merry Christmas” in Polish. Wigilia, the Christmas Eve supper, was Thursday, December 24.'],
  ['diwali', '2026-11-01', 'Its main night is around Sunday, November 8.'],
]) if (N.when(H.holiday(key), H.dayOf(day)) !== want) fail(`${key} on ${day} says “${N.when(H.holiday(key), H.dayOf(day))}”`)

// ── The commands ──
const words = [...H.HOLIDAYS.flatMap((h) => h.commands), ...Object.values(H.EXTRAS).flat()]
for (const w of words) if (words.indexOf(w) !== words.lastIndexOf(w)) fail(`“/${w}” means two things`)
for (const w of words) { if (!/^[a-z0-9]+$/.test(w)) fail(`“/${w}” should be plain letters and digits; anything else is ignored when it is typed`); if (['festive', 'holiday', 'holidays'].includes(w)) fail(`“/${w}” means something else`) }
for (const [typed, want] of [['/festive', 'festive'], [' /Festive ', 'festive'], ['/Rosh Hashanah', 'rosh-hashanah'], ['/yom-kippur', 'yom-kippur'], ['/July 4th', 'independence-day'], ['/4th of July', 'independence-day'], ['/Wesołych Świąt', 'polish-town'], ['/Season’s Greetings', 'greetings'], ['/F-14 Tomcat', 'tomcat'], ['/tomcat', 'tomcat'], ['/snow', 'snow'], ['/Let it snow!', 'snow'], ['snow', null], ['snow removal', null], ['/snow removal', null], ['hanukkah', null], ['festive', null], ['tomcat', null], ['/budget', null], ['/', null], ['', null]])
  if (H.commandOf(typed) !== want) fail(`typing “${typed}” gives ${H.commandOf(typed)}, not ${want}`)
const readme = read('../README.md')
for (const word of [...H.HOLIDAYS.map((h) => h.commands[0]), ...Object.values(H.EXTRAS).map((all) => all[0])]) if (!readme.includes(`\`/${word}\``)) fail(`the README does not list /${word}`)

// ── The Town Board ──
// Every term here that isn't over, so a new member needs an easter egg as soon as their term is entered, not on the day it starts.
const { BOARD_EGGS, MEMBERS } = load('lib/board-eggs.ts'), { terms, offices } = JSON.parse(read('public/data/office-terms.json'))
const now = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), serving = terms.filter((t) => ['supervisor', 'council'].includes(t.office) && t.ends >= now)
if (serving.length < 5) fail(`only ${serving.length} Town Board terms run past today in office-terms.json`)
for (const { last, name, office } of serving) {
  const key = last.toLowerCase(), egg = BOARD_EGGS[key], ends = H.dayOf(serving.filter((t) => t.last === last).map((t) => t.ends).sort().pop())
  if (!egg || H.EXTRAS[key]?.[0] !== key) { fail(`${name} is on the Town Board and has no easter egg, though the others do`); continue }
  if (egg.name !== name || egg.office !== offices[office].title) fail(`/${key} says “${egg.office} ${egg.name}”, not “${offices[office].title} ${name}”`)
  if (!H.serves(key, ends) || H.serves(key, ends + 1)) fail(`/${key} does not stop on the last day of ${name}’s term (SERVES in lib/holidays.ts)`)
}
for (const key of MEMBERS) {
  const { said, office, name, meeting, words: quoted, url } = BOARD_EGGS[key], minutes = join(root, `../etl/data/meetings/${meeting}-minutes.txt`)
  if (!said.includes(`${office} ${name}`)) fail(`/${key} does not say whose it is`)
  if (!existsSync(minutes) || !readFileSync(minutes, 'utf8').replace(/\s+/g, ' ').includes(quoted)) fail(`/${key}: the minutes of ${meeting} do not say “${quoted}”`)
  if (!url.includes(`fileId=${JSON.parse(read(`public/data/meetings/${meeting}.json`)).officialRecord.minutes.fileId},`)) fail(`/${key} does not link the minutes of ${meeting}`)
}

// ── The words ──
const LINKS = ['www.townofriverheadny.gov', 'data.census.gov', 'riverheadlocal.com', 'www.wgpfoundation.org', 'www.cem.va.gov']
for (const h of H.HOLIDAYS) {
  const note = N.NOTES[h.key]
  if (!note?.greeting) { fail(`${h.key} has no greeting`); continue }
  if (note.source && !LINKS.includes(new URL(note.source[1]).host)) fail(`${h.key}'s note links ${note.source[1]}, which is not one of its known sources`)
  if (h.group === 'season' && h.key !== 'greetings' && !note.source) fail(`${h.key}'s note says something about Riverhead without a source`)
}
const people = load('public/data/communities.json')
const { estimate } = people.languagesAtHome.spanish
if (!N.NOTES.navidad.about.includes((Math.round(estimate / 100) * 100).toLocaleString('en-US'))) fail('the Spanish-speaking figure in the note is not the Census data’s')
const ENGLISH = ['English', 'British', 'Scottish', 'Subsaharan African', 'West Indian (except Hispanic groups)'] // no one language of their own in the data
const greeted = new Set(N.TONGUES.flatMap((t) => t.for))
for (const a of people.ancestries) {
  if (a.estimate <= a.moe || a.estimate < 150) fail(`communities.json lists ${a.name} ancestry on an estimate too small to rely on`)
  if (!ENGLISH.includes(a.name) && !greeted.has(a.name)) fail(`no one greets people of ${a.name} ancestry in their language`)
}
for (const name of greeted) if (!['Spanish', 'Hebrew'].includes(name) && !people.ancestries.some((a) => a.name === name)) fail(`the greeting for ${name} ancestry has nothing behind it in communities.json`)
for (const hamlet of N.HAMLETS) if (!N.when(H.holiday('greetings'), H.dayOf('2026-12-23')).includes(hamlet)) fail(`the greeting leaves out ${hamlet}`)
if (N.HAMLETS.length !== 10) fail('the greeting should name the Town’s nine hamlet areas, with South Jamesport beside Jamesport')

// ── The drawings ──
const require = createRequire(import.meta.url), { renderToStaticMarkup } = require('react-dom/server')
const decorations = read('components/FestiveDecorations.tsx'), icons = decorations.slice(decorations.indexOf('const ICON'), decorations.indexOf('}', decorations.indexOf('const ICON')))
for (const { key } of H.HOLIDAYS) {
  if (!(key in DECOR)) fail(`${key} has no drawing in festive-shapes.tsx`)
  if (DECOR[key] === null && key !== 'yom-kippur') fail(`${key} has no shapes`)
  for (const [i, shape] of (DECOR[key]?.shapes ?? []).entries()) { const svg = renderToStaticMarkup(shape); if (svg.length < 40 || /NaN|undefined/.test(svg)) fail(`shape ${i + 1} of ${key} does not draw: ${svg.slice(0, 80)}`) }
  if (!new RegExp(`[ {]'?${key}'?: [A-Z]`).test(icons)) fail(`${key} has no icon in FestiveDecorations.tsx`)
}
// The words that name each ornament on the string for everyone.
if ((N.NOTES.greetings.about.match(/, | and /g) ?? []).length + 2 !== DECOR.greetings.shapes.length) fail('the greeting names a different number of ornaments than it hangs, not counting the snowflake')
if (/grummanpark/.test(read('components/Flyby.tsx').replace(/^\s*\/\/.*$/gm, ''))) fail('the Tomcat’s note links grummanpark.org, which now belongs to a gambling site')

// ── The built site ──
function* files(dir, end) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) yield* files(p, end)
    else if (name.endsWith(end)) yield p
  }
}
const chunks = join(root, 'out/_next/static/chunks')
if (!existsSync(chunks)) fail('the site was not built')
else {
  const holding = (text) => [...files(chunks, '.js')].filter((f) => readFileSync(f, 'utf8').includes(text)).map((f) => f.split('/').pop())
  const marks = ['fest-garland', 'fly-wing', 'snow-still', 'Umoja', 'midnight-still', 'duck-egg', 'hat-again', 'tb-gavel'], drawn = [...new Set(marks.flatMap(holding))]
  for (const mark of marks) if (!holding(mark).length) fail(`no built script holds the drawing marked ${mark}`)
  const given = new RegExp(`["'>]/(${Object.values(H.EXTRAS).map((all) => all[0]).join('|')})["'<]`)
  let pages = 0
  for (const f of files(join(root, 'out'), '.html')) {
    const html = readFileSync(f, 'utf8'), page = f.slice(join(root, 'out').length)
    pages++
    if (/\/festive|\/tomcat|fest-(garland|wrap|note)|fly-path|snow-still/.test(html) || given.test(html)) fail(`${page} gives the surprise away, or was built with decorations up`)
    for (const c of drawn) if (new RegExp(`(src|href)="[^"]*${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(html)) fail(`${page} loads the drawings (${c}) before anyone asks for them`)
  }
  if (!process.exitCode) console.log(`Holidays verified: ${compared} dates match Hebcal, the federal government and Drik Panchang; ${H.HOLIDAYS.length} holidays each have a command, a greeting, a drawing and an icon; and none of ${pages} built pages mentions them.`)
}
