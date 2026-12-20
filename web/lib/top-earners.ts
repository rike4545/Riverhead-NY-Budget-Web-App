// Who the Town paid the most (/top-earners/): the measures Newsday's yearly
// analysis of Long Island town payrolls uses, for Riverhead, from the Town's own
// Gross Earnings reports. Built by etl/build_top_earners.py from the committed
// payroll files; scripts/verify-top-earners.mjs recounts it from them.

import data from '../public/data/payroll/top-earners.json'

export type Thresholds = { '100000': number; '200000': number; '300000': number }
export type Year = {
  year: number
  paid: number
  gross: number
  regular: number
  overtime: number
  buyouts: number
  over: Thresholds
  police: { paid: number; over: Thresholds; overtime: number; gross: number } | null
}
export type Person = {
  name: string
  title: string
  department: string
  status: string
  gross: number
  regular: number
  overtime: number
  buyouts: number
  other: number
  police: boolean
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

// The story this page answers for Riverhead. Linked, not quoted: its figures
// for other towns aren't reproduced here.
export const NEWSDAY = {
  label: 'Newsday: Long Island town payroll data, 2025',
  url: 'https://www.newsday.com/long-island/towns/newsday-towns-payroll-2025-data-mh6sv54q',
}
