// The holidays behind the /festive easter egg (components/Festive.tsx): what to type for each one, when it falls,
// and what to say about it.
//
// The Jewish holidays are worked out, not typed in, so they stay right in any year. Each is a fixed number of days
// from Rosh Hashanah, or from the Passover before it, and Rosh Hashanah comes from the Hebrew calendar's own
// arithmetic: the average new moon of its first month, and the rules that postpone it. A Jewish day begins at
// sundown, so each holiday begins the evening before the first date here. These are the dates kept outside Israel.
// scripts/verify-holidays.mjs checks them against Hebcal's.
//
// Fast days and days of mourning are left out on purpose, because they are not days for decorations. Yom Kippur is
// here as one still candle, with nothing that moves.

// A date is a count of days from January 1, 1970, so no time zone or clock change can shift one.
const DAY = 86_400_000
export const dayOf = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY
export const isoOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)
const yearOf = (day: number) => Number(isoOf(day).slice(0, 4))
const say = (day: number, parts: Intl.DateTimeFormatOptions) => new Date(day * DAY).toLocaleDateString('en-US', { timeZone: 'UTC', ...parts })
const monthDay = (day: number) => say(day, { month: 'long', day: 'numeric' })
/** Today in Riverhead, wherever the reader is. */
export const today = () => dayOf(new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }))

/** Days from the start of the Hebrew calendar to a year's first day, before the two corrections for its length. */
function elapsed(hebrewYear: number): number {
  const months = Math.floor((235 * hebrewYear - 234) / 19)
  const days = 29 * months + Math.floor((12084 + 13753 * months) / 25920)
  return (3 * (days + 1)) % 7 < 3 ? days + 1 : days
}
/** The first day of Rosh Hashanah in the fall of a year. */
export function roshHashanah(year: number): number {
  const y = year + 3761
  const [before, here, after] = [elapsed(y - 1), elapsed(y), elapsed(y + 1)]
  return here + (after - here === 356 ? 2 : here - before === 382 ? 1 : 0) - 2_092_590
}
const passover = (year: number) => roshHashanah(year) - 163
const purim = (year: number) => passover(year) - 30
/** Whether the Hebrew year that a spring falls in has a thirteenth month, which comes just before Purim. */
const hasExtraMonth = (year: number) => (7 * (year + 3760) + 1) % 19 < 7
/** Hanukkah's date moves by a day when its autumn month has 30 days, which only the longest years have. */
const hanukkah = (year: number) => roshHashanah(year) + ((roshHashanah(year + 1) - roshHashanah(year)) % 10 === 5 ? 84 : 83)

export type HolidayKey =
  | 'christmas' | 'tu-bishvat' | 'purim' | 'passover' | 'lag-baomer' | 'shavuot'
  | 'rosh-hashanah' | 'yom-kippur' | 'sukkot' | 'simchat-torah' | 'hanukkah'
export type Holiday = {
  key: HolidayKey
  name: string
  /** What to type after the slash, the usual spelling first. Capitals, spaces and dashes don't matter. */
  commands: string[]
  greeting: string
  jewish: boolean
  /** Its first and last day in a year. */
  days: (year: number) => [number, number]
}

const from = (start: (year: number) => number, length: number) => (year: number): [number, number] => [start(year), start(year) + length - 1]
export const HOLIDAYS: Holiday[] = [
  { key: 'tu-bishvat', name: 'Tu BiShvat', commands: ['tubishvat', 'tubshvat', 'tubishevat'], jewish: true, greeting: 'Happy Tu BiShvat, the new year of the trees.', days: from((y) => purim(y) - (hasExtraMonth(y) ? 59 : 29), 1) },
  { key: 'purim', name: 'Purim', commands: ['purim'], jewish: true, greeting: 'Happy Purim.', days: from(purim, 1) },
  { key: 'passover', name: 'Passover', commands: ['passover', 'pesach'], jewish: true, greeting: 'Happy Passover.', days: from(passover, 8) },
  { key: 'lag-baomer', name: 'Lag BaOmer', commands: ['lagbaomer', 'lagbomer'], jewish: true, greeting: 'Happy Lag BaOmer.', days: from((y) => passover(y) + 33, 1) },
  { key: 'shavuot', name: 'Shavuot', commands: ['shavuot', 'shavuos'], jewish: true, greeting: 'Happy Shavuot.', days: from((y) => passover(y) + 50, 2) },
  { key: 'rosh-hashanah', name: 'Rosh Hashanah', commands: ['roshhashanah', 'roshhashana', 'roshhashona'], jewish: true, greeting: 'Shanah tovah: a good and sweet new year.', days: from(roshHashanah, 2) },
  { key: 'yom-kippur', name: 'Yom Kippur', commands: ['yomkippur'], jewish: true, greeting: 'G’mar chatimah tovah: may you be sealed for a good year.', days: from((y) => roshHashanah(y) + 9, 1) },
  { key: 'sukkot', name: 'Sukkot', commands: ['sukkot', 'succot', 'sukkos', 'sukkoth'], jewish: true, greeting: 'Happy Sukkot.', days: from((y) => roshHashanah(y) + 14, 7) },
  { key: 'simchat-torah', name: 'Simchat Torah', commands: ['simchattorah', 'simchastorah', 'sheminiatzeret'], jewish: true, greeting: 'Happy Simchat Torah.', days: from((y) => roshHashanah(y) + 22, 1) },
  { key: 'hanukkah', name: 'Hanukkah', commands: ['hanukkah', 'chanukah', 'hanukah', 'chanukkah', 'menorah'], jewish: true, greeting: 'Happy Hanukkah.', days: from(hanukkah, 8) },
  { key: 'christmas', name: 'Christmas', commands: ['christmas', 'christmaslights', 'lights', 'xmas'], jewish: false, greeting: 'Merry Christmas.', days: from((y) => dayOf(`${y}-12-25`), 1) },
]
export const holiday = (key: string | null) => HOLIDAYS.find((h) => h.key === key)

