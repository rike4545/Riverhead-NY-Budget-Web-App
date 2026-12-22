import { ArrowRight, FileSearch, Gavel, Landmark, Receipt, Users } from 'lucide-react'
import PageShell from '../components/PageShell'
import UpdateSummary from '../components/UpdateSummary'
import HomeTaxCard from '../components/HomeTaxCard'
import TownHallLatest from '../components/TownHallLatest'
import Budget2027Glance from '../components/Budget2027Glance'
import { is2027Adopted, medianAssessed, rates2026, rates2027, residentialAssessmentRatio } from '../lib/town-tax'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''

// The home page leads with one thing to try (the Town tax card) and what is
// happening now (Town Hall, the 2027 budget), then four paths into the site, in
// the menu's own words. Everything else is in the menu.
const paths = [
  { title: 'My taxes', icon: Receipt, links: [['Estimate your Town tax', '/tax-bill/'], ['Where your Town levy goes', '/taxpayer-impact/'], ['The property-tax cap', '/tax-cap/']] },
  { title: 'The budget', icon: Landmark, links: [['The 2027 budget', '/tentative-2027/'], ['What changed from 2026', '/what-changed/'], ['Financial health', '/analytics/']] },
  { title: 'Who decides', icon: Gavel, links: [['Board votes', '/meetings/'], ['How each member votes', '/board-votes/'], ['Board attendance', '/board-attendance/']] },
  { title: 'Pay and staff', icon: Users, links: [['Employee pay and overtime', '/payroll/'], ['Top earners and overtime', '/top-earners/'], ['Fringe benefits', '/fringe-benefits/']] },
] as const

export default function Page() {
  return (
    <PageShell home title="Riverhead Budget Live" subtitle="An independent guide to how Riverhead Town raises, spends, and manages public money.">
      <div className="home-page">
        <section className="home-hero" aria-labelledby="home-title">
          <h1 id="home-title">Riverhead’s Town budget, from the Town’s own records</h1>
          <p className="home-intro">See where Town revenue comes from, what the budget pays for, how employee pay is reported, and what the Town Board approves. Every important figure links back to its source.</p>
          <div className="home-actions">
            <a href={`${base}/search/`} className="home-primary-action"><FileSearch size={18} aria-hidden="true" /> Search the records</a>
            <a href={`${base}/tax-bill/`} className="home-secondary-action">Start with your taxes <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
        </section>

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
          <TownHallLatest />
        </div>

        <Budget2027Glance />
        <UpdateSummary />

        <section className="home-places" aria-labelledby="home-places-title">
          <h2 id="home-places-title">What would you like to understand?</h2>
          <div className="home-paths">
            {paths.map((p) => (
              <div key={p.title}>
                <h3><p.icon size={18} strokeWidth={2.25} aria-hidden="true" /> {p.title}</h3>
                <ul>
                  {p.links.map(([label, href]) => <li key={href}><a href={`${base}${href}`}>{label}</a></li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="home-method">
            Everything else is in the menu. Each figure on this site is labelled as reported by the Town, calculated here, or projected.{' '}
            <a href={`${base}/evidence/`}>How to check a figure</a> · <a href={`${base}/guide/`}>The site guide</a> · <a href={`${base}/sources/`}>Original documents</a>
          </p>
        </section>
      </div>
    </PageShell>
  )
}
