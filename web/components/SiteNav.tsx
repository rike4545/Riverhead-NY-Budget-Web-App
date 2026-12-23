'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowRight, ChevronDown, Menu, Search, X } from 'lucide-react'
import { GROUPS, normalize, PAGES, placeOf, PRIMARY, QUICK, routeOf, slug, type Link, type Page } from '../lib/site-menu'
import TopicIcon from './TopicIcon'
import { OPEN_TOPIC } from './TopicScope'

const FOUND = 6 // results shown, few enough to leave the full search in view
const FIND = 'find' // the search panel's name in `open`; no topic is called this

// Finding a page by what it is about, not only by its label: "apartments" finds
// the train station project. The descriptions and the ranking are the site
// search's own, fetched the first time a reader opens the menu.
type Found = Page & { about?: string }
type Finder = (query: string) => { pages: Found[]; readAs: string[] }
async function loadFinder(): Promise<Finder> {
  const [{ SITE_PAGES }, { searchEntries }] = await Promise.all([import('../lib/site-pages'), import('../lib/search-rank')])
  const info = new Map(SITE_PAGES.map((p) => [p.path, p]))
  const entries = PAGES.map((page) => {
    // The organization chart is a part of the jobs page, so it doesn't borrow that page's description.
    const about = page.href.includes('#') ? undefined : info.get(routeOf(page.href))
    return { t: 'site', n: `${page.label} ${about?.title ?? ''}`, x: about?.summary ?? '', k: `${about?.keywords ?? ''} ${page.topic.label} ${page.section.title}`, page: { ...page, about: about?.summary } as Found }
  })
  return (query) => {
    const { results, corrections } = searchEntries(entries, query, FOUND)
    return { pages: results.slice(0, FOUND).map((e) => e.page), readAs: corrections.map((c) => c.to) }
  }
}
const byLabel = (query: string): ReturnType<Finder> => ({ pages: PAGES.filter((p) => p.label.toLowerCase().includes(query.toLowerCase())).slice(0, FOUND), readAs: [] })

