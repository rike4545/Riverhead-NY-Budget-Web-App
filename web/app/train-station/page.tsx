import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { Fragment } from 'react'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import StationMap from '../../components/StationMap'
import StackedBar from '../../components/charts/StackedBar'
import {
  CHECKED_THROUGH, COMPARISON, COURT_SPACES, DOCS, FACTS, GARAGE_SPACE_COST, LAND_2022, NEWS, QUESTIONS, QUOTES, RECORDS_LAW, ROUNDS,
  STATION_VOTE, TIMELINE, TOWN_DOCS, TOWN_DOC_URL, TOWN_PAGES, TOWN_PAGES_READ, type Basis, type Doc, type DocKey, type NewsKey, type QuoteKey, type TownDocStatus,
} from '../../lib/train-station'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: '0 0 6px', color: 'var(--rbl-text-strong)', fontSize: 17 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0, fontSize: 15 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const grid = { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const cell = { padding: '10px 12px 10px 0', verticalAlign: 'top', textAlign: 'left' } as const

const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const millions = (n: number) => `$${n.toFixed(1)} million`
const voteHref = (meeting: string, number: string) => `${base}/meetings/?meeting=${meeting}&q=${encodeURIComponent(number)}`

const N = ({ k, short = false }: { k: NewsKey; short?: boolean }) => <a href={NEWS[k].url} style={link}>RiverheadLOCAL{short ? '' : `, ${NEWS[k].date}`}</a>

/** "page 6", "pages 2 and 6", "slides 33 and 34", "page 6 and Figure 3": the cited places in a document, in order. */
function places(quotes: QuoteKey[]) {
  const by = new Map<string, number[]>()
  for (const q of quotes) {
    const [, word, n] = QUOTES[q].page.match(/^(page|slide) (\d+)$/) ?? [null, QUOTES[q].page, null]
    if (!word) continue
    const seen = by.get(word) ?? []
    by.set(word, n && !seen.includes(+n) ? [...seen, +n].sort((x, y) => x - y) : seen)
  }
  return Array.from(by, ([word, n]) => (n.length > 1 ? `${word}s ${n.join(' and ')}` : n.length ? `${word} ${n[0]}` : word)).join(' and ')
}

/** Where a citation opens: the PDF at the first page it cites, or this site's vote record for a resolution. */
function docHref(k: DocKey, quotes: QuoteKey[]) {
  const d: Doc = DOCS[k]
  if (!d.url) return voteHref(d.meeting!, d.number!)
  const pdf = quotes.map((q) => { const c: { page: string; pdf?: number } = QUOTES[q]; const n = c.page.match(/\d+/)?.[0]; return c.pdf ?? (n ? +n + (d.offset ?? 0) : 0) }).filter(Boolean)
  return pdf.length ? `${d.url}#page=${Math.min(...pdf)}` : d.url
}

/** A document's short name; a resolution number never splits across two lines. */
const Name = ({ k }: { k: DocKey }) => {
  const [, word, n] = DOCS[k].short.match(/^(Resolution) (\S+)$/) ?? []
  return n ? <>{word} <span style={{ whiteSpace: 'nowrap' }}>{n}</span></> : <>{DOCS[k].short}</>
}

/** What a statement rests on, in brackets: each Town document once, with its pages, then any news report. `short` leaves out the names a table's column heading already gives. */
function Src({ quotes = [], news = [], short = false }: Basis & { short?: boolean }) {
  const docs = Array.from(new Set(quotes.map((q) => QUOTES[q].doc as DocKey)))
  const parts = [
    ...docs.map((k) => {
      const own = quotes.filter((q) => QUOTES[q].doc === k)
      const where = places(own)
      return short && where
        ? <a href={docHref(k, own)} style={{ ...link, whiteSpace: 'nowrap' }}>{where}</a>
        : <><a href={docHref(k, own)} style={link}><Name k={k} /></a>{where && <>, <span style={{ whiteSpace: 'nowrap' }}>{where}</span></>}</>
    }),
    ...news.map((k) => <N key={k} k={k} short={short} />),
  ]
  if (parts.length === 0) return null
  return <span style={help}>({parts.map((p, i) => <Fragment key={i}>{i > 0 && '; '}{p}</Fragment>)})</span>
}

// Votes on either lot since the page was last checked by hand, read from the
// meeting records when the site is built: a new one shows a notice and joins the
// timeline with no one editing the page.
type Res = { number: string | null; title: string; adopted?: boolean; result?: string | null; votes?: Record<string, string> }
const dir = join(process.cwd(), 'public/data/meetings')
const newer = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) > CHECKED_THROUGH).sort().flatMap((f) => {
  const d = JSON.parse(readFileSync(join(dir, f), 'utf8')) as { resolutions: Res[] }
  return d.resolutions.filter((r) => r.number && STATION_VOTE.test(r.title)).map((r) => ({ ...r, number: r.number!, date: f.slice(0, 10) }))
})
const outcome = (r: Res) => {
  if (r.adopted === undefined || !r.result) return 'No vote in the record yet'
  const n = (v: string) => Object.values(r.votes ?? {}).filter((x) => x === v).length
  const count = n('aye') + n('nay') > 0 ? `, ${n('aye')} to ${n('nay')}${n('absent') ? `, with ${n('absent')} absent` : ''}` : ''
  return `${r.adopted ? 'Approved' : 'Not approved'}${count}`
}

