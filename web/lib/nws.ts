// What the National Weather Service says about Riverhead, for the line under the weather (components/WeatherLink.tsx) and the
// weather page (components/RiverheadWeather.tsx). Everything is the Service's own (api.weather.gov, public data that needs no
// key): this picks out the parts for the Town and says when, and changes none of the Service's words. A warning that can't be
// asked for is never "no warnings". scripts/verify-nws.mjs tests it on the Service's answers from the storm of December 24, 2026.
import { fetchJSON } from './fetch-errors'
import { STATIONS, newestSky, pickSky, type Observation } from './weather'

/** Downtown Riverhead. */
export const POINT = '40.917,-72.662'
/** Where the Service says all of this itself. */
export const OWN_PAGE = 'https://forecast.weather.gov/MapClick.php?lat=40.917&lon=-72.662'

// The Service gives warnings by zone. Northeast Suffolk holds the whole Town, from Wading River to Laurel. Some warnings, such
// as those for thunderstorms, are for a shape drawn on the map and name only the county, so the shape decides.
const LAND = 'NYZ079', COUNTY = 'NYC103'
const WATERS: Record<string, string> = { ANZ331: 'Long Island Sound', ANZ340: 'Peconic Bay' }
/** The box around the Town. */
const TOWN = { west: -72.864, east: -72.554, south: 40.875, north: 40.996 }

type Point = [longitude: number, latitude: number]
type Shape = { type: 'Polygon'; coordinates: Point[][] } | { type: 'MultiPolygon'; coordinates: Point[][][] }
type Feature = {
  geometry: Shape | null
  properties: {
    id: string; event: string; status: string; messageType: string; severity: string; affectedZones: string[]
    onset: string | null; effective: string; ends: string | null; expires: string; description: string | null; instruction: string | null; headline: string | null
  }
}
export type Alert = {
  id: string
  /** Such as "High wind warning". */
  event: string
  kind: 'warning' | 'watch' | 'advisory' | 'notice'
  /** The waters it is for, or none for one on land. */
  waters: string[]
  from: number
  until: number
  what: string
  /** The first two sentences of what it could do, when it says. */
  harm: string | null
  todo: string | null
  /** Everything it says, by paragraph. */
  full: string[]
}

const KINDS = ['warning', 'watch', 'advisory', 'notice'] as const, HOW_BAD = ['Extreme', 'Severe', 'Moderate', 'Minor']
const unwrap = (text: string) => text.replace(/\s*\n\s*/g, ' ').trim()
const sentence = (event: string) => event[0] + event.slice(1).toLowerCase()
const firstTwo = (text: string) => /^.+?[.!](?: .+?[.!])?(?= |$)/.exec(text)?.[0] ?? text

/** Whether any of a shape is over the Town's box: cut away what is west of it, then east, south and north, and see what is left. */
const overTown = (shape: Shape) => (shape.type === 'Polygon' ? [shape.coordinates[0]] : shape.coordinates.map((part) => part[0])).some((ring) => {
  for (const [axis, edge, way] of [[0, TOWN.west, 1], [0, TOWN.east, -1], [1, TOWN.south, 1], [1, TOWN.north, -1]]) {
    const inside = (p: Point) => (p[axis] - edge) * way >= 0, before = ring
    ring = before.flatMap((to, i) => {
      const from = before.at(i - 1)!
      if (inside(from) === inside(to)) return inside(to) ? [to] : []
      const part = (edge - from[axis]) / (to[axis] - from[axis]), cut: Point = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]
      return inside(to) ? [cut, to] : [cut]
    })
  }
  return ring.length > 0
})

