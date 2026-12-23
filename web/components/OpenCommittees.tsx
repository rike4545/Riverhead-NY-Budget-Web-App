import { filerSource, filersFetchedOn, openFilers, watchBegan, type Filer } from '../lib/campaign-filers'
import type { CampaignOfficial } from '../lib/campaign-finance'
import { longDate, shortDate } from '../lib/office-terms'
import { seatCount } from '../lib/run-for-office'

// Who has a committee open for a Riverhead race, from the State's list of filers
// (etl/build_campaign_filers.py). The list is read again on every data refresh, so a
// new committee appears here without anyone adding it.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
const link = { color: 'var(--rbl-link)', fontWeight: 600 } as const
const prose = { margin: '0 0 10px', color: 'var(--rbl-text-body)', fontSize: 15, lineHeight: 1.6, maxWidth: '75ch' } as const
const list = { margin: '0 0 12px', paddingLeft: 20, color: 'var(--rbl-text-body)', fontSize: 15, lineHeight: 1.6 } as const
const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

const what = (f: Filer) => (f.kind === 'committee' ? null : `candidate for ${f.office ?? 'an office the list does not name'}`)
const latest = (f: Filer) => (f.latest ? `latest itemized entry ${shortDate(f.latest)}` : 'nothing itemized yet')

export default function OpenCommittees({ officials }: { officials: CampaignOfficial[] }) {
  const covered = new Set(officials.flatMap((o) => o.filerIDs.map((f) => f.filerID)))
  const committees = openFilers.filter((f) => f.kind === 'committee')
  const candidates = openFilers.filter((f) => f.kind === 'candidate')
  const added = openFilers.filter((f) => f.added).sort((a, b) => b.added!.localeCompare(a.added!) || a.name.localeCompare(b.name))
  const elsewhere = committees.filter((f) => !covered.has(f.id))

  return (
    <section id="open-committees" aria-labelledby="open-committees-heading" style={{ marginBottom: 28, scrollMarginTop: 20 }}>
      <h2 id="open-committees-heading" style={{ margin: '0 0 6px', color: 'var(--rbl-title)', fontSize: 22 }}>Open committees</h2>
      <p style={prose}>
        Anyone who raises money for a Town race registers with the State Board of Elections. Its list has <strong>{committees.length} open committees</strong> and{' '}
        {candidates.length} open candidate records for the Town of Riverhead. This page reads the list again with each data refresh, so a new committee shows up here by itself.
      </p>
      <div style={{ background: 'var(--rbl-surface)', border: '1px solid var(--rbl-border-subtle)', borderRadius: 16, padding: 18 }}>
        <h3 style={{ margin: '0 0 6px', fontSize: 16, color: 'var(--rbl-title)' }}>New since {longDate(watchBegan)}</h3>
        {added.length === 0 ? (
          <p style={prose}>None yet.</p>
        ) : (
          <ul style={list}>
            {added.map((f) => <li key={f.id}><strong>{f.name}</strong>{what(f) && `, ${what(f)}`} (first seen {shortDate(f.added!)}; {latest(f)})</li>)}
          </ul>
        )}
        {elsewhere.length > 0 && (
          <>
            <h3 style={{ margin: '0 0 6px', fontSize: 16, color: 'var(--rbl-title)' }}>Open, but not in the table above</h3>
            <ul style={list}>
              {elsewhere.map((f) => <li key={f.id}>{f.name} ({latest(f)})</li>)}
            </ul>
          </>
        )}
        <p style={prose}>
          An open entry does not mean someone is running: some of these committees last reported anything years ago.{' '}
          {words[seatCount] ?? seatCount} Town seats are on the November 2027 ballot. <a href={`${base}/run-for-office/`} style={link}>See which seats, and how to run</a>.
        </p>
        <details>
          <summary style={{ cursor: 'pointer', color: 'var(--rbl-link)', fontWeight: 600, fontSize: 14.5, minHeight: 24, padding: '4px 0' }}>All {openFilers.length} open entries</summary>
          <ul style={{ ...list, marginTop: 8, fontSize: 14 }}>
            {openFilers.map((f) => <li key={f.id}>{f.name}{what(f) && `, ${what(f)}`} (filer {f.id}; {latest(f)})</li>)}
          </ul>
        </details>
        <p style={{ margin: '10px 0 0', color: 'var(--rbl-text-muted)', fontSize: 13, lineHeight: 1.5 }}>
          Source: <a href={filerSource.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--rbl-link)' }}>{filerSource.label}</a>. The list here last changed {longDate(filersFetchedOn)}.
          The State&rsquo;s list also has addresses and contact names, which this site leaves out.
        </p>
      </div>
    </section>
  )
}