/** When its decorations are in season: a Jewish holiday from its first evening, the Christmas lights from December 1 to January 6. */
function season(h: Holiday, year: number): [number, number] {
  const [first, last] = h.days(year)
  return h.jewish ? [first - 1, last] : [dayOf(`${year}-12-01`), dayOf(`${year + 1}-01-06`)]
}
/** What is on, the one that ends soonest first. A season can run past New Year's, so last year's count too. */
export const onNow = (day: number): Holiday[] =>
  HOLIDAYS.map((h) => ({ h, end: [yearOf(day) - 1, yearOf(day)].map((y) => season(h, y)).find(([a, b]) => a <= day && day <= b)?.[1] }))
    .filter((x) => x.end !== undefined).sort((a, b) => a.end! - b.end!).map((x) => x.h)
/** What /festive puts up: whatever is on, or else the next one coming. */
export function inSeason(day: number): Holiday[] {
  const on = onNow(day)
  if (on.length) return on
  const next = HOLIDAYS.flatMap((h) => [yearOf(day), yearOf(day) + 1].map((y) => ({ h, start: season(h, y)[0] })))
  return [next.filter((x) => x.start > day).sort((a, b) => a.start - b.start)[0].h]
}

/** Hanukkah's candles for tonight, one more each night. All eight on its last day, and at any other time of year. */
export function candles(day: number): number {
  const night = [yearOf(day) - 1, yearOf(day)].map((y) => day - hanukkah(y) + 2).find((n) => n >= 1 && n <= 9)
  return Math.min(night ?? 8, 8)
}

const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']
const span = ([a, b]: [number, number]) => `from sundown on ${monthDay(a - 1)} to nightfall on ${monthDay(b)}`
/** A sentence or two on when it falls, as of a day. */
export function when(h: Holiday, day: number): string {
  const year = yearOf(day)
  if (!h.jewish) {
    // In the first days of January the lights are still up for the Christmas just past.
    const [on] = h.days(day <= season(h, year - 1)[1] ? year - 1 : year)
    return day === on ? 'It is Christmas Day.' : `Christmas Day ${day < on ? 'is' : 'was'} ${say(on, { weekday: 'long', month: 'long', day: 'numeric' })}.`
  }
  const now = [h.days(year - 1), h.days(year)].find(([a, b]) => a - 1 <= day && day <= b)
  if (now) {
    const night = h.key === 'hanukkah' ? day - now[0] + 2 : 0
    if (night >= 1 && night <= 8) return `Tonight is the ${NTH[night]} night: ${NUMBER[night]} ${night === 1 ? 'candle' : 'candles'}, and the shamash that lights ${night === 1 ? 'it' : 'them'}.`
    return `It ${day === now[0] - 1 ? 'begins at sundown tonight' : `began at sundown on ${monthDay(now[0] - 1)}`} and ends at nightfall ${day === now[1] ? 'tonight' : `on ${monthDay(now[1])}`}.`
  }
  const [a, b] = h.days(year)
  if (day < a) return `In ${year} it runs ${span([a, b])}.`
  const next = h.days(year + 1)[0] - 1
  return `In ${year} it ran ${span([a, b])}. The next begins at sundown on ${say(next, { month: 'long', day: 'numeric', year: 'numeric' })}.`
}
/** A holiday's dates in a year, for a list: "April 2 to 9", "September 26 to October 2". */
export function datesIn(h: Holiday, year: number): string {
  const [a, b] = h.days(year)
  if (a === b) return monthDay(a)
  return `${monthDay(a)} to ${isoOf(a).slice(0, 7) === isoOf(b).slice(0, 7) ? say(b, { day: 'numeric' }) : monthDay(b)}`
}

/** What a reader typed, if it is one of these: a holiday, or "festive" for whatever is in season. Anything else is a search. */
export function commandOf(typed: string): HolidayKey | 'festive' | null {
  if (!typed.trim().startsWith('/')) return null
  const word = typed.toLowerCase().replace(/[^a-z]/g, '')
  return ['festive', 'holiday', 'holidays'].includes(word) ? 'festive' : HOLIDAYS.find((h) => h.commands.includes(word))?.key ?? null
}
