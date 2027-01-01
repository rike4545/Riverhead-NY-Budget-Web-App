import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import BarRows from '../../components/charts/BarRows'
import { ANSWERS, MEMBERS, NEXT, PLAN, SETTLE, SOURCES, type SourceKey } from '../../lib/woodspring-hotel'

// The extended-stay hotel proposed between the two Tanger centers
// (lib/woodspring-hotel.ts): the questions residents are asking about the
// Board's resistance, what the record supports, and what would settle it.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 20, marginBottom: 16 } as const
const h2 = { margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 21 } as const
const h3 = { margin: 0, color: 'var(--rbl-text-strong)', fontSize: 18 } as const
const name = { margin: '0 0 2px', color: 'var(--rbl-text-strong)', fontSize: 16.5, fontWeight: 700 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 16, lineHeight: 1.6, maxWidth: '75ch' } as const
const small = { ...prose, margin: 0 } as const
const help = { color: 'var(--rbl-text-muted)', fontSize: 14, lineHeight: 1.5 } as const
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const plainList = { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 14 } as const
const inner = { border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 16 } as const
const chip = { display: 'inline-block', padding: '3px 10px', border: '1px solid', borderRadius: 8, fontSize: 14, fontWeight: 700 } as const
const TONE = {
  info: { ...chip, background: 'var(--rbl-info-bg)', borderColor: 'var(--rbl-info-border)', color: 'var(--rbl-info-text)' },
  warn: { ...chip, background: 'var(--rbl-warn-bg)', borderColor: 'var(--rbl-warn-border)', color: 'var(--rbl-warn-strong)' },
  plain: { ...chip, background: 'var(--rbl-surface-2)', borderColor: 'var(--rbl-border)', color: 'var(--rbl-text-strong)' },
} as const

const S = ({ k }: { k: SourceKey }) => <a href={SOURCES[k].url} style={link}>{SOURCES[k].short}</a>
const From = ({ keys }: { keys: SourceKey[] }) => <p style={{ ...help, margin: '10px 0 0' }}>From: {keys.map((k, i) => <span key={k}>{i > 0 && '; '}<S k={k} /></span>)}</p>
const whole = (n: number) => n.toLocaleString('en-US')

export const metadata = {
  title: 'The WoodSpring Suites rezoning',
  description: 'A 122-room extended-stay hotel is proposed between the two Tanger centers in Riverhead. What it needs, what each Board member said, and what the record says about why most resist.',
}

