import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const path = (...parts) => join(root, ...parts)
const repoPath = (...parts) => join(root, '..', ...parts)
const fail = (message) => { console.error(`VERIFY FAILED: ${message}`); process.exitCode = 1 }

const scheduleFile = path('out/data/meetings/upcoming.json')
const timelineFile = path('components/MeetingTimeline.tsx')
const fetcherFile = repoPath('etl/fetch_upcoming.py')
for (const file of [scheduleFile, timelineFile, fetcherFile]) {
  if (!existsSync(file)) fail(`Meeting schedule verification is missing: ${file}`)
}

if (existsSync(scheduleFile)) {
  const data = JSON.parse(readFileSync(scheduleFile, 'utf8'))
  // A year's dates are from the Town's schedule page or, until it shows that
  // year, from the resolution in which the Board set them. Those are read again
  // here from the packet, and the vote from the meeting's own record.
  const schedules = data.officialSchedules ?? []
  for (const s of schedules) {
    if (s.starts.length < 20 || s.starts.some((at) => !at.startsWith(`${s.year}-`))) fail(`Town Board schedule for ${s.year} is incomplete or has another year's dates: ${s.starts.length} dates`)
    if (s.url.includes('/282/Town-Board-Meeting-Schedule')) continue
    const [, number, day] = s.title.match(/^Resolution (\d{4}-\d+), adopted (\w+ \d+, \d{4}) \(page \d+ of the agenda packet\)$/) ?? []
    if (!number || !s.url.startsWith('https://riverheadny.portal.civicclerk.com/')) { fail(`The ${s.year} Town Board schedule has no official source: ${s.title}, ${s.url}`); continue }
    const slug = new Date(`${day} 12:00 UTC`).toISOString().slice(0, 10)
    const vote = JSON.parse(readFileSync(path(`out/data/meetings/${slug}.json`), 'utf8')).resolutions.find((r) => r.number === number)
    if (!vote?.adopted || !/Regular Meetings of the Town Board/i.test(vote.title)) fail(`Resolution ${number} is not an adopted Town Board schedule`)
    const table = readFileSync(repoPath(`etl/data/meetings/${slug}-vote-packet.txt`), 'utf8').split(`${s.year} TOWN BOARD MEETING SCHEDULE`)[1]?.split(/^\s*Page \d+ of/m)[0] ?? ''
    const printed = [...table.matchAll(/^ *([A-Z][a-z]+ \d+) +([A-Z][a-z]+day) +(\d+:\d\d) ([ap])\.m\./gm)].map(([, d, weekday, time, half]) => {
      const at = new Date(`${d}, ${s.year} ${time} ${half}m UTC`)
      if (at.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) !== weekday) fail(`${d}, ${s.year} is not a ${weekday}, as Resolution ${number} says`)
      return at.toISOString().slice(0, 16)
    })
    if (printed.join() !== s.starts.join()) fail(`The ${s.year} meetings are not the ones in Resolution ${number}: ${printed.length} printed, ${s.starts.length} listed`)
  }
  const days = (s) => s.starts.map((at) => at.slice(0, 10))
  const officialDates = new Set(schedules.flatMap(days))
  // Every meeting the Board has set is listed, in order, even one CivicClerk leaves out.
  // CivicClerk's time is used where it has one: the Clerk may have moved the meeting.
  const ahead = (data.meetings ?? []).map((m) => m.startDateTime.slice(0, 16))
  if (ahead.join() !== [...ahead].sort().join()) fail('The meetings ahead are not in order, and the apps show them as listed')
  for (const at of schedules.flatMap((s) => s.starts)) {
    const listed = ahead.filter((m) => m.slice(0, 10) === at.slice(0, 10))
    if (at.length === 10 || at.slice(0, 10) <= data.generatedAt || listed.includes(at)) continue
    if (listed.length === 0) fail(`The Board set a meeting for ${at}, and the site does not list it`)
    else console.warn(`meeting schedule: the Board set ${at}, and CivicClerk has ${listed.join(', ')}`)
  }
  // The apps read one year: the first with a date still ahead when the file was made.
  const current = schedules.find((s) => days(s).at(-1) >= data.generatedAt) ?? schedules.at(-1)
  if (!current || data.officialScheduleDates?.join() !== days(current).join() || data.scheduleSource?.url !== current.url || data.scheduleSource?.title !== current.title) fail(`officialScheduleDates is not the ${current?.year} schedule the apps should show`)

  const rows = [...(data.recent ?? []), ...(data.meetings ?? [])]
  const allowedSources = new Set([null, 'published-agenda', 'official-calendar', 'published-agenda+official-calendar'])
  for (const meeting of rows) {
    if ((meeting.type ?? '').trim().toLowerCase() === 'town board meeting' && !officialDates.has(meeting.slug)) {
      fail(`Regular Town Board date is not on a schedule the Board has set: ${meeting.slug}`)
    }
    if (!allowedSources.has(meeting.itemsSource ?? null)) fail(`Unknown meeting item source for ${meeting.slug}: ${meeting.itemsSource}`)

    const docket = meeting.docket ?? []
    const hearings = meeting.hearings ?? []
    const itemCount = docket.length + hearings.length
    if (itemCount > 0 && !meeting.itemsSource) fail(`Meeting ${meeting.slug} lists items without an official item source`)
    if (meeting.itemsSource == null && itemCount !== 0) fail(`Meeting ${meeting.slug} has unsourced listed items`)

    if (docket.length > 0) {
      if (!meeting.agendaPublished) fail(`Meeting ${meeting.slug} lists resolutions without a published agenda`)
      if (!String(meeting.itemsSource).includes('published-agenda')) fail(`Meeting ${meeting.slug} docket is not attributed to a published agenda`)
      const numbers = new Set()
      for (const item of docket) {
        if (!Number.isInteger(item.seq) || item.seq < 1) fail(`Meeting ${meeting.slug} has an invalid resolution sequence`)
        if (!/^20\d{2}-\d{3,4}$/.test(item.number ?? '')) fail(`Meeting ${meeting.slug} has an invalid resolution number: ${item.number}`)
        if (!(item.title ?? '').trim()) fail(`Meeting ${meeting.slug} has a blank resolution title: ${item.number}`)
        if (numbers.has(item.number)) fail(`Meeting ${meeting.slug} repeats resolution ${item.number}`)
        numbers.add(item.number)
      }
    }

    if (hearings.length > 0 && !['official-calendar', 'published-agenda', 'published-agenda+official-calendar'].includes(meeting.itemsSource)) {
      fail(`Meeting ${meeting.slug} has public hearings without an official agenda/calendar source`)
    }
  }
}

if (existsSync(fetcherFile)) {
  const source = readFileSync(fetcherFile, 'utf8')
  for (const text of [
    'published_regular_meeting_dates',
    'adopted_schedules',
    'official_calendar_hearings',
    'section_lines(text, "Resolutions")',
    'section_lines(text, "Public Hearings")',
    'itemsSource',
    'Town-Board-Meeting-Schedule',
  ]) if (!source.includes(text)) fail(`Official meeting-source contract regressed: missing ${text}`)
}

if (existsSync(timelineFile)) {
  const source = readFileSync(timelineFile, 'utf8')
  for (const text of [
    'Officially noticed public hearings',
    'published resolution item',
    'No agenda items are currently published in the indexed Town sources',
    'the site does not infer agenda items',
    'Regular meeting dates are the ones the Board has set',
  ]) if (!source.includes(text)) fail(`Meeting timeline actual-items UX regressed: missing ${text}`)
}

if (process.exitCode) process.exit(process.exitCode)
console.log('Meeting schedule verification passed: regular dates reconcile to the schedules the Board has set and listed items require an official published source.')
