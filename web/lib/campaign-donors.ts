// Who gave to one person's committees, as a single list (components/CampaignDonors.tsx). It names every business, union,
// political committee and other group, the candidate and the relatives a filing marks as family, and anyone whose name
// matches a project before the Town. Everyone else's gifts are added up and never named.

import { giverOf, isOwnName, plainName, type CampaignOfficial, type GiverKey } from './campaign-finance'

/** One gift, as the State's open data prints it (dataset e9ss-239a, Schedules A, B, C and G). */
export type GiftRow = {
  flng_ent_name?: string
  flng_ent_first_name?: string
  flng_ent_last_name?: string
  flng_ent_add1?: string
  org_amt?: string
  filing_sched_abbrev?: string
  cntrbr_type_desc?: string
  election_year?: string
}

export type ProjectKey = 'petrocelli' | 'scotts-pointe' | 'sandy-pond'

export type Donor = {
  name: string
  giver: GiverKey
  /** What the filing calls the donor, such as "Political Action Committee (PAC)", or "Candidate" for a gift in the candidate's own name; null when it does not say. */
  type: string | null
  projects: ProjectKey[]
  total: number
  /** By the year of the report, newest first. */
  years: { year: string; amount: number; gifts: number }[]
}

export type DonorList = {
  /** Largest first. */
  donors: Donor[]
  /** What everyone who is not named gave. */
  unnamed: number
  /** The same money, person by person and year by year, without the names. */
  people: { year: string; amount: number }[][]
}

// ── Projects before the Town ──
// A donor is matched by name, or for Sandy Pond Links by address too, since an LLC can give under its address. A search of
// the whole State dataset on October 21, 2026 found no gift from Sandy Pond Links or either Roanoke Avenue number.

export const PROJECTS: { key: ProjectKey; label: string; about: string; looksFor: string }[] = [
  {
    key: 'petrocelli', label: 'Petrocelli', about: 'the Town Square developer',
    looksFor: 'any name with “Petrocelli” in it; H.P. East End Riverhead LLC, which runs the Hyatt Place hotel at 451 East Main Street; Jacqueline Phillips and Alexandra Bussi; and the Preston House, Atlantis Banquets, Sea Star Ballroom, Taste the East End, Raphael Vineyard and Long Island Aquarium, from profiles in QNS and Dan’s Papers',
  },
  {
    key: 'scotts-pointe', label: 'Scott’s Pointe', about: 'the Island Water Park site in Calverton',
    looksFor: 'Scott’s Pointe, Island Water Park, Island Water Sports and Lake View Grill, and six people: Eric, Claudia, Cody and Jake Scott, Ken Myers and Grant Anderson',
  },
  {
    key: 'sandy-pond', label: 'Sandy Pond Links', about: 'the golf course on Roanoke Avenue',
    looksFor: 'Sandy Pond Links, LLC, and any donor at 1495 or 1521 Roanoke Avenue. The Town Board gave the course a special permit (Resolutions 2025-189 and 2025-392) and a Chapter 229 permit (2025-893), and put Water District money into its hydrant and water service (2025-898 and 2026-155)',
  },
]

const PETROCELLI = ['petrocelli', 'hp east end riverhead', 'jacqueline phillips', 'alexandra bussi', 'preston house', 'atlantis banquets', 'sea star ballroom',
  // "Hyatt Place Long Island / East End" is the hotel's public name
  'taste the east end', 'raphael vineyard', 'long island aquarium', 'hyatt place east end', 'hyatt place long island'].map(plainName)
const SCOTTS_POINTE = ["scott's pointe", 'island water park', 'island water sports', 'lake view grill'].map(plainName)
const SCOTTS_POINTE_PEOPLE = ['eric scott', 'claudia scott', 'cody scott', 'jake scott', 'ken myers', 'grant anderson'].map(plainName)
const SANDY_POND = ['sandy pond links', 'sandy pond golf'].map(plainName)
const SANDY_POND_ADDRESSES = ['1495 roanoke', '1521 roanoke'].map(plainName)

/** Whether a gift is the candidate's own money that the filing lists as an ordinary person's. */
export const isOwnGift = (row: GiftRow, official: Pick<CampaignOfficial, 'name'>) =>
  row.filing_sched_abbrev === 'A' && row.cntrbr_type_desc === 'Individual' && isOwnName(official.name, row.flng_ent_first_name, row.flng_ent_last_name)

const personName = (r: GiftRow) => `${r.flng_ent_first_name ?? ''} ${r.flng_ent_last_name ?? ''}`.trim()

