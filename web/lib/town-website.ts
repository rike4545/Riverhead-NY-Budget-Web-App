import TEST from '../public/data/town-website-test.json'

// Whether the Town's website meets the federal rule on accessible websites, and how to fix what doesn't, for /town-website/.
// The test results are in public/data/town-website-test.json (the night of December 23 to 24, 2026) and what the rule and the Town's pages say
// is in etl/data/town-website/records.txt. scripts/verify-town-website.mjs checks the page against both. The rule does not
// bind the Town until 2028, and only the Town, the Justice Department or a court can say whether it is met: the page says
// what a test found, never that a law was broken.

/** The day the rule starts for towns of fewer than 50,000 people, and what the 2020 Census counted here. */
export const RULE = { from: '2028-04-26', fromText: 'April 26, 2028', limit: 50000, population: 35902 }
export const TESTED = 'the night of December 23, 2026'

const opened = TEST.pages.filter((p) => p.status === 200)
const with_ = (code: string) => opened.filter((p) => [...(p.faults ?? []), ...(p.phoneFaults ?? [])].some((f) => f.code.includes(code))).length
export const PAGES = { tried: TEST.pages.length, opened: opened.length, menu: with_('nav-open-btn'), signIn: with_('loggedOutToolbarSignInButton') }
export const RECORDINGS = TEST.recordings
const docs = TEST.documents
export const DOCUMENTS = {
  all: docs.length, untagged: docs.filter((d) => !d.tagged).length, untitled: docs.filter((d) => !d.title?.trim()).length,
  bare: docs.filter((d) => (d.figures?.[0] ?? 0) > (d.figures?.[1] ?? 0)).length,
}
const links = opened.map((p) => p.documentLinks!)
export const DOCUMENT_LINKS = { off: links.reduce((n, l) => n + l.switchedOff, 0), cannot: links.reduce((n, l) => n + l.cannotConvert, 0), on: links.reduce((n, l) => n + l.on, 0) }
export const FORM_BOXES = TEST.streetLightForm.length

export const SOURCES = {
  rule: { short: 'the Justice Department’s fact sheet', label: 'Fact sheet: new rule on the accessibility of web content and mobile apps. U.S. Department of Justice', url: 'https://www.ada.gov/resources/2024-03-08-web-rule/' },
  steps: { short: 'the Justice Department’s first steps', label: 'First steps toward complying with the rule. U.S. Department of Justice', url: 'https://www.ada.gov/resources/web-rule-first-steps/' },
  town: { short: 'the Town’s accessibility page', label: 'Website Accessibility. Town of Riverhead', url: 'https://www.townofriverheadny.gov/site/accessibility' },
  ada: { short: 'the Town’s ADA page', label: 'Americans with Disabilities Act (ADA) and Civil Rights Law (Title VI). Town of Riverhead', url: 'https://www.townofriverheadny.gov/453/Americans-with-Disabilities-Act-ADA-and-' },
  committee: { short: 'the Disability Advisory Committee’s page', label: 'Disability Advisory Committee. Town of Riverhead', url: 'https://www.townofriverheadny.gov/484/Disability-Advisory-Committee' },
  resources: { short: 'the page for disabled residents', label: 'Disabled Resident Resources. Town of Riverhead', url: 'https://www.townofriverheadny.gov/166/Disabled-Resident-Resources' },
  emergency: { short: 'the December 23 emergency notice', label: 'State of Emergency notice, December 23, 2026. Town of Riverhead', url: 'https://www.townofriverheadny.gov/DocumentCenter/View/4276/12-23-26---State-of-Emergency---Coastal-Storm-w-SOE-2026-WE4-Declaration' },
  portal: { short: 'the meeting portal', label: 'Agendas, minutes and recordings. Town of Riverhead, run by CivicPlus', url: 'https://riverheadny.portal.civicclerk.com/' },
  live: { short: 'the Channel 22 page', label: 'Channel 22 live streams and video archive. Town of Riverhead', url: 'https://www.townofriverheadny.gov/462/Channel-22---Live-Streams-and-Video-Arch' },
  taxes: { short: 'the property tax page', label: 'Online tax payment and search. Town of Riverhead', url: 'https://tax.egov.basgov.com/riverhead/Search/Search' },
  tool: { short: 'DocAccess', label: 'DocAccess, a CivicPlus tool for documents', url: 'https://docaccess.com/' },
  captions: { short: 'the group that writes the standard', label: 'Captions. W3C Web Accessibility Initiative', url: 'https://www.w3.org/WAI/media/av/captions/' },
} as const
export type SourceKey = keyof typeof SOURCES

