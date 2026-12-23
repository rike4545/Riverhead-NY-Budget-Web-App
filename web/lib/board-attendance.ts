// How often each Town Board member missed meetings and votes, by term and by
// year (/board-attendance/).
//
// The figures are built by etl/build_board_attendance.py from the minutes: the
// site's voting record since 2025, which is rebuilt on every meeting sync, and
// the minutes kept in etl/data/past-minutes back to 2015. Who served when is in
// lib/office-terms.ts. The quotes and sources a person had to read are in
// board-attendance-notes.ts. scripts/verify-board-attendance.mjs recounts every
// figure and checks the quotes against the minutes.

import data from '../public/data/board-attendance.json'
import { BUILT, TERMS, type Term } from './office-terms'

export { DEPUTY_2026, MINUTES_SAY, POL30, RULE_QUOTES, SOURCES } from './board-attendance-notes'

export type Totals = { meetings: number; missed: number; missedSpecial: number; partly: number; votes: number; votesMissed: number }
/** One letter for each of the year's meetings: p present, m missed part, a missed it, - not yet on the Board. */
export type YearRecord = Totals & { marks: string }
export type TermRecord = Totals & {
  last: string
  name: string
  office: Term['office']
  starts: string
  ends: string
  /** "partly": it began before the count does. "so far": it hasn't ended. */
  covers: 'whole' | 'partly' | 'so far'
  /** The first meeting of the term with recorded votes. */
  votesFrom: string | null
  byYear: Record<string, YearRecord>
}
export type Meeting = { date: string; type: string; votes: number | null; file?: number }
export type Absence = Meeting & { missedAll: string[]; missedSome: { last: string; missed: number; numbers?: string[] }[] }
export type Item = { date: string; number: string; missing: string[]; ayes: number; file?: number }
export type NotCounted = { date: string; type: string; why: 'no minutes' | 'agenda only' | 'attendance not recorded'; file?: number }

type Attendance = {
  since: string
  from: string
  to: string
  meetings: number
  years: Record<string, { meetings: Meeting[]; notCounted: NotCounted[]; board: string[] }>
  terms: TermRecord[]
  absences: Absence[]
  supervisorAbsent: { date: string; last: string }[]
  elsewhere: { date: string; last: string; status: 'Late' | 'Remote'; arrived?: string }[]
  conflicts: { date: string; last: string; numbers: string[]; votes: number; file?: number }[]
  implications: { from: string; resolutions: number; withEmptySeat: number; threeVoting: number; bareMinimum: Item[]; couldHaveChanged: Item[]; failed: Item[] }
  unlisted: { date: string; last: string }[]
  notes: string[]
}

export const ATTENDANCE = data as unknown as Attendance
export const YEARS = Object.keys(ATTENDANCE.years)

export const nameOf = (last: string) => TERMS.find((t) => t.last === last)?.name ?? last
export const termOf = (r: TermRecord) => TERMS.find((t) => t.last === r.last && t.office === r.office && t.starts === r.starts)!

/** A member's counted terms, newest first. */
export const recordsOf = (last: string) => ATTENDANCE.terms.filter((r) => r.last === last).sort((a, b) => b.starts.localeCompare(a.starts))
/** The record of the term someone is serving, once a meeting of it has minutes. */
export const recordNow = (last: string) => recordsOf(last).find((r) => r.starts <= BUILT && BUILT <= r.ends)
/** Everyone counted, the latest to serve first. */
export const MEMBERS = Array.from(new Set([...ATTENDANCE.terms].sort((a, b) => b.ends.localeCompare(a.ends) || b.starts.localeCompare(a.starts)).map((r) => r.last)))

export const totals = (records: TermRecord[]) => ({
  meetings: records.reduce((n, r) => n + r.meetings, 0),
  missed: records.reduce((n, r) => n + r.missed, 0),
})

/** The dates a member was away in one year of a term. */
export const datesAway = (r: TermRecord, year: string) => ATTENDANCE.years[year].meetings.filter((_, i) => r.byYear[year].marks[i] === 'a').map((m) => m.date)

/** The Town's own minutes for a meeting before the site's record begins. */
export const minutesUrl = (file: number) => `https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=${file},plainText=false)`
