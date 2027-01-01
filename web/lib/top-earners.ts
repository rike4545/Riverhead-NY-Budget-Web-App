// Who the Town paid the most (/top-earners/): the measures Newsday's yearly
// analysis of Long Island town payrolls uses, for Riverhead, from the Town's own
// Gross Earnings reports. Built by etl/build_top_earners.py from the committed
// payroll files; scripts/verify-top-earners.mjs recounts it from them.
//
// NEWSDAY holds the figures the page sets Riverhead beside, from Newsday's
// December 2026 story, each with the sentence it comes from
// (public/data/payroll/newsday-2025.json, hand-entered and checked by the same
// script). They are Newsday's analysis, not an official record, and the page
// says so wherever it uses them.

import data from '../public/data/payroll/top-earners.json'
import newsday from '../public/data/payroll/newsday-2025.json'

export type Thresholds = { '100000': number; '200000': number; '300000': number }
export type Year = {
  year: number
  paid: number
  gross: number
  regular: number
  overtime: number
  buyouts: number
  over: Thresholds
  /** People whose job that year (the longer one, if they changed) has a police title. */
  police: { paid: number; over: Thresholds; overtime: number; gross: number } | null
  /** Everyone paid in the Police Department's units, civilians and part-timers included; null before 2022. */
  policeDept: PoliceDept | null
}
export type PoliceDept = {
  paid: number
  civilians: number
  partTime: number
  gross: number
  regular: number
  overtime: number
  buyouts: number
  holiday: number
  longevity: number
  stipend: number
  retro: number
  over200k: number
  /** Full-time officers of every rank: police titles outside the part-time pay class. Everyone else outside it is a civilian. */
  fullTime: { paid: number; gross: number; left: number }
}
export type Person = {
  name: string
  /** Every job the person held that year, as /payroll/ has them. */
  title: string
  /** The one held longest. */
  job: string
  department: string
  gross: number
  regular: number
  overtime: number
  buyouts: number
  other: number
  police: boolean
  /** No longer on staff when the report was made. */
  left: boolean
}
export type TopEarners = {
  source: { title: string; url: string }
  latest: number
  years: Year[]
  top: Person[]
  topOvertime: Person[]
  topBuyouts: Person[]
  over200kLeft: number
}

export const TOP_EARNERS = data as unknown as TopEarners

type Figure = { value: number; text: string; quote: string }
export type Newsday = {
  publisher: string
  headline: string
  updated: string
  url: string
  year: number
  quotes: Record<string, string>
  figures: Record<
    | 'employees' | 'pay' | 'payChangePct' | 'overtime' | 'overtimeChangePct' | 'over200k' | 'over200kPrior' | 'over200k2020'
    | 'police200k' | 'over300k' | 'topFloor' | 'policePay' | 'policePayPrior' | 'policePayChangePct'
    | 'riverheadPoliceAverage' | 'nextPoliceAverage' | 'riverheadOfficers' | 'overCap',
    Figure
  >
}

export const NEWSDAY = newsday as unknown as Newsday

/** A quoted sentence from the story; throws on a missing key so a renamed one fails the build. */
export function newsdayQuote(key: string): string {
  const q = NEWSDAY.quotes[key]
  if (!q) throw new Error(`top-earners: no Newsday quote "${key}" in newsday-2025.json`)
  return q
}
