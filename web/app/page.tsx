import PageShell from '../components/PageShell'
import UpdateSummary from '../components/UpdateSummary'
import HomeHero from '../components/HomeHero'
import HomeTaxCard from '../components/HomeTaxCard'
import HomeTopics from '../components/HomeTopics'
import TownHallLatest from '../components/TownHallLatest'
import Budget2027Glance from '../components/Budget2027Glance'
import { base } from '../lib/site-menu'
import { NEW_PAGES, SITE_PAGES } from '../lib/site-pages'
import schedule from '../public/data/meetings/upcoming.json'
import { is2027Adopted, medianAssessed, rates2026, rates2027, residentialAssessmentRatio } from '../lib/town-tax'

// The home page opens on the Town itself and a search, then one thing to try
// (the Town tax card) beside what is happening now (Town Hall), the 2027 budget,
// and the menu's nine topics, each led by a real figure.
const NEW_FOR_DAYS = 60
const isNew = Date.parse(schedule.generatedAt.slice(0, 10)) - Date.parse(NEW_PAGES[0]?.added ?? '') <= NEW_FOR_DAYS * 86_400_000
const newest = isNew ? NEW_PAGES.slice(0, 2).map(({ path, label }) => ({ path, label, about: SITE_PAGES.find((p) => p.path === path)?.summary })) : []

export default function Page() {
  return (
    <PageShell title="Riverhead Budget Live" subtitle="An independent guide to how Riverhead Town raises, spends, and manages public money." hero={<HomeHero />}>
      <div className="home-page">
        <div className="home-now">
          {rates2027 && (
            <HomeTaxCard
              rates2026={rates2026}
              rates2027={rates2027}
              adopted={is2027Adopted}
              residentialAssessmentRatio={residentialAssessmentRatio}
              medianAssessed={medianAssessed}
            />
          )}
          <TownHallLatest newest={newest} />
        </div>

        <Budget2027Glance />

        <section aria-labelledby="home-places-title">
          <h2 id="home-places-title" className="home-heading">What would you like to understand?</h2>
          <HomeTopics />
        </section>

        <div className="home-foot">
          <p className="home-method">
            Each figure on this site is labelled as reported by the Town, calculated here, or projected.{' '}
            <a href={`${base}/evidence/`}>How to check a figure</a> · <a href={`${base}/guide/`}>The site guide</a> · <a href={`${base}/sources/`}>Original documents</a>
          </p>
          <UpdateSummary />
        </div>
      </div>
    </PageShell>
  )
}
