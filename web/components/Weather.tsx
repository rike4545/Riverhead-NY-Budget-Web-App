'use client'

import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { announce, inAppleApp, onDisplayChange, onTurn, weather } from '../lib/display'
import { AGAIN, askForSky, lastSky, type Sky } from '../lib/weather'

// Riverhead's weather at the top of every page: rain, snow, fog, clouds, sun or a clear night, whichever the National Weather
// Service last saw nearby (lib/weather.ts). It is drawn beside a page's title, and on the home page over the map of the Town,
// where there are no words. The line under it says what it is and leads to the forecast (WeatherLink.tsx); Display settings
// turns both off. It moves once in a visit, and once more if snow begins. After that it is simply there.
//
// This part is on every page, so it only looks. It asks once the page is idle, and again after a quarter of an hour. The
// drawings are fetched when there is weather to draw. The iPhone app, which shows these pages in its own web view, has none.
const Scene = lazy(() => import('./WeatherScene'))

const MOVED = 'rbl-sky-moved'
/** Whether this is the first weather of a visit, or its first snow. Without storage there is no telling, so it holds still. */
function firstOfVisit({ falls }: Sky) {
  const now = falls === 'snow' || falls === 'both' ? 'snow' : 'yes'
  try { const moved = sessionStorage.getItem(MOVED); if (moved === 'snow' || moved === now) return false; sessionStorage.setItem(MOVED, now); return true } catch { return false }
}

export default function Weather() {
  const [scene, setScene] = useState<{ sky: Sky; moves: boolean } | null>(null)
  useEffect(() => {
    if (inAppleApp()) return
    let gone = false, asking = false, drawn = 'null'
    const draw = (sky: Sky | null) => {
      const next = JSON.stringify(sky)
      if (next === drawn) return
      drawn = next
      setScene(sky && { sky, moves: weather.level() === 'on' && firstOfVisit(sky) })
    }
    const look = async () => {
      if (gone || asking) return
      const known = weather.on() ? lastSky() : null
      draw(known?.sky ?? null)
      if (!weather.on() || (known && Date.now() - known.asked < AGAIN)) return
      asking = true
      const { sky } = await askForSky()
      asking = false
      if (!gone && weather.on()) draw(sky)
      announce('sky')
    }
    if (lastSky()) look()
    else if (window.requestIdleCallback) window.requestIdleCallback(look, { timeout: 2500 })
    else setTimeout(look, 300)
    const stopTurn = onTurn(look), stopChange = onDisplayChange((what) => {
      if (what !== 'weather') return
      if (weather.level() === 'little') setScene((s) => s && { ...s, moves: false }) // it stops where it is
      look()
    })
    return () => { gone = true; stopTurn(); stopChange() }
  }, [])

  const top = scene && document.querySelector('.rbl-page-header, .home-map-sky')
  return top ? <Suspense fallback={null}>{createPortal(<Scene key={scene.sky.at} {...scene} />, top)}</Suspense> : null
}
