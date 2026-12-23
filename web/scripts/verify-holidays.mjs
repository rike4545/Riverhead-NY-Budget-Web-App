// The holiday easter egg: type /festive in a search box (lib/holidays.ts, components/Festive.tsx, FestiveDecorations.tsx and festive-shapes.tsx).
// - each Jewish holiday's dates are Hebcal's, and so is the number of candles on each night of Hanukkah;
// - /festive has something to put up on every day of five years, and each season starts and ends when it should;
// - a command needs its slash and belongs to one holiday, and the README lists them all;
// - every holiday has a drawing and an icon;
// - it stays a surprise and costs nothing until it is wanted: no built page mentions it or loads the drawings.
// How it behaves is tested in a browser by scripts/holiday-checks.mjs, which verify-browser.mjs runs.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import * as H from '../lib/holidays.ts'

const root = process.cwd()
const fail = (m) => { console.error(`HOLIDAYS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (p) => readFileSync(join(root, p), 'utf8')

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
    if (key === 'hanukkah') for (let night = 1; night <= 8; night++) if (H.candles(eve + night - 1) !== night) fail(`${H.isoOf(eve + night - 1)} is night ${night} of Hanukkah, with ${H.candles(eve + night - 1)} candles`)
  })
}
if (H.HOLIDAYS.filter((h) => h.jewish).map((h) => h.key).sort().join() !== [...ORDER].sort().join()) fail('a Jewish holiday here is not checked against Hebcal')

// ── What is on ──
const on = (iso) => H.onNow(H.dayOf(iso)).map((h) => h.key).join(' ')
for (const [day, want] of [
  ['2026-11-30', ''], ['2026-12-01', 'christmas'], ['2026-12-04', 'hanukkah christmas'], ['2026-12-12', 'hanukkah christmas'], ['2026-12-13', 'christmas'],
  ['2027-01-06', 'christmas'], ['2027-01-07', ''], ['2026-03-01', ''], ['2026-03-02', 'purim'], ['2026-03-03', 'purim'], ['2026-03-04', ''],
  ['2026-09-20', 'yom-kippur'], ['2026-10-02', 'sukkot'], ['2026-10-03', 'simchat-torah'], ['2028-01-01', 'hanukkah christmas'], ['2028-01-02', 'christmas'],
]) if (on(day) !== want) fail(`on ${day}: “${on(day)}”, not “${want}”`)
for (let d = H.dayOf('2026-01-01'); d <= H.dayOf('2030-12-31'); d++) {
  const up = H.inSeason(d)
  if (!up.length) fail(`/festive has nothing to put up on ${H.isoOf(d)}`)
  for (const h of H.HOLIDAYS) if (/undefined|NaN|Invalid/.test(H.when(h, d))) fail(`${h.key} on ${H.isoOf(d)}: ${H.when(h, d)}`)
}
for (const [key, day, want] of [
  ['hanukkah', '2026-12-06', 'Tonight is the third night: three candles, and the shamash that lights them.'],
  ['hanukkah', '2026-12-23', 'In 2026 it ran from sundown on December 4 to nightfall on December 12. The next begins at sundown on December 24, 2027.'],
  ['purim', '2027-03-22', 'It begins at sundown tonight and ends at nightfall on March 23.'],
  ['christmas', '2026-12-23', 'Christmas Day is Friday, December 25.'], ['christmas', '2027-01-03', 'Christmas Day was Friday, December 25.'],
]) if (H.when(H.holiday(key), H.dayOf(day)) !== want) fail(`${key} on ${day} says “${H.when(H.holiday(key), H.dayOf(day))}”`)

// ── The commands ──
const words = H.HOLIDAYS.flatMap((h) => h.commands)
if (new Set(words).size !== words.length) fail('two holidays share a command')
for (const w of words) if (!/^[a-z]+$/.test(w)) fail(`“/${w}” should be plain letters; spaces and dashes are ignored when it is typed`)
for (const [typed, want] of [['/festive', 'festive'], [' /Festive ', 'festive'], ['/Rosh Hashanah', 'rosh-hashanah'], ['/yom-kippur', 'yom-kippur'], ['hanukkah', null], ['festive', null], ['/budget', null], ['/', null], ['', null]])
  if (H.commandOf(typed) !== want) fail(`typing “${typed}” gives ${H.commandOf(typed)}, not ${want}`)
const readme = read('../README.md')
for (const h of H.HOLIDAYS) if (!readme.includes(`\`/${h.commands[0]}\``)) fail(`the README does not list /${h.commands[0]}`)

// ── The drawings ──
const shapes = read('components/festive-shapes.tsx'), decorations = read('components/FestiveDecorations.tsx')
for (const { key } of H.HOLIDAYS) {
  const named = new RegExp(`\\n  '?${key}'?: `)
  if (!named.test(shapes.slice(shapes.indexOf('export const DECOR')))) fail(`${key} has no drawing in festive-shapes.tsx`)
  if (!new RegExp(`[ {]'?${key}'?: [A-Z]`).test(decorations.slice(decorations.indexOf('const ICON')))) fail(`${key} has no icon in FestiveDecorations.tsx`)
}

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
  const drawn = [...files(chunks, '.js')].filter((f) => readFileSync(f, 'utf8').includes('fest-garland')).map((f) => f.split('/').pop())
  if (drawn.length === 0) fail('no built script holds the drawings')
  let pages = 0
  for (const f of files(join(root, 'out'), '.html')) {
    const html = readFileSync(f, 'utf8'), page = f.slice(join(root, 'out').length)
    pages++
    if (/\/festive|fest-(garland|wrap|note)/.test(html)) fail(`${page} gives the surprise away, or was built with decorations up`)
    for (const c of drawn) if (new RegExp(`(src|href)="[^"]*${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(html)) fail(`${page} loads the drawings (${c}) before anyone asks for them`)
  }
  if (!process.exitCode) console.log(`Holidays verified: ${compared} dates match Hebcal, ${H.HOLIDAYS.length} holidays each have a command, a drawing and an icon, and none of ${pages} built pages mentions them.`)
}
