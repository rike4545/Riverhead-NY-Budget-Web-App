// The holidays the site is decorated for (components/Festive.tsx): when each one falls, when its decorations go up by
// themselves, and what to type to see them at any time. Every page loads this file, so what the note says about each is
// in lib/holiday-notes.ts, fetched with the drawings.
//
// No date is typed in, so they stay right in any year. scripts/verify-holidays.mjs checks them against published ones.
// - Jewish holidays are each a fixed number of days from Rosh Hashanah, or from the Passover before it, and Rosh
//   Hashanah comes from the Hebrew calendar's own arithmetic: the average new moon of its first month, and the rules
//   that postpone it. A Jewish day begins at sundown, so each begins the evening before the first date here. These are
//   the dates kept outside Israel. Fast days and days of mourning are left out, because they are not days for
//   decorations. Yom Kippur is here as one still candle, with nothing that moves.
// - Federal holidays follow the law that names them, 5 U.S.C. 6103(a). Inauguration Day is left out, because it is a
//   holiday only around Washington, D.C.
// - Diwali's main night is the last one before the new moon of late October or November. Sources can differ by a day.
import { sunTimes } from './sun'

// A date is a count of days from January 1, 1970, so no time zone or clock change can shift one.
const DAY = 86_400_000
export const dayOf = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY
export const isoOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)
export const yearOf = (day: number) => Number(isoOf(day).slice(0, 4))
/** Sunday is 0. January 1, 1970 was a Thursday. */
export const weekday = (day: number) => (day + 4) % 7
/** Today in Riverhead, wherever the reader is, or the day there at another moment. */
export const today = (t = Date.now()) => dayOf(new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }))
/** Around midday in Riverhead on a day. */
export const middayOf = (day: number) => day * DAY + 17 * 3_600_000

type InYear = (year: number) => number
type Span = (year: number) => [first: number, last: number]
const on = (month: number, date: number): InYear => (year) => Date.UTC(year, month - 1, date) / DAY
/** "The third Monday in January". Counting from 0, the one before a month's first: the last of the month before. */
const nth = (n: number, which: number, month: number): InYear => (year) => { const first = on(month, 1)(year); return first + ((which - weekday(first) + 7) % 7) + 7 * (n - 1) }
const from = (start: InYear, length = 1): Span => (year) => [start(year), start(year) + length - 1]
/** From a day in December into January. */
const winter = (december: number, january: number): Span => (year) => [on(12, december)(year), on(1, january)(year + 1)]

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

/** Diwali's main night: in New York, the last evening before the new moon of late October or November. The new moon is good to about an hour: its average time, with the two largest corrections (Meeus, "Astronomical Algorithms", chapter 49). */
export const diwali: InYear = (year) => {
  const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180)
  for (let moon = Math.floor((year - 1999.23) * 12.3685); ; moon++) {
    const night = Math.floor(10961.681 + 29.530588861 * moon + 0.1724 * sin(2.5534 + 29.1053567 * moon) - 0.4072 * sin(201.5643 + 385.8169353 * moon))
    if (night >= on(10, 16)(year)) return night
  }
}

export type HolidayKey =
  | 'greetings' | 'polish-town' | 'navidad' | 'ukrainian' | 'kwanzaa' | 'diwali'
  | 'new-year' | 'mlk-day' | 'presidents-day' | 'memorial-day' | 'juneteenth' | 'independence-day' | 'labor-day' | 'columbus-day' | 'veterans-day' | 'thanksgiving' | 'christmas'
  | 'tu-bishvat' | 'purim' | 'passover' | 'lag-baomer' | 'shavuot' | 'rosh-hashanah' | 'yom-kippur' | 'sukkot' | 'simchat-torah' | 'hanukkah'
export type Holiday = {
  key: HolidayKey
  name: string
  /** What to type after the slash, the usual spelling first. Capitals, spaces, dashes and accents don't matter. */
  commands: string[]
  group: 'season' | 'federal' | 'jewish'
  /** Its first and last day in a year. It can end in the next one. */
  days: Span
  /** When /festive and the footer offer it. Without one it goes up only by its own command or from the note's list. */
  season?: Span
  /** It begins the evening before, so its decorations go up for that day too. */
  eve?: true
  /** Not a day for cheer: nothing about it moves, the footer does not offer it, and nothing goes up by itself. */
  solemn?: true
}

const jewish = (key: HolidayKey, name: string, commands: string[], days: Span, solemn?: true): Holiday =>
  ({ key, name, commands, group: 'jewish', days, season: (y) => [days(y)[0] - 1, days(y)[1]], solemn })
/** In season for the three days before, which is a long weekend's Friday, and through the Monday when it falls on a Sunday. */
const federal = (key: HolidayKey, name: string, commands: string[], day: InYear, solemn?: true, before = 3): Holiday =>
  ({ key, name, commands, group: 'federal', days: from(day), season: (y) => [day(y) - before, day(y) + (weekday(day(y)) === 0 ? 1 : 0)], solemn })
const MONDAY = 1, THURSDAY = 4

