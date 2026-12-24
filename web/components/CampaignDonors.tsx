'use client'

// One person's donors in a single list, largest first (lib/campaign-donors.ts). It replaces five boxes that repeated the same
// gifts and the same law. The filters are the questions those boxes asked, and the rules are stated once, under the list.

import { useId, useState } from 'react'
import { overThousand, PROJECTS, ruleSince, typeWord, type Donor, type DonorList } from '../lib/campaign-donors'
import { riverheadLimitsFor, type CampaignOfficial } from '../lib/campaign-finance'

const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const toTheCent = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
const total = (some: Donor[]) => some.reduce((t, d) => t + d.total, 0)
const FIRST = 8, MORE = 25
const isPolitical = (d: Donor) => d.giver === 'committees' || /committee|\(pac\)|union/i.test(d.type ?? '') || /\b(pac|union|local|pba|committee|friends of)\b/i.test(d.name)

export default function CampaignDonors({ official, list }: { official: CampaignOfficial; list: DonorList }) {
  const id = useId()
  const since = ruleSince(official)
  const over = (d: Donor) => overThousand(d, since)
  const [filter, setFilter] = useState('all'), [find, setFind] = useState(''), [shown, setShown] = useState(FIRST)
  const filters: [string, string, Donor[]][] = [
    ['all', 'All', list.donors],
    ['over', 'Over $1,000', list.donors.filter((d) => over(d).length > 0)],
    ['political', 'Unions, PACs and committees', list.donors.filter(isPolitical)],
    ['family', official.group === 'party' ? 'Candidates and families' : 'Candidate and family', list.donors.filter((d) => d.giver === 'family')],
    ['projects', 'Matched to a Town project', list.donors.filter((d) => d.projects.length > 0)],
  ]
  const inFilter = (filters.find(([key]) => key === filter) ?? filters[0])[2]
  const rows = find.trim() ? list.donors.filter((d) => d.name.toLowerCase().includes(find.trim().toLowerCase())) : inFilter
  const flagged = list.donors.some((d) => over(d).length > 0)
  const peopleOver = since == null ? 0 : list.people.filter((p) => p.some((y) => Number(y.year) >= since && y.amount > 1000)).length
  // The County's family limit is for a candidate's own race, not for a party committee
  const family = official.group === 'party' ? [] : list.donors.filter((d) => /family member/i.test(d.type ?? ''))
  const familyYears = Array.from(new Set(family.flatMap((d) => d.years.map((y) => y.year)))).sort().reverse()
    .flatMap((year) => { const limits = riverheadLimitsFor(year); return limits ? [{ year, sum: family.reduce((t, d) => t + (d.years.find((y) => y.year === year)?.amount ?? 0), 0), limit: limits.general.family }] : [] })

  if (list.donors.length === 0) return <p className="cf-text">No business, group or relative is named in these filings. People gave {usd(list.unnamed)}; this page adds up their gifts and doesn’t name them.</p>
  return (
    <>
      <p className="cf-text">
        <strong>{list.donors.length === 1 ? 'The one donor' : `The ${list.donors.length.toLocaleString('en-US')} donors`} named here</strong> gave {usd(total(list.donors))}: businesses,
        groups, candidates, their relatives, and anyone whose name matches a Town project. Other people gave {usd(list.unnamed)}; this page adds up their gifts and doesn’t name them.
      </p>
      <div className="cf-chips" role="group" aria-label="Which donors">
        {filters.filter(([key, , some]) => key === 'all' || some.length > 0).map(([key, label, some]) => (
          <button key={key} type="button" aria-pressed={!find.trim() && filter === key} onClick={() => { setFilter(key); setFind(''); setShown(FIRST) }}>{label} <span>{some.length}</span></button>
        ))}
      </div>
      {list.donors.length > 20 && (
        <p className="cf-find">
          <label htmlFor={`${id}-find`}>Find a donor</label>
          <input id={`${id}-find`} type="search" autoComplete="off" value={find} onChange={(e) => { setFind(e.target.value); setShown(FIRST) }} />
        </p>
      )}
      {!find.trim() && filter === 'family' && (
        <p className="cf-note">
          Family here means what the filing marks as family. A shared last name is not enough.{official.group !== 'party' && ' A candidate’s own money has no limit.'}
          {familyYears.map((y) => ` Relatives gave ${usd(y.sum)} in ${y.year}; the County’s limit for a family together is ${toTheCent(y.limit)} for the general election.`)}
        </p>
      )}
      {rows.length === 0 ? <p className="cf-text" role="status">No named donor matches “{find.trim()}”.</p> : (
        <ul className="cf-donors">
          {rows.slice(0, shown).map((d) => (
            <li key={d.name}>
              <span>{d.name}</span><strong>{usd(d.total)}</strong>
              <small>
                {typeWord(d)}{d.years.length === 1 ? `, ${d.years[0].year}` : `: ${d.years.map((y) => `${y.year} ${usd(y.amount)}`).join(', ')}`}
              </small>
              {(over(d).length > 0 || d.projects.length > 0) && (
                <span className="cf-tags">
                  {over(d).length > 0 && <em data-over>Over $1,000 in {over(d).map((y) => y.year).join(' and ')}</em>}
                  {d.projects.map((p) => <em key={p}>{PROJECTS.find((x) => x.key === p)!.label}</em>)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {rows.length > shown && <button type="button" className="cf-more" onClick={() => setShown(shown + MORE)}>{rows.length - shown > MORE ? `Show ${MORE} more of ${(rows.length - shown).toLocaleString('en-US')}` : `Show the other ${rows.length - shown}`}</button>}

      {(flagged || peopleOver > 0) && (
        <p className="cf-note">
          <strong>Why $1,000 matters.</strong> The Town’s ethics code tells officials to step aside from a matter that may benefit someone who gave
          more than $1,000 to their latest campaign. An elected official may still act if the tie is on the public record. Giving that much is not a violation in itself.
          {flagged && ` The flag counts each year’s reports since ${since}, which may not line up with one campaign.`}
          {peopleOver > 0 && ` ${peopleOver === 1 ? 'One person' : `${peopleOver} people`} ${flagged ? 'also gave more than $1,000 in a year' : `gave more than $1,000 in a year since ${since}`}.`}{' '}
          <a href="https://ecode360.com/29708189">Read § 113-4 of the Town Code</a>.
        </p>
      )}
      <details className="cf-how">
        <summary>
          Matched to Town projects: {PROJECTS.map((p) => { const sum = total(list.donors.filter((d) => d.projects.includes(p.key))); return `${p.label} ${sum > 0 ? usd(sum) : 'none'}` }).join(', ')}
        </summary>
        <p>This page looks for donors with ties to three projects before the Town. They are matched by name, so someone else with the same name would show up too. A match is context, not proof of anything.</p>
        <ul>{PROJECTS.map((p) => <li key={p.key}><strong>{p.label}</strong>, {p.about}: {p.looksFor}.</li>)}</ul>
      </details>
    </>
  )
}
