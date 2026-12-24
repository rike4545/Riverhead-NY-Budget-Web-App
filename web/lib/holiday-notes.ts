// What the note says about each holiday behind /festive (components/FestiveDecorations.tsx). It is fetched with the
// drawings, so none of this weighs on a page until someone asks for them.
//
// Where the facts about Riverhead and its communities come from, all read December 23, 2026:
// - Polish Town: the Town's own page. The hamlets: "Hamlet Areas" in the Town's 2024 Comprehensive Plan Update.
// - Languages and ancestries: the Census Bureau's survey, in public/data/communities.json.
// - The Ukrainian church, the Kwanzaa and Diwali celebrations: RiverheadLOCAL, linked from each note.
// - Kwanzaa's candles, greeting and seven principles: officialkwanzaawebsite.org.
// - Temple Israel's beginnings: the State historic marker program, William G. Pomeroy Foundation.
// - Calverton National Cemetery: the Department of Veterans Affairs; the Town's plan and the County's districts put it in the Town.
// - The federal holidays' names and the day offices close: 5 U.S.C. 6103 and the Office of Personnel Management.
import communities from '../public/data/communities.json'
import { diwali, holiday, isoOf, seasonOn, weekday, yearOf, type Holiday, type HolidayKey } from './holidays'

const say = (day: number, parts: Intl.DateTimeFormatOptions) => new Date(`${isoOf(day)}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...parts })
const monthDay = (day: number) => say(day, { month: 'long', day: 'numeric' })
const full = (day: number) => say(day, { weekday: 'long', month: 'long', day: 'numeric' })
const withYear = (day: number) => say(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

type Note = {
  greeting: string
  /** The greeting's language, when it is not English, so a screen reader says it properly. */
  lang?: string
  /** A sentence or two on the holiday in Riverhead, and where that comes from. */
  about?: string
  source?: [words: string, href: string]
}
const inRiverhead = 'https://riverheadlocal.com'
/** To the nearest hundred: it is a survey's estimate. */
const spanish = (Math.round(communities.languagesAtHome.spanish.estimate / 100) * 100).toLocaleString('en-US')
const temple: Pick<Note, 'about' | 'source'> = {
  about: 'Temple Israel of Riverhead began in 1911 as the Brotherhood of Jews of Riverhead.',
  source: ['Its historic marker', 'https://www.wgpfoundation.org/historic-markers/former-synagogue-2/'],
}
const cemetery: Pick<Note, 'about' | 'source'> = {
  about: 'Calverton National Cemetery is in the Town of Riverhead.',
  source: ['Visiting the cemetery', 'https://www.cem.va.gov/cems/nchp/calverton.asp'],
}
export const NOTES: Record<HolidayKey, Note> = {
  greetings: {
    greeting: 'Season’s greetings, Riverhead.',
    about: 'On the string: a Polish paper star, a Central American poinsettia, a German straw star, an Irish window candle, an Italian stocking for La Befana, a Norwegian woven heart, a dreidel and a Ukrainian sheaf of wheat.',
  },
  'polish-town': {
    greeting: 'Wesołych Świąt!', lang: 'pl',
    about: 'Polish Town is about 15 blocks around Pulaski Street, settled by Polish immigrants at the turn of the 20th century. St. Isidore’s Church, Riverhead Polish Hall and the Polish Town Civic Association look after its heritage.',
    source: ['The Town’s history of Polish Town', 'https://www.townofriverheadny.gov/179/Polish-Town-USA'],
  },
  navidad: {
    greeting: '¡Feliz Navidad!', lang: 'es',
    about: `About ${spanish} people in the Town speak Spanish at home, more than any language but English.`,
    source: ['Census Bureau survey, 2020 to 2024', communities.source.url],
  },
  ukrainian: {
    greeting: 'З Різдвом Христовим!', lang: 'uk',
    about: 'St. John the Baptist Ukrainian Catholic Church, on Pond View Road in Riverhead, held its first service in December 1924. Its services are sung mostly in Ukrainian.',
    source: ['The church at 100, from RiverheadLOCAL', `${inRiverhead}/2024/04/25/a-home-for-ukrainians-on-eastern-long-island-riverhead-church-turns-100/`],
  },
  kwanzaa: {
    greeting: 'Heri za Kwanzaa!', lang: 'sw',
    about: 'The African American Educational & Cultural Festival, based in Riverhead, has marked all seven days with its Spirit of Kwanzaa celebration.',
    source: ['About the celebration, from RiverheadLOCAL', `${inRiverhead}/2021/12/26/heri-za-kwanzaa-local-group-to-host-virtual-celebration-of-the-seven-day-festival/`],
  },
  diwali: {
    greeting: 'Happy Diwali.',
    about: 'The Indian Network of Eastern Long Island has celebrated the festival of lights in Riverhead.',
    source: ['The celebration, from RiverheadLOCAL', `${inRiverhead}/2015/11/22/east-end-residents-celebrate-diwali-the-ancient-hindu-festival-of-lights/`],
  },
  'new-year': { greeting: 'Happy New Year.' },
  'mlk-day': { greeting: 'Honoring Dr. Martin Luther King Jr.' },
  'presidents-day': { greeting: 'Happy Presidents’ Day.', about: 'Federal law calls it Washington’s Birthday.' },
  'memorial-day': { greeting: 'Remembering those who died in military service.', ...cemetery },
  juneteenth: { greeting: 'Happy Juneteenth.', about: 'On June 19, 1865, people still held in slavery in Texas learned that they were free.' },
  'independence-day': { greeting: 'Happy Fourth of July.' },
  'labor-day': { greeting: 'Happy Labor Day.' },
  'columbus-day': { greeting: 'Happy Columbus Day.', about: 'Many people keep the same day as Indigenous Peoples’ Day.' },
  'veterans-day': { greeting: 'Thank you to everyone who served.', ...cemetery },
  thanksgiving: { greeting: 'Happy Thanksgiving.' },
  christmas: { greeting: 'Merry Christmas.' },
  'tu-bishvat': { greeting: 'Happy Tu BiShvat, the new year of the trees.', ...temple },
  purim: { greeting: 'Happy Purim.', ...temple },
  passover: { greeting: 'Happy Passover.', ...temple },
  'lag-baomer': { greeting: 'Happy Lag BaOmer.', ...temple },
  shavuot: { greeting: 'Happy Shavuot.', ...temple },
  'rosh-hashanah': { greeting: 'Shanah tovah: a good and sweet new year.', ...temple },
  'yom-kippur': { greeting: 'G’mar chatimah tovah: may you be sealed for a good year.', ...temple },
  sukkot: { greeting: 'Happy Sukkot.', ...temple },
  'simchat-torah': { greeting: 'Happy Simchat Torah.', ...temple },
  hanukkah: { greeting: 'Happy Hanukkah.', ...temple },
}

/**
 * "Happy holidays" for the communities of Riverhead. One for Spanish, one for each ancestry with its own language that
 * public/data/communities.json lists, most reported first, and Hebrew for Temple Israel's congregation. Swedish shares
 * Norwegian's. scripts/verify-holidays.mjs fails if the data gains an ancestry that has none.
 */
export const TONGUES: { lang: string; words: string; for: string[] }[] = [
  { lang: 'es', words: 'Felices fiestas', for: ['Spanish'] },
  { lang: 'ga', words: 'Beannachtaí an tSéasúir', for: ['Irish'] },
  { lang: 'de', words: 'Frohe Feiertage', for: ['German'] },
  { lang: 'it', words: 'Buone feste', for: ['Italian'] },
  { lang: 'pl', words: 'Wesołych Świąt', for: ['Polish'] },
  { lang: 'nl', words: 'Prettige feestdagen', for: ['Dutch'] },
  { lang: 'fr', words: 'Joyeuses fêtes', for: ['French'] },
  { lang: 'no', words: 'God jul', for: ['Norwegian', 'Swedish'] },
  { lang: 'ru', words: 'С праздниками', for: ['Russian'] },
  { lang: 'el', words: 'Καλές γιορτές', for: ['Greek'] },
  { lang: 'cs', words: 'Veselé Vánoce', for: ['Czech'] },
  { lang: 'uk', words: 'Веселих свят', for: ['Ukrainian'] },
  { lang: 'lt', words: 'Linksmų švenčių', for: ['Lithuanian'] },
  { lang: 'hy', words: 'Շնորհավոր Ամանոր և Սուրբ Ծնունդ', for: ['Armenian'] },
  { lang: 'he', words: 'חג שמח', for: ['Hebrew'] },
]
/** The Town's nine hamlet areas. Its plan counts Jamesport and South Jamesport as one. */
export const HAMLETS = ['Aquebogue', 'Baiting Hollow', 'Calverton', 'Jamesport', 'Laurel', 'Manorville', 'Northville', 'Riverhead', 'South Jamesport', 'Wading River']

/** Kwanzaa's seven days, each with its principle. */
export const PRINCIPLES = ['Umoja, unity', 'Kujichagulia, self-determination', 'Ujima, collective work and responsibility', 'Ujamaa, cooperative economics', 'Nia, purpose', 'Kuumba, creativity', 'Imani, faith']
const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']

/** Which day of a holiday it is, from 1, or 0 when it is not on. Hanukkah is counted in nights, from the evening it begins. */
function dayNumber(key: 'hanukkah' | 'kwanzaa', day: number): number {
  const h = holiday(key)!, year = seasonOn(h, day)
  if (year === undefined) return 0
  const n = day - h.days(year)[0] + (key === 'hanukkah' ? 2 : 1)
  return n > 8 ? 0 : n // the last day of Hanukkah is after its last night
}
/** How many candles are lit: one more each night of Hanukkah or day of Kwanzaa, and all of them at any other time. */
export const candles = (key: 'hanukkah' | 'kwanzaa', day: number) => dayNumber(key, day) || (key === 'hanukkah' ? 8 : 7)

const span = ([a, b]: [number, number]) => `from sundown on ${monthDay(a - 1)} to nightfall on ${monthDay(b)}`
function jewish(h: Holiday, day: number): string {
  const year = yearOf(day), up = seasonOn(h, day)
  if (up !== undefined) {
    const [a, b] = h.days(up), night = h.key === 'hanukkah' ? dayNumber('hanukkah', day) : 0
    if (night) return `Tonight is the ${NTH[night]} night: ${NUMBER[night]} ${night === 1 ? 'candle' : 'candles'}, and the shamash that lights ${night === 1 ? 'it' : 'them'}.`
    return `It ${day === a - 1 ? 'begins at sundown tonight' : `began at sundown on ${monthDay(a - 1)}`} and ends at nightfall ${day === b ? 'tonight' : `on ${monthDay(b)}`}.`
  }
  const [a, b] = h.days(year)
  if (day < a) return `In ${year} it runs ${span([a, b])}.`
  return `In ${year} it ran ${span([a, b])}. The next begins at sundown on ${say(h.days(year + 1)[0] - 1, { month: 'long', day: 'numeric', year: 'numeric' })}.`
}

/** A holiday on a Saturday closes federal offices the Friday before, and one on a Sunday the Monday after. */
export const officesClose = (on: number) => on + (weekday(on) === 6 ? -1 : weekday(on) === 0 ? 1 : 0)
function federal(h: Holiday, day: number): string {
  // Around New Year's, the one being kept can be in the year before or after this one.
  const year = seasonOn(h, day) ?? yearOf(day), [on] = h.days(year), closed = officesClose(on)
  const name = h.key === 'christmas' ? 'Christmas Day' : h.name
  const offices = closed !== on && day <= Math.max(on, closed) ? ` Federal offices close on ${full(closed)}.` : ''
  if (day === on) return `Today is ${name}.${offices}`
  if (day < on) return `${name} is ${full(on)}.${offices}`
  return `${name} was ${full(on)}.${offices} The next is ${withYear(h.days(year + 1)[0])}.`
}

function winter(h: Holiday, day: number): string {
  const year = yearOf(day), eve = h.days(seasonOn(h, day) ?? year)[0]
  switch (h.key) {
    case 'greetings': return `To everyone in ${HAMLETS.slice(0, -1).join(', ')} and ${HAMLETS[HAMLETS.length - 1]}.`
    case 'polish-town': return `That is “Merry Christmas” in Polish. Wigilia, the Christmas Eve supper, ${day <= eve ? 'is' : 'was'} ${full(eve)}.`
    case 'navidad': return 'Las Posadas runs from December 16 to 24, and Three Kings Day is January 6.'
    case 'ukrainian': return 'That is “Merry Christmas” in Ukrainian. The Christmas Eve supper, Sviat Vechir, is December 24, or January 6 by the old calendar.'
    case 'kwanzaa': {
      const n = dayNumber('kwanzaa', day)
      return n ? `Today is the ${NTH[n]} day, and its principle is ${PRINCIPLES[n - 1]}.` : 'It runs from December 26 to January 1, with a candle and a principle for each of its seven days.'
    }
    default: {
      const night = diwali(year), next = diwali(year + 1)
      if (day <= night + 2) return `Its main night is around ${full(night)}.`
      return `In ${year} its main night was around ${monthDay(night)}. The next is around ${say(next, { month: 'long', day: 'numeric', year: 'numeric' })}.`
    }
  }
}

/** A sentence or two on when a holiday falls, as of a day. */
export const when = (h: Holiday, day: number): string => ({ season: winter, federal, jewish })[h.group](h, day)

/** A holiday's dates in a year, short enough for a list: "Apr 2 to 9", "Sep 26 to Oct 2". */
export function datesIn(h: Holiday, year: number): string {
  const [a, b] = h.days(year), short = (day: number) => say(day, { month: 'short', day: 'numeric' })
  if (a === b) return short(a)
  return `${short(a)} to ${isoOf(a).slice(0, 7) === isoOf(b).slice(0, 7) ? say(b, { day: 'numeric' }) : short(b)}`
}
export const GROUPS: [Holiday['group'], (year: number) => string][] = [['season', () => 'For Riverhead’s communities'], ['federal', (y) => `Federal holidays, ${y}`], ['jewish', (y) => `Jewish holidays, ${y}`]]