/** Who can make the fix: Town staff in the site's own settings, or the company that builds the page. */
export type Fixer = 'staff' | 'company'
export type Finding = {
  title: string; found: string; fix: string; by: Fixer[]; from?: SourceKey[]
  /** The parts of WCAG 2.1 it falls short of: number, name and the W3C's page about it. */
  rules: [number: string, name: string, page: string][]
}
const RULES = {
  text: ['1.1.1', 'Text for pictures', 'non-text-content'], captions: ['1.2.2', 'Captions', 'captions-prerecorded'], live: ['1.2.4', 'Live captions', 'captions-live'],
  structure: ['1.3.1', 'Structure', 'info-and-relationships'], purpose: ['1.3.5', 'What a box is for', 'identify-input-purpose'], contrast: ['1.4.3', 'Contrast', 'contrast-minimum'],
  moving: ['2.2.2', 'Pause, stop, hide', 'pause-stop-hide'], titled: ['2.4.2', 'Titles', 'page-titled'], language: ['3.1.1', 'Language', 'language-of-page'], name: ['4.1.2', 'Name and role', 'name-role-value'],
} satisfies Record<string, [string, string, string]>
export const ruleUrl = (page: string) => `https://www.w3.org/WAI/WCAG21/Understanding/${page}.html`

export const FINDINGS: Finding[] = [
  {
    title: 'No Town Board recording has captions', by: ['staff', 'company'], from: ['portal', 'live', 'captions'], rules: [RULES.captions, RULES.live],
    found: `The meeting portal holds ${RECORDINGS.meetings} recordings from January 2025 to December 2026. None has a caption file. The live player on the Channel 22 page hides its captions button.`,
    fix: 'Caption new meetings first, live ones included. The portal already has a place to attach a caption file. Automatic captions are a start, but the group that writes the standard says a person has to check them before they count.',
  },
  {
    title: 'Important documents are pictures, or hard to follow by ear', by: ['staff', 'company'], from: ['emergency', 'tool'], rules: [RULES.text, RULES.structure, RULES.titled],
    found: `The signed emergency order of December 23 was posted as a picture. It bans parking on both sides of every road, which the typed pages never mention, so someone listening to the notice would not hear it. Of the ${DOCUMENTS.all} documents linked from the home page, ${DOCUMENTS.untagged} lack the hidden outline a screen reader follows, ${DOCUMENTS.bare} have pictures with no description and ${DOCUMENTS.untitled} have no title.`,
    fix: 'Post the typed file, not a scan of the signed copy. The site already carries DocAccess, a tool that turns PDFs into pages that can be read aloud. Ask CivicPlus what it takes to switch it on: it was off for ' + `${DOCUMENT_LINKS.off} of the ${DOCUMENT_LINKS.off + DOCUMENT_LINKS.cannot} document links we saw, and couldn’t convert the rest.`,
  },
  {
    title: 'The property tax page has the most faults', by: ['company'], from: ['taxes'], rules: [RULES.text, RULES.contrast, RULES.language, RULES.structure, RULES.name],
    found: 'The picker for the tax year has no name. The Town seal has no description. The page doesn’t say it is in English, and some words are too faint, the Search button’s among them. The three search boxes are named only by gray hints that vanish when you type.',
    fix: 'Give the company that runs it this list and a date. The rule covers pages other companies run for the Town.',
  },
  {
    title: 'On a phone, the menu button doesn’t say what it is', by: ['company'], rules: [RULES.name],
    found: `On ${PAGES.menu} of the ${PAGES.opened} pages we opened, the button is coded as a menu with no name. A screen reader can’t tell a blind resident that it is a button, or whether it is open.`,
    fix: 'Ask CivicPlus to make it a button named Menu that says when it is open. It is part of the shared design, so one change fixes every page.',
  },
  {
    title: 'A red light blinks and can’t be stopped', by: ['staff', 'company'], rules: [RULES.moving],
    found: 'It blinks at the top of the site for as long as an alert is posted. When we looked, it was blinking beside “Merry Christmas.” Movement that never stops makes reading hard for some people with attention or reading disabilities.',
    fix: 'Post holiday hours as news, and keep the red light for emergencies. Ask CivicPlus for a light that holds still, or a button that closes the bar.',
  },
  {
    title: 'The home page’s photos can’t be paused', by: ['staff'], rules: [RULES.moving],
    found: `Its ${TEST.slideshow.slides} photos change about every nine seconds. The dots and arrows jump to another photo, but nothing stops them.`,
    fix: 'Turn off the automatic change in the slideshow’s settings, or add a pause button.',
  },
  {
    title: 'The Supervisor’s photo is described as “1.06.halpin”', by: ['staff'], rules: [RULES.text],
    found: 'A screen reader reads that file name aloud in place of a name. The other four Board members’ photos are described properly.',
    fix: 'Type “Supervisor Jerome Halpin” as the photo’s description.',
  },
  {
    title: 'The live video has no name', by: ['staff'], from: ['live'], rules: [RULES.name],
    found: 'Two pages show the Channel 22 player without a title, so a screen reader announces a frame and nothing about what is in it.',
    fix: 'Add a title such as “Channel 22 live stream” where the video is embedded.',
  },
  {
    title: 'The Town’s forms don’t help browsers fill them in', by: ['company'], rules: [RULES.purpose],
    found: `The street light form asks for a name, address, phone and email in ${FORM_BOXES} boxes, and none carries the code that lets a browser fill it in. That matters to someone who finds typing hard.`,
    fix: 'Ask CivicPlus to add the standard names browsers look for.',
  },
  {
    title: 'A few words are slightly too faint', by: ['staff', 'company'], rules: [RULES.contrast],
    found: 'The standard asks for 4.5 to 1 between words and what is behind them. “Website Sign In” measures 4.15, the 2026 meeting dates table 4.24 and the live stream link 3.91. These are small gaps, and the rule allows for ones too small to matter.',
    fix: 'Use slightly darker colors: #567998 behind the sign-in link, #2c8553 behind the table’s headings and #2674b4 for the live stream link.',
  },
]

