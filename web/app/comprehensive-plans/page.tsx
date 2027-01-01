import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { PLANS, Q03, Q24, TERMS, THEMES, TOWN_PAGE, WORDS } from '../../lib/comprehensive-plans'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-text-strong)', fontSize: 16 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' } as const
const side = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const th = { textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--rbl-border)', color: 'var(--rbl-text-strong)', fontWeight: 700, verticalAlign: 'bottom' } as const
const td = { padding: '8px', borderBottom: '1px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-body)', verticalAlign: 'top' } as const
const num = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' } as const

const Quote = ({ text, page }: { text: string; page: number }) => (
  <li style={{ margin: 0, color: 'var(--rbl-text-body)', fontSize: 15, lineHeight: 1.55 }}>“{text}” <span style={help}>(page {page})</span></li>
)

export const metadata = {
  title: 'Comprehensive Plans Compared',
  description: 'Riverhead’s 2003 Comprehensive Plan beside its 2024 update, subject by subject: growth, farmland, housing, downtown, Route 58, EPCAL and climate, in each plan’s own words.',
}

export default function ComprehensivePlansPage() {
  return (
    <PageShell contents
      title="The 2003 and 2024 Comprehensive Plans compared"
      subtitle="Compare what changed in the Town’s long-range plan in twenty years, subject by subject, in each plan’s own words."
    >
      <PlainCallout
        tips={[
          { label: 'Comprehensive plan', text: 'it is the Town’s long-range guide to land use. State law says zoning must agree with it, but the plan itself does not change any zoning.' },
          { label: 'Transfer of development rights', text: 'a farm owner sells the right to build homes on the farm, and a builder uses it to build more somewhere the Town wants growth.' },
          { label: 'Update', text: 'the 2024 plan replaces the 2003 plan; it is not an addendum to it.' },
        ]}
      >
        The Town posts three comprehensive plans, from 1973, 2003 and 2024, on its <a href={TOWN_PAGE} style={link}>Comprehensive
        Plans page</a>. This page compares the last two. The 2003 plan was written to slow growth and save farmland, and its farmland
        zone and development-rights program became law. The 2024 update keeps those aims but adds housing people can afford, the Town’s finances, and
        climate change, which the 2003 plan does not mention. Quotes are from the plans themselves; the summaries under them are this
        site’s reading.
      </PlainCallout>

      <section style={card} aria-labelledby="glance">
        <h2 id="glance" style={h2}>The two plans at a glance</h2>
        <div style={grid}>
          {(['p03', 'p24'] as const).map((k) => {
            const p = PLANS[k]
            return (
              <div key={k} style={side}>
                <h3 style={h3}><a href={p.url} style={link}>{p.title}</a></h3>
                <p style={{ ...prose, fontSize: 15, margin: 0 }}>{p.date}. {p.pages}. Prepared by {p.by}.</p>
              </div>
            )
          })}
        </div>
        <ul style={{ ...prose, paddingLeft: 20, marginTop: 12, display: 'grid', gap: 6 }}>
          <Quote {...Q03.statute} />
          <Quote {...Q24.firstUpdate} />
          <Quote {...Q24.snapshot} />
        </ul>
        <p style={{ ...help, margin: 0 }}>
          The 2003 plan reports the town’s population growing “{Q03.pop2000.text}” (page {Q03.pop2000.page}).
          The 2024 update says: “{Q24.pop2020.text}” (page {Q24.pop2020.page}).
        </p>
      </section>

      {THEMES.map((t) => (
        <section key={t.id} style={card} aria-labelledby={`t-${t.id}`}>
          <h2 id={`t-${t.id}`} style={h2}>{t.title}</h2>
          <div style={grid}>
            <div style={side}>
              <h3 style={h3}>2003 plan</h3>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>{t.then.map((k) => <Quote key={k} {...Q03[k]} />)}</ul>
            </div>
            <div style={side}>
              <h3 style={h3}>2024 update</h3>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8 }}>{t.now.map((k) => <Quote key={k} {...Q24[k]} />)}</ul>
            </div>
          </div>
          <p style={{ ...prose, marginTop: 12, marginBottom: t.links ? 8 : 0 }}><strong>What changed:</strong> {t.change}</p>
          {t.links && (
            <p style={{ ...help, margin: 0 }}>
              See also {t.links.map((l, i) => <span key={l.path}>{i ? (i === t.links!.length - 1 ? ' and ' : ', ') : ''}<a href={`${base}${l.path}`} style={link}>{l.label}</a></span>)}.
            </p>
          )}
        </section>
      ))}

      <section style={card} aria-labelledby="words">
        <h2 id="words" style={h2}>What each plan talks about</h2>
        <p style={prose}>
          How often each plan uses a few telling terms. The 2003 plan is longer ({WORDS.then.toLocaleString('en-US')} words without its
          appendices, against {WORDS.now.toLocaleString('en-US')}), so small differences mean little; zero against dozens means a lot.
        </p>
        <div data-scroll-region role="region" tabIndex={0} aria-label="Term counts in the two plans" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, minWidth: 420 }}>
            <thead><tr><th scope="col" style={th}>Term</th><th scope="col" style={{ ...th, textAlign: 'right' }}>2003 plan</th><th scope="col" style={{ ...th, textAlign: 'right' }}>2024 update</th></tr></thead>
            <tbody>
              {TERMS.map((r) => (
                <tr key={r.term}><th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{r.term}</th><td style={num}>{r.then}</td><td style={num}>{r.now}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...help, margin: '10px 0 0' }}>
          This site’s count of the text in the Town’s PDFs, ignoring capitals. A count says what a plan dwells on, not what it decides.
        </p>
      </section>

      <section style={card} aria-labelledby="since">
        <h2 id="since" style={h2}>What came of them</h2>
        <p style={prose}>
          A plan only matters once the Town Board writes it into law. The 2003 plan’s Agricultural Protection Zone and development-rights
          program became zoning. The 2024 update describes both as in force and reports what the
          development-rights program has achieved (see Farmland above). What the Board has done with the 2024 update’s
          recommendations since September 2024 is tracked, item by item, on the <a href={`${base}/comprehensive-plan/`} style={link}>Comprehensive
          Plan tracker</a>.
        </p>
      </section>

      <p style={{ ...help, margin: '0 0 16px' }}>
        Sources: the <a href={PLANS.p03.url} style={link}>2003 Comprehensive Plan</a> and the <a href={PLANS.p24.url} style={link}>2024
        Comprehensive Plan Update</a>, as posted on the Town’s <a href={TOWN_PAGE} style={link}>Comprehensive Plans page</a>. Page numbers are
        pages of those PDF files.
      </p>
    </PageShell>
  )
}