export default function WoodspringHotelPage() {
  return (
    <PageShell contents
      title="The WoodSpring Suites rezoning"
      subtitle="A developer wants to build a 122-room extended-stay hotel between the two Tanger centers. Here is why most of the Board resists, and what the record does and doesn’t show."
    >
      <PlainCallout
        tips={[
          { label: 'Where it stands', text: `the Town Board heard the plan on ${PLAN.shown}. It has not voted or set a public hearing.` },
          { label: 'Extended stay', text: 'this is a hotel with small kitchens, priced by the night, week or month.' },
          { label: 'Rezoning', text: 'it means changing what the law allows on a piece of land. Only the Town Board can do it.' },
        ]}
      >
        <strong>It is a zoning question first.</strong> Hotels aren’t allowed on this lot, so the Board has to change the rules
        before one could be built. Members gave two kinds of reasons for holding back. One is strain on water, sewer, traffic
        and emergency services, which can be measured. The other is that Riverhead has enough hotels, which is an opinion
        about the market that no published figures back up. We found nothing on record that ties the resistance to the
        downtown hotel or to The Boulevard in Yaphank.
      </PlainCallout>

      <section style={card} aria-labelledby="questions">
        <h2 id="questions" style={{ ...h2, margin: '0 0 14px' }}>Five questions, and what the record says</h2>
        <ol style={plainList}>
          {ANSWERS.map((a) => (
            <li key={a.id} style={inner}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px', marginBottom: 10 }}>
                <h3 id={a.id} style={h3}>{a.q}</h3>
                <span style={TONE[a.tone === 'yes' ? 'info' : a.tone === 'part' ? 'warn' : 'plain']}>{a.verdict}</span>
              </div>
              {a.text.map((t, i) => <p key={t} style={i === a.text.length - 1 ? small : prose}>{t}</p>)}
              <From keys={a.from} />
            </li>
          ))}
        </ol>
      </section>

      <section style={card} aria-labelledby="members">
        <h2 id="members" style={h2}>What each member said</h2>
        <p style={prose}>As two newspapers reported the December 17 work session. No one has voted, and positions can change.</p>
        <ul style={{ ...plainList, gap: 0 }}>
          {MEMBERS.map((m, i) => (
            <li key={m.who} style={{ padding: '12px 0', borderTop: i ? '1px solid var(--rbl-border-subtle)' : 0 }}>
              <p style={{ ...name, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px' }}>
                {m.who} <span style={TONE[m.tone === 'against' ? 'warn' : m.tone === 'for' ? 'info' : 'plain']}>{m.stand}</span>
              </p>
              <p style={small}>{m.why}</p>
            </li>
          ))}
        </ul>
        <p style={{ ...help, margin: '10px 0 0' }}>From: <S k="local" />; <S k="review" /></p>
      </section>

      <section style={card} aria-labelledby="water">
        <h2 id="water" style={h2}>The objection that can be measured: water and sewer</h2>
        <BarRows
          title={`The hotel would use about ${Math.round(PLAN.water / PLAN.retail.water)} times the water of the largest store allowed`}
          lede="Estimated gallons a day."
          source="The developer’s environmental form and Planning Department figures, as reported by RiverheadLOCAL, December 18, 2026. Restaurants would use more than stores."
          format={(n) => `${whole(n)} gallons`}
          rows={[
            { label: `The hotel, ${PLAN.rooms} rooms`, value: PLAN.water, highlight: true },
            { label: `Stores, ${whole(PLAN.retail.squareFeet)} square feet`, value: PLAN.retail.water, note: 'The most today’s zoning would allow, using extra building rights.' },
          ]}
        />
        <p style={{ ...prose, margin: '14px 0 0' }}>
          Planning staff also said the sewer that serves western Route 58 is at or near capacity. The lot won’t necessarily stay
          empty if the hotel is refused. About {whole(PLAN.approved.squareFeet)} square feet of outlet stores were approved for it in{' '}
          {PLAN.approved.when}, and that approval is good until {PLAN.approved.until}.
        </p>
      </section>

      <section style={card} aria-labelledby="settle">
        <h2 id="settle" style={h2}>What would settle it</h2>
        <p style={prose}>These are this site’s suggestions, not the Town’s. Each turns an opinion into something residents could check.</p>
        <ul style={{ ...plainList, gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' }}>
          {SETTLE.map((s) => <li key={s.title} style={inner}><p style={name}>{s.title}</p><p style={small}>{s.text}</p></li>)}
        </ul>
      </section>

      <section style={card} aria-labelledby="next">
        <h2 id="next" style={h2}>What happens next</h2>
        <ol style={{ ...prose, margin: 0, paddingLeft: 22, display: 'grid', gap: 8 }}>
          {NEXT.map((n) => <li key={n.title}><strong>{n.title}.</strong> {n.text}</li>)}
        </ol>
        <p style={{ ...prose, margin: '12px 0 0' }}>
          Related: <a href={`${base}/town-square/`} style={link}>the downtown hotel and Town Square</a>,{' '}
          <a href={`${base}/comprehensive-plan/`} style={link}>the Comprehensive Plan tracker</a> and{' '}
          <a href={`${base}/tdr/`} style={link}>transfer of development rights</a>. The hotel would need about {PLAN.credits} of those rights.
        </p>
      </section>
    </PageShell>
  )
}
