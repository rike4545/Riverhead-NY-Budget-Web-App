import CampaignExplorer from '../../components/CampaignExplorer'
import CampaignRace from '../../components/CampaignRace'
import CampaignSummaryTable from '../../components/CampaignSummaryTable'
import EmployeeDonorWatch from '../../components/EmployeeDonorWatch'
import Fold from '../../components/Fold'
import OpenCommittees, { openCommitteesFact } from '../../components/OpenCommittees'
import PageShell from '../../components/PageShell'
import { filerOpen } from '../../lib/campaign-filers'
import { nextFilingDeadline, riverheadContributionLimits as limits } from '../../lib/campaign-finance'
import { campaignFacts, campaignOfficials, totalsSource } from '../../lib/campaign-officials'
import { BUILT, longDate } from '../../lib/office-terms'
import general2026 from '../../public/data/campaign-finance-2026-general.json'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const toTheCent = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)

export const metadata = {
  title: 'Campaign finance: who funds Riverhead’s elected officials',
  description:
    'What the committees of all 13 elected Town officials, both town party committees and recent former Board members raised, refunded and owe, who gave it, which committees are open, and New York’s contribution limits.',
}

// One person at a time first (CampaignExplorer), then the 2026 race, then everything a reader might look up, folded.
export default function CampaignFinancePage() {
  const deadline = nextFilingDeadline()
  const { startYear, endYear } = campaignFacts
  const withCommittee = campaignOfficials.filter((o) => o.figures)
  return (
    <PageShell title={campaignFacts.title} subtitle={campaignFacts.intro}>
      <CampaignExplorer
        officials={campaignOfficials} filerOpen={filerOpen} startYear={startYear} endYear={endYear}
        storedOn={totalsSource.fetchedOn} source={{ label: 'New York State Board of Elections', url: totalsSource.url }} builtOn={BUILT}
      />
      {deadline && deadline.label !== 'General Election Day' && (
        <p className="cf-note">
          The next reports are due {longDate(deadline.date)}: the {deadline.label} ({deadline.periodNote}). Which reports a committee files depends on its races.{' '}
          <a href="https://elections.ny.gov/system/files/documents/2025/12/2026-filing-calendar-12112025-approved.secure.accessible.pdf">See the State’s 2026 filing calendar</a>.
        </p>
      )}

      <CampaignRace officials={campaignOfficials} reports={general2026} />

      <section aria-labelledby="look-closer">
        <h2 id="look-closer">Look closer</h2>
        <div className="rbl-folds">
          <Fold id="at-a-glance" title="Compare every committee" fact={`${withCommittee.length} people and parties side by side: raised, refunded, borrowed and owed`}>
            <CampaignSummaryTable officials={campaignOfficials} startYear={startYear} endYear={endYear} source={totalsSource} />
          </Fold>
          <Fold id="open-committees" title="Open committees" fact={openCommitteesFact()}>
            <OpenCommittees officials={campaignOfficials} />
          </Fold>
          <Fold id="employee-donors" title="Town employees who gave" fact="Check the Town’s payroll against donors’ names">
            <EmployeeDonorWatch officials={campaignOfficials} startYear={startYear} endYear={endYear} />
          </Fold>
          <Fold id="contribution-limits" title="How much a donor may give" fact={`${toTheCent(limits.general.individual)} from one donor for the ${limits.asOfYear} general election`}>
            <Limits />
          </Fold>
          <Fold id="reading-schedules" title="How to read a filing" fact="What Schedules A, B, C, D and O mean">
            <ReadingAFiling />
          </Fold>
          <Fold id="data-notes" title="Sources and what is left out" fact={`New York State’s records, ${startYear} to ${endYear}`}>
            <ul>
              <li>Every figure is from New York State’s open data (data.ny.gov). The stored copy is refreshed with the site’s other data, and a person’s Donors and By year tabs read the State’s records live.</li>
              <li>Someone’s figures count every committee they have had for a Town race, and name them. Committees for other offices, such as State Assembly, are left out.</li>
              <li>Who gave follows the State’s schedules, and what a filing marks as family. A gift in the candidate’s own name counts as theirs even where the filing lists an ordinary person.</li>
              <li>A candidate’s registration and a committee’s are separate records, and one can be open while the other is closed.</li>
              <li>No activity here does not always mean no gift. A report with nothing to itemize has no rows in the State’s data.</li>
              <li>Donors are matched to Town projects, and employees to donors, by name. That can miss a different spelling or catch someone else with the same name. A match is not a finding of misconduct.</li>
              <li>Terms, and the years former members served, come from the same record as the <a href={`${base}/town-history/`}>Elected officials and their terms</a> page.</li>
            </ul>
          </Fold>
        </div>
      </section>
    </PageShell>
  )
}

