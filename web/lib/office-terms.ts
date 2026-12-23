// Who holds each elected Town office, and until when.
//
// public/data/office-terms.json is the one place the site keeps terms: every
// Town Board term since January 2015 and the current term of every other elected
// Town official, entered by hand with its sources. etl/test_office_terms.py
// checks the dates, and etl/build_board_attendance.py counts attendance by them.

import data from '../public/data/office-terms.json'

export type Term = {
  last: string
  name: string
  office: keyof typeof data.offices
  /** The general election that filled the seat, or the day the Board filled a vacancy. */
  elected?: string
  appointed?: string
  starts: string
  ends: string
  /** When the term would have ended, for a member who resigned. */
  wouldEnd?: string
  /** One year short, under the even-year election law. */
  shortened?: boolean
  /** The County hasn't certified the count. */
  unofficial?: boolean
  note?: string
  sources: string[]
}
export type Office = { title: string; seats: number; years: number; sources: string[] }
export type Source = { label: string; url: string }

export const TERMS = data.terms as Term[]
export const OFFICES = data.offices as Record<Term['office'], Office>
export const TERM_SOURCES = data.sources as Record<string, Source>
export const EVEN_YEAR = data.evenYear
export const IN_OFFICE = data.inOffice
export const TERMS_CHECKED = data.checked

/** The day this build was made, in Riverhead. Every deploy rebuilds the pages, so "in office" means as of the last one. */
export const BUILT = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })

const ORDER = Object.keys(OFFICES)
/** Everyone in office on a day: the Supervisor, the Council, then the other offices. */
export const inOffice = (on: string = BUILT) =>
  TERMS.filter((t) => t.starts <= on && on <= t.ends).sort((a, b) => ORDER.indexOf(a.office) - ORDER.indexOf(b.office))

/** A second term already won, for someone re-elected before the current one ends. */
export const nextTerm = (t: Term) => TERMS.find((n) => n.last === t.last && n.office === t.office && n.starts > t.ends)

export const termYears = (t: Term) => Number(t.ends.slice(0, 4)) - Number(t.starts.slice(0, 4)) + 1

/** The Tuesday after the first Monday in November of the term's last year, when the seat is next on the ballot. */
export function ballotDay(t: Term): string {
  const year = Number(t.ends.slice(0, 4))
  const first = new Date(Date.UTC(year, 10, 1)).getUTCDay()
  return `${year}-11-${String(((8 - first) % 7) + 2).padStart(2, '0')}`
}

/** When someone first joined the Board ("2010-01"), which can be before the terms listed here. */
export const boardSince = (last: string) =>
  (data.boardSince as Record<string, string>)[last]
  ?? TERMS.filter((t) => t.last === last && (t.office === 'supervisor' || t.office === 'council')).map((t) => t.starts.slice(0, 7)).sort()[0]

export type BoardYears = { office: 'supervisor' | 'council'; from: string; to: string }
/** The Town Board seats someone has held, latest first, with the years served in each: "2010" to "2020". */
export function boardYears(last: string): BoardYears[] {
  const held: BoardYears[] = []
  const terms = TERMS.filter((t) => t.last === last && (t.office === 'supervisor' || t.office === 'council') && t.starts <= BUILT)
  for (const t of terms.sort((a, b) => b.starts.localeCompare(a.starts))) {
    const latest = held.at(-1)
    if (latest?.office === t.office) latest.from = t.starts.slice(0, 4)
    else held.push({ office: t.office as BoardYears['office'], from: t.starts.slice(0, 4), to: t.ends.slice(0, 4) })
  }
  // The terms start in 2015; boardSince knows who was already there.
  if (held.length) held.at(-1)!.from = boardSince(last).slice(0, 4)
  return held
}
/** "Supervisor 2024–2025 and council member 2016–2023". */
export const boardYearsText = (last: string) =>
  boardYears(last)
    .map((h) => `${h.office === 'supervisor' ? 'Supervisor' : 'council member'} ${h.from === h.to ? h.from : `${h.from}–${h.to}`}`)
    .join(' and ')

export const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
export const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export const monthYear = (iso: string) => new Date(`${iso.slice(0, 7)}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
/** A small number in words, the way a sentence wants it. */
export const count = (n: number) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n)
