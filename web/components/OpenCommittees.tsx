import { filerSource, filersFetchedOn, openFilers, watchBegan, type Filer } from '../lib/campaign-filers'
import type { CampaignOfficial } from '../lib/campaign-finance'
import { longDate, shortDate } from '../lib/office-terms'
import { seatCount } from '../lib/run-for-office'

// Who has a committee open for a Riverhead race, from the State's list of filers
// (etl/build_campaign_filers.py). The list is read again on every data refresh, so a
// new committee appears here without anyone adding it.

const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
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
    <>
      <p>
        Anyone who raises money for a Town race registers with the State Board of Elections. Its list has <strong>{committees.length} open committees</strong> and{' '}
        {candidates.length} open candidate records for the Town of Riverhead. This page reads the list again with each data refresh, so a new committee shows up here by itself.
      </p>
      <h4>New since {longDate(watchBegan)}</h4>
      {added.length === 0 ? <p>None yet.</p> : (
        <ul>
          {added.map((f) => <li key={f.id}><strong>{f.name}</strong>{what(f) && `, ${what(f)}`} (first seen {shortDate(f.added!)}; {latest(f)})</li>)}
        </ul>
      )}
      {elsewhere.length > 0 && (
        <>
          <h4>Open, for people who are not on this page</h4>
          <ul>
            {elsewhere.map((f) => <li key={f.id}>{f.name} ({latest(f)})</li>)}
          </ul>
        </>
      )}
      <p>
        An open entry does not mean someone is running: some of these committees last reported anything years ago.{' '}
        {words[seatCount] ?? seatCount} Town seats are on the November 2027 ballot. <a href={`${base}/run-for-office/`}>See which seats, and how to run</a>.
      </p>
      <details className="cf-how">
        <summary>All {openFilers.length} open entries</summary>
        <ul>
          {openFilers.map((f) => <li key={f.id}>{f.name}{what(f) && `, ${what(f)}`} (filer {f.id}; {latest(f)})</li>)}
        </ul>
      </details>
      <p className="cf-note">
        Source: <a href={filerSource.url}>{filerSource.label}</a>. The list here last changed {longDate(filersFetchedOn)}.
        The State&rsquo;s list also has addresses and contact names, which this site leaves out.
      </p>
    </>
  )
}

/** For the closed line: how many are open, and whether any is new. */
export const openCommitteesFact = () => {
  const n = openFilers.filter((f) => f.kind === 'committee').length, added = openFilers.filter((f) => f.added).length
  return `${n} open for Town races, ${added === 0 ? 'none' : added} new since ${longDate(watchBegan)}`
}