export const HOLIDAYS: Holiday[] = [
  // For Riverhead's communities. The first is for everyone, through January 7, which is Christmas by the old calendar.
  // The three without a season are Christmas as Polish, Spanish-speaking and Ukrainian families keep it.
  { key: 'greetings', name: 'Season’s greetings', commands: ['greetings', 'seasonsgreetings', 'happyholidays'], group: 'season', days: winter(1, 7), season: winter(1, 7) },
  { key: 'polish-town', name: 'Christmas in Polish Town', commands: ['polishtown', 'polish', 'wesolychswiat'], group: 'season', days: winter(24, 6) },
  { key: 'navidad', name: 'Navidad', commands: ['navidad', 'feliznavidad', 'lasposadas', 'posadas', 'threekings', 'threekingsday', 'diadereyes'], group: 'season', days: winter(16, 6) },
  { key: 'ukrainian', name: 'Ukrainian Christmas', commands: ['ukrainianchristmas', 'ukrainian', 'rizdvo'], group: 'season', days: winter(24, 7) },
  { key: 'kwanzaa', name: 'Kwanzaa', commands: ['kwanzaa', 'kwanza'], group: 'season', days: winter(26, 1), season: winter(26, 1) },
  { key: 'diwali', name: 'Diwali', commands: ['diwali', 'divali', 'deepavali'], group: 'season', days: (y) => [diwali(y) - 2, diwali(y) + 2], season: (y) => [diwali(y) - 2, diwali(y) + 2] },

  { ...federal('new-year', 'New Year’s Day', ['newyear', 'newyears', 'newyearsday', 'happynewyear'], on(1, 1), undefined, 1), eve: true },
  federal('mlk-day', 'Martin Luther King Jr. Day', ['mlk', 'mlkday', 'martinlutherkingday', 'martinlutherkingjrday'], nth(3, MONDAY, 1)),
  federal('presidents-day', 'Presidents’ Day', ['presidentsday', 'washingtonsbirthday'], nth(3, MONDAY, 2)),
  federal('memorial-day', 'Memorial Day', ['memorialday'], nth(0, MONDAY, 6), true),
  federal('juneteenth', 'Juneteenth', ['juneteenth'], on(6, 19)),
  federal('independence-day', 'Independence Day', ['july4', 'july4th', '4thofjuly', 'fourthofjuly', 'independenceday'], on(7, 4)),
  federal('labor-day', 'Labor Day', ['laborday'], nth(1, MONDAY, 9)),
  federal('columbus-day', 'Columbus Day', ['columbusday', 'indigenouspeoplesday'], nth(2, MONDAY, 10)),
  federal('veterans-day', 'Veterans Day', ['veteransday'], on(11, 11)),
  federal('thanksgiving', 'Thanksgiving', ['thanksgiving', 'thanksgivingday'], nth(4, THURSDAY, 11)),
  { ...federal('christmas', 'Christmas', ['christmas', 'christmaslights', 'lights', 'xmas'], on(12, 25)), season: winter(1, 6), eve: true },

  jewish('tu-bishvat', 'Tu BiShvat', ['tubishvat', 'tubshvat', 'tubishevat'], from((y) => purim(y) - (hasExtraMonth(y) ? 59 : 29))),
  jewish('purim', 'Purim', ['purim'], from(purim)),
  jewish('passover', 'Passover', ['passover', 'pesach'], from(passover, 8)),
  jewish('lag-baomer', 'Lag BaOmer', ['lagbaomer', 'lagbomer'], from((y) => passover(y) + 33)),
  jewish('shavuot', 'Shavuot', ['shavuot', 'shavuos'], from((y) => passover(y) + 50, 2)),
  jewish('rosh-hashanah', 'Rosh Hashanah', ['roshhashanah', 'roshhashana', 'roshhashona'], from(roshHashanah, 2)),
  jewish('yom-kippur', 'Yom Kippur', ['yomkippur'], from((y) => roshHashanah(y) + 9), true),
  jewish('sukkot', 'Sukkot', ['sukkot', 'succot', 'sukkos', 'sukkoth'], from((y) => roshHashanah(y) + 14, 7)),
  jewish('simchat-torah', 'Simchat Torah', ['simchattorah', 'simchastorah', 'sheminiatzeret'], from((y) => roshHashanah(y) + 22)),
  jewish('hanukkah', 'Hanukkah', ['hanukkah', 'chanukah', 'hanukah', 'chanukkah', 'menorah'], from(hanukkah, 8)),
]
export const holiday = (key: string | null) => HOLIDAYS.find((h) => h.key === key)

/** The year whose decorations are up on a day, if they are. A season can run past New Year's, or start before it. */
export const seasonOn = (h: Holiday, day: number) =>
  [yearOf(day) - 1, yearOf(day), yearOf(day) + 1].find((y) => { const [first, last] = (h.season ?? h.days)(y); return first <= day && day <= last })
/** What is on, the one that ends soonest first. When two end together, the shorter one. */
export const onNow = (day: number): Holiday[] =>
  HOLIDAYS.flatMap((h) => { const year = h.season && seasonOn(h, day); return year === undefined ? [] : [{ h, span: h.season!(year) }] })
    .sort((a, b) => a.span[1] - b.span[1] || b.span[0] - a.span[0]).map((x) => x.h)
