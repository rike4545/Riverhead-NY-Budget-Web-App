import scheduleJson from '../public/data/meetings/upcoming.json'
import { released2027 } from '../lib/tentative-2027'
import { stageDoc } from '../lib/budget-stages'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''

type TimelineMeeting = {
  slug: string
  date: string
  startDateTime: string
  type: string
  agendaPublished: boolean
  docket: { seq: number; number: string; title: string }[]
  hearings: string[]
}

type TimelineData = {
  recent?: TimelineMeeting[]
  meetings: TimelineMeeting[]
}

type Forecast = {
  date: string
  phase: string
  confidence: 'Medium' | 'High' | 'Very high'
  why: string
  statute: string
  lawUrl: string
  /** What the meeting record shows, once the budget is adopted (minutes, agenda packets, lib/budget-amendments-2027.ts). */
  outcome: string
}

const schedule = scheduleJson as TimelineData
const meetings = [...(schedule.recent ?? []), ...schedule.meetings]
const byDate = new Map(meetings.map((m) => [m.date, m]))

const forecasts: Forecast[] = [
  {
    date: '2026-10-06',
    phase: 'Board review / preliminary-budget work',
    confidence: 'High',
    why: 'The tentative budget must be presented to the Board at a regular or special meeting by October 5. Riverhead’s next published regular meeting is October 6, so the initial presentation must occur earlier; October 6 is the first regular meeting positioned for formal review, revisions, or conversion to the preliminary budget.',
    statute: 'Town Law §106(3)–(4)',
    outcome: 'The Board adopted Resolution 2026-923 unanimously, directing the Town Clerk to publish and post notice of the public hearing on the 2027 Preliminary Budget.',
    lawUrl: 'https://www.nysenate.gov/legislation/laws/TWN/106',
  },
  {
    date: '2026-10-20',
    phase: 'Preliminary-budget revisions / hearing setup',
    confidence: 'Medium',
    why: 'This is the last published regular meeting before the November 5 hearing deadline. It is a natural window for final preliminary-budget revisions, hearing procedure, and—only if needed—tax-cap override steps. None of those are treated as actual agenda items until the Town publishes them.',
    statute: 'Town Law §§106, 108',
    outcome: 'The Board adopted six amendments to the 2027 Preliminary Budget, Resolutions 2026-935 to 2026-940: five by 4–0 and one unanimously.',
    lawUrl: 'https://www.nysenate.gov/legislation/laws/TWN/108',
  },
  {
    date: '2026-11-05',
    phase: 'Preliminary-budget public hearing',
    confidence: 'Very high',
    why: 'Town Law requires the preliminary-budget hearing on or before the Thursday immediately following the general election. In 2026 that deadline is Thursday, November 5—and Riverhead has a regular Town Board meeting scheduled that exact day.',
    statute: 'Town Law §108',
    outcome: 'The hearing was held. The minutes record it opening at 2:32 p.m. with “No public comment,” and held open for written comment for 10 days, to November 15.',
    lawUrl: 'https://www.nysenate.gov/legislation/laws/TWN/108',
  },
  {
    date: '2026-11-17',
    phase: 'Final 2027 budget adoption',
    confidence: 'Very high',
    why: 'The annual budget must be adopted by November 20. November 17 was Riverhead’s last regular Town Board meeting before that deadline, and the Board adopted the 2027 budget that night, Resolution 2026-995, 5–0.',
    statute: 'Town Law §109(2)',
    outcome: 'The Board adopted the 2027 budget, Resolution 2026-995, 5–0: the Preliminary unchanged, $120,854,219 across all funds.',
    lawUrl: 'https://www.nysenate.gov/legislation/laws/TWN/109',
  },
]

function publishedBudgetItem(m?: TimelineMeeting) {
  if (!m) return false
  const text = [...m.hearings, ...m.docket.map((d) => `${d.number} ${d.title}`)].join(' ')
  return /\bbudget\b/i.test(text)
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  })
}

