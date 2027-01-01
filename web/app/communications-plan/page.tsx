import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import ColumnChart from '../../components/charts/ColumnChart'
import census from '../../public/data/census-acs.json'
import {
  ALERT_LISTS, BOARD, CAUTIONS, CHECKED, DAYS, EAST_HAMPTON, ISSUES, MEASURES, MISSED_ISSUES, NEWS_CATEGORY, NEWS_ITEMS, NEWS_PDFS,
  OFFICE_PAY_ACCOUNT, OUTSIDE_SERVICES_ACCOUNT, PRESS, PUBLIC_INFO_ACCOUNTS, QUESTIONS, RELEASE_WORDS, SAMPLE, SOURCES, TOOLS, WATER_YEARS, WEB_RULE, sampleWords,
  type SourceKey,
} from '../../lib/communications-plan'
import { riverheadPopulation } from '../../lib/population'
import { actualYears, budgetYear, figures, supplementYears, usd } from '../../lib/supplement'

// A 90-day communications plan for the Town (lib/communications-plan.ts): what
// the Town does now, what the plan would change, and what to ask about it. The
// plan is this site's own proposal, and the page says so at the top.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-text-strong)', fontSize: 17 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0, fontSize: 15 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' } as const
/** Two across on a wide screen, for four cards. */
const pairs = { ...grid, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 7 } as const

const date = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
const longDate = (iso: string) => date(iso, { month: 'long', day: 'numeric', year: 'numeric' })
const monthYear = (iso: string) => date(iso, { month: 'short', year: 'numeric' })
const S = ({ k, children }: { k: SourceKey; children?: React.ReactNode }) => <a href={SOURCES[k].url} style={link}>{children ?? SOURCES[k].title}</a>

// The "Pub Info" lines, by budget year: adopted through last year's book, then this year's proposal, which the Board adopted unchanged.
const info = figures(PUBLIC_INFO_ACCOUNTS)
const budget = (year: number) => (year === budgetYear ? info.proposed : info.adopted(year)) ?? 0
const budgetYears = supplementYears.map((y) => (y === supplementYears[0] ? [y - 1, y] : [y])).flat()
const steady = actualYears.filter((y) => y <= 2023).map((y) => info.actual(y) ?? 0)
const outside = figures([OUTSIDE_SERVICES_ACCOUNT])
const outsideShare = Math.round((actualYears.filter((y) => y <= 2023).reduce((n, y) => n + (outside.actual(y) ?? 0), 0) / steady.reduce((a, b) => a + b, 0)) * 100)
const officePay = figures([OFFICE_PAY_ACCOUNT])
const lastIssue = ISSUES[ISSUES.length - 1]

export const metadata = {
  title: 'A 90-day communications plan',
  description: 'What the Town of Riverhead tells residents now, where it goes quiet, and a 90-day plan to make Town news regular, easy to find and easy to read.',
}

