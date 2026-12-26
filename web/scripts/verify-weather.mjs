// Riverhead's weather (lib/weather.ts): how an observation from the National Weather Service becomes a sky.
// - the Service's own words, layers and codes give the right clouds, rain, snow and fog, with nothing made up for a blank one;
// - an old observation is no weather;
// - the closest airport's sky is shown, unless only the next one sees rain or snow;
// - rain leans the way the wind blows;
// - pages may ask the Weather Service and load none of the drawings until there is weather to draw.
// weather-checks.mjs drives it in a browser, which verify-browser.mjs runs.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { load } from './load-ts.mjs'

const fail = (m) => { console.error(`WEATHER VERIFY FAILED: ${m}`); process.exitCode = 1 }
const { newestSky, pickSky, skyFrom } = load('lib/weather.ts')
const NOW = Date.parse('2026-12-24T04:20:00Z'), MINUTE = 60_000

/** An observation as api.weather.gov writes one. */
const seen = (textDescription, { layers = [], now = [], ago = 25, celsius = 1.1, kmh = 0, from = null } = {}) => ({
  timestamp: new Date(NOW - ago * MINUTE).toISOString(), textDescription, temperature: { value: celsius }, windSpeed: { value: kmh }, windDirection: { value: from },
  cloudLayers: layers.map((amount) => ({ base: { value: 900 }, amount })), presentWeather: now.map(([weather, intensity = null, inVicinity = false]) => ({ weather, intensity, inVicinity, modifier: null, rawString: '' })),
})
const read = (o) => { const s = skyFrom(o, 'Gabreski Airport', NOW); return s && [s.clouds, s.falls, s.falls && s.amount, s.fog, s.thunder] }
for (const [what, o, want] of [
  ['a clear sky', seen('Clear', { layers: ['CLR'] }), [0, null, null, false, false]],
  ['a few clouds', seen('Mostly Clear', { layers: ['FEW'] }), [1, null, null, false, false]],
  ['scattered under broken clouds', seen('Mostly Cloudy', { layers: ['SCT', 'BKN'] }), [3, null, null, false, false]],
  ['a covered sky, as at Gabreski on December 23, 2026', seen('Cloudy', { layers: ['OVC'] }), [4, null, null, false, false]],
  ['light rain', seen('Light Rain', { layers: ['OVC'], now: [['rain', 'light']] }), [4, 'rain', 1, false, false]],
  ['rain with no strength given, which means moderate', seen('Rain', { layers: ['BKN'], now: [['rain']] }), [3, 'rain', 2, false, false]],
  ['a heavy thunderstorm', seen('Thunderstorms and Heavy Rain', { layers: ['OVC'], now: [['thunderstorms'], ['rain', 'heavy']] }), [4, 'rain', 3, false, true]],
  ['light rain the sensor sees no cloud for', seen('Light Rain', { layers: ['CLR'], now: [['rain', 'light']] }), [3, 'rain', 1, false, false]],
  ['snow and fog', seen('Light Snow and Fog/Mist', { layers: ['VV'], now: [['snow', 'light'], ['fog_mist']] }), [4, 'snow', 1, true, false]],
  ['rain and snow together', seen('Light Rain and Light Snow', { layers: ['OVC'], now: [['rain', 'light'], ['snow', 'light']] }), [4, 'both', 1, false, false]],
  ['sleet, which is some of each', seen('Ice Pellets', { layers: ['OVC'], now: [['ice_pellets']] }), [4, 'both', 2, false, false]],
  ['fog under a clear sky', seen('Fog', { layers: ['CLR'], now: [['fog']] }), [0, null, null, true, false]],
  ['a shower somewhere else', seen('Partly Cloudy', { layers: ['SCT'], now: [['rain', null, true]] }), [2, null, null, false, false]],
  ['clouds given only in words', seen('Partly Cloudy and Breezy'), [2, null, null, false, false]],
  ['rain given only in codes and words', seen('Light Drizzle', { now: [['drizzle', 'light']] }), [4, 'rain', 1, false, false]],
  ['a blank observation', seen(''), null], ['one with no words', { ...seen('x'), textDescription: null }, null], ['words that say nothing of the sky', seen('Windy'), null],
  ['one from three hours ago', seen('Clear', { layers: ['CLR'], ago: 180 }), null], ['one with no time', { ...seen('Clear'), timestamp: '' }, null],
]) if (JSON.stringify(read(o)) !== JSON.stringify(want)) fail(`${what} reads as ${JSON.stringify(read(o))}, not ${JSON.stringify(want)}`)

