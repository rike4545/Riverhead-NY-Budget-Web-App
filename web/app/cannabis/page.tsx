import { Leaf } from 'lucide-react'
import CannabisReceipt from '../../components/CannabisReceipt'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { BENEFITS, DRAWBACKS, REVENUE, RULES, SHOPS, SOURCES, SPENT, STEPS, impliedSales, type Point, type SourceKey } from '../../lib/cannabis'

// The one page that isn't in the menu (HIDDEN_PAGE in lib/site-menu.ts): a leaf in
// the footer and a search for "weed" or "420" both lead here. What legal cannabis
// shops have meant for the Town, and how State law took over the argument.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 10px', color: 'var(--rbl-text-strong)', fontSize: 18 } as const
const name = { margin: '0 0 2px', color: 'var(--rbl-text-strong)', fontSize: 16.5, fontWeight: 700 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const plainList = { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 14 } as const
const table = { width: '100%', borderCollapse: 'collapse', fontSize: 14.5 } as const
const cell = { padding: '10px', borderBottom: '1px solid var(--rbl-border-subtle)', textAlign: 'left', verticalAlign: 'top', color: 'var(--rbl-text-body)' } as const
const head = { ...cell, color: 'var(--rbl-text-muted)', fontWeight: 600 } as const
const chip = { display: 'inline-block', padding: '3px 10px', border: '1px solid', borderRadius: 8, fontSize: 14, fontWeight: 700 } as const
const info = { ...chip, background: 'var(--rbl-info-bg)', borderColor: 'var(--rbl-info-border)', color: 'var(--rbl-info-text)' } as const
const warn = { ...chip, background: 'var(--rbl-warn-bg)', borderColor: 'var(--rbl-warn-border)', color: 'var(--rbl-warn-strong)' } as const
const plain = { ...chip, background: 'var(--rbl-surface-2)', borderColor: 'var(--rbl-border)', color: 'var(--rbl-text-strong)' } as const

const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const S = ({ k }: { k: SourceKey }) => <a href={SOURCES[k].url} style={link}>{SOURCES[k].short}</a>
const Points = ({ items }: { items: Point[] }) => (
  <ul style={plainList}>
    {items.map((p) => (
      <li key={p.title}>
        <p style={name}>{p.title}</p><p style={small}>{p.text}</p>
        <p style={{ ...help, margin: '4px 0 0' }}>From: {p.from.map((k, i) => <span key={k}>{i > 0 && ', '}<S k={k} /></span>)}</p>
      </li>
    ))}
  </ul>
)

export const metadata = {
  title: 'Cannabis shops in Riverhead',
  description: 'What legal cannabis shops have brought the Town of Riverhead, what worries residents, and how State law and the courts have changed the argument.',
  robots: { index: false },
}

export default function CannabisPage() {
  return (
    <PageShell contents
      title="Cannabis shops in Riverhead"
      subtitle="You found the page that isn’t in the menu. It covers what legal weed shops have brought the Town, what worries people, and how State law took over the argument."
    >
      <PlainCallout
        tips={[
          { label: 'Dispensary', text: 'it is the State’s word for a licensed cannabis shop. Buyers must be 21 or older.' },
          { label: 'Preempted', text: 'it means overruled because a higher law already covers the subject.' },
          { label: 'Opt out', text: 'this was a one-time chance for towns to ban shops. It ended on December 31, 2021.' },
        ]}
      >
        Riverhead is one of four Long Island towns that didn’t ban cannabis shops when they had the chance. Two are open and
        more are on the way. They brought the Town <strong>{usd(REVENUE.actual2025)} in 2025</strong>, some of which has
        already fixed two parks. The worries are real too: health, driving and young people. But the question has changed. It
        is no longer whether to allow shops. It is <strong>who decides where they go</strong>, and on that the State and the
        courts have been taking the lead.
      </PlainCallout>

      <section style={card} aria-labelledby="shops">
        <h2 id="shops" style={h2}>Who is open, and who is waiting</h2>
        <ul style={{ ...plainList, gap: 0 }}>
          {SHOPS.map((s, i) => (
            <li key={s.where} style={{ padding: '12px 0', borderTop: i ? '1px solid var(--rbl-border-subtle)' : 0 }}>
              <p style={{ ...name, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px' }}>{s.name} <span style={s.open ? info : s.status === 'Blocked' ? warn : plain}>{s.status}</span></p>
              <p style={small}>{s.where}. {s.note} <span style={help}>(<S k={s.from} />)</span></p>
            </li>
          ))}
        </ul>
      </section>

      <section style={card} aria-labelledby="receipt-title">
        <h2 id="receipt-title" style={h2}>Where the tax on a sale goes</h2>
        <CannabisReceipt />
        <p style={{ ...prose, margin: '14px 0 0' }}>
          The Town’s 3% came to {usd(REVENUE.actual2025)} in 2025, which means about ${(impliedSales / 1e6).toFixed(0)} million of
          sales. The 2027 budget counts on {usd(REVENUE.budget2027)}, less than 2025 brought in. More shops could share the same
          customers, so a cautious number makes sense. Sources: <S k="report" />, <S k="budget" />, <S k="tax493" />, <S k="tax496" />.
        </p>
        <p style={{ ...prose, margin: '10px 0 0' }}>
          Two projects it has paid for:{' '}
          {SPENT.map((s, i) => <span key={s.resolution}>{i > 0 && ' and '}{s.what.replace(/^The /, 'the ')} ({usd(s.amount)})</span>)}. Source: <S k="closures" />.
        </p>
      </section>

      <section style={card} aria-labelledby="sides">
        <h2 id="sides" style={h2}>The case for the shops, and the case against</h2>
        <div className="rbl-sides">
          <div><h3 id="benefits" style={h3}>Benefits</h3><Points items={BENEFITS} /></div>
          <div><h3 id="drawbacks" style={h3}>Disadvantages</h3><Points items={DRAWBACKS} /></div>
        </div>
      </section>

      <section style={card} aria-labelledby="law">
        <h2 id="law" style={h2}>How State law changed the discussion</h2>
        <p style={prose}>
          Zoning is usually the Town’s call. Cannabis is different. State law lets towns set rules on the “time, place and
          manner” of a shop, but it overrules them if a rule makes business “unreasonably impracticable.” A State board decides
          what that means (<S k="law131" />). So each fight has been about where that line falls.
        </p>
        <table className="rbl-stack" style={table}>
          <thead><tr><th scope="col" style={head}>Rule</th><th scope="col" style={head}>The Town</th><th scope="col" style={head}>The State</th><th scope="col" style={head}>Where it stands</th></tr></thead>
          <tbody>
            {RULES.map((r) => (
              <tr key={r.rule}>
                <th scope="row" style={{ ...cell, fontWeight: 600, color: 'var(--rbl-title)' }}><span>{r.rule}</span></th>
                <td className="rbl-stack-prose" data-label="The Town" style={cell}><span>{r.town}</span></td>
                <td className="rbl-stack-prose" data-label="The State" style={cell}><span>{r.state}</span></td>
                <td className="rbl-stack-prose" data-label="Where it stands" style={cell}><span style={r.settled === 'open' ? warn : r.settled === 'town' ? info : plain}>{r.now}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ ...help, margin: '12px 0 0' }}>From: <S k="code2022" />, <S k="opinion" />, <S k="appeals" />, <S k="suit" />, <S k="law72" /></p>
      </section>

      <section style={card} aria-labelledby="steps">
        <h2 id="steps" style={{ ...h2, margin: '0 0 12px' }}>How it got here</h2>
        <ol style={plainList}>
          {STEPS.map((s) => (
            <li key={s.when} style={{ paddingBottom: 12, borderBottom: '1px solid var(--rbl-border-subtle)' }}>
              <p style={{ ...help, margin: '0 0 2px', fontWeight: 600 }}>{s.when}</p>
              <p style={name}>{s.what}</p>
              <p style={small}>{s.text}{s.resolution && <> Resolution {s.resolution}.</>}{s.from && <> <span style={help}>(<S k={s.from} />)</span></>}</p>
            </li>
          ))}
        </ol>
      </section>

      <section style={card} aria-labelledby="ask">
        <h2 id="ask" style={h2}>Three things worth asking the Town</h2>
        <ul style={{ ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 7 }}>
          <li>Will it publish what cannabis tax comes in each quarter, and what each dollar pays for?</li>
          <li>What have the court cases cost so far, and what would a loss on appeal cost?</li>
          <li>Do police records show any change in calls near the two open shops since late 2024?</li>
        </ul>
        <p style={{ ...prose, margin: '12px 0 0' }}>
          See also <a href={`${base}/legal-costs/`} style={link}>Legal costs</a> and <a href={`${base}/revenue/`} style={link}>Revenue</a>.
        </p>
      </section>

      <p style={{ ...help, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Leaf size={18} aria-hidden="true" style={{ flex: 'none' }} />
        <span>That’s the whole easter egg. The leaf at the bottom of every page leads here, and so does a search for “420.” Only the hiding place is a joke.</span>
      </p>
    </PageShell>
  )
}
