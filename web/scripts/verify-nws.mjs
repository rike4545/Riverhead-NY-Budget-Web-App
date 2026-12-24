// What the National Weather Service says about Riverhead (lib/nws.ts, /weather/), tested on its real answers from the storm of
// December 24, 2026 (weather-service.mjs) and on made-up ones for what that morning didn't have:
// - the warnings kept are those for the Town and its waters, with the Service's own words, the most serious first;
// - a warning for part of the county counts only when its shape is over the Town;
// - each time is said the way a person would, on both sides of midnight and noon;
// - the reports, the hours and the days read right, with blanks left out;
// - the built page claims nothing before it has asked, says it is not the Weather Service, and gets the snow figures right;
// - every page has the line that leads to it, and the choice to hide it works before the page is drawn.
// weather-page-checks.mjs drives the page in a browser, which verify-browser.mjs runs.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { load } from './load-ts.mjs'
import { STORM_AT, storm } from './weather-service.mjs'

const fail = (m) => { console.error(`NWS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`) }
const { alertsFrom, clock, daysFrom, hoursFrom, moment, seenFrom, when } = load('lib/nws.ts')
const NOW = STORM_AT, HOUR = 3_600_000, answers = storm(), at = (t) => Date.parse(`${t}-05:00`)

// ── The storm's warnings ──
const alerts = alertsFrom(answers.alerts.features, NOW)
same('the warnings, in order', alerts.map((a) => [a.event, a.kind, a.waters.join(' and '), when(a, NOW)]), [
  ['High wind warning', 'warning', '', 'Until midnight tonight'],
  ['Storm warning', 'warning', 'Peconic Bay', 'Until 1 AM tomorrow'],
  ['Storm warning', 'warning', 'Long Island Sound', 'Until 10 PM tonight'],
  ['Coastal flood warning', 'warning', '', 'Until 2 PM today'],
  ['Flood watch', 'watch', '', 'Until 7 AM tomorrow'],
])
const [wind] = alerts
same('what the high wind warning says', [wind.what, wind.harm, wind.todo], ['South winds 20 to 30 mph with gusts up to 60 mph.', 'Damaging winds will blow down trees and power lines. Widespread power outages are expected.', 'People are urged to secure loose objects that could be blown around or damaged by the wind.'])
for (const a of alerts) {
  const { properties: p } = answers.alerts.features.find((f) => f.properties.id === a.id), plain = (s) => s.replace(/^\*\s*/gm, '').replace(/\s+/g, ' ').trim()
  if (plain(a.full.join(' ')) !== plain(p.description)) fail(`the ${a.event.toLowerCase()} is not in the Service's own words`)
  for (const part of [a.what, a.harm, a.todo]) if (part && !plain(`${p.description} ${p.instruction}`).includes(part)) fail(`the ${a.event.toLowerCase()} is made to say “${part.slice(0, 80)}”`)
}

// ── Whose they are ──
const one = (change = {}, shape = null) => ({ geometry: shape && { type: 'Polygon', coordinates: [shape] }, properties: { id: 'x', event: 'Severe Thunderstorm Warning', status: 'Actual', messageType: 'Alert', severity: 'Severe', affectedZones: ['https://api.weather.gov/zones/county/NYC103'], onset: '2026-07-04T15:00:00-04:00', effective: '2026-07-04T15:00:00-04:00', ends: '2026-07-04T15:45:00-04:00', expires: '2026-07-04T15:45:00-04:00', headline: 'A headline', description: 'At 258 PM EDT, a severe thunderstorm was located over Calverton,\nmoving east at 35 mph.\n\nHAZARD...60 mph wind gusts and quarter size hail.\n\nSOURCE...Radar indicated.\n\nIMPACT...Hail damage to vehicles is expected. Expect wind damage to\nroofs, siding, and trees. A third sentence.', instruction: null, ...change } })
const JULY = Date.parse('2026-07-04T15:05:00-04:00'), kept = (f, now = JULY) => alertsFrom([f], now).length === 1
const box = (west, south, east, north) => [[west, south], [east, south], [east, north], [west, north], [west, south]]
for (const [what, f, want] of [
  ['one for the whole county', one(), true], ['one whose shape is over downtown', one({}, box(-72.7, 40.88, -72.6, 40.95)), true],
  ['one whose shape holds the whole Town', one({}, box(-73.4, 40.6, -72.2, 41.2)), true], ['one inside the Town', one({}, box(-72.75, 40.91, -72.74, 40.92)), true],
  ['one that crosses the Town with no corner in it', one({}, box(-73, 40.93, -72.4, 40.94)), true],
  ['one for Smithtown', one({}, box(-73.3, 40.8, -73.1, 40.95)), false], ['one for East Hampton', one({}, box(-72.4, 40.9, -72.1, 41.05)), false],
  ['a slanted one that passes south of the Town, though the box around it touches the Town’s', one({}, [[-73.2, 40.6], [-72.4, 40.86], [-72.3, 41.0], [-72.35, 40.8], [-73.2, 40.55], [-73.2, 40.6]]), false],
  ['one in two parts, the second over the Town', { ...one(), geometry: { type: 'MultiPolygon', coordinates: [[box(-73.3, 40.8, -73.1, 40.95)], [box(-72.7, 40.88, -72.6, 40.95)]] } }, true],
  ['one for another county', one({ affectedZones: ['https://api.weather.gov/zones/county/NYC059'] }), false],
  ['a test', one({ status: 'Test' }), false], ['one that was called off', one({ messageType: 'Cancel' }), false],
]) if (kept(f) !== want) fail(`${what} is ${want ? 'left out' : 'given as one for Riverhead'}`)
if (kept(one(), JULY + HOUR)) fail('one that is over is still given')
if (!kept(one({ ends: null }))) fail('one with no end is left out while it has not expired')
const [thunder] = alertsFrom([one()], JULY)
same('a thunderstorm warning, which is laid out another way', [thunder.what, thunder.harm, thunder.todo], ['60 mph wind gusts and quarter size hail.', 'Hail damage to vehicles is expected. Expect wind damage to roofs, siding, and trees.', null])
same('one with only a headline', alertsFrom([one({ description: null, event: 'Air Quality Alert' })], JULY).map((a) => [a.event, a.kind, a.what]), [['Air quality alert', 'notice', 'A headline']])
same('the order', alertsFrom([one({ id: 'a', event: 'Wind Advisory', severity: 'Moderate' }), one({ id: 'b', event: 'Hurricane Watch' }), one({ id: 'c', event: 'Flood Warning' }), one({ id: 'd', event: 'Tornado Emergency', severity: 'Extreme' })], JULY).map((a) => a.id), ['d', 'c', 'b', 'a'])

