// What it costs the Town to borrow, for /capital-debt/: the interest, and the two firms it pays on each sale.
//
// Bond counsel is the law firm that certifies a borrowing. The draft agenda for January 5, 2027 would hire Orrick, Herrington &
// Sutcliffe for 2027 to 2029 (packet pages 225 to 233). Hawkins Delafield & Wood is the counsel now, on the 2026 price list the Board
// adopted on January 6, 2026 (Resolution 2026-37, packet pages 118 and 119). The financial advisor, Munistat, helps plan the sale; its
// 2027 prices are page 153, each a "not to exceed" amount. Every price below is typed from those pages, and
// scripts/verify-capital-debt.mjs finds each one there again and works out the page's examples itself. The pages are kept in
// etl/data/capital-projects (draft-packet-2027-01-05-debt.txt and packet-2026-01-06-bond-counsel.txt).

import { AUDIT_2025 } from './audits'

export type Kind = 'ban' | 'bond' | 'smallBond' | 'installment' | 'tan' | 'ran' | 'budget'

export const KINDS: Record<Kind, { name: string; what: string; term: 'months' | 'years' }> = {
  ban: { name: 'Bond anticipation note', what: 'Short-term money for a project, until bonds replace it. Town Hall is on one now.', term: 'months' },
  bond: { name: 'Bonds, sold at public sale', what: 'Long-term money for a project, paid back a part each year.', term: 'years' },
  smallBond: { name: 'Bonds under $5 million, sold privately', what: 'The same, for a smaller sum placed with one buyer.', term: 'years' },
  installment: { name: 'Statutory installment bond', what: 'One bond paid back in installments, for a smaller purchase.', term: 'years' },
  tan: { name: 'Tax anticipation note', what: 'Cash to run on until property taxes come in.', term: 'months' },
  ran: { name: 'Revenue anticipation note', what: 'Cash to run on until State aid or other money comes in.', term: 'months' },
  budget: { name: 'Budget or deficiency note', what: 'Cash for a cost the budget didn’t have, paid back in the next budget.', term: 'months' },
}

type Tier = [upTo: number, perThousand: number]
const tiered = (amount: number, tiers: Tier[]) => {
  let fee = 0, from = 0
  for (const [upTo, rate] of tiers) {
    if (amount > from) fee += ((Math.min(amount, upTo) - from) / 1000) * rate
    from = upTo
  }
  return fee
}
const M = 1_000_000

/** Orrick's fee for a bond anticipation note goes by size: a flat price up to $1 million, then a price and a rate on the rest. */
const ORRICK_NOTE: [from: number, fee: number, perThousandOver: number][] = [
  [0, 730, 0], [100_000, 955, 0], [300_000, 1_065, 0], [600_000, 1_300, 0], [800_000, 2_265, 0], [M, 2_265, 0.75], [2 * M, 3_090, 0.65],
  [3 * M, 4_340, 0.55], [4 * M, 7_215, 0.5], [20 * M, 17_735, 0.4], [50 * M, 31_760, 0.35],
]
const ORRICK_BOND: Tier[] = [[15 * M, 1.3], [50 * M, 1.1], [Infinity, 0.95]]

/**
 * The proposed counsel's fee, and the reviews its price list adds: the official statement ($655) and the disclosure certificate ($300), counted
 * here for a public sale, and the tax review ($300), for anything but an installment bond.
 */
export function orrick(kind: Kind, amount: number): { fee: number; reviews: number } {
  const reviews = kind === 'installment' ? 0 : kind === 'smallBond' ? 300 : 655 + 300 + 300
  switch (kind) {
    case 'ban': {
      const [from, fee, rate] = [...ORRICK_NOTE].reverse().find(([f]) => amount >= f)!
      return { fee: fee + ((amount - from) / 1000) * rate, reviews }
    }
    case 'bond': return { fee: 6_375 + tiered(amount, ORRICK_BOND), reviews }
    // Sold to one buyer without a published notice. With a notice the base is $5,625.
    case 'smallBond': return { fee: 5_060 + tiered(amount, ORRICK_BOND), reviews }
    case 'installment': return { fee: 3_560 + (amount / 1000) * 1.1, reviews }
    case 'tan': return { fee: 3_750 + tiered(amount, [[10 * M, 1], [40 * M, 0.55], [Infinity, 0.45]]), reviews }
    case 'ran': return { fee: 3_750 + tiered(amount, [[10 * M, 0.75], [40 * M, 0.55], [Infinity, 0.45]]), reviews }
    case 'budget': return { fee: 3_750 + (amount / 1000) * 0.75, reviews }
  }
}

