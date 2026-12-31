import JobHistory from '../../components/JobHistory'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import data from '../../public/data/payroll/job-history.json'
import { isMove, longDate, type History, type Kind } from '../../lib/job-history'

// Who held which Town job, and when, since 2009: the January salary lists and every vote in between, put together by
// etl/build_job_history.py. The page fetches the people in the browser; the counts here are worked out from the same file at
// build time. A person who changes jobs in the middle of a year has both, with the day each began. Moves are named as their
// resolutions name them, and a move to lower pay is a sum, not a judgment.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const list = { margin: 0, paddingLeft: 20, display: 'grid', gap: 8, color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const

const history = data as unknown as History
const jobs = history.people.flatMap((p) => p.j.map((j, i) => ({ ...j, move: isMove(p, i) })))
const moves = jobs.filter((j) => j.move)
const count = (...kinds: Kind[]) => moves.filter((j) => kinds.includes(j.k)).length
const down = moves.filter((j) => j.down).length
const noVote = jobs.filter((j) => j.k === 'list' || j.k === 'listed').length
const undated = jobs.filter((j) => j.about).length
const both = new Set(history.people.flatMap((p) => p.j.filter((j, i) => isMove(p, i) && !j.s.endsWith('-01-01')).map((j) => `${p.id} ${j.s.slice(0, 4)}`))).size
const num = (n: number) => n.toLocaleString('en-US')
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const say = (n: number) => words[n] ?? num(n)
const Say = (n: number) => say(n).replace(/^./, (c) => c.toUpperCase())

export const metadata = {
  title: 'Titles and promotions since 2009',
  description: `Who held which Town of Riverhead job, and when: ${num(history.people.length)} people on the January salary lists since ${history.first}, with every promotion and new job the Town Board voted in between.`,
}

export default function JobHistoryPage() {
  return (
    <PageShell contents earlierDollars
      title="Titles and promotions since 2009"
      subtitle="Who held which Town job, and when. Every title on the January salary lists, and every promotion and new job the Town Board voted in between."
    >
      <PlainCallout
        tips={[
          { label: 'Promoted', text: 'the resolution says “promotes” or “promotion.”' },
          { label: 'Other new jobs', text: 'the Board appointed someone who already worked for the Town to another job. Most are steps up.' },
          { label: 'New title', text: 'the Board reclassified the person’s position, often into a higher pay group.' },
          { label: 'Pay', text: 'the yearly salary or hourly rate the Board set. Overtime is not in it.' },
        ]}
      >
        <p style={{ margin: '0 0 10px' }}>
          <strong>The Town Board votes on who gets which job.</strong> Each January it also adopts a list of everyone’s title and pay. This page puts
          the two together for {num(history.people.length)} people.
        </p>
        <p style={{ margin: '0 0 10px' }}>
          Since January {history.first} the Board has <strong>voted {count('promoted')} promotions</strong>, given staff another job {count('appointed', 'transferred')} times and
          reclassified {count('retitled')} positions under a new title. {Say(down)} moves were to lower pay.
        </p>
        <p style={{ margin: 0 }}>
          <strong>One year can hold two jobs.</strong> That happened {num(both)} times: someone began the year in one title and ended it in another. Here
          each job has the day it began.
        </p>
      </PlainCallout>

      <JobHistory />

      <section style={{ ...card, marginBottom: 0 }} aria-labelledby="how">
        <h2 id="how" style={h2}>How this list was made</h2>
        <ul style={list}>
          <li>
            <strong>What was read.</strong> {num(history.read.resolutions)} resolutions from {history.read.meetings} Town Board meetings, {longDate(history.read.first)} to {longDate(history.read.last)}, and
            the {history.last - history.first + 1} January salary lists. They are on the <a href="https://riverheadny.portal.civicclerk.com/" style={link}>Town’s meeting portal</a>.
          </li>
          <li>
            <strong>How it was checked.</strong> Each person’s jobs were followed from list to list, and the votes were checked against the Town Clerk’s index of
            each year’s resolutions. Of the {num(history.read.indexed)} personnel votes in the indexes, {history.read.unread} have no readable text on file. Most of
            those are for summer or call-in work.
          </li>
          <li>
            <strong>No vote found.</strong> {num(noVote)} jobs show up on a January list with no vote behind them that we could find. They are marked.
          </li>
          <li>
            <strong>Start dates.</strong> The day in the resolution, or in a later one that corrected it. For {num(undated)} jobs the resolution gives none, so the day of the
            vote is shown.
          </li>
          <li>
            <strong>Lower pay.</strong> This only compares the yearly pay before and after. No resolution calls a move a demotion, and few give a reason. Some
            people changed careers: a fire marshal and a bay constable became police officers.
          </li>
          <li>
            <strong>Who is not here.</strong> Summer and call-in workers who were never on a January list, members of appointed boards such as the Planning
            Board, and anyone hired since the {history.last} list. The records also don’t say when or why someone left.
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