// ── Times ──
for (const [t, want] of [['2026-12-24T14:00', '2 PM today'], ['2026-12-24T12:00', 'noon today'], ['2026-12-24T18:00', '6 PM today'], ['2026-12-24T18:30', '6:30 PM tonight'], ['2026-12-25T00:00', 'midnight tonight'], ['2026-12-25T07:00', '7 AM tomorrow'], ['2026-12-26T00:00', 'midnight tomorrow'], ['2026-12-26T18:00', '6 PM Saturday'], ['2027-01-02T09:00', '9 AM January 2']]) same(`${t}, said on December 24`, moment(at(`${t}:00`), NOW), want)
for (const [from, until, want] of [['2026-12-25T05:00', '2026-12-25T14:00', 'From 5 AM to 2 PM tomorrow'], ['2026-12-24T20:00', '2026-12-25T06:00', 'From 8 PM tonight to 6 AM tomorrow'], ['2027-01-02T09:00', '2027-01-02T17:00', 'From 9 AM to 5 PM January 2'], ['2026-12-23T20:00', '2026-12-24T20:00', 'Until 8 PM tonight']]) same(`from ${from} to ${until}`, when({ from: at(`${from}:00`), until: at(`${until}:00`) }, NOW), want)
same('a summer hour', clock(Date.parse('2026-07-04T19:30:00Z')), '3:30 PM')

// ── Now, the hours and the days ──
const reports = answers.reports.features.map((f) => f.properties), GABRESKI = ['KFOK', 'Gabreski Airport', 'about 5 miles']
same('the report', seenFrom(reports, GABRESKI, NOW), { at: Date.parse('2026-12-24T13:20:00Z'), station: 'Gabreski Airport', away: 'about 5 miles', words: 'Light rain and fog or mist', degrees: 59, feels: null, wind: 'Southeast, 22 mph with gusts to 38', humidity: 94, miles: 4 })
const cold = { ...reports[0], temperature: { value: -5 }, windChill: { value: -12.2 }, windSpeed: { value: 0 }, windGust: { value: null }, windDirection: { value: 0 }, relativeHumidity: { value: null }, visibility: { value: null } }, read = seenFrom([cold], GABRESKI, NOW)
same('a cold report with blanks', [read.degrees, read.feels, read.wind, read.humidity, read.miles], [23, 10, 'Calm', null, null])
same('a report with no temperature and one with no words, passed over for the one before them', seenFrom([{ ...reports[0], temperature: { value: null } }, ...reports.slice(1)], GABRESKI, NOW)?.at, Date.parse(reports[2].timestamp))
same('reports from three hours ago', seenFrom(reports, GABRESKI, NOW + 3 * HOUR), null)
const hours = hoursFrom(answers.hours.properties.periods, NOW)
same('the hours', [hours.length, clock(hours[0].at), clock(hours[11].at), hours[0]], [12, '8 AM', '7 PM', { at: at('2026-12-24T08:00:00'), words: 'Rain', degrees: 59, chance: 100, wind: '25 mph SE', day: true }])
same('an hour later', clock(hoursFrom(answers.hours.properties.periods, NOW + HOUR)[0].at), '9 AM')
const days = daysFrom(answers.week.properties.periods, NOW)
same('the days', days.map((d) => [d.name, d.day?.degrees, d.night?.degrees]), [['Today', 64, 40], ['Christmas Day', 43, 26], ['Saturday', 46, 34], ['Sunday', 51, 38], ['Monday', 47, 31], ['Tuesday', 44, 28], ['Wednesday', 40, 26]])
for (const { day, night } of days) for (const half of [day, night]) if (!answers.week.properties.periods.some((p) => p.name === half.name && p.detailedForecast === half.says && p.temperature === half.degrees)) fail(`${half.name} is not in the Service's own words`)
same('the days in the evening, which start with the night', daysFrom(answers.week.properties.periods, at('2026-12-24T19:00:00')).slice(0, 2).map((d) => [d.name, d.day?.degrees ?? null, d.night.degrees]), [['Tonight', null, 40], ['Christmas Day', 43, 26]])

