'use client'

import { useEffect, useRef, useState } from 'react'

// "On this page" for a long page (DESIGN.md: "Long pages get an 'On this page'
// list"). A page opts in through PageShell's `contents` prop.
//
// The disclosure is in the server HTML, closed, so it takes its space before
// the script runs and nothing below it moves. In the browser it lists the
// page's section headings (each h2 in the page content, except the "In plain
// English" box and anything inside a closed disclosure), giving a heading
// without an id a stable one from its words. A link to one of those ids that
// arrived before they existed is honoured once they do.
type Item = { id: string; text: string }

const slug = (s: string) =>
  s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'section'

export default function OnThisPage() {
  const ref = useRef<HTMLElement>(null)
  const [items, setItems] = useState<Item[] | null>(null)

  useEffect(() => {
    const content = ref.current?.closest('main')?.querySelector('.rbl-page-content')
    if (!content) return
    const used = new Set(Array.from(document.querySelectorAll('[id]'), (e) => e.id))
    const found: Item[] = []
    for (const h of Array.from(content.querySelectorAll('h2'))) {
      const text = (h.textContent || '').trim()
      if (!text || h.closest('[data-plain-callout]') || h.closest('details:not([open])')) continue
      if (!h.id) {
        let id = slug(text)
        for (let n = 2; used.has(id); n++) id = `${slug(text)}-${n}`
        h.id = id
        used.add(id)
      }
      found.push({ id: h.id, text })
    }
    setItems(found)
    const hash = decodeURIComponent(window.location.hash.slice(1))
    if (hash && found.some((f) => f.id === hash)) document.getElementById(hash)?.scrollIntoView()
  }, [])

  // Fewer than three sections is not worth a list.
  if (items && items.length < 3) return null
  return (
    <nav ref={ref} aria-label="On this page" className="rbl-on-this-page">
      <details>
        <summary>On this page{items ? ` (${items.length} sections)` : ''}</summary>
        <ol>
          {(items ?? []).map((i) => (
            <li key={i.id}><a href={`#${i.id}`}>{i.text}</a></li>
          ))}
        </ol>
      </details>
    </nav>
  )
}
