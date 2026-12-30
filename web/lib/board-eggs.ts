// The Town Board's easter eggs (components/BoardShow.tsx): one for each member in office, all in the same form. Each is
// something the member did or told residents about at a meeting, in the Town's own minutes, with a link to them. Nothing here
// is about a vote, a party or a private life, and there are no likenesses: each drawing is a thing.
//
// scripts/verify-holidays.mjs checks that every member in office has one, and that each `words` is in the minutes it names.

export type Member = 'halpin' | 'kern' | 'merrifield' | 'rothwell' | 'waski'

const minutes = (file: number) => `https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId=${file},plainText=false)`

export type BoardEgg = {
  /** As in public/data/office-terms.json. */
  name: string
  office: 'Supervisor' | 'Council Member'
  title: string
  said: string
  /** The sentence before the link to the minutes. */
  about: string
  /** The meeting whose minutes say so, the words they use, and where they are. */
  meeting: string
  words: string
  url: string
}

/** The Supervisor, then the council members by last name. */
export const BOARD_EGGS: Record<Member, BoardEgg> = {
  halpin: {
    name: 'Jerry Halpin', office: 'Supervisor', title: 'Call to order',
    said: 'A gavel for Supervisor Jerry Halpin, who calls the Town Board’s meetings to order.',
    about: 'The first one of 2026 began at 2:03 pm on January 6.',
    meeting: '2026-01-06', words: 'The meeting was called to order by Supervisor Halpin at 2:03 pm', url: minutes(10510),
  },
  kern: {
    name: 'Robert Kern', office: 'Council Member', title: 'Steamroller art',
    said: 'For Council Member Robert Kern, who told residents where to see it.',
    about: 'The East End Arts & Humanities Council planned steamroller printing for November 7, 2026, in the Town Hall parking lot.',
    meeting: '2026-11-05', words: 'Council member Kern - EEAC will do steam roller art from 12 pm-4 p.m. in the Town Hall parking lot', url: minutes(12566),
  },
  merrifield: {
    name: 'Denise Merrifield', office: 'Council Member', title: 'Pumpkin smash',
    said: 'For Council Member Denise Merrifield, who reminded residents about one.',
    about: 'It was set for November 7, 2026, from 11 am to 3 pm at the Town’s yard waste facility.',
    meeting: '2026-11-05', words: 'Council member Merrifield - Reminded Nov 7th, pumpkin smash 11am-3pm at yard waste', url: minutes(12566),
  },
  rothwell: {
    name: 'Kenneth Rothwell', office: 'Council Member', title: 'Make way',
    said: 'An ambulance for Council Member Kenneth Rothwell, who spoke about the ambulance corps’ building fund.',
    about: 'The minutes for January 6, 2026, mention “the positive response” to its fundraising for a new headquarters.',
    meeting: '2026-01-06', words: 'Council member Rothwell spoke of the positive response to fundraising for RVAC new headquarter building fund', url: minutes(10510),
  },
  waski: {
    name: 'Joann Waski', office: 'Council Member', title: 'Litter clean-up day',
    said: 'For Council Member Joann Waski, who reminds residents when it is.',
    about: 'One was set for November 7, 2026, with bags and gloves to pick up at Town Hall.',
    meeting: '2026-10-06', words: 'Also reminded that November 7th is the Riverhead clean-up day, citizens are encouraged to meet at town hall and pick up garbage bags and gloves', url: minutes(12454),
  },
}
export const MEMBERS = Object.keys(BOARD_EGGS) as Member[]
