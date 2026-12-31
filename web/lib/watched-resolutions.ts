// How the Town Board voted on the resolutions hand-written pages depend on.
//
// etl/resolve_watched.py fills public/data/watched-resolutions.json from the
// parsed meeting records after every meeting sync (sync-meetings.yml), so a page
// that reads its status here changes when the Board votes, with no one editing
// it. scripts/verify-watched-resolutions.mjs checks the file against the meeting
// data and that each page shows the status it should.

import data from '../public/data/watched-resolutions.json'

/** "mixed": an item for a set of resolutions that went different ways. */
export type WatchStatus = 'pending' | 'adopted' | 'tabled' | 'failed' | 'mixed'

export type Watched = {
  id: string
  meetingDate: string
  agendaItem: string
  match: string
  pages: string[]
  followUps: string[]
  status: WatchStatus
  number: string | null
  title: string | null
  voteTag: string | null
  ayes: number | null
  nays: number | null
  note: string | null
  /** For an item that covers a set of resolutions, such as the January salary lists: each one the meeting's record has. */
  each?: { number: string | null; title: string | null; status: Exclude<WatchStatus, 'mixed'> }[]
}

const items = data.items as Watched[]

export function watched(id: string): Watched {
  const w = items.find((i) => i.id === id)
  if (!w) throw new Error(`watched-resolutions: no item "${id}"; add it to etl/data/watched-resolutions.json`)
  return w
}

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

/** True once the meeting day is over (the site is rebuilt after every meeting sync). */
const meetingPassed = (w: Watched) => new Date().toISOString().slice(0, 10) > w.meetingDate

/** True while the record has the votes on some of a set of resolutions and not yet the others. */
export const isPartly = (w: Watched) => w.status === 'pending' && (w.each ?? []).some((r) => r.status !== 'pending')

/** "Resolutions 2027-8 to 2027-15" when the numbers run on, or the list of them. */
function numbered(each: NonNullable<Watched['each']>): string {
  const nums = each.map((r) => r.number).filter((n): n is string => n !== null)
  const last = nums.map((n) => Number(n.split('-')[1]))
  if (nums.length < 2) return nums.length ? `Resolution ${nums[0]}` : ''
  return last.every((n, i) => i === 0 || n === last[i - 1] + 1) ? `Resolutions ${nums[0]} to ${nums[nums.length - 1]}` : `Resolutions ${nums.join(', ')}`
}

/** The vote in words, for the end of a sentence: "approved by the Town Board on November 17, 2026 (Resolution 2026-1001, unanimously)". */
export function statusPhrase(w: Watched): string {
  const how = w.voteTag === 'unanimous' ? ', unanimously' : w.ayes != null && w.nays != null ? `, ${w.ayes}–${w.nays}` : ''
  const res = w.number ? ` (Resolution ${w.number}${how})` : w.each?.length ? ` (${numbered(w.each)})` : ''
  switch (w.status) {
    case 'adopted': return `approved by the Town Board on ${longDate(w.meetingDate)}${res}`
    case 'tabled': return `tabled by the Town Board on ${longDate(w.meetingDate)}${res}`
    case 'failed': return `not approved by the Town Board on ${longDate(w.meetingDate)}${res}`
    case 'mixed': {
      const not = w.each!.filter((r) => r.status !== 'adopted')
      return `voted on one at a time on ${longDate(w.meetingDate)}: ${w.each!.length - not.length} of ${w.each!.length} were approved by the Town Board. Not approved: ${not
        .map((r) => `${r.title} (${[r.number && `Resolution ${r.number}`, r.status === 'tabled' && 'tabled'].filter(Boolean).join(', ')})`).join('; ')}`
    }
    // The agenda numbers a resolution before the vote, so a pending one can
    // still be found by its number in the minutes later. Once the meeting has
    // passed, "not yet voted on" may be untrue: the minutes may simply not be
    // out yet, so say only what the record shows.
    default: {
      if (isPartly(w)) {
        const count = (...s: WatchStatus[]) => w.each!.filter((r) => s.includes(r.status)).length
        const said = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`
        const not = count('tabled', 'failed')
        return `only partly in the published record: of ${w.each!.length} on the Town Board’s ${longDate(w.meetingDate)} agenda, ${said(count('adopted'), 'was', 'were')} approved, ${not ? `${said(not, 'was', 'were')} not, ` : ''}and ${said(count('pending'), 'has', 'have')} no vote recorded yet`
      }
      const num = w.number ? ` (Resolution ${w.number})` : ''
      return meetingPassed(w)
        ? `on the Town Board’s ${longDate(w.meetingDate)} agenda${num}, with no vote in the published record yet`
        : `proposed, not yet voted on${num}`
    }
  }
}

export const isDecided = (w: Watched) => w.status !== 'pending'

/** statusPhrase with its verb: "is proposed, not yet voted on", then "was approved by the Town Board on ...". `many` for a set of things. */
export const statusWithVerb = (w: Watched, many = false) => `${isDecided(w) ? (many ? 'were' : 'was') : many ? 'are' : 'is'} ${statusPhrase(w)}`

/** Before the meeting, the Board "votes"; after it, with or without a published result, it "voted" or had the item on its agenda. */
export const isAhead = (w: Watched) => w.status === 'pending' && !isPartly(w) && !meetingPassed(w)
