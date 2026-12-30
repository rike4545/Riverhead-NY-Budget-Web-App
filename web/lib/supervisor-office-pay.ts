// The Supervisor's office roles in Riverhead and their counterparts in other
// towns, for /supervisor-office-pay/.
//
// Riverhead's 2026 schedule has five titles held by four people: the
// Supervisor, the Deputy Supervisor, a Chief of Staff who was also the Town
// Budget Officer (Resolution 2026-59; one salary, listed under Town Budget
// Officer) and resigned effective November 20, 2026 (Resolution 2026-1048),
// and a Legislative Aide listed in the salary schedule as Secretary
// (Resolution 2026-58). Riverhead's salaries come from the 2026 salary
// schedule (authorized-2026.json); the peers' from their own records, quoted in
// public/data/salary/peer-supervisor-offices.json.
//
// Towns organize these offices differently, so a "counterpart" is the title
// doing the same job, and the page says where there is none. Base salaries
// only. No imports: scripts/verify-supervisor-office-pay.mjs runs this too.

export type RoleKey = 'supervisor' | 'deputy' | 'chief' | 'budget' | 'aide'

export const ROLES: { key: RoleKey; label: string; riverheadTitle: string; what: string }[] = [
  { key: 'supervisor', label: 'Supervisor', riverheadTitle: 'Town Supervisor', what: 'The elected head of town government, its chief fiscal officer, and a voting member of the Town Board.' },
  { key: 'deputy', label: 'Deputy Supervisor', riverheadTitle: 'Deputy Town Supervisor', what: 'Acts for the Supervisor when the Supervisor is absent. Some towns make it a full-time job; others give a stipend to a part-time appointee or a Board member.' },
  { key: 'chief', label: 'Chief of Staff', riverheadTitle: 'Chief of Staff (Resolution 2026-59)', what: 'Runs the Supervisor’s office day to day. In Riverhead’s 2026 schedule the same person was the Town Budget Officer, paid one salary.' },
  { key: 'budget', label: 'Budget Officer', riverheadTitle: 'Town Budget Officer', what: 'Helps prepare the tentative budget. Under the State’s Town Law the Supervisor is the budget officer unless the Supervisor appoints someone else, so towns differ in who does this work.' },
  { key: 'aide', label: 'Legislative Aide or Secretary', riverheadTitle: 'Secretary (Legislative Aide, Resolution 2026-58)', what: 'Supports the Supervisor with correspondence, scheduling and Board business.' },
]

/**
 * primary: the title compared when a town has more than one for a role. inOffice: false when the counterpart sits outside the Supervisor's office.
 * serviceDate: the hire date, as the record prints it on the quoted line (MM/DD/YY), where the record gives one.
 */
export type PeerRole = { role: RoleKey; title: string; salary: number; prior?: Record<string, number>; quote: string; note: string; primary?: boolean; inOffice?: boolean; serviceDate?: string }
export type Peer = { town: string; censusName: string; source: { title: string; url: string; text: string; transcribed?: boolean }; roles: PeerRole[]; missing: { role: RoleKey; why: string }[] }
export type SalaryRecord = { title?: string | null; department?: string | null; annual?: number | null }

/** Riverhead's 2026 base salary for each role, from the salary schedule. The Chief of Staff and Budget Officer share one. */
export function riverheadRoles(records: SalaryRecord[]): Record<RoleKey, number | null> {
  // Titles unique to the office match on their own; "Secretary" is common, so it must be listed under the Supervisor's office.
  const office = (t: string) => records.find((r) => r.title === t && (t !== 'Secretary' || (r.department ?? '').startsWith('Supervisor')))?.annual ?? null
  const budget = office('Town Budget Officer')
  return { supervisor: office('Town Supervisor'), deputy: office('Deputy Town Supervisor'), chief: budget, budget, aide: office('Secretary') }
}

export type ComparisonCell = { town: string; titles: string[]; salary: number | null; notes: string[]; missing?: string; inOffice?: boolean; serviceDate?: string }

/** "03/17/10" as "March 17, 2010". Two-digit years above 50 are 19xx. */
export function formatServiceDate(s: string): string {
  const [m, d, y] = s.split('/').map(Number)
  const year = y < 100 ? (y > 50 ? 1900 + y : 2000 + y) : y
  return new Date(Date.UTC(year, m - 1, d)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/**
 * When each Riverhead holder started. Hire dates are from the Hire Date column of the Town's 2023 Gross Earnings
 * report (etl/data/payroll/gross-earnings-2023.csv), the latest export on file with full dates; the aide's start is
 * from Resolution 2026-58. No Town record on
 * file gives the Supervisor's start, so his is from a news report, labelled as one (SUPERVISOR_START_SOURCE).
 */
export const SUPERVISOR_START_SOURCE = {
  title: 'RiverheadLOCAL, December 31, 2025: “Pastor Jerry Halpin will be sworn in as town supervisor Thursday”',
  url: 'https://riverheadlocal.com/2025/12/31/pastor-jerry-halpin-will-be-sworn-in-as-town-supervisor-thursday-heres-whats-on-his-mind/',
}
export const RIVERHEAD_SERVICE: Record<RoleKey, string | null> = {
  supervisor: 'Sworn in January 1, 2026 (news report)',
  deputy: 'Hired January 1, 2020',
  chief: 'Hired July 5, 2022',
  budget: 'Hired July 5, 2022',
  aide: 'Term began January 1, 2026',
}

/** Who has left a role since the 2026 schedule: Resolution 2026-1048, December 1, 2026, accepts the Budget Officer's resignation. */
export const RIVERHEAD_LEFT: Partial<Record<RoleKey, string>> = { chief: 'Resigned effective November 20, 2026' }

/** The salary compared for a role: the primary title's, else the only one. */
export function peerSalary(p: Peer, role: RoleKey): PeerRole | null {
  const rs = p.roles.filter((r) => r.role === role)
  return rs.find((r) => r.primary) ?? rs[0] ?? null
}

/** One row per role: Riverhead, then each peer. Where a peer has more than one title for a role, all are listed and the primary one is compared. */
export function compare(riverhead: Record<RoleKey, number | null>, peers: Peer[]): { role: (typeof ROLES)[number]; riverhead: number | null; cells: ComparisonCell[] }[] {
  return ROLES.map((role) => ({
    role,
    riverhead: riverhead[role.key],
    cells: peers.map((p) => {
      const rs = p.roles.filter((r) => r.role === role.key)
      const miss = p.missing.find((m) => m.role === role.key)
      if (!rs.length) return { town: p.town, titles: [], salary: null, notes: [], missing: miss?.why ?? 'No counterpart in this record.' }
      const main = peerSalary(p, role.key) as PeerRole
      const others = rs.filter((r) => r !== main)
      return {
        town: p.town,
        titles: [main.title, ...others.map((r) => `${r.title} (${r.salary.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })})`)],
        salary: main.salary,
        notes: [main.note],
        inOffice: main.inOffice !== false,
        serviceDate: main.serviceDate,
      }
    }),
  }))
}

/** Percent difference of Riverhead from a peer: −27 means Riverhead is 27% lower. */
export const percentFrom = (riverhead: number, peer: number) => Math.round(((riverhead - peer) / peer) * 1000) / 10
