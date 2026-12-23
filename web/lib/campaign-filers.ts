// The State Board of Elections' list of campaign filers, as far as Riverhead
// goes: etl/build_campaign_filers.py reads it on every data refresh, without the
// addresses and contact names the State's list also has.

import filersJson from '../public/data/campaign-filers.json'

export type Filer = {
  id: string
  name: string
  /** A committee, or a candidate's own record. */
  kind: 'committee' | 'candidate'
  /** The State's name for the kind of committee. */
  type: string | null
  /** The office on a candidate's record. */
  office: string | null
  open: boolean
  /** Listed for the Town of Riverhead; a few committees with a card are listed for the County. */
  riverhead: boolean
  /** The date of the latest itemized entry in its reports, or null when there is none. */
  latest: string | null
  /** The day a refresh first saw it, for one that appeared after the watch began. */
  added?: string
}

const data = filersJson as unknown as { source: { label: string; url: string }; watchBegan: string; fetchedOn: string; filers: Filer[] }

export const filerSource = data.source
export const filersFetchedOn = data.fetchedOn
export const watchBegan = data.watchBegan
/** Every open entry for the Town of Riverhead, by name. */
export const openFilers = data.filers.filter((f) => f.open && f.riverhead)
/** Whether each committee with a card is open on the State's list. */
export const filerOpen: Record<string, boolean> = Object.fromEntries(data.filers.map((f) => [f.id, f.open]))
