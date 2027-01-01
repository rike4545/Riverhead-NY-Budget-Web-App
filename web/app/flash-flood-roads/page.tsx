import DaysUntil from '../../components/DaysUntil'
import FloodCosts, { type CostRow, type CostView } from '../../components/FloodCosts'
import FloodLookup, { type OnRecord } from '../../components/FloodLookup'
import FloodMap, { floodView } from '../../components/FloodMap'
import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import {
  about, basinCost, BASINS, besideFarms, DIG, DRAINAGE, FARM_ACRES, farmWords, LISTED, MAPPED, MILES, OTHERS, POOL, SOURCES, STORMS, STRETCHES, TOGETHER, total, whole, yardsFor,
  type Rain, type SourceKey, type Spot,
} from '../../lib/flash-flood-roads'

// Roads that could flash flood (lib/flash-flood-roads.ts): the ten the Town's plan names, the others on record, a check of every
// public road, what a basin at each would cost at local prices, cheaper ways to cut the flooding, and who could pay.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 12px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const list = { ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 7 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const

const S = ({ k, children }: { k: SourceKey; children?: React.ReactNode }) => <a href={SOURCES[k].url} style={link}>{children ?? SOURCES[k].short}</a>

const Note = ({ n }: { n: Spot['notes'][number] }) => <>{n.when && <strong>{n.when}: </strong>}{n.text}{n.from.length > 0 && <> ({n.from.map((k, i) => <span key={k}>{i > 0 && ', '}<S k={k} /></span>)})</>} </>
/** How deep the check puts the water, from the 1-in-10-year hour to the 1-in-100-year one. */
const depth = ({ ten, hundred }: { ten: number; hundred: number }) => (ten === hundred ? `${ten} inches` : `${ten} to ${hundred} inches`)
const thousands = (n: number) => `$${whole(Math.round(n / 1000) * 1000)}`

const deep = MAPPED.filter((s) => s.found.inches.hundred >= 6).length
const withBasin = MAPPED.filter((s) => s.found.basin <= 100).length
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)
const low = total('town', DIG.low), high = total('town', DIG.high)
const million = (n: number) => `$${Math.round(n / 1e6)} million`
/** A 20-acre field in a two-inch rain, by the Town's design rule: three-tenths of it runs off. */
const FIELD = 20 * 43_560 * (2 / 12) * 0.3
const fieldPools = Math.ceil(FIELD / POOL.holds)
const bareMore = Math.round((STORMS['ten-bare'].farm_feet / STORMS.ten.farm_feet - 1) * 100)

const view = (rain: Rain, pick: string, note: string): CostView => {
  const row = (name: string, where: string, acres: number, fields: number, yards: number, cost: [number, number]): CostRow => ({
    name, where, land: `${whole(acres)} acres${fields ? `, ${whole(fields)} in fields` : ''}`, size: `${whole(Math.round(yards / 100) * 100)} cubic yards`, cost: `${about(cost[0])} to ${about(cost[1])}`,
  })
  return {
    key: rain, pick, note,
    rows: MAPPED.map((s) => row(s.road, s.where, s.found.acres, s.found.fields, yardsFor(s.found, rain), [basinCost(yardsFor(s.found, rain), DIG.low), basinCost(yardsFor(s.found, rain), DIG.high)])),
    total: row('All nine', '', TOGETHER.acres, TOGETHER.fields, MAPPED.reduce((n, s) => n + yardsFor(s.found, rain), 0), [total(rain, DIG.low), total(rain, DIG.high)]),
  }
}
const COSTS = [
  view('town', 'A two-inch rain', 'The local design rule, as printed on a building plan the Town Board reviewed in 2026.'),
  view('state', 'A 3.88-inch storm', 'The rule for the State’s grant: the six-hour storm that NOAA expects here once in 10 years.'),
]

const RECORDS: OnRecord[] = [
  ...LISTED.map((s, i) => ({ road: s.road, where: s.where, href: `#place-${i + 1}`, says: `Number ${i + 1} on the Town’s list` })),
  ...OTHERS.map((s) => ({ road: s.road, where: s.where, href: `#${s.id}`, says: s.notes.map((n) => n.when).filter(Boolean).join('; ') })),
]