function projectsOf(row: GiftRow): ProjectKey[] {
  const entity = plainName(row.flng_ent_name ?? ''), person = plainName(personName(row)), address = plainName(row.flng_ent_add1 ?? '')
  const found: ProjectKey[] = []
  if (PETROCELLI.some((t) => entity.includes(t) || person.includes(t))) found.push('petrocelli')
  if (SCOTTS_POINTE.some((t) => entity.includes(t)) || SCOTTS_POINTE_PEOPLE.includes(person)) found.push('scotts-pointe')
  if (SANDY_POND.some((t) => entity.includes(t)) || SANDY_POND_ADDRESSES.some((a) => address.startsWith(a))) found.push('sandy-pond')
  return found
}

// ── Names ──

/** The spellings one group has been filed under, so its gifts are added together. */
const SPELLINGS: Record<string, string[]> = {
  'Long Island Builders PAC': ['li builders pac', 'long island buiders pac', 'long island builders'],
  'Mason Tenders District Council PAC': ['mason tender district council of greater ny pac', 'mason tenders district council of greater pac', 'mason tenders district council of greater ny pac', "mason tender's district council"],
  'Riverhead PBA PAC': ['riverhead pba inc pac', 'riverhead police benevolent assoc pac', 'riverhead police bene assoc pac', 'riverhead police benevolent assoc', 'riverhead police benevolent ass.', 'riverhed police benevolent assoc pac', 'riverhead pba'],
  'Sheet Metal Workers LU 28': ['sheet metal workders lu 28'],
  'IUOE PAC': ['international union of operating engineers', 'international union of operation engineers', "int'l union of operating eng local 138 138a pac"],
  'Plumbers Local Union #200': ['plumbers local union #200 pac', 'plumbers local union pac'],
  'NERCC Political Education Committee': ['nercc political education committee-nys', 'nercc political education committee--nys pac'],
  '1199 SEIU': ['1199 seiu - nys political action fund'],
  'Steamfitters LU 638': ['ua steamfitters lu #638', 'u.a. steamfitters l.u.#638', 'steamfitters local union 638'],
  'Suffolk County PBA PAC': ['suffolk count pba pac', 'suffolk county p.b.a. pac'],
  'Suffolk County Correction Officers Assoc PAC': ['suffolk cty correction officers assoc', 'suffolk county corrections officers assc', 'suffolk county correction officers assoc inc', 'suffolk count correction officers assoc pac'],
  'Eleanor Roosevelt Legacy Committee': ['eleanor roosevelt legacy committee inc.', 'eleanor rooevelt legacy'],
  'Building & Construction Trades Council': ['building & construction trade - nassau &', 'building & contruction trades council nass & suff', 'building and construction trades'],
}
const oneName = new Map(Object.entries(SPELLINGS).flatMap(([name, others]) => [name, ...others].map((o) => [plainName(o), name])))

