// How often each Town Board member missed votes and meetings (/board-attendance/).
//
// The figures are built by etl/build_board_attendance.py from the site's
// voting record, which is read from the Town's meeting minutes and rebuilt on
// every meeting sync. The quotes and sources a person had to read are in
// board-attendance-notes.ts. scripts/verify-board-attendance.mjs checks the
// quotes against the minutes and every figure against the voting record.

import data from '../public/data/board-attendance.json'

export { DEPUTY_2026, MINUTES_SAY, POL30, RULE_QUOTES, SOURCES } from './board-attendance-notes'

export type YearTotals = { meetings: number; missed: number; partly: number; votes: number; votesMissed: number }
export type Member = YearTotals & { last: string; name: string; title: string; byYear: Record<string, YearTotals> }
export type Absence = {
  date: string
  type: string
  resolutions: number
  missedAll: string[]
  missedSome: { last: string; missed: number; numbers?: string[] }[]
  rollCall?: Record<string, string>
}
export type Item = { date: string; number: string; title: string; result: string; missing: string[]; ayes: number }
export type Attendance = {
  from: string
  to: string
  meetings: number
  resolutions: number
  years: Record<string, { members: string[]; meetings: number; resolutions: number }>
  members: Member[]
  absences: Absence[]
  withoutVotes: { date: string; type: string; status: string }[]
  supervisorAbsent: string[]
  implications: { resolutions: number; withEmptySeat: number; threeVoting: number; bareMinimum: Item[]; couldHaveChanged: Item[]; failed: Item[] }
  notes: string[]
}

export const ATTENDANCE = data as unknown as Attendance

export const nameOf = (last: string) => ATTENDANCE.members.find((m) => m.last === last)?.name ?? last
