'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowRight, ChevronDown, Menu, Search, X } from 'lucide-react'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
type Link = [label: string, href: string]
type Section = { title: string; links: Link[] }
type Topic = { label: string; hint: string; sections: Section[] }

// The site's menu: nine topics, each in a few headed sections of no more than
// five pages, so a reader scans headings instead of a long list. A topic is a
// word a resident would use, and its hint says what is inside. Labels are in
// sentence case (DESIGN.md) and name what the reader gets. Each page appears
// once; scripts/verify-menu.mjs checks all of that. The Android app's parity
// check reads the routes from here too, from PRIMARY down to QUICK.
const PRIMARY: Link[] = [['Search all records', `${base}/search/`]]

const GROUPS: Topic[] = [
  { label: 'Taxes', hint: 'What you pay, what limits it and who gets a break', sections: [
    { title: 'Your taxes', links: [
      ['Your property taxes', `${base}/tax-bill/`], ['Where your Town levy goes', `${base}/taxpayer-impact/`], ['Assessment roll', `${base}/assessment/`], ['Population and tax base', `${base}/community/`],
    ] },
    { title: 'Limits and breaks', links: [
      ['Property-tax cap', `${base}/tax-cap/`], ['The tax-cap letter, checked', `${base}/tax-cap-letter/`], ['A 0% or 1% levy for 2027', `${base}/zero-percent-2027/`], ['IDA tax breaks', `${base}/ida/`],
    ] },
    { title: 'Other household bills', links: [
      ['Energy bills and Albany', `${base}/energy-bills/`], ['Optimum cable franchise and Verizon', `${base}/cable-franchise/`],
    ] },
  ] },
  { label: '2027 budget', hint: 'What was adopted and what changed', sections: [
    { title: 'The budget', links: [
      ['The 2027 budget', `${base}/tentative-2027/`], ['What changed from 2026', `${base}/what-changed/`], ['Budget amendments', `${base}/budget-amendments-2027/`], ['Where the money goes (flow chart)', `${base}/budget-flow/`], ['How the budget is adopted', `${base}/budget-adoption/`],
    ] },
    { title: 'Forecasts and what-ifs', links: [
      ['2027 forecast', `${base}/predict-2027/`], ['Ways to cut 2027 spending', `${base}/spending-reduction-2027/`], ['Try your own budget', `${base}/scenarios/`],
    ] },
    { title: 'Neighboring towns', links: [
      ['Brookhaven’s 2027 budget', `${base}/brookhaven-2027/`], ['Southold’s 2027 budget', `${base}/southold-2027/`],
    ] },
  ] },
  { label: 'Finances', hint: 'Revenue, funds, savings and debt', sections: [
    { title: 'Money in and out', links: [
      ['Revenue', `${base}/revenue/`], ['Grants', `${base}/grants/`], ['Budget by fund', `${base}/funds/`], ['General Fund', `${base}/general-fund/`], ['Compare budgets', `${base}/compare/`],
    ] },
    { title: 'Savings and debt', links: [
      ['Savings and reserves', `${base}/reserves/`], ['How savings were used', `${base}/fund-balance-draws/`], ['Projects and borrowing', `${base}/capital-debt/`], ['Credit rating', `${base}/credit-rating/`],
    ] },
    { title: 'Results over time', links: [
      ['Financial health', `${base}/analytics/`], ['Fiscal history, 2007 onward', `${base}/fiscal-history/`], ['Annual financial report', `${base}/annual-report/`],
    ] },
  ] },
  { label: 'Spending', hint: 'Police, roads, contracts and checks', sections: [
    { title: 'By service', links: [
      ['Spending by service', `${base}/programs/`], ['Police spending and crime', `${base}/police-crime/`], ['School resource officers', `${base}/school-resource-officers/`], ['Ambulance funding', `${base}/rvac-funding/`], ['Road spending', `${base}/road-spending/`],
    ] },
    { title: 'Against the budget', links: [
      ['Budget vs. actual spending', `${base}/budget-accuracy/`], ['Budget changes the Board approved', `${base}/budget-changes/`], ['Budget reconciliation', `${base}/budget-reconciliation/`], ['Unusual spending patterns', `${base}/outliers/`], ['Department efficiency', `${base}/department-efficiency/`],
    ] },
    { title: 'Contracts and lawyers', links: [
      ['Contracts and bids', `${base}/contracts/`], ['Legal costs', `${base}/legal-costs/`], ['Regional CPF counsel', `${base}/regional-cpf-counsel/`],
    ] },
  ] },
  { label: 'Pay and staff', hint: 'What employees earn and who works where', sections: [
    { title: 'Pay', links: [
      ['Employee pay and overtime', `${base}/payroll/`], ['Top earners and overtime', `${base}/top-earners/`], ['Management pay and benefits', `${base}/management-compensation/`], ['Supervisor’s office pay compared', `${base}/supervisor-office-pay/`], ['Elected officials and pensions', `${base}/officials/`],
    ] },
    { title: 'Jobs and benefits', links: [
      ['Town jobs and staffing', `${base}/workforce-by-title/`], ['Organization chart', `${base}/workforce-by-title/#organization`], ['Fringe benefits', `${base}/fringe-benefits/`], ['2026 retirement buyout', `${base}/buyout/`],
    ] },
  ] },
  { label: 'Town Board', hint: 'Votes, meetings and the people in office', sections: [
    { title: 'Votes and meetings', links: [
      ['Board votes', `${base}/meetings/`], ['How each member votes', `${base}/board-votes/`], ['Board attendance', `${base}/board-attendance/`], ['Cost of Board decisions', `${base}/fiscal-impact/`], ['Open Meetings Law', `${base}/open-meetings/`],
    ] },
    { title: 'People in office', links: [
      ['Supervisor’s promises', `${base}/supervisor-promises/`], ['State of the Town addresses', `${base}/state-of-the-town/`], ['Supervisors and Council history', `${base}/town-history/`], ['Officials on social media', `${base}/official-social-media/`], ['Following how the Town is governed', `${base}/governance-accountability/`],
    ] },
  ] },
  { label: 'Land and projects', hint: 'Downtown, Calverton, housing and open space', sections: [
    { title: 'Downtown', links: [
      ['Town Square project', `${base}/town-square/`], ['Train station project', `${base}/train-station/`], ['Downtown Pattern Book', `${base}/pattern-book/`], ['Downtown Arts District', `${base}/arts-district/`],
    ] },
    { title: 'Other Town sites', links: [
      ['EPCAL at Calverton', `${base}/epcal/`], ['New Justice Court at 200 Howell', `${base}/justice-court/`], ['The former armory and the YMCA', `${base}/armory/`],
    ] },
    { title: 'Plans and housing', links: [
      ['Comprehensive Plan tracker', `${base}/comprehensive-plan/`], ['2003 and 2024 plans compared', `${base}/comprehensive-plans/`], ['Community Housing Plan', `${base}/housing-plan/`],
    ] },
    { title: 'Open space', links: [
      ['Community Preservation Fund', `${base}/community-preservation-fund/`], ['Preserved land', `${base}/preserved-land/`], ['Transfer of development rights', `${base}/tdr/`],
    ] },
  ] },
  { label: 'Elections', hint: 'Results, candidates and campaign money', sections: [
    { title: 'Results', links: [
      ['Board election results', `${base}/board-elections/`], ['Election map', `${base}/election-map/`],
    ] },
    { title: 'Candidates', links: [
      ['2026 candidates', `${base}/candidate-watch/`], ['Candidates’ proposals, costed', `${base}/candidate-cost-benefit/`], ['Running for Town office', `${base}/run-for-office/`],
    ] },
    { title: 'Money and law', links: [
      ['Campaign finance', `${base}/campaign-finance/`], ['Donation map', `${base}/donation-map/`], ['Election law case', `${base}/election-law-case/`],
    ] },
  ] },
  { label: 'Help', hint: 'Start here, the glossary, sources and tools', sections: [
    { title: 'New here', links: [
      ['Start here', `${base}/guide/`], ['Guided tour', `${base}/explore/`], ['Questions residents ask', `${base}/answers/`],
    ] },
    { title: 'Explained', links: [
      ['Glossary of terms', `${base}/glossary/`], ['How the Town’s books work', `${base}/accounting-basics/`], ['Budget best practices (GFOA)', `${base}/gfoa/`],
    ] },
    { title: 'Sources and records', links: [
      ['Original documents', `${base}/sources/`], ['Downloads', `${base}/downloads/`], ['How to check a figure', `${base}/evidence/`], ['Data quality and freshness', `${base}/data-quality/`], ['Records the Town has not published', `${base}/records/`],
    ] },
    { title: 'Tools and rights', links: [
      ['Fiscal impact statement helper', `${base}/fiscal-impact-helper/`], ['Resolution builder', `${base}/resolution-builder/`], ['Know your rights (ICE)', `${base}/know-your-rights/`],
    ] },
  ] },
]

