import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import Glossary from '../../components/Glossary'
import { STATE_GUIDE, glossary, glossaryEntries, glossaryCategories, stateWords } from '../../lib/glossary'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const

export const metadata = {
  title: 'Glossary of budget and Town terms',
  description: 'Plain-English definitions of the budget, tax, accounting, debt, pay and Town Board words used on this site, with a link to the page where each one matters.',
}

export default function GlossaryPage() {
  return (
    <PageShell
      title="Glossary of budget and Town terms"
      subtitle={`Here are ${glossaryEntries.length} words used in Riverhead’s budgets, audits and Town Board meetings, each explained in a sentence or two of plain English.`}
    >
      <PlainCallout
        tips={[
          { label: 'Search', text: 'type part of a word. It looks in the definitions too, so “savings” finds fund balance and reserves.' },
          { label: 'Topics', text: `pick one of the ${glossaryCategories.length} topics to see only those terms.` },
          { label: 'Where it matters', text: 'most terms link to the page on this site where the figure appears.' },
        ]}
      >
        Town finance has its own vocabulary. This page explains each word the site uses, in the order you would look it up. For how the
        ideas fit together, such as why the Town keeps separate funds or why the audit and the budget can show different numbers, read{' '}
        <a href={`${base}/accounting-basics/`} style={link}>How the Town’s books work</a>.
      </PlainCallout>

      <Glossary />

      <section id="state-words" aria-labelledby="state-words-title" style={{ marginTop: 20, padding: 20, border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, background: 'var(--rbl-surface)' }}>
        <h2 id="state-words-title" style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 22 }}>The State uses different words</h2>
        <p style={{ margin: '0 0 12px', maxWidth: '75ch', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6 }}>
          New York State’s budget and the Town’s describe the same things in different words. If you have been reading the State’s
          budget, this is what to look for in Riverhead’s.
        </p>
        <table className="rbl-stack" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15.5 }}>
          <caption className="rbl-sr-only">The State’s budget words and the Town’s</caption>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--rbl-border)' }}>
              {['The State says', 'The Town says', 'What each means here'].map((h) => <th key={h} scope="col" style={{ padding: 8, color: 'var(--rbl-text-muted)', fontSize: 14, textAlign: 'left' }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {stateWords.map((w) => (
              <tr key={w.state} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                <th scope="row" style={{ padding: 8, color: 'var(--rbl-text-strong)', textAlign: 'left', verticalAlign: 'top' }}>{w.state}</th>
                <td data-label="The Town says" className="rbl-stack-prose" style={{ padding: 8, verticalAlign: 'top' }}>{w.town}</td>
                <td data-label="What each means here" className="rbl-stack-prose" style={{ padding: 8, verticalAlign: 'top', lineHeight: 1.5 }}>
                  {w.note && <>{w.note} </>}<a href={`#term-${w.id}`} style={link}>{glossary[w.id].term}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ margin: '12px 0 0', color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.55 }}>
          The State’s words are from the {STATE_GUIDE.publisher}’s{' '}
          <a href={STATE_GUIDE.url} rel="noopener" style={link}>{STATE_GUIDE.label}</a>, read December 27, 2026. Its other terms are about
          State agencies and accounts, and have no match in a town’s budget.
        </p>
      </section>

      <p style={{ color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.6, maxWidth: '75ch', marginTop: 20 }}>
        These definitions are a plain-English aid written for this site, not legal definitions. Where a term comes from State law or an
        accounting standard, the page it links to names the source. Underlined words with a small question mark elsewhere on the site open
        the same definitions.
      </p>
    </PageShell>
  )
}
