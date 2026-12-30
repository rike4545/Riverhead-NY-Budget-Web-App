// "Adjust for inflation": what an earlier year's dollars come to at today's prices.
//
// The index is the Consumer Price Index for the New York area, which includes Suffolk County, as a yearly average
// (public/data/price-index.json, kept current by etl/fetch_price_index.py). An amount is multiplied by the rise in the
// index from its own year to BASE_YEAR. An amount of BASE_YEAR or later is left alone: it is in today's dollars already,
// or in the dollars of a year whose prices nobody knows yet.
//
// This file does the arithmetic and the wording. Which amounts belong to which year is worked out in lib/inflation-find.ts.
import data from '../public/data/price-index.json'

type YearPrices = { index: number; months: number; through: number }
const YEARS = data.years as Record<string, YearPrices>
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** The year whose dollars every adjusted amount is put in: the latest with at least six months of prices. */
export const BASE_YEAR: number = data.base
export const FIRST_YEAR = Math.min(...Object.keys(YEARS).map(Number))
export const TODAYS = `${BASE_YEAR} dollars`

export const PRICE_INDEX = {
  title: data.title,
  series: data.series,
  source: data.source,
  url: data.url,
  retrieved: data.retrieved,
  /** "the average of January to November", or "the yearly average" once the year is over. */
  base: YEARS[BASE_YEAR].through === 12 ? 'the yearly average' : `the average of January to ${MONTHS[YEARS[BASE_YEAR].through - 1]}, the latest month published`,
}

/** How many of BASE_YEAR's dollars one of `year`'s comes to. Null from BASE_YEAR on, and before the index starts. */
export function factor(year: number): number | null {
  const then = YEARS[year]
  return then && year < BASE_YEAR ? YEARS[BASE_YEAR].index / then.index : null
}
export const canAdjust = (year: number | null | undefined): year is number => year != null && factor(year) !== null

/** An amount in BASE_YEAR's dollars, or as it was when its year can't be adjusted. */
export const adjust = (amount: number, year: number | null) => amount * (year == null ? 1 : (factor(year) ?? 1))

/** Every match of a pattern in a text. */
const matches = (text: string, pattern: RegExp) => Array.from(text.matchAll(pattern))

/** An amount as the site writes it: "$41,203,117", "$41.2 million", "$1.4M", "$29.50". The sign stays outside it. */
export const AMOUNT = /\$((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(\s?(?:million|billion|thousand)\b|[MBK]\b)?/g
const UNIT: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9, K: 1e3, M: 1e6, B: 1e9 }

/** Four figures at most. The index has no more to give, and the extra ones would look like a record. */
const four = (n: number) => Number(n.toPrecision(4))
const plain = (n: number, places = 0) => n.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places })

function write(value: number, digits: string, unit: string) {
  if (unit) {
    const places = Math.max(digits.split('.')[1]?.length ?? 0, value < 10 ? 1 : 0)
    return `$${plain(value, Math.min(places, 2))}${unit}`
  }
  if (value < 100 && digits.includes('.')) return `$${plain(value, 2)}`
  return `$${plain(Math.round(four(value)))}`
}

/** The same words with every amount in BASE_YEAR's dollars: "$1.2M of $3M" becomes "$1.6M of $3.9M". Null when there is nothing to change. */
export function inTodays(text: string, year: number | null): string | null {
  if (!canAdjust(year)) return null
  let changed = false
  const found = matches(text, AMOUNT)
  let n = 0
  const out = text.replace(AMOUNT, (all, digits: string, unit = '') => {
    const next = found[++n]
    let value = Number(digits.replace(/,/g, '')) * (UNIT[unit.trim()] ?? 1)
    // "$1.2 to $1.5 million": the first amount is in millions too.
    let own = unit
    if (!unit && next?.[2] && value < 1000 && /^\s?(?:–|-|to)\s?$/.test(text.slice(found[n - 1].index! + all.length, next.index))) {
      value *= UNIT[next[2].trim()]
      own = 'range'
    }
    if (!value) return all
    changed = true
    const now = value * factor(year)!
    if (own === 'range') return `$${plain(now / UNIT[next[2].trim()], Math.max(digits.split('.')[1]?.length ?? 0, 1))}`
    return write(unit ? now / UNIT[unit.trim()] : now, digits, unit)
  })
  return changed ? out : null
}

