'use client'

import { usePathname } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { base, placeOf, slug, type TopicKey } from '../lib/site-menu'
import TopicIcon from './TopicIcon'

// Where a page sits in the menu, shown on the page itself. The topic comes from
// the page's address, so no page has to say which topic it belongs to.

/** Opens the site menu at a topic (components/SiteNav.tsx listens for it). */
export const OPEN_TOPIC = 'rbl:open-topic'
/** A link that opens the site menu at a topic. Without scripts, or in a new tab, it goes to the topic on the home page. */
export function MenuLink({ topic, ...props }: { topic: TopicKey } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      href={`${base}/#${topic}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        window.dispatchEvent(new CustomEvent(OPEN_TOPIC, { detail: topic }))
      }}
    />
  )
}

/** The page's outer box, carrying its topic so site.css can colour the header and the last list. */
export default function TopicScope({ children }: { children: React.ReactNode }) {
  return <div className="rbl-page" data-topic={placeOf(usePathname())?.topic.key}>{children}</div>
}

/** The topic's name in a page's header: a way to the topic's other pages. */
export function TopicLink() {
  const topic = placeOf(usePathname())?.topic
  if (!topic) return null
  return (
    <MenuLink topic={topic.key} className="rbl-topic-link">
      <TopicIcon topic={topic.key} size={16} strokeWidth={2.25} /> {topic.label}<span className="rbl-sr-only">: more pages on this topic</span> <ChevronDown aria-hidden="true" size={15} strokeWidth={2.25} />
    </MenuLink>
  )
}

/** The topic's other pages, at the end of a page. A phone lists the page's own section and opens the menu for the rest. */
export function TopicEnd() {
  const place = placeOf(usePathname())
  if (!place) return null
  const { topic, section: here, href } = place
  return (
    <nav className="rbl-topic-end" aria-labelledby="topic-end">
      <div className="rbl-wrap">
        <h2 id="topic-end"><TopicIcon topic={topic.key} size={24} /> More in {topic.label}</h2>
        <div className="rbl-topic-sections">
          {topic.sections.map((s) => (
            <div key={s.title} data-here={s === here || undefined}>
              <h3 id={`end-${slug(s.title)}`}>{s.title}</h3>
              <ul aria-labelledby={`end-${slug(s.title)}`}>
                {s.links.map(([label, to]) => <li key={to}><a href={to} aria-current={to === href ? 'page' : undefined}>{label}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
        <MenuLink topic={topic.key} className="rbl-topic-all">All of {topic.label} <ChevronDown aria-hidden="true" size={16} strokeWidth={2.25} /></MenuLink>
      </div>
    </nav>
  )
}