const WAYS: { name: string; price: string; text: React.ReactNode }[] = [
  {
    name: 'Keep fields covered in winter', price: `About ${thousands(TOGETHER.fields * 35)} to ${thousands(TOGETHER.fields * 65)} a year`,
    text: <>Bare soil sheds more than twice as much of a two-inch rain as a field of winter grain, by <S k="runoff" /> for the soils here. The price is for the {whole(TOGETHER.fields)} acres of fields that drain to the nine places, at the $35 to $65 an acre Maryland pays its farmers in <S k="cover">2026–27</S>. We found no Suffolk rate. The Town’s plan also asks for year-round cover, less plowing and planted strips at the edge of fields.</>,
  },
  {
    name: 'Clean the drains more often', price: '$500 a drain',
    text: <>The Town cleans about 200 of its 2,300 catch basins a year, so each one waits more than 11 years for its turn. The price is for outside help, from <S k="contract" />. Another 200 a year would cost $100,000.</>,
  },
  {
    name: 'Slow the water at the field’s edge', price: 'About $17,000 for 500 feet',
    text: <>A shallow grass channel spreads the water out and lets the mud settle before it reaches the road. The price is for one 10 feet wide and a foot deep, at the contract’s $30 a cubic yard to dig and $20 a square yard for topsoil and seed.</>,
  },
  {
    name: 'Bury pools where only the street floods', price: `About $${whole(POOL.cost)} each`,
    text: <>These tanks let water soak into the ground. A contractor priced six at <S k="october20">$72,600</S> in October 2026, with digging, pipe and pavement. They suit a spot like Franklin Street. They are too small for a hillside of fields.</>,
  },
  {
    name: 'Dig basins at the low corner of the fields', price: `${about(Math.min(...MAPPED.map((s) => basinCost(s.found.cubic_yards, DIG.low))))} and up`,
    text: <>The costs are in the table above. The Town would need to buy the corner or pay for the right to use it. The rest of the field can stay in crops.</>,
  },
  {
    name: 'Build a wetland', price: '$931,617',
    text: <>That is the winning bid for the one the Town is building at <S k="wetland">Meetinghouse Creek</S>, which takes runoff from Church Lane and Route 25 and cleans it. The Town lists $1,235,000 in grants to pay for the project.</>,
  },
  {
    name: 'Move homes that can’t be protected', price: '$229,169 a property',
    text: <>After the 2010 flood on Horton Avenue, a $2,291,690 project bought out ten properties. <S k="buyout">FEMA paid three-quarters</S>. The State’s <S k="buffers">Blue Buffers</S> program has $250 million for buyouts, in areas the State picks.</>,
  },
]

export const metadata = {
  title: 'Roads that could flash flood',
  description: 'The Riverhead roads that flood in heavy rain, the ones beside farms, what basins to catch the water would cost at local prices, cheaper ways to cut the flooding, and who could pay.',
}

