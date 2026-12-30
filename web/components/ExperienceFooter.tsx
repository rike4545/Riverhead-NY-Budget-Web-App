import { Leaf } from 'lucide-react'
import { HIDDEN_PAGE, base } from '../lib/site-menu'
import TownShape from './TownShape'
import TrendColors from './TrendColors'

export default function ExperienceFooter() {
  return (
    <footer className="rbl-foot">
      <TownShape className="rbl-foot-town" />
      <div className="rbl-wrap">
        <div>
          <p className="rbl-foot-title">An independent public-records guide for residents of Riverhead, New York.</p>
          <p>
            Riverhead Budget Live is an independent project. It is not run, approved, or endorsed by the Town of Riverhead, New York. The site organizes public information and provides analysis; it is not a substitute for the Town’s official records. Check the linked source documents before relying on an important figure. Basic, aggregated site-usage statistics are collected through Google Analytics. You do not need an account to use this site. There are no ads. If you’d like to help cover its costs, you can chip in on Ko-fi.
          </p>
          <p className="rbl-foot-links">
            <a href={`${base}/sources/`}>Where the information comes from →</a>
            <a href={`${base}/data-quality/`}>When the information was updated →</a>
            <a href={`${base}/accessibility/`}>Accessibility →</a>
            <a href="https://ko-fi.com/riker" rel="noopener">Support this independent site on Ko-fi →</a>
            <a href={`${base}${HIDDEN_PAGE}`} className="rbl-foot-leaf" title="A page that isn’t in the menu" aria-label="A page that isn’t in the menu"><Leaf size={16} aria-hidden="true" /></a>
          </p>
        </div>
        <TrendColors />
      </div>
    </footer>
  )
}
