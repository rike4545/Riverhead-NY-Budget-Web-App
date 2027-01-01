import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import BarRows from '../../components/charts/BarRows'
import pep from '../../public/data/census-pep.json'
import sal26 from '../../public/data/salary/authorized-2026.json'
import { stageDoc } from '../../lib/budget-stages'
import { CHECKED as PAGES_READ, ISSUES, NEWS_ITEMS, NEWS_PDFS, OFFICE_PAY_ACCOUNT, PUBLIC_INFO_ACCOUNTS } from '../../lib/communications-plan'
import {
  BROOKHAVEN, BUDGET_YEAR, CAUTIONS, CHECKED, DEFICIT, EAST_HAMPTON, QUESTIONS, QUOTES, RECORDS_THROUGH, REVIEW_YEARS, RIVERHEAD, SOURCES,
  type SourceKey,
} from '../../lib/key-town-jobs'
import { budgetYear, figures, usd } from '../../lib/supplement'
import { medianAssessed, rates2027 } from '../../lib/town-tax'

// Why a town needs a public information officer and a budget officer
// (lib/key-town-jobs.ts): what each does, how East Hampton and Brookhaven fill
// the jobs, what East Hampton's deficits cost it, and where Riverhead stands.
// It makes a case, so it also says who makes it and gives the reasons for care.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-text-strong)', fontSize: 17 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0, fontSize: 15 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' } as const
const pairs = { ...grid, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 7 } as const

const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const S = ({ k, children }: { k: SourceKey; children?: React.ReactNode }) => <a href={SOURCES[k].url} style={link}>{children ?? SOURCES[k].title}</a>

const residents = (name: string) => {
  const town = (pep.towns as { name: string; estimates: Record<string, number> }[]).find((t) => t.name === `${name} town`)
  if (!town) throw new Error(`census-pep.json has no ${name} town`)
  return town.estimates[String(pep.vintage)]
}
const people = { riverhead: residents('Riverhead'), eastHampton: residents('East Hampton'), brookhaven: residents('Brookhaven') }

const schedule = (sal26 as { records: { title: string; department: string | null; annual: number }[] }).records
const pay = (title: string) => {
  const rows = schedule.filter((r) => r.title === title)
  if (rows.length !== 1) throw new Error(`the 2026 schedule has ${rows.length} "${title}" rows, expected one`)
  return rows[0].annual
}
const budgetOfficerPay = pay(RIVERHEAD.budgetTitle)
pay(RIVERHEAD.assistantTitle)

const info = figures(PUBLIC_INFO_ACCOUNTS)
const officePay = figures([OFFICE_PAY_ACCOUNT])
const lastIssue = ISSUES[ISSUES.length - 1]

// What a salary like East Hampton's would add to the typical home's bill: that home's General Fund tax, times the salary's share of the General Fund levy.
const levy = stageDoc(2027, 'adopted')?.funds.A01?.levy
if (!levy || !rates2027) throw new Error('the adopted 2027 budget has no General Fund levy or rate')
const homeCost = (EAST_HAMPTON.informationOfficer / levy) * (medianAssessed / 1000) * rates2027.generalFund
const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const scale = Math.max(BROOKHAVEN.financeDirector, EAST_HAMPTON.administrator)

export const metadata = {
  title: 'Why a public information officer and a budget officer matter',
  description: 'What the two jobs do for residents, how East Hampton and Brookhaven fill them, what East Hampton’s deficits cost it, and where Riverhead stands now that both are open.',
}