export default function FlashFloodRoadsPage() {
  return (
    <PageShell
      title="Roads that could flash flood"
      subtitle="Find out which Riverhead roads go under in a hard rain, why so many of them run past farm fields, and what it would cost to catch the water first."
    >
      <PlainCallout
        tips={[
          { label: 'Flash flood', text: 'it is a flood that starts within six hours of heavy rain, and often within three.' },
          { label: 'Basin', text: 'this is a wide, open pit that holds storm water while it soaks into the ground. Many people here call it a sump.' },
          { label: 'Beside farmland', text: 'at least a fifth of the stretch is within 60 feet of land the assessor classes as farm.' },
        ]}
      >
        The Town’s 2024 plan names <strong>ten places</strong> where roads flood again and again. <strong>Eight of the nine we could map run beside farmland</strong>,
        and the plan calls runoff from fields “a continual maintenance issue.” We found reports of flooding at {OTHERS.length} more. A basin to catch the water at each of
        the nine would cost roughly <strong>{million(low)} to {million(high)}</strong>. The Highway Department’s drainage budget for 2027 is <strong>${whole(DRAINAGE[2027])}</strong>.
      </PlainCallout>

      <section style={card} aria-labelledby="town-list">
        <h2 id="town-list" style={h2}>The ten places on the Town’s list</h2>
        <p style={prose}>
          <S k="plan">The plan</S> calls these places “chronic flooding locations.” At some spots, it says, highway crews are sent out “on a continual basis to remove
          muddy runoff” left by rain on the fields. All ten are on Town roads.
        </p>
        <p style={prose}>
          The depths below are from <a href="#every" style={link}>our own rain check</a>. The first figure is for a hard hour of rain, the kind that comes about once in
          10 years. The second is for an extreme one, about once in 100.
        </p>
        <FloodMap />
        <ol className="flood-list">
          {LISTED.map((s, i) => (
            <li key={s.id} id={`place-${i + 1}`}>
              <span aria-hidden="true" className="flood-no">{i + 1}</span>
              <h3>{s.road} <span>{s.where}</span></h3>
              {s.found && <p>{farmWords(s.found.farm)}. Our check: {depth(s.found.inches)} of water.</p>}
              {s.notes.map((n) => <p key={n.text}><Note n={n} /></p>)}
            </li>
          ))}
        </ol>
        <ul style={{ ...list, marginTop: 16 }}>
          <li><strong>The flood map is little help here.</strong> Only Peconic Bay Boulevard is in a high-risk zone on <S k="zones" />.</li>
          <li><strong>We found no money set aside for the ten.</strong> We searched the Board’s records since January 2025 and found no vote that pays for drainage at any of them. In 2026 the Board did move ${whole(DRAINAGE.moved2026)} from Highway savings to fix drains, at five other places.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="also">
        <h2 id="also" style={h2}>Other roads that have flooded</h2>
        <p style={prose}>These come from the Weather Service, Board votes, FEMA and news reports. {capital(WORDS[OTHERS.filter(besideFarms).length])} of the {OTHERS.length} run beside farmland.</p>
        <ul className="flood-also">
          {OTHERS.map((s) => (
            <li key={s.id} id={s.id}>
              <h3>{s.road} <span>{s.where}</span></h3>
              <p>{besideFarms(s) && `${farmWords(s.found!.farm)}. `}{s.notes.map((n) => <Note key={n.text} n={n} />)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section style={card} aria-labelledby="every">
        <h2 id="every" style={h2}>Look up any road</h2>
        <p style={prose}>
          No one publishes a list of every road that could flood, so we made one. It uses the federal government’s 2024 survey of ground heights, and works
          out where an hour of very heavy rain would collect along {whole(MILES)} miles of public road: 3 inches, the kind of hour NOAA expects about once in 100 years.
        </p>
        <p style={prose}>
          <strong>Our check can’t see drains or pipes.</strong> A street with working drains may stay dry. It also misses places that do flood: it puts six
          inches or more at only {WORDS[deep]} of the nine we mapped from the Town’s list. Treat it as a place to start, not an engineer’s study.
        </p>
        <FloodLookup stretches={STRETCHES} records={RECORDS} view={floodView} />
      </section>

      <section style={card} aria-labelledby="why">
        <h2 id="why" style={h2}>Why roads beside farms flood</h2>
        <ul style={list}>
          <li><strong>There is a lot of field uphill.</strong> Farm parcels cover about a third of Riverhead, {whole(FARM_ACRES)} acres. About {whole(Math.round(TOGETHER.acres / 10) * 10)} acres drain to the nine places, and {whole(Math.round(TOGETHER.fields / 10) * 10)} of those are fields.</li>
          <li><strong>Bare ground makes it worse.</strong> With the fields bare, our check put {bareMore}% more farm-side road under six inches of water in the same storm.</li>
          <li><strong>Little is there to catch it.</strong> The Town owns {BASINS.lots} flood-control lots, {BASINS.acres} acres in all, on <S k="roll" />. Only {WORDS[withBasin]} of the nine places have one beside the road. The nearest to Reeves Avenue is {whole(Math.round(MAPPED.find((s) => s.id === 'reeves-horton-roanoke')!.found.basin / 100) * 100)} feet away.</li>
          <li><strong>It has happened for years.</strong> In August 2003 a Weather Service spotter reported “significant street flooding and the flooding of area farmland in Baiting Hollow.”</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="cost">
        <h2 id="cost" style={h2}>What catching the water would cost</h2>
        <p style={prose}>
          For water off a field, an open basin costs far less than buried tanks. A two-inch rain sends about {whole(FIELD)} cubic feet of water off a 20-acre field. One basin
          could hold that for {about(basinCost(FIELD / 27, DIG.low))} to {about(basinCost(FIELD / 27, DIG.high))}. It would take {fieldPools} buried pools, for about {about(fieldPools * POOL.cost)}.
        </p>
        <FloodCosts views={COSTS} />
        <ul style={{ ...list, marginTop: 16 }}>
          <li><strong>The low figure keeps the soil on the site.</strong> It uses an engineer’s estimate for a basin in a Riverhead subdivision, in <S k="contract">the August 2025 packet</S>: $15 a cubic yard to dig, with the fence, screening plants and grass, plus 15% for surprises.</li>
          <li><strong>The high figure trucks the soil away.</strong> It uses the $105.77 a cubic yard the Town agreed to pay at <S k="wetland">Meetinghouse Creek</S>, where the soil has to go to a licensed site.</li>
          <li><strong>Some costs are left out:</strong> the land, the engineering, and the drains and pipes that carry water to the basin. The Town’s contract has catch basins at $4,500 to $5,000 each and pipe at $40 to $90 a foot.</li>
          <li><strong>The low total is more than {Math.floor(low / DRAINAGE[2027] / 10) * 10} years of the 2027 drainage budget.</strong> The Highway Department asked for ${whole(DRAINAGE[2026])}, the same as 2026, and got ${whole(DRAINAGE[2027])}.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="ways">
        <h2 id="ways" style={h2}>Ways to cut the flooding, from small jobs to big ones</h2>
        <ol className="flood-ways">
          {WAYS.map((w) => <li key={w.name}><h3>{w.name}</h3><strong>{w.price}</strong><p>{w.text}</p></li>)}
        </ol>
      </section>

      <section style={card} aria-labelledby="pay">
        <h2 id="pay" style={h2}>Who could pay</h2>
        <ul style={list}>
          <li><strong>The State, by January 29, 2027<DaysUntil day="2027-01-29" />.</strong> The <S k="grg">Green Resiliency Grant</S> pays up to 90% of a project, from $1 million to $10 million. The Town must own the land or have the right to use it. The project must hold the water from a 3.88-inch storm, or show with a model that it would cut the flooding. Ponds, wetlands and planted basins built to the State’s manual count. We found no Town application in the Board’s 2026 votes.</li>
          <li><strong>The State again, from May 2027.</strong> <S k="wqip">Water quality grants</S> help pay to catch runoff, and for the vacuum trucks that clean drains. The Town would pay 25%.</li>
          <li><strong>State farm grants.</strong> These help farms hold soil and water on their own land. Eight Long Island farms shared <S k="farms">$178,819</S> in April 2026.</li>
          <li><strong>Congress.</strong> The Town and Rep. Nick LaLota <S k="federal">asked for $5 million</S> in March 2026 for paving and drainage across Town. We found no decision.</li>
        </ul>
        <h3 style={{ margin: '18px 0 6px', color: 'var(--rbl-text-strong)', fontSize: 16.5 }}>Questions worth asking the Town</h3>
        <ul style={list}>
          <li>Will the Town apply for the State grant by January 29, and for which road?</li>
          <li>What has been done at each of the ten places since the 2024 plan?</li>
          <li>Has it asked farm owners whether they would sell, or lease, the low corner of a field?</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="water">
        <h2 id="water" style={h2}>If water covers the road</h2>
        <ul style={list}>
          <li><strong>Turn around.</strong> “A mere 6 inches of fast-moving flood water can knock over an adult. It takes just 12 inches of rushing water to carry away most cars,” says <S k="danger" />. The road underneath may be gone, as at Hulse Landing Road in 2014.</li>
          <li><strong>Report it.</strong> Call the Highway Department at <a href="tel:+16317273200" style={link}>631-727-3200</a>, extension 338. If someone is trapped, call 911.</li>
          <li><strong>Watch for warnings.</strong> They are on our <a href={`${base}/weather/`} style={link}>weather page</a>.</li>
          <li><strong>Look at flood insurance, even outside the flood zones.</strong> Since 1978, {whole(349)} of Riverhead’s <S k="claims">flood claims</S> were for rain or melting snow, more than the 332 for tides. Of the 349, 153 were for buildings outside the high-risk zones.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="how">
        <h2 id="how" style={h2}>How we worked this out</h2>
        <details className="rbl-more">
          <summary>The rain check, step by step</summary>
          <ul style={{ ...list, marginTop: 10 }}>
            <li>We laid a 20-foot grid over the Town, with ground heights from the 2024 federal laser survey, and the crop and soil maps of the U.S. Department of Agriculture.</li>
            <li>We let an hour of rain fall on it: 1.95 inches, which <S k="rain" /> put at once in 10 years on average, then 3.04 inches, once in 100. The runoff tables say how much soaks in.</li>
            <li>A computer model of shallow water followed the rest downhill for three hours. We counted stretches of public road at least 40 feet long with six inches or more of water.</li>
            <li>For each place on record we traced the land that drains to it, 15 times over with small errors added to the heights, and used the middle answer. On flat ground an inch decides which way water runs, so the smaller ones could be well off. The nine together came to between {whole(TOGETHER.between[0])} and {whole(TOGETHER.between[1])} acres.</li>
            <li>Basins are sized by the local rule on <S k="rule" />: every drop that falls on pavement and roofs, and three-tenths of what falls on open ground.</li>
            <li>Some water would reach the basins at both Horton and Reeves avenues, so those two could be a little smaller than shown.</li>
          </ul>
        </details>
        <p style={{ ...prose, margin: '12px 0 0' }}>
          The code is in this site’s <a href="https://github.com/rike4545/Riverhead-NY-Budget-Web-App/tree/main/etl/flood_roads" style={link}>public repository</a>. Suffolk County also has a hazard plan with a chapter on Riverhead. Its website turns away automated readers like ours,
          so we have not used it here. You can read it on <a href="https://www.suffolkcountyny.gov/Departments/FRES/Hazard-Mitigation" style={link}>the County’s site</a>.
        </p>
      </section>

      <section style={card} aria-labelledby="sources">
        <h2 id="sources" style={h2}>Sources</h2>
        <details className="rbl-more">
          <summary>All {Object.keys(SOURCES).length} records, tables and news reports used here</summary>
          <ul style={{ ...list, marginTop: 10 }}>{Object.values(SOURCES).map((s) => <li key={s.label}><a href={s.url} style={link}>{s.label}</a></li>)}</ul>
        </details>
      </section>
    </PageShell>
  )
}
