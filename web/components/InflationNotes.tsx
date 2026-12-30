'use client'

import { useEffect } from 'react'
import { inflation, onDisplayChange } from '../lib/display'

// Adds the adjusted amounts to the page while "Adjust for inflation" is on, and takes them away when it is off. The rules
// are a script of their own that is fetched only when the switch is first turned on.
export default function InflationNotes() {
  useEffect(() => {
    let stop: (() => void) | null = null, wanted = false
    const follow = () => {
      if (inflation.on() === wanted) return
      wanted = !wanted
      if (!wanted) { stop?.(); stop = null; return }
      import('./inflation-pass').then(({ start }) => { if (wanted && !stop) stop = start(document.querySelector('main') ?? document.body) })
    }
    follow()
    const deaf = onDisplayChange(follow)
    return () => { deaf(); stop?.() }
  }, [])
  return null
}
