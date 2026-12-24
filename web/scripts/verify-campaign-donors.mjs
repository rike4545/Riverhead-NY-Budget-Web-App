// How /campaign-finance/ reads one person's filings, on made-up ones: who gave, whose names are shown, which gifts are flagged
// and how a year adds up (lib/campaign-record.ts, lib/campaign-donors.ts). The filings themselves come live from the State, so
// nothing in the built page can check this. The figures are the same sums etl/test_campaign_totals.py expects of the stored ones.
import { load } from './load-ts.mjs'

const { campaignRecord } = load('lib/campaign-record.ts')
const { donorList, overThousand, ruleSince, typeWord } = load('lib/campaign-donors.ts')
const { isOwnName } = load('lib/campaign-finance.ts')
let problems = 0
const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { problems++; console.error(`CAMPAIGN DONORS VERIFY FAILED: ${what}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`) } }

const official = { name: 'Pat Smith', filerIDs: [{ filerID: '1', committeeName: 'Friends of Pat Smith' }, { filerID: '2', committeeName: 'Pat Smith for Town Clerk' }] }
const row = (year, report, schedule, amount, more = {}) => ({ filer_id: '1', election_year: String(year), filing_desc: report, filing_sched_abbrev: schedule, amount: String(amount), row_count: '1', last_date: `${year}-01-01T00:00:00.000`, ...more })
const rows = [
  row(2025, 'July Periodic', 'A', 1000, { cntrbr_type_desc: 'Individual', row_count: '10', last_date: '2025-07-01T00:00:00.000' }),
  row(2025, 'July Periodic', 'N', 5000, { still_owed: '5000' }),
  row(2026, 'July Periodic', 'B', 2500, { row_count: '3', last_date: '2026-06-30T00:00:00.000' }),
  row(2026, 'July Periodic', 'G', 150),
  row(2026, 'July Periodic', 'I', 600),
  row(2026, '32-Day Pre-General', 'A', 300, { cntrbr_type_desc: 'Candidate Family Member' }),
  row(2026, '32-Day Pre-General', 'A', 200, { cntrbr_type_desc: 'Partnership including LLPs' }),
  row(2026, '32-Day Pre-General', 'C', 400, { cntrbr_type_desc: 'Union', row_count: '2', last_date: '2026-09-28T00:00:00.000' }),
  row(2026, '11-Day Pre-General', 'F', 900, { row_count: '4', r_amend: 'Y', last_date: '2026-10-19T00:00:00.000' }),
  row(2026, '11-Day Pre-General', 'M', 75),
  row(2026, '11-Day Pre-General', 'N', 10000, { still_owed: '5600', row_count: '3' }), // $10,000 borrowed, $5,600 of it still owed
]
const gift = (year, schedule, amount, name, type, more = {}) => ({ election_year: String(year), filing_sched_abbrev: schedule, org_amt: String(amount), flng_ent_name: name, cntrbr_type_desc: type, ...more })
const person = (year, amount, first, last, type = 'Individual') => ({ election_year: String(year), filing_sched_abbrev: 'A', org_amt: String(amount), flng_ent_first_name: first, flng_ent_last_name: last, cntrbr_type_desc: type })
const gifts = [
  gift(2026, 'G', 50, 'Friends Of Pat Smith'), gift(2026, 'G', 100, 'Suffolk County Example Committee'),
  gift(2025, 'A', 10, 'Suffolk County Example Committee', 'Candidate/Candidate Spouse'), // one gift under another type
  gift(2026, 'B', 800, 'EXAMPLE PAVING CORP.'), gift(2026, 'B', 400, 'Example Paving Corp'), gift(2024, 'B', 5000, 'Example Paving Corp'),
  gift(2026, 'C', 1000, 'riverhead pba inc pac', 'Political Action Committee (PAC)'), gift(2025, 'C', 250, 'Riverhead Police Benevolent Ass.', 'Political Action Committee (PAC)'),
  gift(2026, 'C', 500, 'Jane Q Public Living Trust', 'Other'), gift(2026, 'C', 60, 'Sandy Hollow LLC', 'Professional/Limited Liability Company (PLLC/LLC)', { flng_ent_add1: '1495 Roanoke Ave' }),
  gift(2026, 'A', 200, 'Example & Example LLP', 'Partnership including LLPs'),
  person(2026, 700, 'Alex', 'Neighbor'), person(2026, 600, 'ALEX', 'NEIGHBOR'), person(2025, 20, 'Sam', 'Resident'), person(2026, 90, 'Lee', 'Owner', 'Sole Proprietorship'),
  person(2025, 300, 'Robin', 'Smith', 'Candidate Family Member'), person(2025, 40, 'Jo', 'Smith', 'Candidate/Candidate Spouse'), person(2025, 1200, 'Eric', 'Scott'),
  person(2026, 1600, 'Pat', 'Smith', 'Candidate/Candidate Spouse'), person(2025, 400, 'Patricia M', 'SMITH'), // the candidate twice, once listed as an ordinary person
  person(2025, 70, 'Lou', 'Smith'), // only shares a last name
  { election_year: '2026', filing_sched_abbrev: 'A', org_amt: '99', cntrbr_type_desc: 'Unitemized' }, // small gifts, reported together
]