export const WORKS = [
  'Every page we opened has a title and says it is in English.',
  'The first stop for a keyboard is a link that skips to the main content.',
  'The menus work without a mouse, and each stop we looked at closely shows where you are.',
  'Every page fits a small phone without scrolling sideways.',
  'No link says only “click here.”',
  'The first pages for records requests and beach permits had no faults our tool could find.',
]

/** Found along the way. The standard doesn't cover them, but they get in people's way. */
export const ALSO: { text: string; from: SourceKey[] }[] = [
  { text: '“Paperless Water Billing” on the home page leads to a page that doesn’t exist.', from: [] },
  { text: 'Two pages disagree on when the disability committee meets. One says the first Wednesday, every three months, at 5 p.m. The other says the third Wednesday of each month at 2 p.m.', from: ['committee', 'resources'] },
  { text: 'The Town’s accessibility page aims for WCAG 2.0. The rule asks for the newer 2.1.', from: ['town'] },
]

export const PLAN: { when: string; what: string; how: string }[] = [
  { when: 'Now', what: 'Put one person in charge, and make a list', how: 'The Town has an ADA coordinator and a Disability Advisory Committee to start with. List every page, document, video, form and outside service, and mark the ones people use most.' },
  { when: 'By spring 2027', what: 'Fix the shared design once', how: 'Send CivicPlus the faults that repeat on every page: the phone menu, the blinking light, the sign-in link and the forms. Ask about switching on the document tool.' },
  { when: 'By summer 2027', what: 'Change how new things are posted', how: 'Train everyone who can post. Describe each picture, use real headings, give each document a title, and post typed files instead of scans.' },
  { when: 'By fall 2027', what: 'Get prices for captions', how: 'Do it in time for the 2028 budget, so the money is there when the rule starts.' },
  { when: 'As contracts come up', what: 'Put the standard in every contract', how: 'That covers taxes, water bills, permits, parking tickets, records and meetings. Ask for test results before signing.' },
  { when: 'By early 2028', what: 'Archive what is old, then test again', how: 'Older records kept only for reference can be left as they are if they sit in a marked archive. Ask people who use screen readers to try the rest, and publish what they find.' },
]
