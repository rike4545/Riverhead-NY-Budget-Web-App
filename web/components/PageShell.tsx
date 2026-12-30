import SiteNav from './SiteNav'
import DisplaySettings from './DisplaySettings'
import DisclaimerBanner from './DisclaimerBanner'
import ExperienceFooter from './ExperienceFooter'
import { InflationButton, InflationNote } from './Inflation'
import OnThisPage from './OnThisPage'
import TopicScope, { TopicEnd, TopicLink } from './TopicScope'
import TownShape from './TownShape'
import WeatherLink from './WeatherLink'
import { base } from '../lib/site-menu'

type Props = {
  title: string
  subtitle: string
  children: React.ReactNode
  /** The home page's own banner, in place of the title band. */
  hero?: React.ReactNode
  /** Show an "On this page" list of the page's sections (for long pages). */
  contents?: boolean
  /** The page asks for its figures when it opens, so the date of the site's own data says nothing about them. */
  live?: boolean
  /** The page loads earlier years' dollars after it opens, so the build can't see that it needs the inflation button. */
  earlierDollars?: boolean
}

// Every page's frame: the masthead, a title band in the colour of the page's
// topic, the page, the topic's other pages, and the footer. The styles are in
// site.css, "Page frame".
export default function PageShell({ title, subtitle, children, hero, contents = false, live = false, earlierDollars = false }: Props) {
  return (
    <TopicScope>
      <a href="#main" className="rbl-skip">Skip to content</a>
      <header className="rbl-mast">
        <div className="rbl-mast-row">
          <a href={`${base}/`} className="rbl-brand rbl-on-dark">
            <span className="rbl-brand-mark" aria-hidden="true">RB</span>
            <span>
              <strong className="brand-name">Riverhead Budget Live</strong>
              <span className="brand-subtitle">Riverhead, NY finances, explained</span>
            </span>
          </a>
          <div className="header-tools">
            <SiteNav />
            <DisplaySettings />
          </div>
        </div>
      </header>

      <main id="main" data-earlier-dollars={earlierDollars || undefined}>
        {hero ?? (
          <header className="rbl-page-header">
            <div className="rbl-wrap">
              <h1>{title}</h1>
              <p>{subtitle}</p>
              <div className="rbl-page-row">
                <div className="rbl-page-tools">
                  <TopicLink />
                  {contents && <OnThisPage />}
                  <InflationButton />
                </div>
                <div className="rbl-page-notes"><DisclaimerBanner dated={!live} /></div>
              </div>
              <div className="rbl-page-side"><TownShape className="rbl-page-town" /><WeatherLink /></div>
              <InflationNote />
            </div>
          </header>
        )}
        <div className="rbl-wrap">
          <div className="rbl-page-content">{children}</div>
        </div>
        {!hero && <TopicEnd />}
      </main>
      <ExperienceFooter />
    </TopicScope>
  )
}