/**
 * What goes up without being asked: the holiday whose own day it is, or the season's greetings on the days between them. A
 * holiday of one day comes before one that lasts a week, and any two alike take turns, a day each. A Jewish holiday runs
 * from sundown to sundown. On a solemn day nothing goes up. The three without a season never do, only by their commands.
 */
export function onItsOwn(t: number): Holiday | null {
  const day = today(t), evening = t >= sunTimes(middayOf(day))[1] ? 1 : 0
  const on = HOLIDAYS.flatMap((h) => {
    const at = h.group === 'jewish' ? day + evening : day
    const span = h.season && [-1, 0, 1].map((n) => h.days(yearOf(day) + n)).find(([first, last]) => first - (h.eve ? 1 : 0) <= at && at <= last)
    return span ? [{ h, single: span[0] === span[1] }] : []
  })
  if (on.some(({ h }) => h.solemn)) return null
  const named = on.filter(({ h }) => h.key !== 'greetings'), single = named.filter((x) => x.single)
  const best = single.length ? single : named.length ? named : on
  return best.length ? best[day % best.length].h : null
}
/** The next one to go up by itself after a day when nothing does, and which day that is. */
export function nextUp(t: number): [Holiday, number] {
  for (let day = today(t) + 1; ; day++) { const h = onItsOwn(middayOf(day)); if (h) return [h, day] }
}

/** What /festive puts up: whatever is on, or else the next one coming. */
export function inSeason(day: number): Holiday[] {
  const up = onNow(day)
  if (up.length) return up
  const next = HOLIDAYS.flatMap((h) => (h.season ? [yearOf(day), yearOf(day) + 1].map((y) => ({ h, start: h.season!(y)[0] })) : []))
  return [next.filter((x) => x.start > day).sort((a, b) => a.start - b.start)[0].h]
}

/** What else a reader can type, none of it a holiday: a show that plays once (components/Festive.tsx has each one's file), or a hat for the site's mark (components/HatTip.tsx). */
export const EXTRAS = {
  tomcat: ['tomcat', 'f14', 'f14tomcat', 'grumman', 'grummanmemorialpark', 'topgun', 'f16tomcat'], // the last is what one resident called it
  snow: ['snow', 'letitsnow', 'snowing', 'snowfall', 'snowflake', 'snowflakes', 'snowday'],
  midnight: ['midnight', 'balldrop', 'theballdrop', 'droptheball', 'countdown', 'nye', 'newyearseve', 'timessquare'],
  duck: ['duck', 'bigduck', 'thebigduck', 'quack', 'egg', 'easteregg', 'eastereggs'],
  history: ['history', 'historicalsociety', 'suffolkcountyhistoricalsociety', 'riverheadhistoricalsociety', 'tophat', 'hat', 'hatsoff'],
  chamber: ['chamber', 'chamberofcommerce', 'riverheadchamber', 'riverheadchamberofcommerce', 'boatrace', 'cardboardboatrace', 'captain'],
  // The Town Board, the Supervisor first (components/BoardShow.tsx).
  halpin: ['halpin', 'jerryhalpin', 'supervisorhalpin', 'supervisor', 'gavel'],
  kern: ['kern', 'robertkern', 'bobkern', 'steamroller', 'steamrollerart'],
  merrifield: ['merrifield', 'denisemerrifield', 'pumpkin', 'pumpkinsmash'],
  rothwell: ['rothwell', 'kennethrothwell', 'kenrothwell', 'ambulance'],
  waski: ['waski', 'joannwaski', 'litter', 'litterpickup', 'cleanup', 'cleanupday'],
}
export type Extra = keyof typeof EXTRAS
export const isExtra = (command: string): command is Extra => command in EXTRAS
/** The last day of each Town Board member's term, from public/data/office-terms.json (scripts/verify-holidays.mjs compares them). After it, their command is an ordinary search. */
const SERVES: Partial<Record<Extra, string>> = { halpin: '2028-12-31', kern: '2028-12-31', merrifield: '2027-12-31', rothwell: '2028-12-31', waski: '2027-12-31' }
export const serves = (key: Extra, day = today()) => { const last = SERVES[key]; return !last || day <= dayOf(last) }
/** What a reader typed, if it is one of these: a holiday, "festive" for whatever is in season, or one of the extras. Anything else is a search. */
export function commandOf(typed: string): HolidayKey | 'festive' | Extra | null {
  if (!typed.trim().startsWith('/')) return null
  const word = typed.toLowerCase().normalize('NFD').replace(/ł/g, 'l').replace(/[^a-z0-9]/g, '')
  const extra = (Object.keys(EXTRAS) as Extra[]).find((k) => EXTRAS[k].includes(word) && serves(k))
  if (extra) return extra
  return ['festive', 'holiday', 'holidays'].includes(word) ? 'festive' : HOLIDAYS.find((h) => h.commands.includes(word))?.key ?? null
}
