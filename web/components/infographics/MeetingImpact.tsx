import fiscalIndex from '../../public/data/meetings/fiscal-index.json'
import { countWord } from '../../lib/fund-balance-policies'
import MeetingDollars, { type MeetingBar } from './MeetingDollars'
import { shortMoney } from './format'

type Resolution = { number: string | null; title: string; amount: number | null }
type Meeting = {
  slug: string
  meetingDate: string
  summary: { total: number; markedNo: number; markedYes: number; understatedMarkedNo: number; identifiedDollarsAtStake: number; pricedResolutions: number }
  resolutions: Resolution[]
}

// Each Town Board meeting's own fiscal-impact statements, drawn as the dollars
// the statements tie to a resolution. Picking a meeting names the resolution
// behind most of it and counts the rest.
const meetings: Meeting[] = (fiscalIndex.meetings as string[])
  .map((slug) => require(`../../public/data/meetings/${slug}-fiscal.json`) as Meeting)
  .filter((m) => m.summary && typeof m.summary.total === 'number')
  .sort((a, b) => a.meetingDate.localeCompare(b.meetingDate))
  .slice(-8)

const day = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })

export default function MeetingImpact() {
  if (meetings.length === 0) return null
  const bars: MeetingBar[] = meetings.map((m) => {
    const top = m.resolutions.reduce<Resolution | null>((best, r) => ((r.amount ?? 0) > (best?.amount ?? 0) ? r : best), null)
    const s = m.summary
    return {
      slug: m.slug, short: day(m.meetingDate, { month: 'short', day: 'numeric' }), long: day(m.meetingDate, { month: 'long', day: 'numeric', year: 'numeric' }),
      dollars: s.identifiedDollarsAtStake, priced: s.pricedResolutions, total: s.total, markedNo: s.markedNo, markedYes: s.markedYes, understated: s.understatedMarkedNo,
      top: top?.amount ? { number: top.number, title: top.title, amount: top.amount } : null,
    }
  })
  const peak = bars.reduce((a, b) => (b.dollars > a.dollars ? b : a))
  return (
    <MeetingDollars
      bars={bars}
      title={`The ${peak.long.replace(/, \d{4}$/, '')} meeting put ${shortMoney(peak.dollars)} at stake, the most of the last ${countWord(bars.length).toLowerCase()}`}
      lede="Dollars that each meeting’s fiscal-impact statements tie to a resolution. It is not the total the Town spent. Pick a meeting to see what is behind it."
      source="Source: Town of Riverhead agenda packets (Fiscal Impact Statements), parsed by this site. Only dollars the statements tie to a resolution are counted; resolutions without a stated amount are not."
    />
  )
}
