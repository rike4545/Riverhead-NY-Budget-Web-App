// The weather in Riverhead now, for the drawing at the top of each page (components/Weather.tsx) and the line under it
// (components/WeatherLink.tsx). It is the National Weather Service's latest observation (api.weather.gov, public data that
// needs no key) from the closest station, or from the next closest when that one is out of date. Nothing is guessed: without a
// recent observation there is no weather. scripts/verify-weather.mjs tests how one is read. Some observations are blank, so the
// newest of the last few that says something is used. Warnings are asked for at the same time (lib/nws.ts).

const MINUTE = 60_000
/** The two closest stations, and how far each is from downtown Riverhead. */
export const STATIONS = [['KFOK', 'Gabreski Airport', 'about 5 miles'], ['KHWV', 'Brookhaven Airport', 'about 13 miles']] as const
/** A station reports at least once an hour, so one older than this has stopped. */
const TOO_OLD = 150 * MINUTE
/** How long to wait before asking again. The Service's own answers are good for five minutes. */
export const AGAIN = 15 * MINUTE

/** The parts of an observation used here, as the Service describes them (api.weather.gov/openapi.json). */
export type Observation = {
  timestamp: string
  textDescription: string | null
  temperature?: { value: number | null } | null
  windSpeed?: { value: number | null } | null
  windDirection?: { value: number | null } | null
  presentWeather?: { intensity: 'light' | 'heavy' | null; weather: string; inVicinity?: boolean }[] | null
  cloudLayers?: { amount: 'SKC' | 'CLR' | 'FEW' | 'SCT' | 'BKN' | 'OVC' | 'VV' }[] | null
}

export type Sky = {
  /** The Service's words, such as "Light rain and fog". */
  words: string
  /** In Fahrenheit, when the station gives it. */
  degrees: number | null
  station: string
  /** When it was observed. */
  at: number
  /** From 0, a clear sky, to 4, covered. */
  clouds: 0 | 1 | 2 | 3 | 4
  falls: 'rain' | 'snow' | 'both' | null
  /** From 1, light, to 3, heavy. */
  amount: 1 | 2 | 3
  fog: boolean
  thunder: boolean
  /** Miles an hour toward the east; toward the west is less than 0. It is how far rain and snow lean on the page. */
  wind: number
}

const CLOUDS = { SKC: 0, CLR: 0, FEW: 1, SCT: 2, BKN: 3, OVC: 4, VV: 4 } as const
const WET = ['rain', 'drizzle', 'hail', 'ice_pellets'], WHITE = ['snow', 'snow_grains', 'snow_pellets', 'ice_crystals', 'ice_pellets'], THICK = ['fog', 'fog_mist', 'haze', 'smoke']

/** The sky an observation describes, or null when it is too old or says nothing about the sky. */
export function skyFrom(o: Observation, station: string, now: number): Sky | null {
  const at = Date.parse(o.timestamp), words = (o.textDescription ?? '').replaceAll('/', ' or ').trim()
  if (!(now - at < TOO_OLD) || !words) return null
  const here = (o.presentWeather ?? []).filter((w) => !w.inVicinity), has = (kinds: string[]) => here.filter((w) => kinds.includes(w.weather))
  const layers = o.cloudLayers ?? [], wet = has(WET), white = has(WHITE), thunder = has(['thunderstorms']).length > 0, falling = [...wet, ...white]
  // Without the layers, the Service's own words for them. Something that falls, falls from a covered sky.
  const said = /^(clear|fair|sunny)/i.test(words) ? 0 : /^(mostly clear|a few)/i.test(words) ? 1 : /^partly/i.test(words) ? 2 : /^mostly cloudy/i.test(words) ? 3 : /cloudy|overcast/i.test(words) || falling.length || thunder ? 4 : null
  const seen = layers.length ? Math.max(...layers.map((l) => CLOUDS[l.amount] ?? 0)) : said
  const clouds = seen !== null && falling.length ? Math.max(seen, 3) : seen // a station's sensor can miss high clouds
  if (clouds === null && has(THICK).length === 0) return null
  const celsius = o.temperature?.value, speed = (o.windSpeed?.value ?? 0) / 1.609344, from = o.windDirection?.value
  return {
    words: words[0].toUpperCase() + words.slice(1).toLowerCase(),
    degrees: celsius == null ? null : Math.round(celsius * 1.8 + 32),
    station, at,
    clouds: (clouds ?? 0) as Sky['clouds'],
    falls: wet.length && white.length ? 'both' : wet.length ? 'rain' : white.length ? 'snow' : null,
    amount: falling.some((w) => w.intensity === 'heavy') ? 3 : falling.some((w) => w.intensity !== 'light') ? 2 : 1,
    fog: has(THICK).length > 0,
    thunder,
    wind: from == null ? 0 : Math.round(-Math.sin((from * Math.PI) / 180) * speed),
  }
}

// The last one seen is kept until the tab closes, so the next page can draw it at once.
const KEPT = 'rbl-sky'
type Kept = {
  sky: Sky | null
  /** The warnings, watches and advisories on land, the most serious first, or null when they couldn't be asked for. */
  warned: { event: string; until: number }[] | null
  asked: number
}
let last: Kept | null = null
export function lastSky(): Kept | null {
  if (!last) try { last = JSON.parse(sessionStorage.getItem(KEPT) ?? 'null') } catch { /* no storage: asked for on each page */ }
  return last && last.sky && Date.now() - last.sky.at >= TOO_OLD ? { ...last, sky: null } : last
}

/** Asks the closest station, then the next. An answer that doesn't come, or makes no sense, is no weather. */
async function askStations(): Promise<Sky | null> {
  for (const [id, name] of STATIONS) {
    try {
      const answer = await fetch(`https://api.weather.gov/stations/${id}/observations?limit=5`, { signal: AbortSignal.timeout(8000) })
      if (answer.ok) for (const { properties } of (await answer.json()).features as { properties: Observation }[]) { const sky = skyFrom(properties, name, Date.now()); if (sky) return sky }
    } catch { /* on to the next one */ }
  }
  return null
}
const askForWarnings = () => import('./nws').then(({ askForAlerts }) => askForAlerts()).then((all) => all.filter((a) => !a.waters.length).map(({ event, until }) => ({ event, until })), () => null)

/** Asks for the sky and the warnings. This is one line and a decoration, so it says nothing about an answer that doesn't come; the weather page does. */
export async function askForSky(): Promise<Kept> {
  const [sky, warned] = await Promise.all([askStations(), askForWarnings()])
  last = { sky, warned, asked: Date.now() }
  try { sessionStorage.setItem(KEPT, JSON.stringify(last)) } catch { /* asked for again on the next page */ }
  return last
}