/** The warnings, watches and advisories in effect for the Town and its waters, the most serious first. */
export function alertsFrom(features: Feature[], now: number): Alert[] {
  const found: (Alert & { bad: number })[] = []
  for (const { geometry, properties: p } of features) {
    const zones = p.affectedZones.map((z) => z.split('/').pop()!), until = Date.parse(p.ends ?? p.expires)
    const ashore = zones.includes(LAND) || (zones.includes(COUNTY) && (!geometry || overTown(geometry))), waters = ashore ? [] : zones.flatMap((z) => WATERS[z] ?? [])
    if (p.status !== 'Actual' || p.messageType === 'Cancel' || !(until > now) || (!ashore && !waters.length)) continue
    // The Service writes "* WHAT...South winds 20 to 30 mph", or in a storm warning "HAZARD...60 mph wind gusts", one to a paragraph.
    const full = (p.description ?? p.headline ?? '').split(/\n\s*\n/).map(unwrap).filter(Boolean), parts = new Map(full.map((t) => { const m = /^\*?\s*([A-Z][A-Z ]+)\.\.\.\s*(.+)$/.exec(t); return m ? [m[1], m[2]] : ['', t] }))
    const harm = Array.from(parts).find(([title]) => /IMPACTS?$/.test(title))?.[1]
    found.push({
      id: p.id, event: sentence(p.event), kind: KINDS.find((k) => p.event.toLowerCase().endsWith(k)) ?? 'notice', waters, from: Date.parse(p.onset ?? p.effective), until,
      what: parts.get('WHAT') ?? parts.get('HAZARD') ?? full[0] ?? '', harm: harm ? firstTwo(harm) : null, todo: p.instruction && unwrap(p.instruction),
      full: full.map((t) => t.replace(/^\*\s*/, '')), bad: HOW_BAD.indexOf(p.severity) >>> 0, // one that doesn't say how bad it is goes last
    })
  }
  const rank = (a: Alert & { bad: number }) => (a.bad === 0 ? -1 : KINDS.indexOf(a.kind))
  found.sort((a, b) => rank(a) - rank(b) || a.bad - b.bad || a.from - b.from)
  return found.map(({ bad: _, ...a }) => a)
}

// ── When ──────────────────────────────────────────────────────────────────────
const DAY = 86_400_000, IN = { timeZone: 'America/New_York' } as const
const dayOf = (t: number) => new Date(t).toLocaleDateString('en-CA', IN)
/** "7 AM", "7:30 AM", "noon" or "midnight". */
export function clock(t: number) {
  const said = new Date(t).toLocaleTimeString('en-US', { ...IN, hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(/\s/g, ' ')
  return said === '12 AM' ? 'midnight' : said === '12 PM' ? 'noon' : said
}
/** "2 PM today", "midnight tonight", "7 AM tomorrow", "6 PM Saturday", or a date when that is a week off. Midnight belongs to the day it ends. */
export function moment(t: number, now: number) {
  const day = dayOf(clock(t) === 'midnight' ? t - 1 : t), evening = Number(new Date(t - 1).toLocaleTimeString('en-US', { ...IN, hour: 'numeric', hourCycle: 'h23' })) >= 18
  const which = day === dayOf(now) ? (evening ? 'tonight' : 'today') : day === dayOf(now + DAY) ? 'tomorrow' : new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...(Math.abs(t - now) < 6 * DAY ? { weekday: 'long' } : { month: 'long', day: 'numeric' }) })
  return `${clock(t)} ${which}`
}
/** "Until midnight tonight", or for one that has not begun, "From 5 AM to 2 PM tomorrow". */
export function when({ from, until }: Pick<Alert, 'from' | 'until'>, now: number) {
  if (from <= now) return `Until ${moment(until, now)}`
  const [start, end] = [moment(from, now), moment(until, now)], day = (s: string) => s.replace(/^(\d+(:\d+)? [AP]M|noon|midnight) /, '')
  return `From ${day(start) === day(end) ? clock(from) : start} to ${end}`
}

// ── Now, the next hours and the week ──────────────────────────────────────────
type Amount = { value: number | null } | null | undefined
export type Seen = { at: number; station: string; away: string; words: string; degrees: number; feels: number | null; wind: string | null; humidity: number | null; miles: number | null }
type Report = { timestamp: string; textDescription: string | null; temperature: Amount; windChill: Amount; heatIndex: Amount; windSpeed: Amount; windGust: Amount; windDirection: Amount; relativeHumidity: Amount; visibility: Amount }
const FROM = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest']
const warm = (c: number) => Math.round(c * 1.8 + 32), mph = (kmh: number) => Math.round(kmh / 1.609344)