const ACRONYMS = /^(LLC|LLP|PLLC|LTD|PAC|PBA|SOA|SEIU|CSEA|IBEW|IUOE|NYS|NY|USA|LI|LU|PC|MD|WR|KC|MKZ|CJS|BGT|BGLJ|WHB|GFPA|CIBS|SCCOA|NASRCC)$/
/** A name filed in capitals, or in none, with ordinary ones. The State's own capitals give "Case'S" and "Llc". */
const tidy = (name: string) => {
  const s = name.replace(/\s+/g, ' ').trim().replace(/([a-z])'S\b/g, "$1's").replace(/\bLl([cp])\b/g, (_, end: string) => `LL${end.toUpperCase()}`)
  if (s !== s.toUpperCase() && s !== s.toLowerCase()) return s
  return s.toLowerCase().split(' ').map((w, i) => {
    const bare = w.replace(/[^a-z0-9]/g, '').toUpperCase()
    return ACRONYMS.test(bare) ? w.toUpperCase() : i > 0 && /^(of|and|for|the|at|not|to)$/.test(w) ? w : w.replace(/[a-z]/, (c) => c.toUpperCase())
  }).join(' ')
}
/** A family's trust or an estate is a person's money, so it is described and not named. */
const isTrust = (name: string) => /\b(living|family|revocable|irrevocable) trust\b|\bestate of\b/i.test(name)

/** The State's word for a donor, made short: "PAC", "LLC", "Union". */
export const typeWord = (d: Pick<Donor, 'giver' | 'type'>) => {
  const t = (d.type ?? '').toLowerCase()
  if (d.giver === 'committees') return 'Transfer from a committee'
  if (d.giver === 'corporations') return 'Corporation'
  if (t === 'candidate') return 'The candidate'
  if (t.startsWith('candidate family')) return 'Family member'
  if (t.startsWith('candidate')) return 'Candidate or spouse'
  if (t.includes('(pac)')) return 'PAC'
  if (t.includes('llc')) return 'LLC'
  if (t.includes('partnership')) return 'Partnership'
  if (t.includes('sole')) return 'Sole owner'
  if (t === 'individual') return 'Person'
  return d.type ? d.type[0] + d.type.slice(1).toLowerCase() : 'Type not stated'
}

// ── The list ──

export function donorList(rows: GiftRow[], official: Pick<CampaignOfficial, 'name' | 'filerIDs'>): DonorList {
  const own = new Set(official.filerIDs.map((f) => plainName(f.committeeName)))
  const named = new Map<string, { names: Map<string, number>; types: Map<GiverKey, string>; givers: Map<GiverKey, number>; projects: Set<ProjectKey>; years: Map<string, { amount: number; gifts: number }> }>()
  const people = new Map<string, Map<string, number>>()
  let unnamed = 0
  for (const row of rows) {
    const giver = isOwnGift(row, official) ? 'family' : giverOf(row.filing_sched_abbrev, row.cntrbr_type_desc), amount = Number(row.org_amt ?? 0) || 0, year = row.election_year ?? ''
    const filed = (row.flng_ent_name ?? '').trim() || personName(row)
    const candidate = giver === 'family' && isOwnName(official.name, row.flng_ent_first_name, row.flng_ent_last_name)
    if (giver === 'committees' && own.has(plainName(filed))) continue // moved from their own other committee, not given
    const projects = projectsOf(row)
    // A person, or a sole owner filed under their own name
    if ((giver === 'people' || (giver === 'groups' && !row.flng_ent_name?.trim())) && projects.length === 0) {
      unnamed += amount
      // Small gifts reported together have no name, and can't be told apart.
      if (filed && filed !== 'Unknown') { const p = people.get(plainName(filed)) ?? new Map<string, number>(); p.set(year, (p.get(year) ?? 0) + amount); people.set(plainName(filed), p) }
      continue
    }
    const name = candidate ? official.name.replace(/^Honorable /, '') : isTrust(filed) ? 'A family trust or estate' : oneName.get(plainName(filed)) ?? tidy(filed)
    const key = plainName(name), d = named.get(key) ?? { names: new Map(), types: new Map(), givers: new Map(), projects: new Set<ProjectKey>(), years: new Map() }
    d.names.set(name, (d.names.get(name) ?? 0) + 1)
    const type = candidate ? 'Candidate' : row.cntrbr_type_desc
    if (type && !/^other$/i.test(type)) d.types.set(giver, type)
    d.givers.set(giver, (d.givers.get(giver) ?? 0) + amount)
    projects.forEach((p) => d.projects.add(p))
    const y = d.years.get(year) ?? { amount: 0, gifts: 0 }
    d.years.set(year, { amount: cents(y.amount + amount), gifts: y.gifts + 1 })
    named.set(key, d)
  }
  const most = <K,>(m: Map<K, number>) => Array.from(m).sort((a, b) => b[1] - a[1])[0][0]
  const donors = Array.from(named.values()).map((d): Donor => {
    const years = Array.from(d.years, ([year, y]) => ({ year, ...y })).sort((a, b) => b.year.localeCompare(a.year))
    const giver = most(d.givers) // most of the money: a committee's transfers, say, and not the one gift filed as a candidate's
    return { name: most(d.names), giver, type: d.types.get(giver) ?? null, projects: Array.from(d.projects), total: cents(years.reduce((t, y) => t + y.amount, 0)), years }
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
  return { donors, unnamed: cents(unnamed), people: Array.from(people.values(), (p) => Array.from(p, ([year, amount]) => ({ year, amount: cents(amount) }))) }
}
const cents = (n: number) => Math.round(n * 100) / 100

// ── The Town's $1,000 rule ──

/**
 * The first report year the Town's rule on large donors can reach for this person, or null when it doesn't cover them.
 *
 * Town Code § 113-4(B): an officer shall not act in a way that may benefit "a person from whom the Town officer or employee
 * has received election campaign contributions to his or her individual campaign committee aggregating more than $1,000 during
 * either the officer's most recent or current campaign for public office", and must step aside, except that an elected official
 * need not when the relationship "is disclosed as part of the public record". Judges and justices are not Town officers there,
 * and a party committee is nobody's own campaign. Their latest campaign is counted from the election that won the seat.
 */
export function ruleSince(o: Pick<CampaignOfficial, 'group' | 'office' | 'termStarts'>): number | null {
  // Only someone in office now has a term start (lib/campaign-officials.ts)
  if (!o.termStarts || !(o.group === 'board' || o.group === 'office') || o.office === 'Town Justice') return null
  return Number(o.termStarts.slice(0, 4)) - 1
}

/** The report years, since that election, in which a donor gave more than $1,000. A candidate's own family is left out. */
export const overThousand = (d: Pick<Donor, 'giver' | 'years'>, since: number | null) =>
  since == null || d.giver === 'family' ? [] : d.years.filter((y) => Number(y.year) >= since && y.amount > 1000)