// ── The built site ──
const out = join(process.cwd(), 'out'), page = readFileSync(join(out, 'weather/index.html'), 'utf8'), text = page.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<!--.*?-->|<[^>]+>/g, '').replace(/\s+/g, ' ')
for (const claim of [/in effect/i, /°F/, /No warnings/i]) if (claim.test(text)) fail(`the built page says “${text.match(claim)[0]}” before it has asked the Service anything`)
for (const need of ['This site is not part of the National Weather Service.', 'In an emergency, call 911.', 'Asking the National Weather Service…', 'It needs JavaScript, which is off in your browser.']) if (!text.includes(need)) fail(`the built page does not say “${need}”`)
for (const url of ['https://forecast.weather.gov/MapClick.php?lat=40.917&amp;lon=-72.662', 'https://radar.weather.gov/station/KOKX/standard', 'https://alert.ny.gov/', 'https://forecast.weather.gov/shmrn.php?mz=anz331', 'https://forecast.weather.gov/shmrn.php?mz=anz340']) if (!page.includes(`href="${url}"`)) fail(`the built page does not link to ${url}`)
if (/Data refreshed/.test(text)) fail('the built page gives the date of the budget data, as if the weather were from then')

// What snow costs the Town, worked out again from the Budget Supplement and the vote on March 3, 2026.
const lines = JSON.parse(readFileSync('public/data/budget-supplement/line-history.json', 'utf8')).accounts, line = (a) => lines.find((l) => l.account === a), salt = line('DA1-5-5142-400-000-00000'), overtime = line('DA1-5-5142-111-NON-00000')
const vote = JSON.parse(readFileSync('public/data/meetings/2026-03-03-fiscal.json', 'utf8')).resolutions.find((r) => r.number === '2026-196'), $ = (n) => `$${Math.round(n).toLocaleString('en-US')}`
if (!/salt/i.test(vote?.title ?? '')) fail('Resolution 2026-196 is not the vote for more salt')
for (const need of [
  `Salt and outside contractors cost ${$(salt.actual['2025'])} in 2025, against ${$(salt.adopted['2025'])} in the budget. In 2026 the Board added $100,000 for salt, for ${$(salt.adopted['2026'] + 100_000)} in all, and ${$(salt.ytd['2026'])} was spent by June 30.`,
  `The adopted 2027 budget sets aside ${$(salt.proposed)} for them and ${$(overtime.proposed)} for plowing overtime.`,
]) if (!text.includes(need)) fail(`the built page does not say “${need}”`)
if (!JSON.stringify(vote).includes('100000') && !JSON.stringify(vote).includes('100,000')) fail('Resolution 2026-196 is not for $100,000')

function* pages(dir) { for (const name of readdirSync(dir)) { const p = join(dir, name); if (statSync(p).isDirectory()) { if (!['_next', 'data', 'browser-snapshots'].includes(name)) yield* pages(p) } else if (name === 'index.html') yield p } }
let linked = 0
for (const f of pages(out)) {
  const html = readFileSync(f, 'utf8'), name = f.slice(out.length, -'index.html'.length), found = html.match(/<a [^>]*class="rbl-weather-link"[^>]*>/g) ?? []
  if (!/<header class="(rbl-page-header|home-hero)"/.test(html)) continue // a page that only sends the reader on
  if (found.length !== (name === '/weather/' ? 0 : 1) || !found.every((a) => /href="[^"]*\/weather\/"/.test(a))) fail(`${name} has ${found.length} lines that lead to the weather page`); else linked += found.length
  if (!html.slice(0, html.indexOf('</head>')).includes("['photos','weather'].forEach")) fail(`${name} cannot hide the line before it is drawn`)
}
if (linked < 100) fail(`only ${linked} pages lead to the weather page`)
if (!readdirSync(join(out, '_next/static/css')).some((f) => /\[data-weather=off\] \.rbl-weather-link\{display:none\}/.test(readFileSync(join(out, '_next/static/css', f), 'utf8')))) fail('the styles do not hide the line for a reader who turned the weather off')
if (!process.exitCode) console.log(`Weather Service verified: ${alerts.length} of the ${answers.alerts.features.length} warnings of December 24, 2026 are Riverhead’s, in the Service’s words; 15 made-up ones sort as they should; and ${linked} pages lead to the page.`)
