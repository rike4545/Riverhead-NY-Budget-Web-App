'use client'

import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { announce, inAppleApp, onDisplayChange, onTurn, weather } from '../lib/display'
import { AGAIN, askForSky, lastSky, type Sky } from '../lib/weather'

// Riverhead's weather at the top of every page: rain, snow, fog, clouds, sun or a clear night, whichever the National Weather
// Service last saw nearby (lib/weather.ts). It is drawn behind a page's title, and on the home page over the map of the Town,
// where there are no words. Display settings says what it is and turns it off.
//
// This part is on every page, so it only looks. It asks once the page is idle, and again after a quarter of an hour. The
// drawings are fetched when there is weather to draw. The iPhone app, which shows these pages in its own web view, has none.
const Scene = lazy(() => import('./WeatherScene'))

export default function Weather() {
  const [sky, setSky] = useState<Sky | null>(null)
  useEffect(() => {
    if (inAppleApp()) return
    let gone = false, asking = false
    const look = async () => {
      if (gone || asking) return
      const known = weather.on() ? lastSky() : null
      setSky(known?.sky ?? null)
      if (!weather.on() || (known && Date.now() - known.asked < AGAIN)) return
      asking = true
      const { sky } = await askForSky()
      asking = false
      if (!gone && weather.on()) setSky(sky)
      announce('sky')
    }
    if (lastSky()) look()
    else if (window.requestIdleCallback) window.requestIdleCallback(look, { timeout: 2500 })
    else setTimeout(look, 300)
    const stopTurn = onTurn(look), stopChange = onDisplayChange((what) => { if (what === 'weather') look() })
    return () => { gone = true; stopTurn(); stopChange() }
  }, [])

  const top = sky && document.querySelector('.rbl-page-header, .home-map-sky')
  return top ? <Suspense fallback={null}>{createPortal(<Scene key={sky.at} sky={sky} />, top)}</Suspense> : null
}
