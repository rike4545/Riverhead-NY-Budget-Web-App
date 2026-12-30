import { useEffect, useRef, useState, type CSSProperties } from 'react'

/** For a show with a note (components/Festive.tsx): the note's height, as --note. On a phone the note fills the foot of the window, so what would run along the foot runs along the note's top edge instead, and the New Year's ball stops above it (site.css). */
export function useNoteHeight() {
  const ref = useRef<HTMLElement>(null), [height, setHeight] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const watch = new ResizeObserver(() => setHeight(el.offsetHeight))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return { ref, above: { '--note': `${height}px` } as CSSProperties }
}