/** The newest report that gives a temperature and says what the sky is doing, if it is from the last two and a half hours. */
export function seenFrom(reports: Report[], [, station, away]: readonly [string, string, string], now: number): Seen | null {
  const r = reports.find((o) => o.temperature?.value != null && o.textDescription?.trim() && now - Date.parse(o.timestamp) < 9_000_000)
  if (!r) return null
  const degrees = warm(r.temperature!.value!), feels = r.windChill?.value ?? r.heatIndex?.value, speed = r.windSpeed?.value, gust = r.windGust?.value, from = r.windDirection?.value
  return {
    at: Date.parse(r.timestamp), station, away, words: sentence(r.textDescription!.trim().replaceAll('/', ' or ')), degrees,
    feels: feels == null || warm(feels) === degrees ? null : warm(feels),
    wind: speed == null ? null : mph(speed) < 1 ? 'Calm' : `${from == null ? 'Shifting' : `${FROM[Math.round(from / 45) % 8]}`}, ${mph(speed)} mph${gust == null ? '' : ` with gusts to ${mph(gust)}`}`,
    humidity: r.relativeHumidity?.value == null ? null : Math.round(r.relativeHumidity.value),
    miles: r.visibility?.value == null ? null : Math.round(r.visibility.value / 160.9344) / 10,
  }
}

export type Period = { name: string; startTime: string; endTime: string; isDaytime: boolean; temperature: number; probabilityOfPrecipitation: Amount; windSpeed: string; windDirection: string; shortForecast: string; detailedForecast: string }
export type Hour = { at: number; words: string; degrees: number; chance: number; wind: string; day: boolean }
export const hoursFrom = (periods: Period[], now: number, many = 12): Hour[] => periods.filter((p) => Date.parse(p.endTime) > now).slice(0, many)
  .map((p) => ({ at: Date.parse(p.startTime), words: sentence(p.shortForecast), degrees: p.temperature, chance: p.probabilityOfPrecipitation?.value ?? 0, wind: `${p.windSpeed} ${p.windDirection}`.trim(), day: p.isDaytime }))

/** Half of a day, as the Service writes it. */
export type Half = { name: string; degrees: number; words: string; chance: number; says: string }
export type Day = { name: string; day: Half | null; night: Half | null }
/** The Service writes a day and its night apart. This puts them side by side, and starts with the night when the day is over. */
export function daysFrom(periods: Period[], now: number): Day[] {
  const days: Day[] = []
  for (const p of periods.filter((x) => Date.parse(x.endTime) > now)) {
    const last = days.at(-1), half = { name: p.name, degrees: p.temperature, words: sentence(p.shortForecast), chance: p.probabilityOfPrecipitation?.value ?? 0, says: p.detailedForecast }
    if (!p.isDaytime && last && !last.night) last.night = half
    else days.push({ name: p.name, day: p.isDaytime ? half : null, night: p.isDaytime ? null : half })
  }
  return days
}

// ── Asking ────────────────────────────────────────────────────────────────────
function ask<T>(path: string) { return fetchJSON<T>(path.startsWith('https:') ? path : `https://api.weather.gov${path}`, 'weather', AbortSignal.timeout?.(12_000)) }
export const askForAlerts = async () => alertsFrom((await ask<{ features: Feature[] }>(`/alerts/active?zone=${[LAND, COUNTY, ...Object.keys(WATERS)]}`)).features, Date.now())
/** What the closest station sees, or the next one when the closest says nothing. And rain or snow that only the next one sees, by the same rule as the top of each page (pickSky in lib/weather.ts). */
export async function askForSeen(): Promise<{ here: Seen; nearby: Pick<Seen, 'words' | 'station' | 'away' | 'at'> | null } | null> {
  const now = Date.now()
  const [closest, next] = await Promise.all(STATIONS.map(async (station) => {
    try {
      const reports = (await ask<{ features: { properties: Report & Observation }[] }>(`/stations/${station[0]}/observations?limit=5`)).features.map((f) => f.properties)
      return { seen: seenFrom(reports, station, now), sky: newestSky(reports, station[1], now) }
    } catch (failed) { return { seen: null, sky: null, failed } }
  }))
  const here = closest.seen ?? next.seen, sky = pickSky(closest.sky, next.sky)
  if (here) return { here, nearby: closest.seen && sky?.nearby ? { ...sky, away: STATIONS[1][2] } : null }
  const failed = closest.failed ?? next.failed
  if (failed) throw failed
  return null
}
/** The forecast is for a square of the Service's grid, and which square a place is in can change, so that is asked first. */
export async function askForForecast() {
  const { properties: at } = await ask<{ properties: { forecast: string; forecastHourly: string } }>(`/points/${POINT}`)
  const [week, hourly] = await Promise.all([at.forecast, at.forecastHourly].map((url) => ask<{ properties: { updateTime: string; periods: Period[] } }>(url)))
  return { updated: Date.parse(week.properties.updateTime), days: daysFrom(week.properties.periods, Date.now()), hours: hoursFrom(hourly.properties.periods, Date.now()) }
}