const HAWKINS_BOND: Tier[] = [[5 * M, 0.85], [10 * M, 0.65], [Infinity, 0.45]]
const HAWKINS_NOTE: Tier[] = [[5 * M, 0.5], [10 * M, 0.4], [Infinity, 0.3]]

/**
 * The present counsel's 2026 fee, and its one review charge, for a sale with an official statement. "The above calculation would be limited to a
 * maximum" of $10,000 or $5,000 is read here as the whole fee, base charge included.
 */
export function hawkins(kind: Kind, amount: number): { fee: number; reviews: number; capped: boolean } {
  const [base, tiers, most] = kind === 'bond' ? [3_000, HAWKINS_BOND, 10_000] as const
    : kind === 'smallBond' || kind === 'installment' ? [1_500, HAWKINS_BOND, 5_000] as const
    : [700, HAWKINS_NOTE, 5_000] as const
  const fee = base + tiered(amount, tiers)
  return { fee: Math.min(fee, most), reviews: kind === 'installment' || kind === 'smallBond' ? 0 : 950, capped: fee > most }
}

/** The most the financial advisor may charge, or null for a kind its price list leaves out. */
export function advisor(kind: Kind, amount: number): number | null {
  if (kind === 'ban') return 6_700 + (amount / 1000) * 0.6
  if (kind === 'bond' || kind === 'smallBond') return 9_700 + (amount / 1000) * 0.6
  return null
}

/** Interest on a note is for its months. Bonds are paid back in equal yearly payments, so the interest falls as they are. */
export function interest(kind: Kind, amount: number, rate: number, length: number): { total: number; yearly: number | null } {
  if (KINDS[kind].term === 'months') return { total: amount * rate * (length / 12), yearly: null }
  const yearly = rate === 0 ? amount / length : (amount * rate) / (1 - (1 + rate) ** -length)
  return { total: yearly * length - amount, yearly }
}

export function cost(kind: Kind, amount: number, rate: number, length: number) {
  const i = interest(kind, amount, rate, length), o = orrick(kind, amount), h = hawkins(kind, amount), a = advisor(kind, amount)
  return { interest: i.total, yearly: i.yearly, orrick: o.fee + o.reviews, hawkins: h.fee + h.reviews, capped: h.capped, advisor: a, total: i.total + o.fee + o.reviews + (a ?? 0) }
}

/** The Town Hall note, sold for a year at a time: each sale is in the "subsequent events" note of the audit for the year before it. */
export const TOWN_HALL_NOTES = [
  { sold: '2023-02-22', due: '2024-02-22', amount: 20_000_000, rate: 0.05, premium: 370_400, audit: 2022, page: 82 },
  { sold: '2024-02-21', due: '2025-02-21', amount: 20_000_000, rate: 0.04, premium: 134_800, audit: 2023, page: 81 },
  { sold: '2025-02-20', due: '2026-02-20', amount: 19_250_000, rate: 0.035, premium: 128_205, audit: 2024, page: 84 },
  { sold: AUDIT_2025.noteRenewal.issued, due: AUDIT_2025.noteRenewal.matures, amount: AUDIT_2025.noteRenewal.amount, rate: AUDIT_2025.noteRenewal.ratePct / 100, premium: AUDIT_2025.noteRenewal.premium, audit: 2025, page: AUDIT_2025.noteRenewal.page },
]
export const LAST_NOTE = TOWN_HALL_NOTES[TOWN_HALL_NOTES.length - 1]
/** A year's interest on each of the four, and the premium buyers paid above the notes' face value, which is the Town's to keep. */
export const TOWN_HALL_INTEREST = TOWN_HALL_NOTES.reduce((s, n) => s + n.amount * n.rate, 0)
export const TOWN_HALL_PREMIUM = TOWN_HALL_NOTES.reduce((s, n) => s + n.premium, 0)
