import personnel from '../public/data/meetings/personnel-actions.json'
import { PRIVACY as law, PRIVACY_REQUEST_URL, type Rule } from '../lib/payroll-privacy'

// "What's public, and what we leave out": the rules behind the two steps on employee pay and on titles and promotions.

const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const list = { margin: '0 0 12px', paddingLeft: 20, display: 'grid', gap: 8, color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
/** How many employees /payroll/'s table of personnel votes names, after a review, where the Board gave only a number. */
const named = new Set(personnel.actions.flatMap((a) => (a.people as { name: string }[]).map((p) => p.name))).size
const Cite = ({ r }: { r: Rule }) => <a href={r.url} style={link}>{r.cite.replace('§ ', '§\u00a0')}</a>
const say = (r: { quote: string }) => r.quote.replace(/'/g, '’')

export default function PayrollPrivacy() {
  return (
    <section id="privacy" aria-labelledby="privacy-heading" data-payroll-privacy style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, margin: '0 0 16px', scrollMarginTop: 12 }}>
      <h2 id="privacy-heading" style={{ margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 }}>What’s public, and what we leave out</h2>
      <p style={prose}>
        New York’s Freedom of Information Law makes a public employee’s name, title and pay public. It also protects personal details. We show yearly
        totals first, and the rest only when you choose “See details.”
      </p>
      <ul style={list}>
        <li>
          <strong>Name, title and salary are public.</strong> The Town must keep “{say(law.name)}” (<Cite r={law.name} />).
        </li>
        <li>
          <strong>So is total pay.</strong> The State’s Committee on Open Government has advised that in a town’s wage reports “{say(law.gross)}” (<Cite r={law.gross} />).
        </li>
        <li>
          <strong>So are dates of employment.</strong> The law itself speaks of “{say(law.dates)}” (<Cite r={law.dates} />).
        </li>
        <li>
          <strong>We leave out personal details.</strong> You won’t find a home address, a personal phone number or e-mail address, a Social Security number, a
          date of birth or anything medical here. The Town doesn’t have to give out an employee’s home address (<Cite r={law.home} />). It can
          hold back personal details that have nothing to do with its work and would cause someone hardship (<Cite r={law.personal} />). And the
          Labor Law bars employers from giving the public an employee’s Social Security number, home address, phone number or personal e-mail
          address, unless another law requires it (<Cite r={law.employer} />).
        </li>
        <li>
          <strong>We leave out payroll file numbers.</strong> They aren’t on the law’s list. The Town Board also uses them in place of names in some
          personnel votes.{named > 0 && <> The one exception is <a href={`${base}/payroll/#personnel-actions`} style={link}>a table of those votes</a>, where {named === 1 ? 'one person is' : `${WORDS[named] ?? named} people are`} named after a review.</>}
        </li>
      </ul>
      <p style={prose}>
        New York also has a Personal Privacy Protection Law, but it covers State agencies. Its definition of an agency leaves out “{say(law.state)}” (<Cite r={law.state} />),
        so a town follows the privacy rules above.
      </p>
      <p style={{ ...prose, margin: 0 }}>
        <strong>Is something about you wrong?</strong> <a href={PRIVACY_REQUEST_URL} style={link}>Ask for a correction or a review</a>. Requests are public, so
        don’t put personal details in one. This is context for residents, not legal advice.
      </p>
    </section>
  )
}
