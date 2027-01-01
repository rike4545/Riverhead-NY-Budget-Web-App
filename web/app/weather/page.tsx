import PageShell from '../../components/PageShell'
import RiverheadWeather from '../../components/RiverheadWeather'
import LINES from '../../public/data/budget-supplement/line-history.json'
import { OWN_PAGE } from '../../lib/nws'
import { SNOW, snowOvertime, type SupplementLine } from '../../lib/snow-overtime'

// The National Weather Service's warnings, conditions and forecast for Riverhead: the page the line under the weather leads
// to. The live part is components/RiverheadWeather.tsx. What snow costs the Town is from the budget (lib/snow-overtime.ts).

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const line = (account: string) => (LINES.accounts as unknown as SupplementLine[]).find((l) => l.account === account)!
const { snow, supplies, suppliesThisYear, transferred } = snowOvertime(line(SNOW.snowOt), line(SNOW.repairOt), line(SNOW.snowContractual))
const last = supplies.rows.at(-1)!, [vote] = SNOW.transfers2026
const dollars = (n: number | null) => `$${Math.round(n!).toLocaleString('en-US')}`

export const metadata = {
  title: 'Weather and warnings in Riverhead',
  description: 'What the National Weather Service says about Riverhead now: warnings first, then the weather, the next twelve hours, the week ahead and the waters on both sides of the Town.',
}

export default function WeatherPage() {
  return (
    <PageShell
      title="Weather and warnings in Riverhead"
      subtitle="Everything here comes from the National Weather Service and covers the whole Town: warnings first, then the weather now, the next twelve hours, the week ahead and the water."
      live
    >
      <RiverheadWeather>
        <section className="nws-card" aria-labelledby="snow">
          <h2 id="snow">What snow costs the Town</h2>
          <p>
            Salt and outside contractors cost {dollars(last.actual)} in {last.year}, against {dollars(last.adopted)} in the budget. In {vote.date.split(' ').at(-1)} the
            Board added {dollars(transferred)} for salt, for {dollars(suppliesThisYear)} in all, and {dollars(supplies.ytdThisYear)} was spent by {SNOW.ytdThrough}.
          </p>
          <p>
            The adopted {snow.thisYear + 1} budget sets aside <strong>{dollars(supplies.proposed)}</strong> for them and {dollars(snow.proposed)} for plowing overtime.
          </p>
          <p className="nws-note">
            From the <a href={SNOW.source.url}>{SNOW.source.title}</a> and Resolution {vote.number}. <a href={`${base}/funds/DA1/#snow-overtime`}>More on snow in the Highway Fund →</a>
          </p>
        </section>
      </RiverheadWeather>

      <section className="nws-card nws-from" aria-labelledby="from">
        <h2 id="from">Where this comes from</h2>
        <div>
          <p>
            The <a href="https://www.weather.gov/documentation/services-web-api">National Weather Service’s open data site</a>, asked when you open this page and
            every ten minutes after. The warnings are those for Northeast Suffolk, the Service’s zone that takes in all of Riverhead. The forecast is for downtown,
            so it can differ a little in Wading River or Jamesport.
          </p>
          <p>
            The words are the Service’s. This page shortens some, with the rest a click away, and turns the airport’s report from metric. This site is not part of
            the National Weather Service. <strong>In an emergency, call 911.</strong>
          </p>
          <p className="nws-note">To turn off the weather at the top of every page, open Display settings, the “Aa” button.</p>
        </div>
        <ul className="nws-links">
          <li><a href={OWN_PAGE}>The Service’s own page for Riverhead</a></li>
          <li><a href="https://radar.weather.gov/station/KOKX/standard">Radar for Long Island</a></li>
          <li><a href="https://alert.ny.gov/">NY-Alert</a>, the State’s free emergency alerts by phone, text or email</li>
        </ul>
      </section>
    </PageShell>
  )
}
