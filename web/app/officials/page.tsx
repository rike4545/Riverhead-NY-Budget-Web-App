import PageShell from '../../components/PageShell'
import PlainCallout from '../../components/PlainCallout'
import data from '../../public/data/officials-pensions.json'
import { supervisorResult2026 as race } from '../../lib/election-results-2026'
import { inOffice, longDate, nextTerm } from '../../lib/office-terms'

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const num = (n: number) => n.toLocaleString('en-US')
const [halpin, rothwell] = race.candidates

const card = { background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 } as const

export const metadata = {
  title: 'Elected officials who also collect a public pension',
  description:
    'A transparent, sourced review of Town of Riverhead elected officials and whether they also collect a New York State public pension while in office: legal, common, and public money either way.',
}

const STYLE: Record<string, { bg: string; fg: string; border: string }> = {
  pension: { bg: 'var(--rbl-warn-bg)', fg: 'var(--rbl-warn-strong)', border: 'var(--rbl-warn-border)' },
  unconfirmed: { bg: 'var(--rbl-warn-bg)', fg: 'var(--rbl-warn-strong)', border: '#fde047' },
  active: { bg: 'var(--rbl-info-bg)', fg: 'var(--rbl-info-text)', border: 'var(--rbl-info-border)' },
  none: { bg: 'var(--rbl-success-bg)', fg: 'var(--rbl-success-strong)', border: 'var(--rbl-success-border)' },
  review: { bg: 'var(--rbl-surface-2)', fg: 'var(--rbl-text-body)', border: 'var(--rbl-border-subtle)' },
}
const ORDER = ['pension', 'unconfirmed', 'active', 'none', 'review']

