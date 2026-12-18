// The Town Board's own rules of procedure, reduced to the parts a resident
// needs in order to be heard.
//
// The rules matter here for a specific reason: GFOA's revised budget-award
// criteria ask, under Budget Process, "When can the public participate?"
// (lib/gfoa.ts, checked against GFOA's page). The Board's rules answer it: two
// three-minute public-comment windows at each regular meeting, and public
// hearings with no set time limit.
//
// SOURCE: the Rules of the Town Board as amended by Resolution 2025-230,
// adopted March 4, 2025. The resolution is on packet page 148 of that meeting's
// minutes and the rules ("Rev. February 18, 2025") on pages 150-161; the text
// is kept in etl/data/meetings/2025-03-04-minutes.txt. The resolution deemed
// "any prior Rules of Order and Procedure ... null and void". The PDF the
// Town's website still links (DocumentCenter/View/202) is the 2019 version,
// which gave speakers five minutes: don't cite it.
//
// Each speaking rule carries the rules' own words in `quote`, and
// scripts/verify-board-rules.mjs checks every quote below against the minutes.

export const RULES_URL = 'https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=3406,plainText=false)'

export const meetingSchedule = {
  regular: 'Regular meetings are on the first and third Tuesdays of the month, alternating between a 2:00 PM and a 6:00 PM start, in the Town Hall Meeting Room at 4 West Second Street.',
  exceptions: [
    'January: the first meeting is on the first Wednesday or Thursday after the January 1 holiday, at 2:00 PM.',
    'A meeting that would fall on the Tuesday after a holiday when Town Hall was closed is held on the Wednesday instead.',
  ],
  workSessions: 'Work sessions are held weekly on Thursdays at 10:00 AM, and no fewer than twice a month except in an emergency. They are informal, and no votes are taken.',
  setBy: 'The Board sets its schedule by resolution and can change it, so check the current calendar before relying on a date.',
  quorum: 'A majority of the Board is a quorum.',
}

export const specialMeetings = {
  calledBy: 'The Town Clerk calls a special meeting at the Supervisor’s direction, or when any two Board members ask in writing.',
  notice: 'Notice goes out as soon as practicable and at least 24 hours ahead. Each member must be served in writing, in hand, by email or by fax, with the date, time, place and list of items, though members may waive notice in writing.',
  limit: 'No business other than what the notice names may be transacted.',
}

// Rule VII, in order. The three points where the public speaks are flagged.
export const orderOfBusiness: { n: number; item: string; publicSpeaks?: boolean }[] = [
  { n: 1, item: 'Roll call' },
  { n: 2, item: 'Pledge of Allegiance' },
  { n: 3, item: 'Invocation' },
  { n: 4, item: 'Public presentation / agenda items' },
  { n: 5, item: 'Approval of the minutes of the preceding meeting' },
  { n: 6, item: 'Miscellaneous communications' },
  { n: 7, item: 'Committee reports' },
  { n: 8, item: 'Public hearings', publicSpeaks: true },
  { n: 9, item: 'Discussion items, if any' },
  { n: 10, item: 'Public comment on resolutions', publicSpeaks: true },
  { n: 11, item: 'Call of and action on resolutions' },
  { n: 12, item: 'Public comment on any matter of concern to the Town', publicSpeaks: true },
  { n: 13, item: 'Adjournment' },
]

// Agendas from 2025 and 2026 head the two comment windows this way, though the
// Roman numerals change from meeting to meeting.
export const agendaNote =
  'On the printed agenda, the two three-minute windows are headed “Comments on Resolutions” and “Open Comments from the Public”. Their numbers change from meeting to meeting.'

export type SpeakingRule = { rule: string; detail: string; cite: string; quote: string }

export const speakingRules: SpeakingRule[] = [
  {
    rule: 'Resolutions on the agenda: three minutes, once',
    detail:
      'Before the Board takes up its resolutions, the Supervisor may let anyone speak once, for up to three minutes in all, about the resolutions on the agenda that aren’t set for a public hearing. Say which resolution or resolutions you’re speaking about at the start.',
    cite: 'Rule IX A',
    quote: 'speak once for not more than 3 minutes in relation to all Resolutions which are on the agenda, but not scheduled for Public Hearings',
  },
  {
    rule: 'Any Town matter: three minutes, once',
    detail:
      'Near the end of the meeting, anyone may speak once, for up to three minutes, on any subject that concerns the Town, whether or not it is on the agenda.',
    cite: 'Rule IX C',
    quote: 'address the Town Board on any subject once during the “public comment” period and such comments shall be limited to not more than 3 minutes',
  },
  {
    rule: 'Public hearings: no set time limit',
    detail:
      'Anyone may speak once at each public hearing, including the hearing on the preliminary budget each fall. The rules set no time limit, but the chair may hold every speaker to the same limit, usually only at a crowded hearing. Comments must stay on the hearing’s subject.',
    cite: 'Rule IX B',
    quote: 'There shall be no set time limit for “public comment” at Public Hearings and instead the Chair shall exercise discretion to uniformly limit the duration of comments',
  },
  {
    rule: 'Opposition at a hearing delays the vote',
    detail:
      'The Board may vote at the same meeting only if no one spoke against the matter with substantive reasons. If someone did, the decision waits until at least the next meeting. The Supervisor or a Board majority can also hold a hearing open for written comments for up to ten days.',
    cite: 'Rule VIII',
    quote: 'all hearing decisions shall be reserved until at least the next Regular Meeting or Special Meeting of the Board',
  },
  {
    rule: 'Give your name and hamlet',
    detail:
      'Speakers give their name and the hamlet where they live. Someone from outside the Town says where they are from, or which group or person they speak for.',
    cite: 'Rule IX',
    quote: 'Speakers shall state their name, hamlet within the Town in which they reside',
  },
  {
    rule: 'Your time is yours alone',
    detail:
      'A speaker can’t give unused time to another speaker. Written comments from other people aren’t read aloud: hand them to the Town Clerk, who adds them to the minutes and gives them to the Board.',
    cite: 'Rule IX A and C',
    quote: 'Speakers shall not be permitted to “yield” their time to other speakers.',
  },
  {
    rule: 'In the room or on Zoom',
    detail:
      'You can speak by Zoom as well as in person, under the same rules. The Town’s meeting notices give the link.',
    cite: 'Rule IX',
    quote: 'Speakers may appear via ZOOM or other videoconferencing application.',
  },
  {
    rule: 'Speak to the Board; criticism is allowed',
    detail:
      'Remarks go to the Board as a whole. Signs, posters, banners and flyers aren’t allowed in the room. Personal, slanderous, threatening or profane remarks bring a warning, and removal if they go on. Criticizing the Town’s policies or the Board’s actions is allowed as long as it stays courteous.',
    cite: 'Rule VI',
    quote: 'Criticism of Town policies, procedures, programs, or services or acts or omissions of the Town Board shall not be considered improper',
  },
]

