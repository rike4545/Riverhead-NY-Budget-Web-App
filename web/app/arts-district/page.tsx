import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import { CODE, DOCS, LINKS, OPTIONS, QUOTES, RECOMMENDATIONS, RESEARCH, TIMELINE, type LinkKey } from '../../lib/arts-district'
import { ended } from '../../lib/ended'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-text-strong)', fontSize: 17 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const list = { ...prose, paddingLeft: 20, display: 'grid', gap: 8 } as const
const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const

const L = ({ k }: { k: LinkKey }) => <a href={LINKS[k].url} style={link}>{LINKS[k].title.split(/[:,]/)[0]}</a>
const Q = ({ k }: { k: keyof typeof QUOTES }) => {
  const q = QUOTES[k]
  const d = DOCS[q.doc]
  return <>“{ended(q.text)}” <span style={help}>(<a href={d.url} style={link}>{d.title}</a>{q.page ? `, page ${q.page}` : ''})</span></>
}

export const metadata = {
  title: 'Arts District',
  description: 'Riverhead has had a downtown arts overlay district since 1997. What it allows, what the Town’s plans asked of it, how it could be widened, and why the arts matter for community life.',
}

export default function ArtsDistrictPage() {
  return (
    <PageShell contents
      title="A downtown arts district"
      subtitle="Riverhead has had an arts overlay district for almost 30 years. This page covers what it allows, what the Town’s own plans asked of it, how it could be widened, and why it matters for community life."
    >
      <PlainCallout
        tips={[
          { label: 'Overlay district', text: 'this is a zoning layer drawn over existing districts. It adds rules or allowed uses on top of the zoning already there.' },
          { label: 'Live/work', text: 'it means a home where the resident also makes or sells work, such as a studio apartment with a workshop.' },
          { label: 'Certification', text: 'it is the Town’s decision that an applicant is an artist, which the 1997 law requires before anyone may live in an artist dwelling.' },
        ]}
      >
        A December 2026 guest column asks Riverhead to revive its arts district. The district already exists. In 1997 the Town Board
        adopted the Riverhead Arts District Law, an overlay on the downtown core that lets upper floors be used for studios and galleries,
        with homes for certified artists. The Town’s 2003 plan asked for it to be widened and simplified; that never happened, and this
        site has found no record that it was ever used much. This page sets out its history, the options for widening it, and what
        research says about the arts and community life. Plan quotes are checked against the Town’s documents; news, research and the
        column are labelled as such.
      </PlainCallout>

      <section style={card} aria-labelledby="today">
        <h2 id="today" style={h2}>What the district is today</h2>
        <p style={prose}>The Town’s 2024 Comprehensive Plan describes it this way: <Q k="overlay" /></p>
        <ul style={list}>
          <li><strong>The law.</strong> The district is set out in the {CODE.name}, {CODE.cite}, adopted {CODE.adopted}.</li>
          <li><strong>Where.</strong> It covers the Main Street core, from the Peconic River north to the railroad, roughly between Griffing and Union
            Avenues. The official map and boundary description are in the code.</li>
          <li><strong>What it allows.</strong> It allows galleries and studios, with an artist’s home as an accessory use.</li>
          <li><strong>Who may live there.</strong> Only a resident the Town Board has certified as an artist may live there. The Board certifies by
            resolution, for a permit that lasts one year or until the artist moves in. The law’s definition covers the fine, performing and creative arts and music.</li>
          <li><strong>What it does not do.</strong> It offers no tax break, no extra height or floor area and no help with rent.</li>
        </ul>
        <p style={{ ...help, margin: 0 }}>
          The Town Code is published on <a href={CODE.url} style={link}>ecode360</a>, which does not allow automated reading. The terms
          above were read from a copy of the code and should be checked against ecode360 before they are relied on. This site found no
          artist certification in the Board’s minutes from 2022 to 2026.
        </p>
      </section>

      <section style={card} aria-labelledby="history">
        <h2 id="history" style={h2}>Thirty years of the idea</h2>
        <ol style={list}>
          {TIMELINE.map((e) => (
            <li key={e.when}>
              <strong>{e.when}.</strong> {e.what}{e.quote ? <> <Q k={e.quote} /></> : null}
              {(e.links || e.source) && (
                <span style={help}> ({[e.source, ...(e.links ?? [])].filter(Boolean).map((x, i) => (
                  <span key={x}>{i ? '; ' : ''}{e.links?.includes(x as LinkKey) ? <L k={x as LinkKey} /> : x}</span>
                ))})</span>
              )}
            </li>
          ))}
        </ol>
        <p style={{ ...help, margin: 0 }}>
          The 2003 plan also credits the Riverhead Incubator for the Arts as <Q k="rifta" />
        </p>
      </section>

      <section style={card} aria-labelledby="asked">
        <h2 id="asked" style={h2}>What the 2003 plan asked for</h2>
        <p style={prose}>Goal 6.9 of the 2003 Comprehensive Plan was to <Q k="goal" /> Three of its policies dealt with the district.</p>
        <div style={grid}>
          {RECOMMENDATIONS.map((r) => (
            <div key={r.policy} style={inner}>
              <h3 style={h3}>{r.policy}</h3>
              <p style={{ ...prose, fontSize: 15 }}><Q k={r.asked} /></p>
              {r.detail && <p style={{ ...prose, fontSize: 15 }}>The plan’s reasoning: <Q k={r.detail} /></p>}
              <p style={{ ...prose, fontSize: 15, margin: 0 }}><strong>What happened:</strong> {r.status}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={card} aria-labelledby="downtown">
        <h2 id="downtown" style={h2}>What downtown has to build on</h2>
        <ul style={list}>
          <li><strong>East End Arts</strong>, founded in 1972, moved into the Davis-Corwin house on Main Street in 1977. Its buildings are
            being moved and raised for the Town Square, and its school works from a temporary home beside Town Hall (<L k="eea2025" />; <L k="eea2026" />).</li>
          <li><strong>The Suffolk Theater</strong>, built in 1933, reopened in 2013 (<L k="suffolk2013" />) and received $2 million from the
            2022 State downtown award (<L k="dri2022" />).</li>
          <li><strong>The Vail-Leavitt Music Hall</strong>, built in 1881, passed to The Jazz Loft in 2026 (<L k="vail2026" />).</li>
          <li><strong>Peconic Crossing</strong>, the 45-apartment building opened in 2018 with a preference for artists and a gallery run by
            East End Arts (<L k="crossing2018" />).</li>
          <li><strong>Alive on 25</strong>, the Business Improvement District’s street festival. The Town’s 2018 application lists the <Q k="alive" /></li>
        </ul>
        <p style={{ ...help, margin: 0 }}>
          See also the <a href={`${base}/town-square/`} style={link}>Town Square page</a>, the <a href={`${base}/pattern-book/`} style={link}>Pattern
          Book page</a> on downtown building heights, and the <a href={`${base}/comprehensive-plan/`} style={link}>Comprehensive Plan tracker</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="options">
        <h2 id="options" style={h2}>Options for a wider overlay</h2>
        <p style={prose}>
          This is this site’s reading of the record. It is neither legal advice nor a recommendation to any official. Each option draws on a
          Town plan or on State law; whether to pursue any of them is for residents and the Town Board.
        </p>
        <div style={grid}>
          {OPTIONS.map((o) => (
            <div key={o.title} style={inner}>
              <h3 style={h3}>{o.title}</h3>
              <p style={{ ...prose, fontSize: 15 }}><strong>How:</strong> {o.how}</p>
              <p style={{ ...prose, fontSize: 15, margin: 0 }}><strong>The catch:</strong> {o.tradeoff}
                {o.links && <span style={help}> ({o.links.map((k, i) => <span key={k}>{i ? '; ' : ''}<L k={k} /></span>)})</span>}
              </p>
            </div>
          ))}
        </div>
        <p style={{ ...prose, marginTop: 12, marginBottom: 0 }}>
          The renovation agreements in the 2003 plan’s Policy 6.9A need no new law: they are leases, which the Town or the Business
          Improvement District could offer owners as a model.
        </p>
      </section>

      <section style={card} aria-labelledby="community">
        <h2 id="community" style={h2}>Why it matters for community building</h2>
        <p style={prose}>
          The Town’s plans make the case in terms of buildings and storefronts. The 2016 study put it plainly: <Q k="virtuous" /> The 2003
          plan asked the Town to <Q k="publicArt" /> Research adds evidence about people, though most of it shows associations and stops short
          of proving that the arts cause the benefit:
        </p>
        <ul style={list}>
          {RESEARCH.map((r) => (
            <li key={r.link}>{r.finding} <span style={help}>{r.caveat} (<L k={r.link} />)</span></li>
          ))}
        </ul>
        <p style={prose}>
          For a town, the practical point is that the arts give people reasons to be in the same place at the same time: a concert, a
          gallery opening, a festival on Main Street. That is where neighbors meet who would not otherwise cross paths, and it is also
          what fills a downtown in the evening. An arts district can also price out the people it is meant for, which is why the
          options above pair incentives with lasting affordability.
        </p>
      </section>

      <section style={card} aria-labelledby="elsewhere">
        <h2 id="elsewhere" style={h2}>Places that tried it</h2>
        <ul style={list}>
          <li><strong>Patchogue.</strong> The village brought in Artspace, a nonprofit developer, whose 45 live/work apartments for artists
            opened on Main Street in 2011. The developer’s own case study credits artists who leased empty storefronts with starting the
            downtown’s revival (<L k="patchogue" />). It is promotional material; this site has found no independent study.</li>
          <li><strong>Peekskill.</strong> The city made artist studios and galleries part of its downtown plan in the early 1990s, offers
            landlords incentives and certifies artists through a committee (<L k="peekskill" />).</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="column">
        <h2 id="column" style={h2}>The column that prompted this page</h2>
        <p style={prose}>
          <L k="column" /> is an opinion piece by an artist who lives downtown. It asks the Town to revisit the 1997 law and the 2003
          recommendations, to widen the district, to list vacant buildings and give their owners reasons to rent to artists, to bring the
          Town, East End Arts, the Business Improvement District, owners and artists together, and to measure results by asking visitors
          whether an event brought them downtown. It also warns that an arts district can price out artists, as the writer says happened
          in other Hudson Valley towns. Those are the writer’s views; this page checks the history the column cites against the Town’s
          plans, and it matches.
        </p>
      </section>

      <p style={{ ...help, margin: '0 0 16px' }}>
        Sources: the Town’s plans,{' '}
        {Object.values(DOCS).map((d, i) => <span key={d.url}>{i ? '; ' : ''}<a href={d.url} style={link}>{d.title}</a></span>)}; the{' '}
        <a href={CODE.url} style={link}>Town Code</a>; and news, law and research,{' '}
        {Object.values(LINKS).map((n, i) => <span key={n.url}>{i ? '; ' : ''}<a href={n.url} style={link}>{n.title}</a></span>)}.
      </p>
    </PageShell>
  )
}