export default function CommunicationsPlanPage() {
  return (
    <PageShell contents
      title="A 90-day communications plan"
      subtitle="This page looks at what the Town tells residents now and where it goes quiet. It also offers a plan to make Town news regular, easy to find and easy to read."
    >
      <PlainCallout
        tips={[
          { label: 'Whose plan', text: 'it is a proposal by the person who runs this site. The Town did not write it or adopt it.' },
          { label: 'Notify Me', text: 'these are the Town’s free email and text alerts. You choose the lists you want.' },
          { label: 'Press release', text: 'it is a notice written for reporters. The Town posts its own on its news page.' },
        ]}
      >
        This is a proposal for how the Town could keep residents informed, mostly with what it already has: a shorter newsletter on set
        dates, news sorted by topic, one contact for reporters, and a plain summary after each Board meeting. The Town’s own pages show
        the need. Its newsletter came out about every three months until {longDate(lastIssue.date)}, and no issue has been posted since.
        Of the {NEWS_ITEMS} items on its news page, {NEWS_PDFS} keep their details in a PDF. The budget lines named for public
        information hold {usd(budget(budgetYear))} for {budgetYear}. Facts about the Town’s pages are as of {longDate(CHECKED)}.
      </PlainCallout>

      <section style={card} aria-labelledby="now">
        <h2 id="now" style={h2}>What the Town does now</h2>
        <ColumnChart
          title="Pages in each issue of the Town newsletter"
          lede={`Riverhead in Action started in ${date(ISSUES[0].date, { month: 'long', year: 'numeric' })}. At the pace of its first ${ISSUES.length} issues, two more would have come out by October 2026.`}
          columns={[
            ...ISSUES.map((i) => ({ label: monthYear(i.date), value: i.pages })),
            ...MISSED_ISSUES.map((m) => ({ label: monthYear(`${m}-15`), value: 0, display: 'none', emphasis: true })),
          ]}
          format={(n) => String(n)}
          xLabel="Issue"
          valueLabel="Pages"
          height={190}
          source={`The Town’s Riverhead in Action page, read ${longDate(CHECKED)}.`}
        />
        <div style={{ ...pairs, marginTop: 16 }}>
          <div style={inner}>
            <h3 style={h3}>The news page</h3>
            <p style={small}>
              On {date(CHECKED, { month: 'long', day: 'numeric' })} it listed {NEWS_ITEMS} items, all filed under one category, “{NEWS_CATEGORY}.” For {NEWS_PDFS} of
              them, a reader has to open a PDF to learn what the news is. (<S k="news" />)
            </p>
          </div>
          <div style={inner}>
            <h3 style={h3}>Email and text alerts</h3>
            <p style={small}>
              Notify Me has {ALERT_LISTS} lists, including weather alerts, public hearings and Board meetings. None is for the newsletter.
              (<S k="alerts" />)
            </p>
          </div>
          <div style={inner}>
            <h3 style={h3}>The Water District’s newsletter</h3>
            <p style={small}>
              It has its own page, with one issue for each year from {WATER_YEARS[0]} to {WATER_YEARS[WATER_YEARS.length - 1]} and none
              since. (<S k="water" />)
            </p>
          </div>
          <div style={inner}>
            <h3 style={h3}>Reporters’ questions</h3>
            <p style={small}>
              Press releases give the Legislative Aide’s name and an office phone number. This site found no press page on the Town’s{' '}
              <S k="sitemap">site map</S>, apart from one for police releases.
            </p>
          </div>
        </div>
      </section>

      <section style={card} aria-labelledby="money">
        <h2 id="money" style={h2}>What the Town budgets for it</h2>
        <ColumnChart
          title="Adopted budget for public information"
          lede="The General Fund lines the Town labels “Pub Info”: outside services, equipment, supplies and communications."
          columns={budgetYears.map((y) => ({ label: String(y), value: budget(y), emphasis: y === budgetYear }))}
          format={(n) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}K` : usd(n))}
          height={190}
          valueLabel="Budget"
          source={`Town of Riverhead Budget Supplements, ${supplementYears[0]} to ${budgetYear} editions. The Board adopted the ${budgetYear} figures unchanged.`}
        />
        <p style={{ ...prose, marginTop: 14 }}>
          The Town spent between {usd(Math.min(...steady))} and {usd(Math.max(...steady))} a year on these lines from {actualYears[0]} to
          2023, then {usd(info.actual(2024) ?? 0)} in 2024 and {usd(info.actual(2025) ?? 0)} in 2025. Outside services were {outsideShare}% of
          the 2018 to 2023 total.
        </p>
        <p style={{ ...prose, margin: 0 }}>
          That is not everything the Town spends on telling residents things. Staff time, the Clerk’s legal notices, and each
          department’s printing and postage are in other lines.
        </p>
      </section>

      <section style={card} aria-labelledby="plan">
        <h2 id="plan" style={h2}>What the plan would do</h2>
        <h3 style={h3}>Make better use of what is there</h3>
        <div style={pairs}>
          {TOOLS.map((t) => (
            <div key={t.name} style={inner}>
              <h4 style={{ ...h3, fontSize: 16 }}>{t.name}</h4>
              <p style={small}>{t.step}</p>
            </div>
          ))}
        </div>
        <div style={{ ...grid, gap: '4px 32px', marginTop: 18 }}>
          <div>
            <h3 style={h3}>Answer reporters the same way every time</h3>
            <ul style={list}>{PRESS.map((p) => <li key={p.title}><strong>{p.title}.</strong> {p.text}</li>)}</ul>
          </div>
          <div>
            <h3 style={h3}>Keep the Town Board informed</h3>
            <ul style={list}>{BOARD.map((p) => <li key={p.title}><strong>{p.title}.</strong> {p.text}</li>)}</ul>
            <p style={{ ...help, margin: 0 }}>
              Until the Town posts its own summary, this site lists every resolution and vote on <a href={`${base}/meetings/`} style={link}>Board votes</a>.
            </p>
          </div>
        </div>
      </section>

      <section style={card} aria-labelledby="days">
        <h2 id="days" style={h2}>The first 90 days</h2>
        <ol style={{ ...grid, listStyle: 'none', margin: 0, padding: 0 }}>
          {DAYS.map((d) => (
            <li key={d.when} style={{ ...inner, borderColor: 'var(--tp-line)', background: 'var(--tp-band)' }}>
              <h3 style={{ ...h3, color: 'var(--tp-ink)' }}>{d.when}: {d.title.toLowerCase()}</h3>
              <ul style={{ ...list, margin: 0, fontSize: 15 }}>{d.steps.map((s) => <li key={s}>{s}</li>)}</ul>
            </li>
          ))}
        </ol>
        <h3 style={{ ...h3, marginTop: 18 }}>How to tell if it is working</h3>
        <p style={{ ...prose, marginBottom: 6 }}>Each of these can be counted and reported to the Board:</p>
        <ul style={{ ...list, margin: 0 }}>{MEASURES.map((m) => <li key={m}>{m}</li>)}</ul>
      </section>

      <section style={card} aria-labelledby="sample">
        <h2 id="sample" style={h2}>One notice, written the plan’s way</h2>
        <p style={prose}>
          The Town’s <S k="release">December 18 press release</S> on yard waste permits takes {RELEASE_WORDS} words over two pages. This
          version gives the same facts in {sampleWords}. Check the Town’s release before you go.
        </p>
        <div style={{ ...inner, borderColor: 'var(--rbl-border-strong)', maxWidth: 720 }}>
          <h3 style={{ ...h3, fontSize: 18 }}>{SAMPLE.title}</h3>
          <dl style={{ margin: 0, display: 'grid', gap: 8 }}>
            {SAMPLE.rows.map((r) => (
              <div key={r.label}>
                <dt style={{ color: 'var(--rbl-text-strong)', fontWeight: 700, fontSize: 15 }}>{r.label}</dt>
                <dd style={{ ...small, margin: '1px 0 0' }}>{r.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section style={card} aria-labelledby="cost">
        <h2 id="cost" style={h2}>What it could cost</h2>
        <ul style={list}>
          <li>
            <strong>A new job.</strong> After the December 1 Board meeting, Supervisor Jerry Halpin told <S k="job">RiverheadLOCAL</S> he
            intends to create a job in his office that would focus, at least in part, on telling the public what the Town is doing. The
            Board had adopted the {budgetYear} budget two weeks earlier. It has {usd(officePay.proposed ?? 0)} for full-time pay in his
            office, against {usd(officePay.adopted(budgetYear - 1) ?? 0)} in {budgetYear - 1}, and no line that names the job.{' '}
            <a href={`${base}/information-and-budget-officers/`} style={link}>What the job does, and how East Hampton and Brookhaven fill it</a>.
          </li>
          <li>
            <strong>A mailed newsletter.</strong> East Hampton started one in 2025. Its Town Board agreed to pay{' '}
            {usd(EAST_HAMPTON.designPerIssue)} to design each issue and {usd(EAST_HAMPTON.printing)} for printing, to go to
            about {EAST_HAMPTON.households.toLocaleString('en-US')} households, <S k="eastHampton">its local paper reported</S>. The report doesn’t give the
            postage. Riverhead has about {census.households.estimate.toLocaleString('en-US')} households, by the Census Bureau’s estimate.
            The plan would price a mailed edition, postage included, before recommending one.
          </li>
          <li>
            <strong>Web pages everyone can use.</strong> A federal rule sets an accessibility standard for government websites. Towns
            under {WEB_RULE.under.toLocaleString('en-US')} people must meet it by {longDate(WEB_RULE.date)} (<S k="rule">Federal Register</S>);
            Riverhead had {riverheadPopulation.census2020.toLocaleString('en-US')} at the 2020 Census. It covers most PDFs posted after that date
            (<S k="ruleFacts">fact sheet</S>), so posting news as web pages now would be a head start.
          </li>
        </ul>
      </section>

      <section style={card} aria-labelledby="ask">
        <h2 id="ask" style={h2}>What to ask before it starts</h2>
        <ul style={list}>{QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ul>
        <h3 style={{ ...h3, marginTop: 16 }}>Reasons for care</h3>
        <div style={grid}>
          {CAUTIONS.map((c) => (
            <div key={c.title} style={inner}>
              <h4 style={{ ...h3, fontSize: 16 }}>{c.title}</h4>
              <p style={small}>{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      <p style={{ ...help, margin: '0 0 16px' }}>
        Sources: {(Object.keys(SOURCES) as SourceKey[]).map((k, i) => <span key={k}>{i ? '; ' : ''}<S k={k} /></span>)}; the Town’s Budget
        Supplements (<a href={`${base}/sources/`} style={link}>original documents</a>); and the{' '}
        <a href={census.source.url} style={link}>Census Bureau’s household estimate</a>. News reports are the papers’ own accounts.
      </p>
    </PageShell>
  )
}
