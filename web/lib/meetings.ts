// Town Board voting record, extracted from official meeting records by
// etl/parse_meetings.py plus the conservative Agenda Packet vote fallback.
// The small index (meeting list + totals) is imported at build time; each
// meeting's full record is fetched at runtime.

import indexJson from '../public/data/meetings/index.json'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''

export function meetingUrl(slug: string): string {
  return `${base}/data/meetings/${slug}.json`
}

export type Vote = 'aye' | 'nay' | 'abstain' | 'absent'
export type ResolutionTag = 'unanimous' | 'split' | 'failed' | 'tabled'
export type OfficialRecordStatus =
  | 'minutes-published'
  | 'minutes-published-votes-pending'
  | 'minutes-published-vote-detail-omitted'
  | 'vote-record-parsed'
  | 'vote-record-parsed-resolution-documents-linked'

export type VoteSourceKind = 'minutes' | 'agenda-packet'

export type OfficialSourceFile = {
  fileId?: number | string
  type?: string
  name?: string
  fileName?: string
  title?: string
  sha256?: string
  bytes?: number
  pages?: number
  changedAt?: string
  sourceUrl?: string
  portalUrl?: string
  hasVoteSummary?: boolean
  hasVoteBlocks?: boolean
  voteBlockCount?: number
  revisionCount?: number
  resolutionNumbers?: string[]
  current?: boolean
}

export type OfficialRecord = {
  status: OfficialRecordStatus
  sourceVersionAt?: string | null
  minutes?: OfficialSourceFile | null
  votePacket?: OfficialSourceFile | null
  voteSourceKind?: VoteSourceKind | null
  voteSource?: OfficialSourceFile | null
  minutesRevisionCount: number
  resolutionSourceCount: number
  verifiedResolutionCount: number
  resolutionSources: OfficialSourceFile[]
}

export type Resolution = {
  seq: number
  number: string | null
  title: string
  result: string
  adopted: boolean
  tag: ResolutionTag
  ayesCount: number | null
  naysCount: number | null
  mover: string
  seconder: string
  votes: Record<string, Vote>
  officialDocumentVerified?: boolean
  officialDocumentFileIds?: Array<number | string>
  /** Set when the Town's minutes and its agenda packet print different outcomes, each in its own words. */
  recordConflict?: { minutes: string; packet: string }
}

// 'Unaffiliated': not enrolled in a party. Supervisor Halpin runs on the
// Democratic line but is not a registered Democrat; see MEMBER_PARTY in
// etl/parse_meetings.py for the sources.
export type Party = 'Democrat' | 'Republican' | 'Unaffiliated' | null
export type RosterMember = { last: string; name: string; title: string; party: Party }

export type MemberTally = {
  name: string
  title: string
  aye: number
  nay: number
  abstain: number
  absent: number
  moved: number
  seconded: number
}

export type MeetingStats = { total: number; unanimous: number; contested: number; failed: number; tabled: number }

// A resolution on the docket of a just-held meeting before a complete official
// vote source has been parsed. Older vote-less records can remain docket-only
// when the published Minutes omit the individual outcome detail.
export type DocketItem = {
  seq: number
  number: string
  title: string
  officialDocumentVerified?: boolean
  officialDocumentFileIds?: Array<number | string>
}

export type Meeting = {
  slug: string
  date: string
  type: string
  calledToOrder: string | null
  roster: RosterMember[]
  resolutions: Resolution[]
  stats: MeetingStats
  memberTallies?: Record<string, MemberTally>
  preliminary?: boolean
  docket?: DocketItem[]
  voteSource?: VoteSourceKind
  officialRecord?: OfficialRecord
}

export type MeetingIndexEntry = {
  slug: string
  date: string
  type: string
  total: number
  unanimous: number
  contested: number
  failed: number
  tabled: number
  preliminary?: boolean
  docketCount?: number
  voteSource?: VoteSourceKind | null
  officialRecordStatus?: OfficialRecordStatus
  minutesRevisionCount?: number
  verifiedResolutionCount?: number
  resolutionSourceCount?: number
}

export type MeetingsIndex = {
  source: { title: string; url: string }
  totals: { meetings: number; votes: number; contested: number; failed: number; tabled: number }
  meetings: MeetingIndexEntry[]
}

export const meetingsIndex = indexJson as MeetingsIndex

// ---- per-member career records (members.json, fetched at runtime) ----

export const MEMBERS_URL = `${base}/data/meetings/members.json`

export type VotedItem = { slug: string; date: string; number: string | null; title: string; result: string }

export type MemberRecord = {
  key: string
  name: string
  titles: string[]
  party: Party
  years: string[]
  byYear: Record<string, Partial<Record<Vote, number>>>
  career: Partial<Record<Vote, number>>
  ayePct: number | null
  moved: number
  seconded: number
  meetingsVoted: number
  dissents: VotedItem[]
  abstentions: VotedItem[]
}

export type MembersData = {
  source: { title: string; url: string }
  note: string
  partySource: string
  latestYear: string
  members: MemberRecord[]
}
