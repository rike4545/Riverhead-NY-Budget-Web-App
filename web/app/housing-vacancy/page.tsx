import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import VacancyCompare from '../../components/VacancyCompare'
import BarRows from '../../components/charts/BarRows'
import { BEFORE, COUNT, NOW, QUESTIONS, REASONS, SOURCES, SUFFOLK, TOOLS, oneIn, type SourceKey } from '../../lib/housing-vacancy'

// Vacant homes in Riverhead (lib/housing-vacancy.ts): the State Comptroller's December 2026 report on vacant housing, with
// the figures it leaves out. The answer first, then one chart that compares, what each kind of vacancy means, what the Town
// can do, and how far off a survey of a town this size could be.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0 } as const
const help = { margin: '4px 0 0', color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const name = { margin: '0 0 2px', color: 'var(--rbl-text-strong)', fontSize: 16.5, fontWeight: 700 } as const
const plainList = { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 14 } as const
const cards = { ...plainList, gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 14 } as const
const figure = { margin: '0 0 4px', color: 'var(--rbl-title)', fontSize: 28, fontWeight: 800, lineHeight: 1.15 } as const

const S = ({ k, children }: { k: SourceKey; children?: React.ReactNode }) => <a href={SOURCES[k].url} style={link}>{children ?? SOURCES[k].short}</a>
const From = ({ keys }: { keys: readonly SourceKey[] }) => <p style={help}>From: {keys.map((k, i) => <span key={k}>{i > 0 && ', '}<S k={k} /></span>)}</p>

const whole = (n: number) => n.toLocaleString('en-US')
const p = NOW.percent, m = NOW.percentMargin
const low = (p.vacant - m.vacant).toFixed(1), high = (p.vacant + m.vacant).toFixed(1)

const MEANS = [
  { title: 'Second homes', share: p.seasonal, homes: NOW.seasonal, text: 'Used for part of the year, on weekends or now and then. The report says they can “boost the local property tax base,” and that their owners “do not typically rely on local schools.” But demand for them “can push up prices and make housing scarcer” for people who live here all year.' },
  { title: 'On the market', share: p.market, homes: NOW.market, text: `For sale or rent, or just sold or rented and not moved into yet. Riverhead’s share is about twice Suffolk’s ${SUFFOLK.percent.market}%. Most of these homes, an estimated ${NOW.sold}, had already been sold.` },
  { title: 'Empty for another reason', share: p.other, homes: NOW.other, text: 'Under repair, tied up in court, waiting on a family decision, or neglected. The ones that fall into disrepair “can drag down property values,” the report says. Most of the tools below are for these homes.' },
]

export const metadata = {
  title: 'Vacant homes in Riverhead',
  description: 'The State Comptroller’s December 2026 report on vacant housing stops at the county line. The same figures for Riverhead, its hamlets and the other Suffolk towns, and what the Town can do.',
}

export default function HousingVacancyPage() {
  return (
    <PageShell
      title="Vacant homes in Riverhead"
      subtitle="The State Comptroller’s December 2026 report counts vacant homes by county and gives no figure for Riverhead. Here is Riverhead’s, worked out the same way from the same Census tables."
    >
      <PlainCallout
        tips={[
          { label: 'Vacant', text: 'no one lived there when the Census Bureau asked, or only people staying two months or less.' },
          { label: 'Second homes', text: 'the report calls these seasonal: homes used in certain seasons, on weekends or now and then.' },
          { label: 'Give or take', text: 'these figures come from a survey, so each one could be off by some amount. The last section says how much.' },
        ]}
      >
        About 1 in {oneIn(NOW)} homes in Riverhead is vacant: <strong>{p.vacant}%</strong>, or {whole(NOW.vacant)} of {whole(NOW.homes)}. Half of
        those are second homes. Another {p.market}% of all homes are for sale or rent, or were just sold or rented. Only {p.other}% sit
        empty for some other reason, such as repairs or a family matter.
      </PlainCallout>

      <section style={card} aria-labelledby="compare">
        <h2 id="compare" style={h2}>How Riverhead compares</h2>
        <VacancyCompare />
      </section>

      <section style={card} aria-labelledby="kinds">
        <h2 id="kinds" style={h2}>What “vacant” means here</h2>
        <p style={prose}>A vacant home is not always an available one. The report sorts them into three groups.</p>
        <ul style={cards}>
          {MEANS.map((k) => (
            <li key={k.title} style={inner}>
              <h3 style={{ ...name, margin: '0 0 6px' }}>{k.title}</h3>
              <p style={figure}>{k.share.toFixed(1)}%</p>
              <p style={{ ...help, margin: '0 0 8px' }}>of all homes, or about {whole(k.homes)}</p>
              <p style={small}>{k.text}</p>
            </li>
          ))}
        </ul>
        <details className="rbl-more" style={{ marginTop: 14 }}>
          <summary>Why homes in the last group are empty, statewide</summary>
          <BarRows
            title="Repairs are the most common reason" lede="Share of the homes empty for another reason in New York State outside New York City, 2024" format={(n) => `${n.toFixed(1)}%`} barColor="var(--rbl-series-gold)" rows={REASONS}
            source="Source: State Comptroller’s report, figure 7. There is no such list for Riverhead: the report expects the first one for counties in late 2028."
          />
        </details>
      </section>

      <section style={card} aria-labelledby="tools">
        <h2 id="tools" style={h2}>What the Town can do</h2>
        <p style={prose}>The report lists ways a local government can bring empty homes back into use. This is what Riverhead’s own records show about each.</p>
        <ul style={{ ...plainList, gap: '16px 28px', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))' }}>
          {TOOLS.map((t) => <li key={t.name}><h3 style={name}>{t.name}</h3><p style={small}>{t.here}</p><From keys={t.from} /></li>)}
        </ul>
        <h3 style={{ ...name, margin: '18px 0 6px' }}>Questions worth asking the Town</h3>
        <ul style={{ ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>{QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ul>
        <p style={help}>These questions are this site’s. We found no answers in the Board records kept here, which start in January 2025.</p>
      </section>

      <section style={card} aria-labelledby="sure">
        <h2 id="sure" style={h2}>How sure these figures are</h2>
        <ul style={{ ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 7 }}>
          <li><strong>Give or take {m.vacant} points.</strong> The survey asks some households, not all. Riverhead’s real share of vacant homes is probably between {low}% and {high}%. The smaller groups are less certain: second homes could be off by {m.seasonal} points, homes on the market by {m.market}, and the rest by {m.other}.</li>
          <li><strong>The method matches the State’s.</strong> The same steps give Suffolk {whole(SUFFOLK.vacant)} vacant homes of {whole(SUFFOLK.homes)}, which is what the report prints.</li>
          <li><strong>The Census counted every home once.</strong> On April 1, 2020, it found {whole(COUNT.riverhead.vacant)} of {whole(COUNT.riverhead.homes)} homes vacant, or {COUNT.riverhead.percent.vacant}%. The hamlet figures come from that count.</li>
          <li><strong>The drop since {BEFORE.years} is real, but unexplained.</strong> It is bigger than the survey could be off by. Nothing in it says why there are fewer second homes. The Town’s own plan put the vacancy rate at <S k="plan">about 16% in 2021</S>.</li>
          <li><strong>Short-term rentals are not counted separately.</strong> The survey may record one as a second home, as for rent, or as empty for another reason.</li>
          <li><strong>This is not the “rental vacancy rate.”</strong> That one, on the <a href={`${base}/housing-plan/`} style={link}>Community Housing Plan page</a>, counts only homes for rent, as a share of all rental homes.</li>
        </ul>
      </section>

      <section style={card} aria-labelledby="sources">
        <h2 id="sources" style={h2}>Sources</h2>
        <ul style={{ ...prose, margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
          {Object.values(SOURCES).map((s) => <li key={s.url}><a href={s.url} style={link}>{s.label}</a></li>)}
        </ul>
      </section>
    </PageShell>
  )
}