export default function BudgetProcessMeetingForecast() {
  const adopted = Boolean(stageDoc(2027, 'adopted'))
  return (
    <section aria-label="2027 budget process meeting forecast" style={{ margin: '22px 0 28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'end', marginBottom: 10 }}>
        <div>
          <div style={{ color: 'var(--rbl-badge)', fontSize: 13, fontWeight: 700 }}>{adopted ? '2027 budget process · the record' : '2027 budget process · forecast'}</div>
          <h2 style={{ margin: '3px 0 4px', color: 'var(--rbl-title)', fontSize: 23 }}>{adopted ? 'Which Town Board meetings carried the budget' : 'Which Town Board meetings are likely to carry the budget?'}</h2>
          <p style={{ margin: 0, color: 'var(--rbl-text-muted)', maxWidth: 850, fontSize: 13.5, lineHeight: 1.5 }}>
            {adopted
              ? 'Before the budget was adopted these cards were predictions from New York Town Law deadlines and Riverhead’s published meeting dates. Each now shows what the meeting record shows.'
              : <>These are predictions derived from New York Town Law deadlines and Riverhead&apos;s published meeting dates. They are intentionally separate from the official agenda-item list above. A prediction becomes an actual item only when the Town publishes it.</>}
          </p>
        </div>
      </div>

      {released2027 ? (
      <div data-tentative-released style={{ background: 'var(--rbl-success-bg)', border: '1px solid var(--rbl-success-border)', borderRadius: 13, padding: 13, marginBottom: 10 }}>
        <strong style={{ color: 'var(--rbl-success-strong)' }}>{stageDoc(2027, 'adopted') ? 'The 2027 budget is adopted.' : 'The 2027 Tentative Budget is out.'}</strong>
        <div style={{ color: 'var(--rbl-text-body)', fontSize: 13, lineHeight: 1.5, marginTop: 4 }}>
          {stageDoc(2027, 'adopted')
            ? 'The Board amended the Tentative on October 20, heard the public on November 5 and adopted the budget on November 17, 2026. The meetings below were where each step happened.'
            : 'The Town has published it. The meetings below are where the Board can change it, hear the public on it and adopt it.'}{' '}
          <a href={`${base}/tentative-2027/`} style={link}>The Tentative against the forecast →</a>
        </div>
      </div>
      ) : (
      <div style={{ background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', borderRadius: 13, padding: 13, marginBottom: 10 }}>
        <strong style={{ color: 'var(--rbl-warn-strong)' }}>Watch for an additional meeting on or before October 5.</strong>
        <div style={{ color: 'var(--rbl-text-body)', fontSize: 13, lineHeight: 1.5, marginTop: 4 }}>
          Department estimates are due September 20; the tentative budget is due to the Town Clerk by September 30; and the Clerk must present it to the Board at a regular or special meeting by October 5. Because Riverhead&apos;s next published regular meeting is October 6, the Town must either present the budget early or use another qualifying meeting before the deadline.
          {' '}<a href="https://www.nysenate.gov/legislation/laws/TWN/104" target="_blank" rel="noreferrer" style={link}>§104 ↗</a>{' '}
          <a href="https://www.nysenate.gov/legislation/laws/TWN/106" target="_blank" rel="noreferrer" style={link}>§106 ↗</a>
        </div>
      </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(260px,100%),1fr))', gap: 10 }}>
        {forecasts.map((f) => {
          const meeting = byDate.get(f.date)
          const actual = adopted || publishedBudgetItem(meeting)
          return (
            <article key={f.date} data-budget-forecast-date={f.date} style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 14, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--rbl-title)', fontWeight: 900, fontSize: 13 }}>{formatDate(f.date)}</span>
                <span style={{ background: actual ? 'var(--rbl-success-bg)' : 'var(--rbl-surface-2)', color: actual ? 'var(--rbl-success-strong)' : 'var(--rbl-text-muted)', borderRadius: 999, padding: '2px 8px', fontSize: 10.5, fontWeight: 900 }}>
                  {adopted ? 'WHAT HAPPENED' : actual ? 'PUBLISHED BUDGET ITEM' : `${f.confidence.toUpperCase()} FORECAST`}
                </span>
              </div>
              <h3 style={{ color: 'var(--rbl-title)', fontSize: 16, margin: '7px 0 5px' }}>{f.phase}</h3>
              <p style={{ color: 'var(--rbl-text-body)', fontSize: 12.8, lineHeight: 1.5, margin: 0 }}>{adopted ? f.outcome : f.why}</p>
              <div style={{ marginTop: 8, fontSize: 11.5 }}>
                <a href={f.lawUrl} target="_blank" rel="noreferrer" style={link}>{f.statute} ↗</a>
              </div>
            </article>
          )
        })}
      </div>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 11.5, lineHeight: 1.45, margin: '9px 0 0' }}>
        Forecast rule: statutory deadlines determine the required window; Riverhead&apos;s published regular-meeting schedule determines the most likely meeting. If the Town publishes an earlier hearing, adoption, special meeting, or budget resolution, the official item replaces the forecast.
      </p>
    </section>
  )
}

const link = { color: 'var(--rbl-link)', fontWeight: 800, textDecoration: 'none' } as const
