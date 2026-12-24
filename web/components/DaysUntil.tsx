'use client'

import { useEffect, useState } from 'react'

/** ", 489 days from today": how long until a day such as 2028-04-26. It appears once the page has loaded, since the page is built on one day and read on others, and not at all once the day has come. */
export default function DaysUntil({ day }: { day: string }) {
  const [days, setDays] = useState<number | null>(null)
  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
    setDays(Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000))
  }, [day])
  return days && days > 0 ? <>, {days.toLocaleString('en-US')} {days === 1 ? 'day' : 'days'} from today</> : null
}