export default function OfficialsPage() {
  const officials = [...data.officials].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
  // Who is in office, and until when, comes from lib/office-terms.ts, so someone who has left isn't counted as serving.
  const termOf = (name: string) => inOffice().find((t) => name.endsWith(t.last))
  const serving = data.officials.filter((o) => termOf(o.name))
  const former = data.officials.filter((o) => !termOf(o.name))
  const labels = data.statusLabels as Record<string, string>

  return (
    <PageShell title={data.title} subtitle={data.intro}>
      <div style={{ background: 'var(--rbl-info-bg)', border: '1px solid var(--rbl-info-border)', borderRadius: 12, padding: '14px 16px', marginBottom: 16, color: 'var(--rbl-info-text)', fontSize: 14.5, lineHeight: 1.6 }}>
        <strong>It’s legal: this is disclosure, not an accusation.</strong> {data.legalNote}
      </div>

      <section style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12, marginBottom: 16 }}>
        <Stat label="Elected officials in office now" value={String(serving.length)} />
        <Stat label="Of them, collecting a public pension" value={String(serving.filter((o) => o.status === 'pension').length)} accent />
        <Stat label="Of them, career public employees still working" value={String(serving.filter((o) => o.status === 'active').length)} />
      </section>

      <PlainCallout title="What counts here">
        We flag officials <strong>collecting</strong> a New York pension while in office: retirees from a government
        career. People still working a public job (even a long one) are <em>building</em> a pension, not drawing one, so
        they’re listed separately. Private-sector business owners have no public pension at all.
        {former.length > 0 && <> Also listed: {former.map((o) => o.name).join(', ')}, who {former.length === 1 ? "has left office and isn’t" : "have left office and aren’t"} in the counts above.</>}
      </PlainCallout>

      <div style={{ display: 'grid', gap: 12, marginTop: 4 }}>
        {officials.map((o) => {
          const s = STYLE[o.status] ?? STYLE.review
          return (
            <section key={o.name} style={{ ...card, borderColor: s.border }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 18, fontWeight: 900, color: 'var(--rbl-title)' }}>{o.name}</span>{' '}
                  <span style={{ color: 'var(--rbl-text-muted)', fontWeight: 700, marginLeft: 8 }}>{o.office}{o.party && o.party !== '—' ? ` · ${o.party}` : ''}</span>
                </div>
                <span style={{ background: s.bg, color: s.fg, border: `1px solid ${s.border}`, fontWeight: 800, fontSize: 12, padding: '3px 11px', borderRadius: 999 }}>
                  {labels[o.status]}
                </span>
              </div>
              <TermLine name={o.name} />
              <p style={{ color: 'var(--rbl-text-strong)', fontSize: 14.5, lineHeight: 1.55, margin: '6px 0' }}>{o.background}</p>
              <p style={{ color: o.status === 'pension' ? 'var(--rbl-warn-strong)' : 'var(--rbl-text-body)', fontSize: 14, lineHeight: 1.55, margin: 0, fontWeight: o.status === 'pension' ? 700 : 400 }}>{o.pension}</p>
              {o.sources?.length > 0 && (
                <div style={{ color: 'var(--rbl-text-muted)', fontSize: 12, marginTop: 8, lineHeight: 1.45 }}>Sources: {o.sources.join(' · ')}</div>
              )}
            </section>
          )
        })}
      </div>

      <section style={{ ...card, marginTop: 16 }}>
        <h2 style={{ margin: '0 0 8px', color: 'var(--rbl-title)', fontSize: 20 }}>The November 2026 Supervisor race</h2>
        <p style={{ color: 'var(--rbl-text-strong)', fontSize: 15.5, lineHeight: 1.6, margin: 0 }}>
          Supervisor <strong>Jerry Halpin</strong> led Councilman <strong>Kenneth Rothwell</strong> {num(halpin.votes)} votes to{' '}
          {num(rothwell.votes)} on {race.electionDate}, for a two-year term from January 1, 2027 to December 31, 2028. The County still marked the count
          unofficial on December 22. Only the Supervisor&apos;s seat was on that ballot, because New York&apos;s move to even-year elections had cut the
          term won in 2025 to one year. Rothwell&apos;s Council seat runs through December 31, 2028.
        </p>
        <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, marginTop: 8, lineHeight: 1.45 }}>
          Source: <a href={race.source.url} style={{ color: 'var(--rbl-link)', fontWeight: 600 }}>Suffolk County Board of Elections</a>. Every elected
          official&apos;s term is on <a href={`${base}/town-history/`} style={{ color: 'var(--rbl-link)', fontWeight: 600 }}>Elected officials and their terms</a>.
        </div>
      </section>

      <section style={{ ...card, marginTop: 12, background: 'var(--rbl-surface-2)' }}>
        <p style={{ color: 'var(--rbl-text-body)', fontSize: 13.5, lineHeight: 1.55, margin: 0 }}>{data.note}</p>
        <p style={{ color: 'var(--rbl-text-muted)', fontSize: 12.5, lineHeight: 1.5, margin: '10px 0 0' }}>Sources: {data.sources.join(' · ')}</p>
      </section>
    </PageShell>
  )
}

/** When the official's term ends, from the terms file. */
function TermLine({ name }: { name: string }) {
  const term = inOffice().find((t) => name.endsWith(t.last))
  if (!term) return null
  const next = nextTerm(term)
  return (
    <p style={{ color: 'var(--rbl-text-muted)', fontSize: 14.5, margin: '4px 0 0' }}>
      Term ends {longDate(term.ends)}{next && `; re-elected through ${longDate(next.ends)}`}
    </p>
  )
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div style={{ background: accent ? 'var(--rbl-warn-bg)' : 'var(--rbl-surface-2)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 12, padding: 12 }}>
      <div style={{ color: 'var(--rbl-text-muted)', fontSize: 13.5, fontWeight: 700 }}>{label}</div>
      <strong style={{ fontSize: 26, color: accent ? 'var(--rbl-warn)' : 'var(--rbl-title)' }}>{value}</strong>
    </div>
  )
}