// ---- Years in words

const YEAR = '((?:19|20)\\d\\d)'
/** What looks like a year and isn't one: a resolution's number, a law's, a page or an amount. */
const NOT_A_YEAR = [
  /\b(?:19|20)\d\d-\d{2,4}\b(?!-\d)/g, // Resolution 2026-642 (a date, 2026-07-21, stays)
  /\b(?:Resolution|Res\.?|Local Law|Chapter|Statement|Opinion|No\.|L\.)\s?(?:No\. ?)?[\d-]+ (?:of|\/) ?(?:19|20)\d\d\b/gi, // Resolution 918 of 2011
  /\b(?:Series|Contract|Agreement|Law|Act|Code|Referendum|bonds?|notes?|vehicles?|model) \(? ?(?:of )?(?:19|20)\d\d\b/gi, // the 2018 bonds, whenever the amount is from
  /\b(?!FY)(?:[A-Z]{1,2}\d{0,2}|functions?|accounts?|codes?|line) ?(?:19|20)\d\d\b/g, // account codes run from 1010 to 9990: "A01 1989"
  /\b(?:19|20)\d\d (?:Series|Bonds?|refunding|contract|agreement|referendum|law|rules|census|Census)\b/g, // named for the year they began in
  /[$#]\s?[\d,.]+/g,
  /\b\d[\d,]*,\d{3}\b/g,
]
/** The years a text names, each once. */
export function yearsIn(text: string): number[] {
  const kept = NOT_A_YEAR.reduce((t, not) => t.replace(not, ' '), text)
  const years = matches(kept, new RegExp(`(?:^|[^\\d.])${YEAR}(?!\\d)`, 'g')).map((m) => +m[1])
  // "2024–25" and "2025/26" are two years.
  for (const m of matches(kept, /(?:^|\D)((?:19|20)\d\d)[–/](\d\d)(?!\d)/g)) years.push(Math.floor(+m[1] / 100) * 100 + +m[2])
  return years.filter((y, i) => years.indexOf(y) === i)
}

/** Words that make a figure something other than one year's dollars: a change between years, a rate, or an assessed value. */
const NOT_ONE_YEAR = /\b(?:from (?:19|20)\d\d|change[sd]?|growth|grew|rose|fell|rise|gain|increase|decrease|more (?:a|than|by)|less (?:a|than)|below|above|compared|versus|vs\.?|since|pace|carry|cumulative|running|average annual|a year by|per \$1,000|rates?|ratio|share|index|assessed|assessment|percent)\b|%/i

/** Whether a short line sets one year against another, or gives a change: "up $1.9M from 2025". */
export const compares = (text: string, year: number) => yearsIn(text).some((y) => y !== year) || /\b(?:up|down|more|less|change|rose|fell|grew|growth)\b/i.test(text)

/** The one year a heading, a row's name or a tile's words put its dollars in, or null. */
export function yearOf(label: string): number | null {
  if (NOT_ONE_YEAR.test(label)) return null
  const years = yearsIn(label)
  return years.length === 1 ? years[0] : null
}

/** The year of a row's name: "2019", "2019 (audited)", "Dec 31, 2024", "2025-07-21", "Cash at the end of 2025". Not a sentence with a year in it, nor an account ("1989 Other general government"). */
export function yearOfRow(label: string): number | null {
  const text = label.trim()
  const starts = new RegExp(`^(?:FY ?|Fiscal year )?${YEAR}(?:-\\d\\d-\\d\\d)?(?= ?$| ?[\\n(:,;*†]| [·—–] | (?:adopted|actual|audited|budget|tentative|preliminary|estimate|to (?:January|February|March|April|May|June|July|August|September|October|November|December))\\b)`, 'i').exec(text)
  if (starts) return yearsIn(text.split('\n')[0]).length === 1 ? +starts[1] : null
  if (text.length > 60 || NOT_ONE_YEAR.test(text)) return null
  const ends = new RegExp(`(?:^|\\b(?:end of|as of|at|on|,)\\s)(?:[A-Z][a-z]{2,8}\\.? \\d{1,2}, )?${YEAR}$`).exec(text)
  return ends && yearsIn(text).length === 1 ? +ends[1] : null
}

// ---- Sentences

const MONTH = '(?:Jan(?:uary|\\.)?|Feb(?:ruary|\\.)?|Mar(?:ch|\\.)?|Apr(?:il|\\.)?|May|June?|July?|Aug(?:ust|\\.)?|Sept?(?:ember|\\.)?|Oct(?:ober|\\.)?|Nov(?:ember|\\.)?|Dec(?:ember|\\.)?)'
const MONEY = '\\$(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:\\s?(?:million|billion|thousand)\\b|[MBK]\\b)?'
/** "$2,500 in 1989", "$33.3 million at the end of 2025", "$480,000 (2024)", "$2 million in the 2024 budget". */
const AFTER = new RegExp(
  `(${MONEY})(?: \\((?:FY ?)?${YEAR}\\)|,? (?:in|for|during|at the end of|at year-end|as of|on|at)(?: the)?(?: fiscal year| (?:end|start) of)? (?:${MONTH} (?:\\d{1,2}, )?)?${YEAR}(?![\\d–/]|-\\d| (?:dollars|Series|bonds?|refunding|contract|agreement|law)))`,
  'g',
)
/** "In 2019, the Town …" and "2021: the Town bought …": the whole sentence is about that year, if it names no other. */
const STARTS = new RegExp(`^(?:In|During|For|At the end of|By the end of)(?: fiscal year)? (?:${MONTH} (?:\\d{1,2}, )?)?${YEAR}\\b|^${YEAR}(?:’s|'s|:)`)
const ANOTHER_TIME = /\b(?:since|until|till|now|today|currently|this year|next year|later|before|after|would|will|could|should|by then|a year|per year|each year|yearly|annually|over the|through|from (?:19|20)\d\d)\b/i

export type SaidAmount = { amount: string; year: number; now: string }

/** The amounts in a passage that say their own year, with what each comes to today. Any doubt leaves an amount out. */
export function amountsSaid(passage: string): SaidAmount[] {
  const found: SaidAmount[] = []
  const add = (amount: string, year: number) => {
    const now = inTodays(amount, year)
    if (now && !found.some((f) => f.amount === amount && f.year === year)) found.push({ amount, year, now })
  }
  for (const sentence of passage.replace(/([.;?!]["”’)]?)\s+(?=["“(A-Z0-9])/g, '$1\n').split(/\n+/)) {
    if (!sentence.includes('$')) continue
    const start = STARTS.exec(sentence.trim())
    if (start && yearsIn(sentence).length === 1 && !ANOTHER_TIME.test(sentence) && !NOT_ONE_YEAR.test(sentence)) {
      for (const m of matches(sentence, new RegExp(MONEY, 'g'))) add(m[0], +(start[1] ?? start[2]))
      continue
    }
    for (const m of matches(sentence, AFTER)) if (!/per \$1,000/.test(sentence)) add(m[1], +(m[2] ?? m[3]))
  }
  return found
}

/** The line put under a passage: "In 2026 dollars: $2,500 in 1989 is about $6,897." */
export function lineFor(said: SaidAmount[]): string | null {
  if (!said.length) return null
  return `In ${TODAYS}: ${said.map((s) => `${s.amount} in ${s.year} is about ${s.now}`).join('; ')}.`
}