export default function SiteNav() {
  const pathname = usePathname() || ''
  const [open, setOpen] = useState<string | null>(null) // the open topic's label, or FIND
  const [sheet, setSheet] = useState(false) // the Menu button's panel, on screens too narrow for the bar
  const [query, setQuery] = useState('')
  const [finder, setFinder] = useState<Finder | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const asked = useRef(false)
  const goToFirstLink = useRef(false)
  const goToTopic = useRef(false)

  const q = query.trim()
  const found = useMemo(() => (q ? (finder ? finder(q) : byLabel(q)) : null), [q, finder])
  const here = placeOf(pathname)
  const isHere = (href: string) => !href.includes('#') && routeOf(href) === normalize(pathname)

  // site.css sets the layout from the masthead's own width: "bar", "pane" or "list".
  const layout = () => (menu.current ? getComputedStyle(menu.current).getPropertyValue('--nav-layout').trim() : 'list')
  const buttons = () => Array.from(root.current?.querySelectorAll<HTMLButtonElement>('.nav-topic-button') ?? [])
  const prepare = () => {
    if (asked.current) return
    asked.current = true
    loadFinder().then((f) => setFinder(() => f)).catch(() => { asked.current = false }) // labels still work; the next opening tries again
  }
  const close = (refocus = false) => {
    if (refocus) (layout() === 'bar' ? root.current?.querySelector<HTMLElement>('[aria-expanded="true"]') : toggle.current)?.focus()
    setOpen(null); setSheet(false); setQuery('')
  }
  const toggleSheet = () => {
    if (sheet) return close()
    prepare(); setSheet(true); setOpen(layout() === 'pane' ? (here?.topic ?? GROUPS[0]).label : null)
  }
  // In the two-pane panel one topic is always showing, so pressing it again leaves it.
  const toggleTopic = (label: string) => setOpen((v) => (v === label && layout() !== 'pane' ? null : label))

  useEffect(() => { setOpen(null); setSheet(false); setQuery('') }, [pathname])
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) { setOpen(null); setSheet(false); setQuery('') } }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [])

  // A page's own topic button, in its title band and its last list, opens the menu at that topic (components/TopicScope.tsx).
  useEffect(() => {
    const openAt = (e: Event) => {
      const topic = GROUPS.find((t) => t.key === (e as CustomEvent).detail)
      if (!topic) return
      goToTopic.current = true
      prepare(); setQuery(''); setSheet(layout() !== 'bar'); setOpen(topic.label)
    }
    window.addEventListener(OPEN_TOPIC, openAt)
    return () => window.removeEventListener(OPEN_TOPIC, openAt)
  }, [])

  // While something is open the masthead stays put, and on a phone the page behind does not scroll.
  const active = sheet || open !== null
  useEffect(() => {
    root.current?.closest('header')?.toggleAttribute('data-menu', active)
    document.documentElement.toggleAttribute('data-menu-sheet', sheet && layout() === 'list')
  }, [active, sheet])

  // The masthead slides back in when the reader scrolls up, so the menu is never a long scroll away.
  useEffect(() => {
    const mast = root.current?.closest('header')
    if (!mast) return
    let last = window.scrollY, frame = 0
    const read = () => {
      frame = 0
      const y = window.scrollY
      if (Math.abs(y - last) < 10) return
      mast.toggleAttribute('data-pinned', y < last && y > mast.offsetHeight)
      last = y
    }
    const onScroll = () => { frame ||= requestAnimationFrame(read) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame) }
  }, [])

  useEffect(() => {
    if (open === FIND) { field.current?.focus(); return }
    if (!open) return
    const panel = document.getElementById(`nav-${slug(open)}`)
    if (goToFirstLink.current) { goToFirstLink.current = false; panel?.querySelector('a')?.focus() }
    // Opened from the page: the keyboard moves into the menu, now that it is showing, so Escape and the arrows work.
    if (goToTopic.current) { goToTopic.current = false; panel?.closest('li')?.querySelector('button')?.focus({ preventScroll: true }) }
    // On a phone the topic opened before this one has just closed above it, so bring this one back to the top.
    if (layout() === 'list' && sheet) panel?.closest('li')?.scrollIntoView({ block: 'start' })
  }, [open, sheet])

  function onKeyDown(e: React.KeyboardEvent) {
    const at = e.target as HTMLElement
    if (e.key === 'Escape' && active) { e.preventDefault(); close(true); return }
    const bar = layout() === 'bar'
    if (at.classList.contains('nav-topic-button')) {
      const all = buttons(), i = all.indexOf(at as HTMLButtonElement)
      const step = { [bar ? 'ArrowRight' : 'ArrowDown']: i + 1, [bar ? 'ArrowLeft' : 'ArrowUp']: i - 1, Home: 0, End: all.length - 1 }[e.key]
      if (step !== undefined) { e.preventDefault(); all[(step + all.length) % all.length].focus() }
      else if (e.key === (bar ? 'ArrowDown' : 'ArrowRight')) {
        e.preventDefault()
        const label = GROUPS[i].label
        if (open === label) document.getElementById(`nav-${slug(label)}`)?.querySelector('a')?.focus()
        else { goToFirstLink.current = true; setOpen(label) }
      }
      return
    }
    // Up and down move through whichever list the reader is in. Up from the first link goes back to the topic or
    // the search field it belongs to, and so does left where the topics are beside their pages.
    const owner = at.closest('.nav-topic')?.querySelector<HTMLElement>('.nav-topic-button')
    if (e.key === 'ArrowLeft' && !bar && owner) { e.preventDefault(); owner.focus(); return }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const list = at.closest('.nav-find-panel, .nav-panel')
    if (!list) return
    const links = Array.from(list.querySelectorAll<HTMLElement>('a'))
    const i = links.indexOf(at)
    const next = e.key === 'ArrowDown' ? links[i + 1] : i > 0 ? links[i - 1] : i === 0 ? owner ?? field.current : null
    if (next) { e.preventDefault(); next.focus() }
  }

  const link = ([label, href]: Link) => (
    <li key={href}><a href={href} className="nav-link" aria-current={isHere(href) ? 'page' : undefined}>{label}</a></li>
  )

  return (
    <div
      ref={root}
      className="nav-root"
      onKeyDown={onKeyDown}
      onBlur={(e) => { if (active && e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) close() }}
    >
      <button ref={toggle} type="button" className="nav-toggle rbl-on-dark" aria-expanded={sheet} aria-controls="site-menu" onClick={toggleSheet}>
        {sheet ? <X aria-hidden="true" size={18} strokeWidth={2.25} /> : <Menu aria-hidden="true" size={18} strokeWidth={2.25} />}
        {sheet ? 'Close' : 'Menu'}
      </button>
      <nav ref={menu} id="site-menu" className="nav-menu" aria-label="Site menu" data-open={sheet || undefined} data-finding={found ? '' : undefined}>
        <div className="nav-find">
          <button type="button" className="nav-find-button rbl-on-dark" aria-expanded={open === FIND} aria-controls="nav-find-panel" onClick={() => { prepare(); if (open === FIND) close(); else setOpen(FIND) }}>
            <Search aria-hidden="true" size={16} strokeWidth={2.25} /> Search
          </button>
          <div id="nav-find-panel" className="nav-find-panel" data-open={open === FIND || undefined}>
            <form role="search" className="nav-finder" onSubmit={(e) => { e.preventDefault(); if (q) window.location.assign(found?.pages[0]?.href ?? `${PRIMARY[0][1]}?q=${encodeURIComponent(q)}`) }}>
              <div className="nav-field">
                <Search aria-hidden="true" size={18} />
                <input ref={field} type="search" value={query} onChange={(e) => setQuery(e.target.value)} onFocus={prepare} aria-label="Find a page" placeholder="Find a page: police, apartments…" autoComplete="off" enterKeyHint="go" />
              </div>
            </form>
            <p role="status" className="rbl-sr-only">{found ? `${found.pages.length} ${found.pages.length === 1 ? 'page' : 'pages'} found` : ''}</p>
            {found ? (
              <div className="nav-found">
                {found.readAs.length > 0 && <p className="nav-note">Showing pages for “{found.readAs.join(' ')}”</p>}
                {found.pages.length > 0
                  ? <ul>{found.pages.map((p) => (
                      <li key={p.href} data-topic={p.topic.key}><a href={p.href} className="nav-link nav-hit" aria-current={isHere(p.href) ? 'page' : undefined}>
                        <strong>{p.label}</strong> <span>{p.topic.label}</span>
                        {p.about && <small>{p.about}</small>}
                      </a></li>
                    ))}</ul>
                  : <p className="nav-note">No page matches “{q}”.</p>}
                <a href={`${PRIMARY[0][1]}?q=${encodeURIComponent(q)}`} className="nav-link nav-all">Search all the records for “{q}” <ArrowRight aria-hidden="true" size={16} /></a>
              </div>
            ) : (
              <div className="nav-quick">
                <ul>{QUICK.map(link)}</ul>
                <a href={PRIMARY[0][1]} className="nav-link nav-all">{PRIMARY[0][0]} <ArrowRight aria-hidden="true" size={16} /></a>
              </div>
            )}
          </div>
        </div>
        <ul className="nav-topics">
          {GROUPS.map((t) => {
            const id = `nav-${slug(t.label)}`
            const inside = here?.topic === t
            return (
              <li key={t.key} className="nav-topic" data-topic={t.key} data-here={inside || undefined}>
                <button type="button" className="nav-topic-button" aria-expanded={open === t.label} aria-controls={id} aria-describedby={`${id}-hint`} onClick={() => toggleTopic(t.label)}>
                  <TopicIcon topic={t.key} size={20} className="nav-topic-icon" />
                  <span>{t.label}</span>
                  <small id={`${id}-hint`}>{inside ? `You’re on: ${here!.label}` : t.hint}</small>
                  <ChevronDown aria-hidden="true" size={16} strokeWidth={2.25} className="nav-topic-chevron" />
                </button>
                <div id={id} className="nav-panel" hidden={open !== t.label}>
                  <p className="nav-hint">{t.hint}</p>
                  <div className="nav-sections">
                    {t.sections.map((s) => (
                      <div key={s.title} className="nav-section">
                        <p id={`${id}-${slug(s.title)}`}>{s.title}</p>
                        <ul aria-labelledby={`${id}-${slug(s.title)}`}>{s.links.map(link)}</ul>
                      </div>
                    ))}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