const TOWNS = [
  {
    name: 'Riverhead', people: people.riverhead,
    news: <>No such job. After the December 1 Board meeting, Supervisor Jerry Halpin told <S k="rhJob">RiverheadLOCAL</S> he means to create one in his office. The {budgetYear} budget has no line that names it.</>,
    budget: <>The Supervisor, by law. His Town Budget Officer, who was also his Chief of Staff, resigned effective {longDate(RIVERHEAD.left)} (<a href={`${base}/meetings/?meeting=${RIVERHEAD.accepted}&q=${RIVERHEAD.resolution}`} style={link}>Resolution {RIVERHEAD.resolution}</a>). The records through {longDate(RECORDS_THROUGH)}, name no one new.</>,
  },
  {
    name: 'East Hampton', people: people.eastHampton,
    news: <>A Public Information Officer, paid from the Supervisor’s budget (<S k="ehMinutes">Resolution 2026-47</S>).</>,
    budget: <>A Budget Officer, who is also Town Administrator, and a Deputy Budget Officer (<S k="ehMinutes">Resolutions 2026-54 and 2026-86</S>). The Town calls the Budget Officer the “{QUOTES.advisor}” (<S k="ehStatement">statement to bond buyers</S>).</>,
  },
  {
    name: 'Brookhaven', people: people.brookhaven,
    news: <>A Division of Public Information with {words[BROOKHAVEN.divisionJobs]} full-time jobs, one of them a Communications Director. It would cost <span data-dollars="none">{usd(BROOKHAVEN.divisionTotal)}</span> in 2027, benefits included (<S k="bhBudget">2027 Tentative Budget</S>, PDF pp. 32–34).</>,
    budget: <>A Director of Finance in the Supervisor’s office, and a Finance Department with {words[BROOKHAVEN.budgetJobs.length]} full-time budget jobs. The department “{QUOTES.finance}” (<S k="bhBudget">the same budget</S>, PDF pp. 55 and 59).</>,
  },
]

