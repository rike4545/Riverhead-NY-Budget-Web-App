import JobHistory from '../../components/JobHistory'
import PageShell from '../../components/PageShell'
import PayrollPrivacy from '../../components/PayrollPrivacy'
import PlainCallout from '../../components/PlainCallout'
import data from '../../public/data/payroll/job-history.json'
import { isMove, longDate, type History, type Kind } from '../../lib/job-history'

// Who held which Town job, when and at what pay, since 2009: the January salary lists, every vote in between and the Town's pay
// reports, put together by etl/build_job_history.py. The page fetches the people in the browser; the counts here are worked out
// from the same file at build time. A person who changes jobs in the middle of a year has both, with the day each began. Moves are
// named as their resolutions name them, and a move to lower pay is a sum, not a judgment.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const list = { margin: 0, paddingLeft: 20, display: 'grid', gap: 8, color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const th = { textAlign: 'left', padding: '6px 10px 6px 0', borderBottom: '1px solid var(--rbl-border)', color: 'var(--rbl-text-strong)', fontSize: 14, lineHeight: 1.35, verticalAlign: 'bottom' } as const
const td = { padding: '7px 10px 7px 0', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', textAlign: 'left' } as const

const history = data as unknown as History
const people = history.people
const jobs = people.flatMap((p) => p.j.map((j, i) => ({ ...j, move: isMove(history.titles, p, i) })))
const moves = jobs.filter((j) => j.move)
const count = (...kinds: Kind[]) => moves.filter((j) => kinds.includes(j.k)).length
const down = moves.filter((j) => j.down).length
const fulltime = moves.filter((j) => j.ft).length
const noVote = jobs.filter((j) => j.k === 'list' || j.k === 'listed').length
const undated = jobs.filter((j) => j.about).length
const both = new Set(people.flatMap((p) => p.j.filter((j, i) => isMove(history.titles, p, i) && !j.s.endsWith('-01-01')).map((j) => `${p.id} ${j.s.slice(0, 4)}`))).size
const leavings = people.flatMap((p) => p.q ?? []).length
const contracts = people.filter((p) => p.c).length
const covered = Object.entries(history.covered)
const reports = `${covered[0][0]} to ${covered[covered.length - 1][0]}`
const [lastYear, latest] = covered[covered.length - 1]
const unplaced = covered.filter(([, c]) => c.other > 0)
// How much more than the salary someone was typically paid in a year worked from January 1 to December 31.
const ratios = people.flatMap((p) => p.y.filter((y) => y.e && y.g && !y.a && !y.m && !y.f && !y.t).map((y) => y.g! / y.e!)).sort((a, b) => a - b)
const more = Math.round((ratios[Math.floor(ratios.length / 2)] - 1) * 100)
// The years whose pay holds an extra paycheck, worked out from the pay of staff with individual contracts, who are paid their salary
// by the workday and little else in the "regular" column. scripts/verify-job-history.mjs does the sum again.
const PAYDAYS = { years: [2020, 2023], days: 270, usual: 260 }
const num = (n: number) => n.toLocaleString('en-US')
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const say = (n: number) => words[n] ?? num(n)
const Say = (n: number) => say(n).replace(/^./, (c) => c.toUpperCase())

export const metadata = {
  title: 'Titles and promotions since 2009',
  description: `Who held each Town of Riverhead job, when and at what pay. The page covers ${num(people.length)} people since ${history.first}, with every hire, promotion and new job the Town Board voted on and each year’s pay.`,
}

export default function JobHistoryPage() {
  return (
    <PageShell contents earlierDollars
      title="Titles and promotions since 2009"
      subtitle="See who held each Town job, when they held it and what it paid. The page covers every title on the January salary lists and every hire, promotion and departure the Town Board voted on between them."
    >
      <PlainCallout
        tips={[
          { label: 'Promoted', text: 'the resolution says “promotes” or “promotion.”' },
          { label: 'Other new jobs', text: 'the Board appointed someone who already worked for the Town to another job. Most are steps up.' },
          { label: 'New title', text: 'the Board reclassified the person’s position, often into a higher pay group.' },
          { label: 'Seasonal, temporary, call-in', text: 'the work lasts for a season or a set time, or comes up only when needed. These jobs are marked, and they are never counted as promotions.' },
          { label: 'See details', text: 'each person’s entry first shows what the Town paid them each year. This button opens every job, date and vote.' },
        ]}
      >
        <p style={{ margin: '0 0 10px' }}>
          <strong>The Town Board votes on who gets which job.</strong> Each January it also adopts a list of everyone’s title and pay. This page puts
          the two together for {num(people.length)} people, including those hired during a year who were gone before the next list.
        </p>
        <p style={{ margin: '0 0 10px' }}>
          Since January {history.first} the Board has <strong>voted {count('promoted')} promotions</strong>, given staff another job {count('appointed', 'transferred')} times and
          reclassified {count('retitled')} positions under a new title. {Say(fulltime)} people went from part-time or hourly work to a full-time salary. {Say(down)} moves
          were to lower pay.
        </p>
        <p style={{ margin: 0 }}>
          <strong>One year can hold two jobs.</strong> That happened {num(both)} times: someone began the year in one title and ended it in another. Here
          each job has the day it began.
        </p>
      </PlainCallout>

      <JobHistory />

      <section style={card} aria-labelledby="year-pay">
        <h2 id="year-pay" style={{ ...h2, scrollMarginTop: 12 }}>What each year’s pay means</h2>
        <p style={prose}>Each person’s details have a table with up to three figures for each year.</p>
        <ul style={list}>
          <li>
            <strong>Pay the Board set.</strong> This is the yearly salary or hourly rate on January 1, or on the first day for someone who started later.
          </li>
          <li>
            <strong>Comes to by December 31.</strong> The figure adds up that salary over the days in the job, counting each raise from its own date. It covers the
            main job and leaves out a second post. It stops on the day someone retired or resigned, or on the last day a vote gives a temporary job.
          </li>
          <li>
            <strong>“About.”</strong> Some votes give a new job without its pay. The pay on the next January list stands in for it, so the figure can be a little
            high.
          </li>
          <li>
            <strong>“At least.”</strong> Police officers in their first years move up a pay step partway through the year, on a day the lists don’t give, so their
            year came to more than the January pay.
          </li>
          <li>
            <strong>When that is blank.</strong> “Comes to by December 31” is left blank when the pay is by the hour and the votes don’t give the hours, or
            when the person was gone by the next list with no leaving date on record.
          </li>
          <li>
            <strong>What the Town paid.</strong> It takes in everything the Town’s pay reports for {reports} show, including overtime, stipends and payouts. In a full year the
            typical person was paid <strong>{more}% more</strong> than the salary. Some were paid less, as after unpaid leave.
          </li>
          <li>
            <strong>{PAYDAYS.years.join(' and ')} run high.</strong> Pay in those years comes to {PAYDAYS.days} workdays for staff with individual contracts, where other years
            come to about {PAYDAYS.usual}. That is {PAYDAYS.days / 10} two-week paychecks instead of {PAYDAYS.usual / 10}, or about {Math.round((PAYDAYS.days / PAYDAYS.usual - 1) * 100)}% more
            in the year. This is our arithmetic; we haven’t found where the Town says so.
          </li>
          <li>
            <strong>{history.last} is an estimate.</strong> There is no later list to check it against yet, so the figure assumes people stayed to December 31 unless the Board
            accepted that they were leaving.
          </li>
        </ul>
      </section>

      <section style={card} aria-labelledby="missing">
        <h2 id="missing" style={h2}>Is anyone missing?</h2>
        <p style={prose}>
          The Town’s pay reports name everyone it paid from {reports}. We looked for each name here. Of the {num(latest.paid)} people paid in {lastYear}, {num(latest.here)} are on
          this page{latest.other ? '' : `, and we can say why each of the other ${num(latest.paid - latest.here)} is not`}.
        </p>
        <div data-scroll-region style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', maxWidth: 680, borderCollapse: 'collapse', fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>
            <caption className="rbl-sr-only">People the Town paid each year, and how many are on this page</caption>
            <thead>
              <tr>{['Year', 'Paid by the Town', 'On this page', 'Recreation and interns', 'Appointed boards', 'Not placed yet'].map((h) => <th key={h} scope="col" style={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {covered.map(([year, c]) => (
                <tr key={year}>
                  <th scope="row" style={{ ...td, color: 'var(--rbl-text-strong)' }}>{year}</th>
                  <td style={td}>{num(c.paid)}</td><td style={td}>{num(c.here)}</td><td style={td}>{num(c.program)}</td><td style={td}>{num(c.boards)}</td><td style={td}>{num(c.other)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul style={{ ...list, marginTop: 14 }}>
          <li>
            <strong>Recreation and interns.</strong> This column counts lifeguards, camp staff, park and beach attendants, instructors, recreation bus drivers and student interns.
            Many are teenagers, so their jobs are not listed here. What they were paid is on <a href={`${base}/payroll/`} style={link}>employee pay</a>.
          </li>
          <li>
            <strong>Appointed boards.</strong> These are members of the Planning Board and boards like it, who are not Town staff.
          </li>
          {unplaced.length > 0 && (
            <li>
              <strong>Not placed yet.</strong> {Say(unplaced.reduce((n, [, c]) => n + c.other, 0))} people paid in {unplaced.map(([y]) => y).join(' and ')} have not been matched to a job here yet.
            </li>
          )}
          <li>
            <strong>Before {covered[0][0]}.</strong> There is no pay report on file to check against, so someone who came and went between two lists could still
            be missing if we could not read the vote.
          </li>
          <li>
            <strong>Outside contractors.</strong> They work for their own firms. For the ones the Board agreed to pay in 2026,
            see <a href={`${base}/contracts/`} style={link}>contracts and bids</a>.
          </li>
        </ul>
      </section>

      <PayrollPrivacy />

      <section style={{ ...card, marginBottom: 0 }} aria-labelledby="how">
        <h2 id="how" style={h2}>How this list was made</h2>
        <ul style={list}>
          <li>
            <strong>What was read.</strong> We read {num(history.read.resolutions)} resolutions from {history.read.meetings} Town Board meetings held from {longDate(history.read.first)} to {longDate(history.read.last)}, and
            the {history.last - history.first + 1} January salary lists. They are on the <a href="https://riverheadny.portal.civicclerk.com/" style={link}>Town’s meeting portal</a>.
          </li>
          <li>
            <strong>How it was checked.</strong> Each person’s jobs were followed from list to list, and the votes were checked against the Town Clerk’s index of
            each year’s resolutions. Of the {num(history.read.indexed)} personnel votes in the indexes, {history.read.unread} have no readable text on file. Most of
            those are for summer or call-in work.
          </li>
          <li>
            <strong>Votes that didn’t stand.</strong> {num(history.read.failed)} votes on jobs or pay were put off, withdrawn, voted down or later undone. Nothing here rests on them.
          </li>
          <li>
            <strong>New surnames.</strong> A person has one entry under every name in the records, so a search for an old or a new surname finds the same
            one. Two names were joined only where the records tie them together.
          </li>
          <li>
            <strong>No vote found.</strong> {num(noVote)} jobs show up on a January list with no vote behind them that we could find. They are marked.
          </li>
          <li>
            <strong>Start dates.</strong> Each job starts on the day its resolution gives, or the day a later resolution corrected it to. For {num(undated)} jobs the resolution gives none, so the day of the
            vote is shown.
          </li>
          <li>
            <strong>Leaving.</strong> The Board accepted {num(leavings)} retirements, resignations and moves to another employer, and each has its date. Where there is
            none, the record stops with the last list or vote that has the person, and we don’t say how the job ended.
          </li>
          <li>
            <strong>Individual contracts.</strong> Payroll since 2022 puts {num(contracts)} staff, such as department heads and attorneys, in a “Contractual” class. Their
            terms are in a contract or resolution of their own, not a union agreement. Their details say so.
          </li>
          <li>
            <strong>Lower pay.</strong> This only compares the yearly pay before and after. No resolution calls a move a demotion, and few give a reason. Some
            people changed careers: a fire marshal and a bay constable became police officers.
          </li>
          <li>
            <strong>Two sources can differ.</strong> A January list sometimes prints an old title for months after the Board changed it. The vote wins here, and
            on <a href={`${base}/payroll/`} style={link}>employee pay</a>. To see whether pay has kept up with prices, go to <a href={`${base}/pay-and-inflation/`} style={link}>pay and inflation</a>.
          </li>
        </ul>
      </section>
    </PageShell>
  )
}
