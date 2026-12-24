'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { TriangleAlert } from 'lucide-react'
import { onDisplayChange, weather } from '../lib/display'
import { base, normalize } from '../lib/site-menu'
import { lastSky } from '../lib/weather'

// The line under the weather at the top of a page: what it is just now, or the most serious warning for the Town, and the way
// to the rest of it (/weather/). It is one short line from the start, so nothing moves when a report comes. A reader who turns
// the weather off turns this off too: app/layout.tsx says so on <html> before the first paint, and site.css hides it.

/** "Light rain, 59°F" and no warning, or the warning alone: "High wind warning and 2 more". */
function news() {
  const known = weather.on() ? lastSky() : null, warned = known?.warned?.filter((w) => w.until > Date.now()) ?? []
  if (warned.length) return { warned: true, says: warned.length > 1 ? `${warned[0].event} and ${warned.length - 1} more` : warned[0].event }
  return known?.sky ? { warned: false, says: known.sky.degrees === null ? known.sky.words : `${known.sky.words}, ${known.sky.degrees}°F` } : null
}

export default function WeatherLink() {
  const [now, setNow] = useState<ReturnType<typeof news>>(null)
  useEffect(() => {
    const read = () => setNow(news())
    read()
    return onDisplayChange((what) => { if (what === 'weather' || what === 'sky') read() })
  }, [])

  if (normalize(usePathname() ?? '/') === '/weather/') return null
  return (
    <a href={`${base}/weather/`} className="rbl-weather-link">
      {now?.warned && <TriangleAlert aria-hidden="true" size={15} strokeWidth={2.25} />}
      <span>{now ? <><span className="rbl-sr-only">Riverhead’s weather: </span>{now.says}{!now.warned && '. Full forecast'}</> : 'Riverhead’s weather'} →</span>
    </a>
  )
}