// Rule II: the seven subjects the rules allow in executive session. Public
// Officers Law §105 lists eight, and the law controls where the two differ
// (lib/open-meetings.ts, "Reasons for an executive session").
export const executiveSessionTopics = [
  'Matters that would imperil public safety if disclosed',
  'Anything that would reveal the identity of a law-enforcement agent or informer',
  'Current or future criminal investigation or prosecution, where disclosure would imperil law enforcement',
  'Proposed, pending or current litigation',
  'The medical, financial, credit or employment history of a person or corporation, and appointment, employment, promotion, demotion, discipline, suspension, dismissal or removal of a person',
  'Collective bargaining negotiations',
  'Proposed acquisition, sale or lease of real property, or of securities, where publicity would substantially affect the value',
]

export const votingRules = [
  'The rules say a resolution passes with a majority of the members present, “except as otherwise provided by law”. Town Law §63 is that exception: any act of the Board takes three yes votes, a majority of the whole Board (Rule XIV).',
  'A local law needs the yes votes of a majority of all Board members at a noticed regular or special meeting, and can’t be adopted by ratification (Rule XIII).',
  'A local law amended after introduction needs a new public hearing only if the chair rules the change substantial, meaning it materially alters the law’s intent or foreseeable effect (Rule XIII).',
  'Resolutions must be filed with the Town Clerk by 4:00 PM on the business day before the meeting. A resolution “from the floor” needs four members present and three yes votes to be taken up, and the public can then comment on it (Rule XIV).',
  'Debate on a local law, resolution or debatable motion can’t start until one member moves it and another seconds it (Rule X).',
  'No member may speak more than once on a question until every member who wants to speak has spoken, or more than twice without the Board’s leave (Rule X).',
  'A motion to table, to adjourn or to close debate (“the previous question”) is not debatable and carries on a majority (Rule XII).',
  'Anything still tabled on December 31 is dropped, unless it was tabled at the year’s last meeting. Land-use applications are exempt (Rule XVII).',
]

// Further words from the rules that the copy above relies on. The verify script
// checks these against the minutes too.
export const supportingQuotes = [
  'RESOLVED, that any prior Rules of Order and Procedure are hereby deemed null and void',
  'This Rule IX may only be suspended by affirmative, unanimous vote of all Members of the Town Board.',
  'Signs, signboards, posters, banners, flyers and the like shall not be permitted at meetings of the Town Board.',
  'Speakers will be required to address their remarks exclusively to the Town Board without engaging the general public in debate.',
  'Any person attending the meeting may speak at Public Hearings once per public hearing.',
  'leave the hearing open for the submission of written comment to a date certain but no more than ten (10) days',
  'any regular meeting which would fall on a Tuesday following an observed holiday for which Town Hall was closed shall be instead held on the Wednesday following such holiday',
  'Work Session meetings will be held, weekly, on Thursdays commencing at 10:00 AM and shall be informal.',
  'a written request by any two members of the Town Board',
  'the passage of a Resolution requires the affirmative vote of a majority of the members present at the meeting which action is taken',
  'LOCAL LAWS shall not be adopted by ratification',
  'Calling a Resolution “from the floor” shall require the attendance of at least four (4) Town Board Members and the affirmative vote of three (3) Members of the Town Board present at the Meeting.',
  'shall be automatically removed on such date unless such item was tabled at the final Meeting of the Town Board of the current year',
]

export const boardRulesSource = {
  title: 'Rules of the Town Board of the Town of Riverhead, as amended by Resolution 2025-230',
  url: RULES_URL,
  linkLabel: 'March 4, 2025 minutes, packet pages 148–161',
  note: 'The Board adopted these rules on March 4, 2025, and they replaced every earlier version. The copy linked from the Town’s website is still the 2019 version, which allowed five minutes on resolutions and asked for a home address.',
}
