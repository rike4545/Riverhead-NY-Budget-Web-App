// Borrowing the Board has approved that was not in long-term bonds at the end of 2026, for /capital-debt/.
//
// From the Town's own Schedule A, "Authorized And Unissued Debt", in the draft agenda packet for January 5, 2027 (page 228;
// etl/data/capital-projects/draft-packet-2027-01-05-debt.txt). The Town prints no total. scripts/verify-capital-debt.mjs reads the
// schedule again, adds it up, and ties it to the 2025 audit: the audited balance, plus what the Board approved in 2026, less
// what it paid on its two notes.

import { AUDIT_2025 } from './audits'
import { debtIssues } from './debt-profile'

export type Use = 'biosolids' | 'townHall' | 'water' | 'ambulance' | 'court' | 'highway' | 'parking'
export type Unissued = { authorized: string; purpose: string; resolution: string; expires: number; amount: number; counsel: 'Orrick' | 'Hawkins'; use: Use }

export const PACKET = { event: 6446, file: 12718, published: '2026-12-30', schedulePage: 228 }
export const packetUrl = `https://riverheadny.portal.civicclerk.com/event/${PACKET.event}/files/agenda/${PACKET.file}`

export const UNISSUED: Unissued[] = [
  { authorized: '2019-03-19', purpose: 'Plant #5 Manganese Removal', resolution: '2019-209', expires: 2029, amount: 2_772_772, counsel: 'Orrick', use: 'water' },
  { authorized: '2019-05-07', purpose: 'Test Well Program', resolution: '2019-352', expires: 2029, amount: 74_969, counsel: 'Orrick', use: 'water' },
  { authorized: '2019-05-07', purpose: 'Plant 4 Rehab', resolution: '2019-352', expires: 2029, amount: 113_903, counsel: 'Orrick', use: 'water' },
  { authorized: '2019-05-07', purpose: 'Well #2A and Plant Rehab', resolution: '2019-352', expires: 2029, amount: 4_000, counsel: 'Orrick', use: 'water' },
  { authorized: '2020-12-01', purpose: 'Water District Plant 10 Storage Tank', resolution: '2020-621', expires: 2030, amount: 186_387, counsel: 'Orrick', use: 'water' },
  { authorized: '2021-04-06', purpose: 'Parking District Parking Lots', resolution: '2021-201', expires: 2031, amount: 76_886, counsel: 'Orrick', use: 'parking' },
  { authorized: '2021-10-19', purpose: 'PFOS at Well 5-1 (Water Project List #11A)', resolution: '2021-652', expires: 2031, amount: 1_316_000, counsel: 'Orrick', use: 'water' },
  { authorized: '2021-10-19', purpose: 'Rehab of Route 58 Elevated Storage Tank', resolution: '2021-652', expires: 2031, amount: 280_000, counsel: 'Orrick', use: 'water' },
  { authorized: '2021-10-19', purpose: 'Increase and Improvements of the Water District', resolution: '2021-652', expires: 2031, amount: 890_000, counsel: 'Orrick', use: 'water' },
  { authorized: '2022-05-18', purpose: 'Class A Biosolids Facility', resolution: '2022-385', expires: 2032, amount: 10_500_000, counsel: 'Orrick', use: 'biosolids' },
  { authorized: '2022-08-02', purpose: '4-6 West Second Street Purchase (BAN)', resolution: '2022-548', expires: 2032, amount: 18_500_000, counsel: 'Orrick', use: 'townHall' },
  { authorized: '2024-06-04', purpose: 'Class A Biosolids Facility-amended bond authorization', resolution: '2024-552', expires: 2032, amount: 8_150_000, counsel: 'Orrick', use: 'biosolids' },
  { authorized: '2024-07-02', purpose: 'Wellhead treatment for removal of PFA at Well 5-2A', resolution: '2024-629', expires: 2034, amount: 2_260_000, counsel: 'Hawkins', use: 'water' },
  { authorized: '2025-03-18', purpose: 'Rehab of electrical systems at Plant 7', resolution: '2025-273', expires: 2035, amount: 2_350_000, counsel: 'Hawkins', use: 'water' },
  { authorized: '2025-10-07', purpose: 'Improvements to 200 Howell Ave for Town Justice Court', resolution: '2025-856', expires: 2035, amount: 6_500_000, counsel: 'Hawkins', use: 'court' },
  { authorized: '2026-04-07', purpose: 'Construction of a New Highway Barn in Wading River', resolution: '2026-357', expires: 2036, amount: 1_880_000, counsel: 'Hawkins', use: 'highway' },
  { authorized: '2026-05-20', purpose: 'Class A Biosolids Facility-amended bond authorization', resolution: '2026-472', expires: 2036, amount: 2_476_840, counsel: 'Orrick', use: 'biosolids' },
  { authorized: '2026-09-01', purpose: 'Ambulance Building Project', resolution: '2026-833', expires: 2036, amount: 8_100_000, counsel: 'Hawkins', use: 'ambulance' },
]

const sum = (rows: Unissued[]) => rows.reduce((s, r) => s + r.amount, 0)
export const byUse = (use: Use) => sum(UNISSUED.filter((r) => r.use === use))
export const UNISSUED_TOTAL = sum(UNISSUED)
/** What has not been borrowed in any form: the Town Hall money already is, on a note. */
export const NOT_BORROWED = UNISSUED_TOTAL - byUse('townHall')

/** From the audited balance to this one. A note stays on the list until it is paid, because the bonds behind it were never sold. */
const noteAt2025 = (purpose: string) => debtIssues.find((d) => d.kind === 'ban' && d.purpose.includes(purpose))!.outstanding
export const TIES = {
  audited: AUDIT_2025.debtLimit.authorizedUnissued,
  approved2026: sum(UNISSUED.filter((r) => r.authorized.startsWith('2026'))),
  paid2026: { townHall: noteAt2025('Town Hall') - byUse('townHall'), townSquare: noteAt2025('Town Square') },
}
if (TIES.audited + TIES.approved2026 - TIES.paid2026.townHall - TIES.paid2026.townSquare !== UNISSUED_TOTAL) throw new Error('unissued-debt: the schedule no longer ties to the 2025 audit')

/** The same balance at each year's end, from the audits. The 2021 audit is on file only as a scan this site can't read. */
export const EARLIER = [
  { year: 2019, amount: 19_877_188 },
  { year: 2020, amount: 28_208_509 },
  { year: 2022, amount: 27_059_509 },
  { year: 2023, amount: 57_059_509 },
  { year: 2024, amount: 49_924_917 },
  { year: 2025, amount: 57_449_917 },
]
