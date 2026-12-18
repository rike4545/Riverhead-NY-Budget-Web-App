import { ArrowRight, FileSearch } from 'lucide-react'
import PageShell from '../components/PageShell'
import UpdateSummary from '../components/UpdateSummary'
import TentativeReleased from '../components/TentativeReleased'
import { released2027 } from '../lib/tentative-2027'
import { stageDoc } from '../lib/budget-stages'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''

// The newest 2027 stage the Town has printed, so the page does not call the Preliminary a Tentative.
const stage2027 = stageDoc(2027, 'adopted') ? 'Adopted' : stageDoc(2027, 'preliminary') ? 'Preliminary' : 'Tentative'

const popular = [
  ...(released2027 ? [[`2027 ${stage2027} Budget`, '/tentative-2027/']] : []),
  ['Why did my property taxes change?', '/tax-bill/'],
  ['What changed in the budget?', '/what-changed/'],
  ['Who gets paid the most?', '/payroll/'],
  ['How are Town property taxes used?', '/taxpayer-impact/'],
  ['The Board’s six changes to the 2027 budget', '/budget-amendments-2027/'],
  ['Read the original records', '/sources/'],
]

// Where to go next, in one plain list: the four things most people come for first,
// then the deeper records. Each line says where it goes.
const places = [
  { title: 'Understand your taxes', text: 'Estimate the Town portion of your bill and see what changed.', href: '/tax-bill/' },
  { title: 'Follow the money', text: 'See how the Town property-tax amount is divided among funds and services.', href: '/taxpayer-impact/' },
  { title: 'Payroll Explorer', text: 'Look up reported employee pay, overtime, job titles, departments, and separation payments.', href: '/payroll/' },
  { title: 'Check fiscal health', text: 'See the Town’s savings, debt, spending trends, and other measures of financial health.', href: '/analytics/' },
  { title: 'Budget and funds', text: 'See what each fund plans to spend, down to individual budget lines.', href: '/funds/' },
  { title: 'Town Board votes', text: 'Follow resolutions and voting records back to meetings.', href: '/meetings/' },
  { title: '2027 budget outlook', text: 'Compare the projection with the tax cap and the choices the Town can make.', href: '/predict-2027/' },
  { title: 'Governance and accountability', text: 'Track the Town’s priorities, services, spending, openness and results.', href: '/governance-accountability/' },
  { title: 'EPCAL at Calverton', text: 'Where the Town’s 1,643 acres stand after the failed sale, and what to weigh before the next deal.', href: '/epcal/' },
  { title: 'Evidence library', text: 'Open the original Town records and State Comptroller guidance behind the analysis.', href: '/sources/' },
]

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

        <section className="home-question-strip" aria-label="Popular questions">
          <div className="home-question-label">What are you looking for?</div>
          <div className="home-question-links">
            {popular.map(([label, href]) => <a key={href} href={`${base}${href}`}>{label}<ArrowRight size={13} aria-hidden="true" /></a>)}
          </div>
        </section>

        <TentativeReleased />
        <UpdateSummary />

        <section className="home-places" aria-labelledby="home-places-title">
          <h2 id="home-places-title">What would you like to understand?</h2>
          <ul>
            {places.map((p) => (
              <li key={p.href}><a href={`${base}${p.href}`}>{p.title}</a><span>{p.text}</span></li>
            ))}
          </ul>
          <p className="home-method">Each figure on this site is labelled as reported by the Town, calculated here, or projected. <a href={`${base}/evidence/`}>How to check a figure</a> · <a href={`${base}/guide/`}>The site guide</a></p>
        </section>
      </div>
    </PageShell>
  )
}