const { figures, years } = campaignRecord(rows, gifts, official, 2026)
same('the figures', figures, {
  raised: 4500, givers: { people: 600, family: 700, corporations: 2500, groups: 600 }, transfersIn: 100, internalTransfers: 50, inKind: 0, refunds: 75,
  lastContribution: '2026-09-28', loansReceived: 600, owed: 5600, owedReport: '2026 11-Day Pre-General', cycleRaised: 3400, cycleItems: 7,
})
same('the years', years.map((y) => [y.year, y.raised, y.gifts]), [['2026', 3400, 7], ['2025', 1000, 10]])
same('who gave, year by year', years.map((y) => Object.values(y.givers)), [[0, 300, 2500, 600], [600, 400, 0, 0]])
same('the reports of 2026, newest first, leaving out balances', years[0].reports, [
  { committee: 'Friends of Pat Smith', name: '11-Day Pre-General', amended: true, entries: 5, through: '2026-10-19' },
  { committee: 'Friends of Pat Smith', name: '32-Day Pre-General', amended: false, entries: 4, through: '2026-09-28' },
  { committee: 'Friends of Pat Smith', name: 'July Periodic', amended: false, entries: 5, through: '2026-06-30' },
])
same('no filings at all', campaignRecord([], [], official, 2026).figures.raised, 0)

const { donors, unnamed, people } = donorList(gifts, official)
same('who is named, and what each gave', donors.map((d) => [d.name, d.total]), [
  ['Example Paving Corp', 6200], ['Pat Smith', 2000], ['Riverhead PBA PAC', 1250], ['Eric Scott', 1200], ['A family trust or estate', 500], ['Robin Smith', 300], ['Example & Example LLP', 200],
  ['Suffolk County Example Committee', 110], ['Sandy Hollow LLC', 60], ['Jo Smith', 40],
])
same('everyone else, added up', unnamed, 700 + 600 + 20 + 90 + 99 + 70)
const found = JSON.stringify({ donors, people }).toLowerCase()
for (const hidden of ['neighbor', 'resident', 'owner', 'public living', 'roanoke', 'lou']) if (found.includes(hidden)) same(`a private name or address stays out of the list (${hidden})`, true, false)
same('a committee moving its own money is not a donor', donors.some((d) => d.name === 'Friends Of Pat Smith'), false)
same('project links', donors.filter((d) => d.projects.length).map((d) => [d.name, ...d.projects]), [['Eric Scott', 'scotts-pointe'], ['Sandy Hollow LLC', 'sandy-pond']])
same('the words for a donor', donors.map(typeWord), ['Corporation', 'The candidate', 'PAC', 'Person', 'Type not stated', 'Family member', 'Partnership', 'Transfer from a committee', 'LLC', 'Candidate or spouse'])
same('all the money is in the list', donors.reduce((t, d) => t + d.total, 0) + unnamed, gifts.reduce((t, g) => t + Number(g.org_amt), 0) - 50)

// The same names etl/test_campaign_totals.py tries.
for (const [who, first, last, want] of [
  ['Sean Walter', 'SEAN M', 'WALTER', true], ['Robert "Bob" Kern', 'Bob', 'Kern', true], ['Robert "Bob" Kern', 'Robert', 'Kern', true], ['Tim Hubbard', 'Timothy', 'Hubbard', true],
  ['Honorable Jerome Halpin', 'Jerome', 'Halpin', true], ['Laura Jens-Smith', 'Laura', 'Jens Smith', true], ['Frank Beyrodt Jr.', 'Frank', 'Beyrodt Jr', true],
  ['Sean Walter', 'Pat', 'Walter', false], ['Sean Walter', 'Sean', 'Walters', false], ['Frank Beyrodt Jr.', 'Frank', 'Beyrodt Sr', false], ['Frank Beyrodt Jr.', 'Frank', 'Beyrodt', false],
  ['Tim Hubbard', 'T', 'Hubbard', false], ['Tim Hubbard', undefined, undefined, false],
]) same(`whether ${first} ${last} is ${who}`, isOwnName(who, first, last), want)

// The Town's rule: more than $1,000, in the latest campaign, for the officials it covers.
const council = { group: 'board', office: 'Councilman', termStarts: '2026-01-01' }
same('the rule counts from the election that won the seat', ruleSince(council), 2025)
for (const [who, o] of Object.entries({ 'a Town Justice': { ...council, group: 'office', office: 'Town Justice' }, 'a party committee': { ...council, group: 'party' }, 'a former member': { ...council, group: 'former' }, 'someone not yet in office': { ...council, termStarts: null } })) same(`the rule does not cover ${who}`, ruleSince(o), null)
same('flagged: over $1,000 in a year since then, never $1,000 itself, and never the candidate', donors.flatMap((d) => overThousand(d, 2025).map((y) => [d.name, y.year])), [['Example Paving Corp', '2026'], ['Eric Scott', '2025']])
same('no rule, no flags', donors.flatMap((d) => overThousand(d, null)), [])
same('people over $1,000 can be counted without their names', people.filter((p) => p.some((y) => +y.year >= 2025 && y.amount > 1000)).length, 1)

if (problems) process.exitCode = 1
else console.log('Campaign donors verified: figures, years, names shown and withheld, project links and the $1,000 rule, on made-up filings.')
