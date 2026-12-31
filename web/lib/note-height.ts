import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

/** For a show with a note (components/Festive.tsx): the note's height, as --note. On a phone the note fills the foot of the window, so what would run along the foot runs along the note's top edge instead, and the New Year's ball stops above it (site.css). */
export function useNoteHeight() {
  const ref = useRef<HTMLElement>(null), [height, setHeight] = useState(0)
  // Measured each time the note's words change and before they are drawn. An observer answers only after a frame, and on a slow phone that frame had the duck behind the note.
  useLayoutEffect(() => { if (ref.current) setHeight(ref.current.offsetHeight) })
  // For a change the component doesn't make itself: larger text, or a phone turned on its side.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const watch = new ResizeObserver(() => setHeight(el.offsetHeight))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return { ref, above: { '--note': `${height}px` } as CSSProperties }
}
