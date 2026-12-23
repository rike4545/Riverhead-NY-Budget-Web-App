import type { CampaignGroup, CampaignOfficial } from '../lib/campaign-finance'

// Everyone on /campaign-finance/ side by side, from the stored figures
// (lib/campaign-officials.ts), so a reader can compare them before opening a card.
// On a phone each row is a name and six small figures, three to a line (site.css, .rbl-cf).

const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const money = (n: number | null | undefined) => (n == null ? '—' : n > 0 ? usd(n) : '$0')
const longDate = (iso: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

const cell = { padding: '8px 10px', verticalAlign: 'top' } as const
const num = { ...cell, textAlign: 'right', whiteSpace: 'nowrap' } as const
const head = { ...cell, fontWeight: 600, fontSize: 13, color: 'var(--rbl-text-muted)' } as const
const small = { display: 'block', color: 'var(--rbl-text-muted)', fontSize: 13, fontWeight: 400, lineHeight: 1.4 } as const

const GROUPS: { key: CampaignGroup; label: string }[] = [
  { key: 'board', label: 'Town Board' },
  { key: 'office', label: 'Other elected offices' },
  { key: 'party', label: 'Town party committees' },
  { key: 'former', label: 'Former officials' },
]

/** Each committee name once, leaving out one that only repeats the row's own name. */
const committeesOf = (o: CampaignOfficial) => Array.from(new Set(o.filerIDs.map((f) => f.committeeName))).filter((n) => n !== o.name).join(' · ')

export default function CampaignSummaryTable({
  officials, startYear, endYear, source,
}: {
  officials: CampaignOfficial[]
  startYear: number
  endYear: number
  source: { label: string; url: string; fetchedOn: string }
}) {
  const groups = GROUPS.map((g) => ({ ...g, rows: officials.filter((o) => o.group === g.key) })).filter((g) => g.rows.length > 0)
  // The heading over each column, and its shorter label beside each figure on a phone.
  const columns: [string, string][] = [
    [`Raised, ${startYear}–${endYear}`, 'Raised in all'], [`Raised in ${endYear}`, `In ${endYear}`], ['Refunded', 'Refunded'],
    ['Loans received', 'Loans'], ['Owed at latest report', 'Owed'], ['Last contribution', 'Last gift'],
  ]

  return (
    <section id="at-a-glance" aria-labelledby="at-a-glance-heading" style={{ marginBottom: 28, scrollMarginTop: 20 }}>
      <h2 id="at-a-glance-heading" style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 22 }}>Every committee at a glance</h2>
      <p style={{ margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 15, lineHeight: 1.6, maxWidth: '75ch' }}>
        Itemized money each committee reported to the State. &ldquo;Raised&rdquo; is contributions plus transfers from other
        committees. It leaves out in-kind gifts, and money that moved in from someone&rsquo;s own other or earlier committee.
        Each card below has the detail, and Refresh there pulls the latest filings.
      </p>
      <table className="rbl-stack rbl-cf" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14.5 }}>
        <caption style={{ textAlign: 'left', color: 'var(--rbl-text-muted)', fontSize: 13, padding: '0 0 6px' }}>
          From the <a href={source.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)' }}>{source.label}</a>, as of {longDate(source.fetchedOn)}.
        </caption>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--rbl-border)', textAlign: 'left' }}>
            <th scope="col" style={head}>Who</th>
            {columns.map(([c]) => <th key={c} scope="col" style={{ ...head, textAlign: 'right' }}>{c}</th>)}
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.key} data-group={g.key}>
            <tr>
              <th scope="colgroup" colSpan={columns.length + 1} style={{ ...cell, textAlign: 'left', color: 'var(--rbl-title)', fontSize: 15, fontWeight: 700, paddingTop: 16 }}>{g.label}</th>
            </tr>
            {g.rows.map((o) => (
              <tr key={o.name} className="rbl-cf-row" style={{ borderBottom: '1px solid var(--rbl-border-subtle)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 600, color: 'var(--rbl-text-strong)' }}>
                  <span>
                    {o.name.replace(/^Honorable /, '')}
                    {g.key !== 'party' && <span style={small}>{o.office}{o.earlier && ` (${o.earlier})`}</span>}
                    {committeesOf(o) && <span style={small}>{committeesOf(o)}</span>}
                  </span>
                </th>
                {o.filerIDs.length === 0 ? (
                  <td colSpan={columns.length} style={{ ...cell, textAlign: 'right', color: 'var(--rbl-text-muted)' }}>No committee on the State&rsquo;s list</td>
                ) : (
                  <>
                    <td data-label={columns[0][1]} style={{ ...num, fontWeight: 700, color: 'var(--rbl-title)' }}>{money(o.seedRaised)}</td>
                    <td data-label={columns[1][1]} style={num}>{money(o.seedCycleRaised)}</td>
                    <td data-label={columns[2][1]} style={num}>{money(o.seedRefunds)}</td>
                    <td data-label={columns[3][1]} style={num}>{money(o.seedLoansReceived)}</td>
                    <td data-label={columns[4][1]} style={num}>
                      <span>
                        {money(o.seedOwed)}
                        {o.seedOwedReport && <span className={o.seedOwed ? undefined : 'rbl-cf-nothing'} style={small}>{o.seedOwedReport}</span>}
                      </span>
                    </td>
                    <td data-label={columns[5][1]} style={num}>{longDate(o.seedLastReported)}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </section>
  )
}