export default function KeyTownJobsPage() {
  return (
    <PageShell contents
      title="Why a public information officer and a budget officer matter"
      subtitle="One tells residents what the Town is doing. The other works out what the Town can afford. Here is how East Hampton and Brookhaven fill the two jobs, and where Riverhead stands."
    >
      <PlainCallout
        tips={[
          { label: 'Public information officer', text: 'this is the person who tells residents and reporters what a town is doing. Some towns say director of communications.' },
          { label: 'Budget officer', text: 'it is the person who writes the first draft of a town’s budget. By law it is the Supervisor, unless the Supervisor appoints someone else.' },
          { label: 'Tentative budget', text: 'it is that first draft, and it is due by September 30.' },
        ]}
      >
        Riverhead’s records show no one in either job as of {longDate(CHECKED)}. Its Town Budget Officer resigned in November, so the work
        falls to the Supervisor. Its 2026 pay schedule lists no public information officer, and the budget lines named for public
        information hold {usd(info.proposed ?? 0)} for {budgetYear}. East Hampton has fewer residents than Riverhead and pays for both jobs.
        Brookhaven, with about {Math.round(people.brookhaven / people.riverhead)} times as many, has a whole division for one and a
        department for the other.
      </PlainCallout>

      <section style={card} aria-labelledby="who">
        <h2 id="who" style={h2}>Who does the work in each town</h2>
        <div style={grid}>
          {TOWNS.map((t) => (
            <div key={t.name} style={inner}>
              <h3 style={{ ...h3, marginBottom: 0 }}>{t.name}</h3>
              <p style={{ ...help, margin: '0 0 10px' }}>{t.people.toLocaleString('en-US')} residents</p>
              <h4 style={{ ...h3, fontSize: 15 }}>Telling residents</h4>
              <p style={{ ...small, marginBottom: 10 }}>{t.news}</p>
              <h4 style={{ ...h3, fontSize: 15 }}>Preparing the budget</h4>
              <p style={small}>{t.budget}</p>
            </div>
          ))}
        </div>
        <p style={{ ...help, margin: '10px 0 0' }}>Residents: Census Bureau estimates for {pep.asOf}. Riverhead’s audit says the budget officer “is the Town Supervisor” (<S k="rhAudit">Note 2.A</S>).</p>
      </section>

      <section style={card} aria-labelledby="information">
        <h2 id="information" style={h2}>What a public information officer does for residents</h2>
        <p style={prose}>
          Brookhaven’s budget book describes the job in one sentence: its information division “{QUOTES.dissemination}” (<S k="bhBudget" />,
          PDF p. 27). For a resident, that means:
        </p>
        <div style={grid}>
          <div style={inner}>
            <h3 style={h3}>Hearing in time to act</h3>
            <p style={small}>
              The time to speak up about a new fee or a rezoning is before the vote. Riverhead’s last newsletter was dated {longDate(lastIssue.date)}. On
              the Town’s news page, {NEWS_PDFS} of {NEWS_ITEMS} items kept their details in a PDF on {longDate(PAGES_READ)}. See{' '}
              <a href={`${base}/communications-plan/`} style={link}>what the Town does now</a>.
            </p>
          </div>
          <div style={inner}>
            <h3 style={h3}>One clear source in an emergency</h3>
            <p style={small}>
              Brookhaven calls its division “{QUOTES.emergencies}.” In a storm, people need to know which roads are closed and where to get
              help, from someone whose job is to say it.
            </p>
          </div>
          <div style={inner}>
            <h3 style={h3}>Someone who answers</h3>
            <p style={small}>
              Residents and reporters get one person to call. Riverhead’s press releases give the Legislative Aide’s name and an office
              phone number. The only press page on the Town’s site map is for police releases.
            </p>
          </div>
        </div>
        <p style={{ ...prose, margin: '14px 0 0' }}>
          East Hampton did not always have the job. In 2022 its Supervisor was skeptical of adding it, while saying it was “{QUOTES.battle}” to
          get information to the public (<S k="star2022" />). The Council member who suggested it later became Supervisor, and the job is
          on the 2026 pay list.
        </p>
      </section>

      <section style={card} aria-labelledby="budget">
        <h2 id="budget" style={h2}>What a budget officer does for taxpayers</h2>
        <p style={prose}>
          The State Comptroller’s guide says a budget is a team effort, with the budget officer “{QUOTES.charge}” (<S k="guide" />, page 2).
          The law and the Comptroller’s guides set the work out by date:
        </p>
        <ol style={{ listStyle: 'none', margin: '0 0 14px', padding: 0 }}>
          {BUDGET_YEAR.map((b) => (
            <li key={b.when} style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 16px', padding: '9px 0', borderTop: '1px solid var(--rbl-border-subtle)' }}>
              <strong style={{ flex: '0 0 190px', color: 'var(--rbl-text-strong)', fontSize: 15.5 }}>{b.when}</strong>
              <span style={{ flex: '1 1 260px', color: 'var(--rbl-text-body)', fontSize: 15.5, lineHeight: 1.5 }}>{b.what}</span>
            </li>
          ))}
        </ol>
        <p style={prose}>
          “{QUOTES.consequences}” (<S k="guide" />, page 6.) Counting on too much income, or too little cost, can lead to “{QUOTES.shortfalls}.” The
          opposite mistake can mean “{QUOTES.overTaxed}.” And when money is running short during the year, “{QUOTES.warn}” (page 14).
        </p>
        <p style={{ ...prose, margin: 0 }}>
          The Supervisor may appoint any voter of the town who isn’t on the Town Board (<S k="law" />; <S k="officials" />, page 10). When the
          job is empty, the Supervisor does it.
        </p>
      </section>

      <section style={card} aria-labelledby="deficits">
        <h2 id="deficits" style={h2}>What went wrong in East Hampton, and what came after</h2>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {[
            { when: '2007 to 2009', what: <>Deficits built up in the Town’s General Fund. A State audit blamed mismanagement (<S k="ap2009" />).</> },
            { when: '2010', what: <>State lawmakers let the Town borrow up to <span data-dollars="none">$30 million</span> to cover them (<S k="lastReview" />).</> },
            { when: `${REVIEW_YEARS[0]} to ${REVIEW_YEARS[REVIEW_YEARS.length - 1]}`, what: <>Because it had borrowed to cover deficits, the Town had to send its proposed budget to the Comptroller each year. All {words[REVIEW_YEARS.length]} <S k="reviews">reviews posted for those years</S> found its main estimates reasonable.</> },
            { when: 'February 2021', what: <>The budget officer told the Board that the last payment on <span data-dollars="none">{usd(DEFICIT.repaid)}</span> of that debt was due in March, and that its major funds had a <span data-dollars="2021">$45 million</span> surplus. The Supervisor’s answer: “{QUOTES.credit}” (<S k="star2021" />)</> },
            { when: 'July 2025', what: <>Moody’s affirmed the Town’s Aaa credit rating, the highest it gives (<S k="ehStatement" />).</> },
          ].map((e) => (
            <li key={e.when} style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 16px', padding: '10px 0', borderTop: '1px solid var(--rbl-border-subtle)' }}>
              <strong style={{ flex: '0 0 130px', color: 'var(--rbl-text-strong)', fontSize: 15.5 }}>{e.when}</strong>
              <span style={{ flex: '1 1 260px', color: 'var(--rbl-text-body)', fontSize: 15.5, lineHeight: 1.55, maxWidth: '75ch' }}>{e.what}</span>
            </li>
          ))}
        </ol>
        <p style={{ ...prose, margin: '10px 0 0' }}>
          No one person did all of that. But covering those deficits left the Town making debt payments into 2021.
        </p>
      </section>

      <section style={card} aria-labelledby="together">
        <h2 id="together" style={h2}>Why a town wants both</h2>
        <p style={{ ...prose, margin: 0 }}>
          A sound budget that no one can follow leaves residents guessing, and a clear notice with a wrong number in it does harm. The{' '}
          <S k="gfoa" />, the national body for public finance staff, asks governments to aim for “{QUOTES.comprehension}.” That takes someone
          to get the numbers right and someone to explain them.
        </p>
      </section>

      <section style={card} aria-labelledby="cost">
        <h2 id="cost" style={h2}>What the jobs pay, and what one could cost here</h2>
        <div style={pairs}>
          <BarRows
            title="Telling residents: 2026 salaries"
            rows={[
              { label: 'East Hampton, Public Information Officer', value: EAST_HAMPTON.informationOfficer },
              { label: 'Brookhaven, Director of Communications', value: BROOKHAVEN.communicationsDirector },
              { label: 'Riverhead', value: 0, display: 'No such job', highlight: true },
            ]}
            max={scale}
            format={usd}
          />
          <BarRows
            title="Preparing the budget: 2026 salaries"
            rows={[
              { label: 'Brookhaven, Director of Finance', note: 'Also Chief of Operations', value: BROOKHAVEN.financeDirector },
              { label: 'East Hampton, Budget Officer', note: 'Also Town Administrator', value: EAST_HAMPTON.administrator },
              { label: 'East Hampton, Deputy Budget Officer', value: EAST_HAMPTON.deputyBudgetOfficer },
              { label: 'Riverhead, Town Budget Officer', note: `Also Chief of Staff. No one has held it since ${longDate(RIVERHEAD.left)}.`, value: budgetOfficerPay, highlight: true },
            ]}
            max={scale}
            format={usd}
          />
        </div>
        <p style={{ ...help, margin: '8px 0 14px' }}>
          Base salaries, before benefits. The jobs differ from town to town, so this is not a like-for-like comparison. Sources:{' '}
          <S k="ehMinutes" />; <S k="bhSalaries" />; Riverhead’s 2026 salary schedule (<a href={`${base}/supervisor-office-pay/`} style={link}>office pay compared</a>).
        </p>
        <p style={prose} data-dollars="none">
          A salary like East Hampton’s, {usd(EAST_HAMPTON.informationOfficer)}, would add about <strong>{usd(homeCost)} a year</strong> to the
          Town tax on Riverhead’s typical home, assessed at {usd(medianAssessed)}. Benefits would add to that.
        </p>
        <p style={{ ...prose, margin: 0 }}>
          The {budgetYear} budget is already adopted. It has {usd(officePay.proposed ?? 0)} for full-time pay in the Supervisor’s office, against{' '}
          {usd(officePay.adopted(budgetYear - 1) ?? 0)} in {budgetYear - 1}. Money for a new job would have to come from that line or from
          another part of the budget.
        </p>
      </section>

      <section style={card} aria-labelledby="care">
        <h2 id="care" style={h2}>Reasons for care</h2>
        <div style={pairs}>
          {CAUTIONS.map((c) => (
            <div key={c.title} style={inner}>
              <h3 style={h3}>{c.title}</h3>
              <p style={small}>{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={card} aria-labelledby="ask">
        <h2 id="ask" style={h2}>What to ask the Town</h2>
        <ul style={{ ...list, margin: 0 }}>{QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ul>
      </section>

      <p style={{ ...help, margin: '0 0 10px' }}>
        Who is making this case: the person who runs this site, who also wrote the <a href={`${base}/communications-plan/`} style={link}>90-day
        communications plan</a> it links to. The Town has not adopted that plan. The facts above link to their records, so you can judge them for yourself.
      </p>
      <p style={{ ...help, margin: '0 0 16px' }}>
        Sources: {(Object.keys(SOURCES) as SourceKey[]).map((k, i) => <span key={k}>{i ? '; ' : ''}<S k={k} /></span>)}; and Riverhead’s Budget
        Supplements (<a href={`${base}/sources/`} style={link}>original documents</a>). News reports are the papers’ own accounts. The words
        this page rests on are kept in <a href="https://github.com/rike4545/Riverhead-NY-Budget-Web-App/blob/main/etl/data/key-town-jobs/records.txt" style={link}>one file</a>.
      </p>
    </PageShell>
  )
}