function Limits() {
  const rows = [['General election', limits.general], ['Democratic primary', limits.democraticPrimary], ['Republican primary', limits.republicanPrimary]] as const
  return (
    <>
      <p>
        New York’s limits depend on the race and on who is giving (Election Law § 14-114). The Suffolk County Board of Elections works them out for
        each town every year from its voter counts. A limit is per donor and per election.
      </p>
      <table className="cf-limits">
        <caption>Riverhead Town races in {limits.asOfYear}, from the <a href={limits.sourceUrl}>{limits.source}</a></caption>
        <thead><tr><th scope="col">Election</th><th scope="col">One donor</th><th scope="col">The candidate’s family, together</th></tr></thead>
        <tbody>{rows.map(([label, l]) => <tr key={label}><th scope="row">{label}</th><td>{toTheCent(l.individual)}</td><td>{toTheCent(l.family)}</td></tr>)}</tbody>
      </table>
      <ul>
        <li><strong>Most donors</strong> may give 5 cents for each registered voter in the district, and at least $1,000. The same limit covers corporations and LLCs.</li>
        <li><strong>Close family</strong> may give 25 cents for each registered voter, and at least $1,250.</li>
        <li><strong>Candidates</strong> generally have no limit on their own money in a town race. Other rules can apply in the State’s public financing program.</li>
        <li><strong>Corporations</strong> also have a limit of $5,000 a year on everything they give in New York (§ 14-116).</li>
      </ul>
      <p>Before reading a gift as over the limit, check the filing itself: whether it is one gift or several, for the primary or the general, and from whom.</p>
      <h4>Giving to a party committee</h4>
      <p>
        A person may give up to $117,300 a year to a party committee. Money for its headquarters and upkeep, called housekeeping, has no limit, and only a party
        committee may keep such a fund. Sources: the County’s {limits.asOfYear} index and the National Conference of State Legislatures’ 2025–26 table of state limits.
      </p>
    </>
  )
}

function ReadingAFiling() {
  return (
    <>
      <p>
        A committee lists every contribution on a lettered schedule. The letter says what kind of gift it was and who gave it. The names in quotation marks are
        the State Board of Elections’ own.
      </p>
      <dl className="cf-schedules">
        {SCHEDULES.map((s) => <div key={s.letter}><dt>Schedule {s.letter}</dt><dd><q>{s.name}</q> {s.text}</dd></div>)}
      </dl>
      <h4>When a donor’s account and the filing differ</h4>
      <p>
        A donor may describe a gift one way while the committee reported it another: a discount filed as a check, or a personal gift filed as a business’s.
        That is usually a bookkeeping error, and it is for the State Board of Elections to say whether a filing breaks the rules.
      </p>
      <ul>
        <li>Check the letter. A gift on Schedule A, B or C with a check number was reported as money. A discount or donated work belongs on Schedule D, at what it was worth.</li>
        <li>Ask the treasurer. The committee files the report, not the donor, and can amend it. The open data marks amended reports.</li>
      </ul>
    </>
  )
}

/** The contribution schedules, named as data.ny.gov's campaign finance dataset (e9ss-239a) prints them. */
const SCHEDULES = [
  { letter: 'A', name: 'Monetary Contributions Received From Ind. & Part.', text: 'Money from a person or a partnership: cash, check, card or an online payment.' },
  { letter: 'B', name: 'Monetary Contributions Received From Corporation', text: 'Money from a corporation’s own funds. A business owner’s personal gift belongs on Schedule A.' },
  { letter: 'C', name: 'Monetary Contributions Received From All Other', text: 'Money from anyone else, such as a limited liability company (LLC), a union or a political committee.' },
  { letter: 'D', name: 'In-Kind (Non-Monetary) Contributions Received', text: 'Goods or services in place of money, such as printing, food or work, recorded at what they were worth. A discount the business does not give everyone generally counts too, at the amount taken off. These gifts count toward the same limits as money.' },
  { letter: 'O', name: 'LLCs/Partnership/Subcontractor', text: 'Who stands behind a gift from an LLC or partnership. The filing splits the amount among its members, so the same gift appears here as well as on Schedule C.' },
]
