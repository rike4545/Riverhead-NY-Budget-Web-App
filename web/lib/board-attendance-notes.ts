// What a person had to read for /board-attendance/: the few things the minutes
// themselves say about an absence, and the laws and rules the page cites. The
// figures are generated (lib/board-attendance.ts). This file imports nothing,
// so scripts/verify-board-attendance.mjs can load it directly and check every
// quote against the minutes, and the shared sources against lib/open-meetings.ts.

export type Source = { label: string; url: string }

// What the minutes say about an absence, word for word, keyed by meeting date.
export const MINUTES_SAY: Record<string, { quote: string; note: string }> = {
  '2025-03-04': { quote: 'Tim Hubbard Supervisor Absent', note: 'the attendance table at the top of the minutes' },
  '2025-07-15': { quote: 'Councilman Rothwell was delayed', note: 'under Announcements' },
  '2026-12-15': { quote: 'The meeting was called to order by Deputy Supervisor Higgins at 2:01 PM', note: 'under Call to Order' },
}

// The Board acknowledged the Deputy Supervisor's appointment on January 6, 2026.
export const DEPUTY_2026 = { resolution: '2026-60', title: 'Acknowledges Appointment of Deputy Supervisor (Higgins)', date: '2026-01-06' }

// Rules of the Town Board as amended by Resolution 2025-230 (lib/board-rules.ts),
// in the words of the March 4, 2025 minutes.
export const RULE_QUOTES = {
  presiding: 'in his/her absence or inability to serve, the Deputy Supervisor shall act as presiding officer',
  floor: 'Calling a Resolution “from the floor” shall require the attendance of at least four (4) Town Board Members',
  suspend: 'This Rule IX may only be suspended by affirmative, unanimous vote of all Members of the Town Board.',
}

// Public Officers Law §30(1), opening words, from the Senate's text (revision of July 3, 2026).
export const POL30 = {
  quote: 'Every office shall be vacant upon the happening of one of the following events before the expiration of the term thereof:',
  events: 'death, resignation, removal from office, moving away from where the office requires its holder to live, conviction of a felony or of a crime that violates the oath of office, a court judgment declaring the holder incompetent or the election void or the office forfeited, and failing to file the oath of office',
}

// portal, rules2025, town63 and videoLaw are lib/open-meetings.ts's own entries;
// the verify script fails if they drift apart.
export const SOURCES = {
  portal: { label: 'Town of Riverhead meeting portal (CivicClerk)', url: 'https://riverheadny.portal.civicclerk.com/' },
  rules2025: { label: 'Rules of the Town Board, Resolution 2025-230 (Mar. 4, 2025), in that meeting’s minutes, packet pages 148–161', url: 'https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=3406,plainText=false)' },
  town63: { label: 'Town Law §63: quorum, votes and rules of procedure', url: 'https://www.nysenate.gov/legislation/laws/TWN/63' },
  pol30: { label: 'Public Officers Law §30: creation of vacancies (NY Senate)', url: 'https://www.nysenate.gov/legislation/laws/PBO/30' },
  videoLaw: { label: 'Riverhead Town Code, Chapter 101, Article VI: Videoconferencing by Town Board (Local Law 2-2023)', url: 'https://ecode360.com/42304412' },
} satisfies Record<string, Source>
