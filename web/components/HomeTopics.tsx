import { ChevronDown } from 'lucide-react'
import { homeFacts } from '../lib/home-facts'
import { base, GROUPS, PAGES, PRIMARY, routeOf } from '../lib/site-menu'
import TopicIcon from './TopicIcon'
import { MenuLink } from './TopicScope'

// The menu's nine topics on the home page, each led by one figure
// (lib/home-facts.ts), with a link to the page that proves it and a button that
// opens the menu at the topic. A page's topic button comes here when scripts are
// off, so each topic keeps its key as its id.
const labels = new Map([...PRIMARY, ...PAGES.map((p) => [p.label, p.href] as const)].map(([label, href]) => [routeOf(href), label]))

export default function HomeTopics() {
  return (
    <ul className="home-topics">
      {GROUPS.map((t) => {
        const fact = homeFacts[t.key]
        const count = t.sections.reduce((n, s) => n + s.links.length, 0)
        return (
          <li key={t.key} id={t.key} data-topic={t.key}>
            <h3><TopicIcon topic={t.key} size={20} /> {t.label}</h3>
            {fact ? <p><strong>{fact.figure}</strong> {fact.text}</p> : <p>{t.hint}.</p>}
            {fact?.share !== undefined && (
              <div className="home-share" aria-hidden="true">
                <span style={{ width: `${Math.max(fact.share, 1)}%` }} />
                {fact.floor !== undefined && <i style={{ left: `${fact.floor}%` }} />}
              </div>
            )}
            <div className="home-topic-links">
              {fact && <a href={`${base}${fact.href}`}>{labels.get(fact.href)} →</a>}
              <MenuLink topic={t.key}>{count} pages<span className="rbl-sr-only"> in {t.label}</span> <ChevronDown aria-hidden="true" size={15} strokeWidth={2.25} /></MenuLink>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