// Shown under the search field before anything is typed. These repeat pages that
// have their place above, so they come after GROUPS, where the parity checks stop.
const QUICK: Link[] = [
  ['Property taxes', `${base}/tax-bill/`], ['2027 budget', `${base}/tentative-2027/`], ['Employee pay', `${base}/payroll/`], ['Board votes', `${base}/meetings/`],
]

const FOUND = 6 // results shown, few enough to leave the full search in view
const FIND = 'find' // the search panel's name in `open`; no topic is called this
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const normalize = (p: string) => (p.endsWith('/') ? p : `${p}/`)
const routeOf = (href: string) => normalize((base && href.startsWith(base) ? href.slice(base.length) : href).split('#')[0] || '/')

type Page = { label: string; href: string; topic: string; section: string; about?: string }
const PAGES: Page[] = GROUPS.flatMap((t) => t.sections.flatMap((s) => s.links.map(([label, href]) => ({ label, href, topic: t.label, section: s.title }))))

// Finding a page by what it is about, not only by its label: "apartments" finds
// the train station project. The descriptions and the ranking are the site
// search's own, fetched the first time a reader opens the menu.
type Finder = (query: string) => { pages: Page[]; readAs: string[] }
async function loadFinder(): Promise<Finder> {
  const [{ SITE_PAGES }, { searchEntries }] = await Promise.all([import('../lib/site-pages'), import('../lib/search-rank')])
  const info = new Map(SITE_PAGES.map((p) => [p.path, p]))
  const entries = PAGES.map((page) => {
    // The organization chart is a part of the jobs page, so it doesn't borrow that page's description.
    const about = page.href.includes('#') ? undefined : info.get(routeOf(page.href))
    return { t: 'site', n: `${page.label} ${about?.title ?? ''}`, x: about?.summary ?? '', k: `${about?.keywords ?? ''} ${page.topic} ${page.section}`, page: { ...page, about: about?.summary } }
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

  const q = query.trim()
  const found = useMemo(() => (q ? (finder ? finder(q) : byLabel(q)) : null), [q, finder])
  const here = PAGES.find((p) => !p.href.includes('#') && routeOf(p.href) === normalize(pathname))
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
    prepare(); setSheet(true); setOpen(layout() === 'pane' ? here?.topic ?? GROUPS[0].label : null)
  }
  // In the two-pane panel one topic is always showing, so pressing it again leaves it.
  const toggleTopic = (label: string) => setOpen((v) => (v === label && layout() !== 'pane' ? null : label))

  useEffect(() => { setOpen(null); setSheet(false); setQuery('') }, [pathname])
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) { setOpen(null); setSheet(false); setQuery('') } }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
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
                      <li key={p.href}><a href={p.href} className="nav-link nav-hit" aria-current={isHere(p.href) ? 'page' : undefined}>
                        <strong>{p.label}</strong> <span>{p.topic}</span>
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
            const inside = here?.topic === t.label
            return (
              <li key={t.label} className="nav-topic" data-here={inside || undefined}>
                <button type="button" className="nav-topic-button" aria-expanded={open === t.label} aria-controls={id} aria-describedby={`${id}-hint`} onClick={() => toggleTopic(t.label)}>
                  <span>{t.label}</span>
                  <small id={`${id}-hint`}>{inside ? `You’re on: ${here!.label}` : t.hint}</small>
                  <ChevronDown aria-hidden="true" size={16} strokeWidth={2.25} />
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