const garage = { low: (COURT_SPACES * GARAGE_SPACE_COST.low) / 1e6, high: (COURT_SPACES * GARAGE_SPACE_COST.high) / 1e6 }
const rest = LAND_2022.price - LAND_2022.toGarage

const CHIP: Record<TownDocStatus, { background: string; border: string; color: string }> = {
  'In use': { background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)', color: 'var(--rbl-info-text)' },
  'Out of date': { background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', color: 'var(--rbl-warn-strong)' },
  Background: { background: 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border)', color: 'var(--rbl-text-body)' },
}

export const metadata = {
  title: 'Train Station Project',
  description: 'The Town’s parking lot across from the Riverhead train station: what has been tried since 1997, where the 2026 request for developers stands, and what to ask before a deal is signed.',
}

export default function TrainStationPage() {
  return (
    <PageShell contents
      title="The train station project"
      subtitle="The Town owns a parking lot across from the Riverhead train station and wants homes built on it. Here is what has been tried, where it stands, and what to ask before a deal is signed."
    >
      <PlainCallout
        tips={[
          { label: 'Transit-oriented development (TOD)', text: 'it means homes and shops built close to a train station, so people can get around with less driving. This is the Town’s name for the project.' },
          { label: 'Request for proposals', text: 'this is a public invitation to developers to say what they would build and what they would pay.' },
          { label: 'Overlay district', text: 'it adds extra zoning rules on top of the usual ones. This one allows taller buildings and more homes.' },
          { label: 'Qualified and eligible', text: 'it is the finding about a developer that lets the Town sell renewal land to it without an auction or sealed bids.' },
        ]}
      >
        The Town has been planning to rebuild the blocks around the Riverhead train station since the 1990s. The main piece is a parking
        lot it owns across from the station. Two developers were picked for it in 2022, but their agreement was never completed, and in
        2025 the Board canceled the votes behind it. In July 2026 the Town asked for new proposals. They were due August 24, and the
        Board’s records don’t yet name a developer.
      </PlainCallout>

      <section style={card} aria-labelledby="now">
        <h2 id="now" style={h2}>Where it stands</h2>
        {newer.length > 0 && (
          <p style={{ ...prose, background: 'var(--rbl-warn-bg)', border: '1px solid var(--rbl-warn-border)', color: 'var(--rbl-warn-strong)', borderRadius: 12, padding: '10px 14px' }}>
            <strong>There is a newer vote.</strong> The Board has acted on one of these lots since this page was last checked on {longDate(CHECKED_THROUGH)}:{' '}
            {newer.map((v, i) => <Fragment key={v.number}>{i > 0 && '; '}<a href={voteHref(v.date, v.number)} style={{ color: 'inherit', fontWeight: 700 }}>Resolution {v.number}</a> on {longDate(v.date)}</Fragment>)}.
            {' '}Parts of the page may be out of date.
          </p>
        )}
        <p style={prose}>
          No developer has been named. The Board’s records through {longDate(CHECKED_THROUGH)}, show no vote picking one, no public hearing
          and no sale. The Town can also postpone or cancel its request. <Src quotes={['mayCancel']} />
        </p>
        <div style={grid}>
          {FACTS.map((f) => (
            <div key={f.label} style={inner}>
              <h3 style={h3}>{f.label}</h3>
              <p style={small}>{f.text} <Src quotes={f.quotes} news={f.news} /></p>
            </div>
          ))}
        </div>
      </section>

      <section style={card} aria-labelledby="lots">
        <h2 id="lots" style={h2}>The two lots</h2>
        <div className="rbl-lots">
          <StationMap />
          <div>
            <p style={prose}>
              The Town’s lot is the main site. The County’s lot, at 246 Griffing Avenue, matters because of parking. The Town has promised its
              own lot’s spaces to the County courts, so building there means putting that parking somewhere else. The 2022 plan put it in a
              garage on the County’s lot, with 36 “workforce” apartments, meaning homes set aside for people with moderate incomes. <Src quotes={['garage332', 'workforce36']} />
            </p>
            <p style={prose}>
              That second project outlived the first deal. In October 2025 the Board voted 5 to 0 to sign a letter of intent with Georgica Green
              Ventures for the County’s lot, “to create new homeownership opportunities.” The resolution says the County is willing to give the
              Town the land, and that the developer has won $2.75 million in State downtown money for it. <Src quotes={['homeownership', 'countyLand', 'grant275']} />
            </p>
            <p style={{ ...prose, margin: 0 }}>
              In July 2026 the plan for the County’s lot was still pending and still had a 332-space garage. Whoever wins the Town’s lot may
              work with Georgica Green Ventures on parking but doesn’t have to. <Src news={['request2026']} />
            </p>
          </div>
        </div>
      </section>

      <section style={card} aria-labelledby="history">
        <h2 id="history" style={h2}>How it got here</h2>
        <p style={prose}>Each Board vote links to its record. A new vote on either lot is added here from the meeting records.</p>
        {TIMELINE.map((g, i) => (
          <div key={g.id} style={{ marginTop: i === 0 ? 4 : 20 }}>
            <h3 style={{ ...h3, marginBottom: 10 }}>{g.title}</h3>
            <ol className="rbl-dated">
              {g.events.map((e) => (
                <li key={e.when}>
                  <strong style={{ color: 'var(--rbl-text-strong)', fontSize: 15.5, lineHeight: 1.55 }}>{e.when}</strong>
                  <p style={small}>{e.what} <Src quotes={e.quotes} news={e.news} /></p>
                </li>
              ))}
              {i === TIMELINE.length - 1 && newer.map((v) => (
                <li key={v.number}>
                  <strong style={{ color: 'var(--rbl-text-strong)', fontSize: 15.5, lineHeight: 1.55 }}>{longDate(v.date)}</strong>
                  <p style={small}>A new vote, not yet explained here: {v.title}. {outcome(v)}. <span style={help}>(<a href={voteHref(v.date, v.number)} style={link}>Resolution {v.number}</a>)</span></p>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      <section style={card} aria-labelledby="rounds">
        <h2 id="rounds" style={h2}>What changed from one round to the next</h2>
        <table className="rbl-stack rbl-rounds" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, lineHeight: 1.5, color: 'var(--rbl-text-body)' }}>
          <caption style={{ ...help, textAlign: 'left', marginBottom: 6 }}>The Town’s lot in each round. The 2021 answers are from the Town’s request, the 2022 answers from the developers’ hearing slides, and the 2026 answers from the Board’s notice. Where a news report is the source, it is named.</caption>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--rbl-border-subtle)', color: 'var(--rbl-text-muted)' }}>
              <td style={cell} />
              {ROUNDS.map((r) => <th key={r} scope="col" style={cell}>{r}</th>)}
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((c) => (
              <tr key={c.row} style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                <th scope="row" style={{ ...cell, color: 'var(--rbl-text-strong)', width: '18%' }}>{c.row}</th>
                {c.answers.map((a, i) => (
                  <td key={ROUNDS[i]} data-label={ROUNDS[i]} className="rbl-stack-prose" style={cell}>{a.text}. <Src quotes={a.quotes} news={a.news} short /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 22, maxWidth: 680 }}>
          <StackedBar
            title={`In the 2022 plan, ${millions(LAND_2022.toGarage)} of the ${millions(LAND_2022.price)} land price was to pay for the garage`}
            lede="The Town would have sold its lot, and almost all of the money would have gone into the garage replacing the courts’ parking."
            segments={[
              { label: 'To the garage on the County’s lot', value: LAND_2022.toGarage, color: 'var(--rbl-series-teal)' },
              { label: 'The rest of the price', value: rest, color: 'var(--rbl-series-slate)' },
            ]}
            format={millions}
            source="The developers’ slides for the September 27, 2022 hearing, slide 34, which mark their figures “preliminary and subject to change(s).” RiverheadLOCAL reported the same $7 million from the draft agreement."
          />
        </div>
      </section>

      <section style={card} aria-labelledby="ask">
        <h2 id="ask" style={h2}>What to ask before a deal is signed</h2>
        <p style={prose}>These are this site’s questions, drawn from what the last round left open.</p>
        <div style={grid}>
          {QUESTIONS.map((q, i) => (
            <div key={q.q} style={inner}>
              <h3 style={h3}>{q.q}</h3>
              <p style={small}>
                {q.why}
                {i === 0 && <> At that rate, {COURT_SPACES} spaces would cost about {millions(garage.low)} to {millions(garage.high)}. That is this site’s own arithmetic.</>}
                {' '}<Src quotes={q.quotes} news={q.news} />
              </p>
            </div>
          ))}
        </div>
        <p style={{ ...prose, margin: '14px 0 0' }}>
          Anyone can raise these at a Town Board meeting. See <a href={`${base}/open-meetings/`} style={link}>how public comment works</a> and{' '}
          <a href={`${base}/ida/`} style={link}>how tax breaks are decided</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="documents">
        <h2 id="documents" style={h2}>The Town’s 11 documents, and which still apply</h2>
        <p style={prose}>
          The Town’s <a href={TOWN_PAGES.list.url} style={link}>{TOWN_PAGES.list.title}</a> page lists 11 files by name only. Here is what
          each one is and whether it still applies, in this site’s reading.
        </p>
        {([['station', 'About the station'], ['downtown', 'About the rest of downtown']] as const).map(([g, title]) => (
          <div key={g} style={{ marginTop: 14 }}>
            <h3 style={h3}>{title}</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {TOWN_DOCS.filter((d) => d.group === g).map((d) => (
                <li key={d.id} style={{ padding: '10px 0', borderTop: '1px solid var(--rbl-border-subtle)' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px' }}>
                    <a href={TOWN_DOC_URL(d.id)} style={{ ...link, fontSize: 15.5 }}>{d.listed}</a>
                    <span style={help}>{d.date}</span>
                    <span style={{ ...CHIP[d.status], borderRadius: 999, padding: '1px 10px', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>{d.status}</span>
                  </div>
                  <p style={{ ...small, marginTop: 3 }}>{d.says}{d.more && <> <a href={`${base}${d.more.href}`} style={link}>{d.more.label}</a>.</>}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p style={{ ...prose, margin: '14px 0 0' }}>
          The list leaves out the 2022 choice of developers, the 2025 votes and the 2026 request. The{' '}
          <a href={DOCS.hearing2022.url} style={link}>developers’ 2022 slides</a> are on the Town’s website but not on this list. The Town’s{' '}
          <a href={TOWN_PAGES.station.url} style={link}>page about the station</a> still says “{TOWN_PAGES.station.stillSays},” while the 2021
          request itself says May 14. Both pages were read on {longDate(TOWN_PAGES_READ)}.
        </p>
      </section>

      <section style={card} aria-labelledby="missing">
        <h2 id="missing" style={h2}>What this page could not read</h2>
        <ul style={{ ...prose, paddingLeft: 20, display: 'grid', gap: 8 }}>
          <li><strong>The full 2026 request.</strong> The Town’s notice says to register on its purchasing page to get it. Beyond the notice, what this page says about it comes from RiverheadLOCAL.</li>
          <li><strong>The appraisal, and who sent proposals.</strong> Neither is in the Board’s published records.</li>
          <li><strong>The October 2025 letter of intent.</strong> The resolution calls it attached, but the published agenda packet leaves it out.</li>
          <li><strong>The two 2022 votes.</strong> They are older than the Town’s current meeting website. This page relies on the 2025 resolution that canceled them, and on news reports.</li>
        </ul>
        <p style={{ ...prose, margin: 0 }}>
          You can ask the Town for these with this site’s <a href={`${base}/records/`} style={link}>records request page</a>. The Town may
          refuse some of them while it is still choosing a developer (<a href={RECORDS_LAW.url} style={link}>{RECORDS_LAW.short}</a>).
        </p>
      </section>

      <p style={{ ...help, margin: '0 0 16px' }}>
        This page draws on the Town’s own documents and resolutions, on State law and, where marked, on news reports from RiverheadLOCAL.
        It explains the public record. It is not legal advice.
      </p>
    </PageShell>
  )
}
