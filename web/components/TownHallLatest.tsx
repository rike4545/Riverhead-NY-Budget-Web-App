'use client'

import { useEffect, useState } from 'react'
import { CalendarDays, FilePlus2 } from 'lucide-react'
import { meetingsIndex } from '../lib/meetings'
import scheduleJson from '../public/data/meetings/upcoming.json'
import { eventKey, formatMeeting, newYorkNowKey } from './MeetingTimeline'
import TopicIcon from './TopicIcon'

// "Latest from Town Hall" on the home page: the newest meeting whose votes are
// on record here, the next meeting on the Town's schedule, and the newest pages
// on this site. Everything comes from data the meeting sync rewrites twice a
// day (meetings/index.json, meetings/upcoming.json), so nothing here is edited
// by hand except the newest pages (NEW_PAGES in lib/site-pages.ts, passed in by
// the page). The next meeting is worked out in the browser
// against New York's clock, as /meetings/ does, so a meeting that has passed
// since the last build is not offered as upcoming.

type Scheduled = { slug: string; startDateTime: string; type: string }
type Schedule = {
  generatedAt: string
  /** The Board's regular meetings, a year at a time, and where each year's are from. */
  officialSchedules: { year: number; starts: string[]; title: string; url: string }[]
  recent?: Scheduled[]
  meetings: Scheduled[]
}

const schedule = scheduleJson as unknown as Schedule
const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const longDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const dayKey = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)), 23, 59)

const calendar = schedule.officialSchedules.flatMap((s) => s.starts.map((at) => at.slice(0, 10))).sort()
/** Days with a meeting the Town has posted, still to come or already held. */
const postedDays = new Set([...schedule.meetings, ...(schedule.recent ?? [])].map((m) => m.startDateTime.slice(0, 10)))

/**
 * The next meeting at or after `now` (a New York wall-clock key). `posted` is a
 * meeting the Town has posted, with its time, which /meetings/ lists. Otherwise
 * it is a date on the Board's adopted calendar alone: /meetings/ does not list
 * it and it has no agenda yet, so the card points to the Town's schedule. A date
 * with a posted meeting is never calendar-only, even after that meeting starts.
 */
function nextMeeting(now: number): { day: string; when: string; posted: boolean } | null {
  const event = schedule.meetings.map((m) => m.startDateTime).filter((t) => eventKey(t) >= now).sort((a, b) => eventKey(a) - eventKey(b))[0]
  if (event) return { day: event.slice(0, 10), when: formatMeeting(event), posted: true }
  const day = calendar.find((d) => dayKey(d) >= now && !postedDays.has(d))
  return day ? { day, when: longDay(day), posted: false } : null
}

/** What the vote record says, in words: "58 resolutions, all adopted unanimously". */
function voteSummary(m: (typeof meetingsIndex.meetings)[number]): string {
  const n = `${m.total} resolution${m.total === 1 ? '' : 's'}`
  if (m.total > 0 && m.unanimous === m.total) return `${n}, all adopted unanimously`
  const parts = [
    m.unanimous && `${m.unanimous} unanimous`,
    m.contested && `${m.contested} split`,
    m.failed && `${m.failed} failed`,
    m.tabled && `${m.tabled} tabled`,
  ].filter(Boolean)
  return parts.length ? `${n}: ${parts.join(', ')}` : n
}

/** `newest`: the newest pages with what each is about, while the first is new enough to announce. */
export default function TownHallLatest({ newest }: { newest: { path: string; label: string; about: string }[] }) {
  // Until the browser's clock is read, the build's date stands in for today.
  const [now, setNow] = useState(() => dayKey(schedule.generatedAt) - 23 * 3_600_000 - 59 * 60_000)
  useEffect(() => setNow(newYorkNowKey()), [])

  const latest = meetingsIndex.meetings[0]
  const fromMinutes = latest?.voteSource === 'minutes'
  const next = nextMeeting(now)
  const lastScheduled = calendar[calendar.length - 1]
  const source = schedule.officialSchedules.find((s) => next && s.year === Number(next.day.slice(0, 4))) ?? schedule.officialSchedules[schedule.officialSchedules.length - 1]

  return (
    <section aria-labelledby="town-hall-title" data-topic="board" className="home-card home-townhall">
      <h2 id="town-hall-title"><TopicIcon topic="board" size={22} /> Latest from Town Hall</h2>
      <dl>
        {latest && (
          <div>
            <dt>Latest votes on record</dt>
            <dd>
              <DayLeaf day={latest.slug} />
              The {latest.date} {latest.type.toLowerCase()}: {fromMinutes ? <>{voteSummary(latest)}.</> : <>its votes are not in the published minutes yet.</>}{' '}
              <a href={`${base}/meetings/?meeting=${latest.slug}`}>See the {fromMinutes ? 'votes' : 'meeting'} →</a>
            </dd>
          </div>
        )}
        <div>
          <dt>Next Board meeting</dt>
          <dd>
            {next ? <DayLeaf day={next.day} /> : <span className="home-day" aria-hidden="true"><CalendarDays size={24} strokeWidth={1.75} /></span>}
            {next?.posted
              ? <>{next.when}. <a href={`${base}/meetings/`}>Agenda and timeline →</a></>
              : <>{next
                ? <>{next.when}, on the Board&apos;s calendar. No agenda is posted yet.</>
                : <>The Town&apos;s published schedule lists no meeting after {lastScheduled ? longDate(lastScheduled) : 'the last one'} yet.</>}{' '}
                {source && <a href={source.url} target="_blank" rel="noreferrer">The Board&apos;s {source.year} schedule ↗</a>}</>}
          </dd>
        </div>
        {newest.length > 0 && (
          <div>
            <dt>New on this site</dt>
            <dd>
              <span className="home-day" aria-hidden="true"><FilePlus2 size={24} strokeWidth={1.75} /></span>
              <ul>{newest.map((p) => <li key={p.path}><a href={`${base}${p.path}`}>{p.label}</a><small>{p.about}</small></li>)}</ul>
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}

/** A date as a calendar leaf. The sentence beside it gives the full date, so screen readers skip this. */
function DayLeaf({ day }: { day: string }) {
  const month = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
  return <span className="home-day" aria-hidden="true"><small>{month}</small>{Number(day.slice(8, 10))}</span>
}