const sky = (o) => skyFrom(o, 'Gabreski Airport', NOW)
if (sky(seen('Light Snow and Fog/Mist', { layers: ['OVC'] })).words !== 'Light snow and fog or mist') fail('the Service’s words are not written as a sentence')
if (sky(seen('Cloudy', { layers: ['OVC'], celsius: 14 })).degrees !== 57 || sky(seen('Cloudy', { layers: ['OVC'], celsius: null })).degrees !== null) fail('the temperature is wrong, or made up when it is missing')
// A west wind blows toward the east, the right of a map with north at the top.
for (const [from, want] of [[270, 20], [90, -20], [180, 0], [null, 0]]) if (Math.abs(sky(seen('Rain', { layers: ['OVC'], kmh: 32.2, from })).wind - want) > 0.5) fail(`a 20-mile-an-hour wind from ${from} degrees blows ${sky(seen('Rain', { layers: ['OVC'], kmh: 32.2, from })).wind} to the east, not ${want}`)

// Which airport's sky is shown. On Christmas Day 2026 it snowed at Brookhaven and not at Gabreski, and the site showed none.
const at = (words, ...now) => (station) => skyFrom(seen(words, { layers: ['SCT'], now }), station, NOW), fair = at('Partly Cloudy'), snow = at('Light Snow', ['snow', 'light']), rain = at('Light Rain', ['rain', 'light'])
for (const [what, closest, next, want] of [
  ['snow at the next one only', fair, snow, 'next, nearby'], ['rain at the next one only', fair, rain, 'next, nearby'], ['snow at the closest only', snow, fair, 'closest'], ['snow at both', snow, snow, 'closest'], ['rain at the closest and snow at the next', rain, snow, 'closest'],
  ['fair weather at both', fair, fair, 'closest'], ['nothing from the closest, and snow at the next', null, snow, 'next, nearby'], ['nothing from the closest, and none at the next', null, fair, 'next'], ['nothing from the next', fair, null, 'closest'], ['nothing from either', null, null, 'none'],
]) { const got = pickSky(closest?.('closest') ?? null, next?.('next') ?? null), read = got ? got.station + (got.nearby ? ', nearby' : '') : 'none'; if (read !== want) fail(`with ${what}, it shows the ${read}, not the ${want}`) }
if (newestSky([seen(''), seen('Light Snow', { now: [['snow', 'light']] }), seen('Clear', { layers: ['CLR'] })], 'x', NOW)?.falls !== 'snow' || newestSky([], 'x', NOW) !== null) fail('the newest observation that says something is not the one used')

// ── The built site ──
const out = join(process.cwd(), 'out'), chunks = join(out, '_next/static/chunks')
function* files(dir, end) { for (const name of readdirSync(dir)) { const p = join(dir, name); if (statSync(p).isDirectory()) yield* files(p, end); else if (name.endsWith(end)) yield p } }
const drawn = [...files(chunks, '.js')].filter((f) => readFileSync(f, 'utf8').includes('wx-clouds')).map((f) => f.split('/').pop())
if (!drawn.length) fail('the built scripts do not hold the drawings')
let pages = 0
for (const f of files(out, '.html')) {
  const html = readFileSync(f, 'utf8'), page = f.slice(out.length); pages++
  if (!/connect-src [^;]*https:\/\/api\.weather\.gov/.test(html)) fail(`${page} may not ask the Weather Service`)
  if (/class="wx/.test(html)) fail(`${page} was built with weather in it`)
  for (const c of drawn) if (html.includes(`/${c}"`)) fail(`${page} loads the drawings before there is weather to draw`)
}
if (!process.exitCode) console.log(`Weather verified: 20 kinds of observation read as they should, the right airport's is used, and ${pages} built pages may ask for one and load no drawings until it comes.`)
