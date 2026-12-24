// /campaign-finance/ shows each committee's 2026 General Election reports (the
// 32-Day and 11-Day Pre-General and the 27-Day Post-General) from the stored
// copy etl/build_campaign_reports.py writes. This checks that copy and the
// built page:
//   - the file names the November 3, 2026 election and the three reports, and
//     covers every committee on the page;
//   - each row is one committee, report and schedule;
//   - the page shows each report, the 11-Day report's other filing name, and,
//     for every committee with itemized activity, its committee name and its
//     contributions (Schedules A to C) and spending (Schedule F), worked out
//     here from the rows independently of the page's own code;
//   - every committee's stored figures add up, with the split by who gave, and the
//     table that compares them shows each one.
// campaign-checks.mjs opens each person's panel in a browser and reads theirs there.
// Transactions dated after a report's period are reported as warnings: they are
// the State's data, not this site's, and must not stop a deploy.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const fail = (message) => { console.error(`CAMPAIGN REPORTS VERIFY FAILED: ${message}`); process.exitCode = 1 }
const read = (p) => JSON.parse(readFileSync(join(process.cwd(), p), 'utf8'))

const store = read('public/data/campaign-finance-2026-general.json')
// Hand-typed facts and the figures the data refresh builds live in separate files (lib/campaign-officials.ts joins them).
const factsFile = read('public/data/campaign-finance.json')
const totalsFile = read('public/data/campaign-finance-totals.json')
// Terms come from office-terms.json; verify-campaign-filers.mjs checks who is on the page.
const { terms } = read('public/data/office-terms.json')
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
const boardNow = terms.filter((t) => ['supervisor', 'council'].includes(t.office) && t.starts <= today && today <= t.ends)
const officials = factsFile.officials.filter((o) => o.filerIDs.length > 0)

const REPORTS = { '32-Day Pre-General': '2026-09-28', '11-Day Pre-General': '2026-10-19', '27-Day Post-General': '2026-11-26' }
if (store.election?.date !== '2026-11-03' || store.election?.electionYear !== '2026') fail('the stored file does not name the November 3, 2026 General Election')
if (JSON.stringify(store.reports) !== JSON.stringify(Object.keys(REPORTS))) fail(`the stored reports are ${JSON.stringify(store.reports)}`)
if (!/^\d{4}-\d{2}-\d{2}$/.test(store.fetchedOn ?? '')) fail('the stored file has no fetchedOn date')

const ids = [...new Set(officials.flatMap((o) => o.filerIDs.map((f) => f.filerID)))].sort((a, b) => a - b)
if (JSON.stringify(ids) !== JSON.stringify(store.filerIDs)) fail('the stored file does not cover the same committees as campaign-finance.json')

const seen = new Set()
for (const r of store.rows) {
  const key = `${r.filerID}|${r.report}|${r.schedule}|${r.amended}`
  if (seen.has(key)) fail(`duplicate row ${key}`)
  seen.add(key)
  if (!(r.report in REPORTS)) fail(`row for an unknown report ${r.report}`)
  if (!ids.includes(r.filerID)) fail(`row for a committee not on the page, ${r.filerID}`)
  if (!(typeof r.amount === 'number' && Number.isFinite(r.amount)) || !(r.rows > 0)) fail(`bad amount or count in ${key}`)
  if (r.schedule !== 'N' && r.lastDate && r.lastDate > REPORTS[r.report]) {
    console.warn(`campaign reports: ${key} has a transaction dated ${r.lastDate}, after the report's period ends ${REPORTS[r.report]}`)
  }
}

const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const committee = Object.fromEntries(officials.flatMap((o) => o.filerIDs.map((f) => [f.filerID, f.committeeName])))
const sum = (rows, schedules) => Math.round(rows.filter((r) => schedules.includes(r.schedule)).reduce((s, r) => s + r.amount, 0) * 100) / 100

const built = join(process.cwd(), 'out', 'campaign-finance', 'index.html')
let checked = 0
if (!existsSync(built)) fail('out/campaign-finance/index.html is missing; run the build first')
else {
  const html = readFileSync(built, 'utf8').replace(/<!-- -->/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")
  for (const text of ['The reports filed around the election, committee by committee', '2026 General 11/03/2026 11-Day', 'Election Law §14-108', ...Object.keys(REPORTS).map((r) => `${r} report`)]) {
    if (!html.includes(text)) fail(`the built page is missing “${text}”`)
  }
  // The schedules explainer quotes the State's schedule names exactly as the open data prints them.
  for (const name of ['Monetary Contributions Received From Ind. & Part.', 'Monetary Contributions Received From Corporation',
    'Monetary Contributions Received From All Other', 'In-Kind (Non-Monetary) Contributions Received', 'LLCs/Partnership/Subcontractor']) {
    if (!html.includes(name)) fail(`the schedules explainer does not quote the schedule name “${name}”`)
  }
  // The figures stay out of the hand-typed file, and every committee is in the summary table.
  for (const o of factsFile.officials.filter((x) => x.filerIDs.length === 0)) if (totalsFile.committees[o.name]) fail(`${o.name} has no committee but has totals`)
  for (const o of officials) {
    const typed = Object.keys(o).filter((k) => ['raised', 'owed', 'givers', 'figures'].includes(k) || k.startsWith('seed'))
    if (typed.length) fail(`${o.name}: campaign-finance.json holds figures (${typed.join(', ')}); they belong in campaign-finance-totals.json`)
    const t = totalsFile.committees[o.name]
    if (!t) { fail(`${o.name}: no totals in campaign-finance-totals.json; run etl/build_campaign_totals.py`); continue }
    if (t.filerIDs.join() !== o.filerIDs.map((f) => f.filerID).join()) fail(`${o.name}: the totals cover filer IDs ${t.filerIDs.join(', ')}, not the committees listed`)
    const given = ['people', 'family', 'corporations', 'groups'].map((k) => t.givers?.[k])
    if (given.some((n) => typeof n !== 'number')) { fail(`${o.name}: who gave is missing from the stored totals; run etl/build_campaign_totals.py`); continue }
    if (Math.abs(given.reduce((a, b) => a + b, 0) - t.directContributions) > 0.02) fail(`${o.name}: who gave adds up to ${given.reduce((a, b) => a + b, 0)}, not the contributions, ${t.directContributions}`)
    if (Math.abs(t.directContributions + t.transfersIn - t.raised) > 0.02) fail(`${o.name}: stored total raised ${t.raised} is not contributions plus transfers`)
  }
  const table = html.slice(html.indexOf('id="at-a-glance"'), html.indexOf('id="open-committees"'))
  if (!table.includes('Compare every committee')) fail('the page has no table that compares every committee')
  for (const o of officials) {
    const at = table.indexOf(`${o.name.replace(/^Honorable /, '')}<`), row = table.slice(at, table.indexOf('</tr>', at)), t = totalsFile.committees[o.name]
    if (at < 0) { fail(`the table does not list ${o.name}`); continue }
    for (const figure of [t.raised, t.cycleRaised, t.refunds, t.loansReceived, t.owed]) if (!row.includes(`>${figure > 0 ? usd(figure) : '$0'}<`)) fail(`${o.name}'s row does not show ${usd(figure)}`)
  }
  // Who gave leads the page: the first person's panel is in the built page, with every group that gave them something.
  const first = officials[0], lead = totalsFile.committees[first.name], panel = html.slice(html.indexOf('class="cf-panel"'), html.indexOf('data-unofficial-result'))
  for (const figure of [lead.raised, ...Object.values(lead.givers), lead.transfersIn, lead.cycleRaised, lead.owed, lead.refunds].filter((n) => n > 0)) if (!panel.includes(usd(figure))) fail(`${first.name}'s panel does not show ${usd(figure)}`)
  // The 2026 reports name every official whose committee filed them, whatever their next election.
  const ballot = html.slice(html.indexOf('On the ballot from this page:'), html.indexOf('On the ballot from this page:') + 200)
  if (!/^On the ballot from this page: Jerome Halpin and Kenneth Rothwell\./.test(ballot)) fail(`the 2026 reports do not name just Halpin and Rothwell as on the ballot: “${ballot.slice(0, 90)}…”`)
  // Terms: a next term still waiting on certification says so in the panel. The browser check reads the other panels.
  for (const next of terms.filter((t) => boardNow.some((n) => n.last === t.last) && t.last === first.last && t.starts > today)) {
    if (!html.includes('Next term:')) fail(`${next.name}'s panel does not show the next term`)
    if (next.unofficial && !html.includes('unofficial result, not yet certified')) fail(`${next.name}'s next term is not labelled unofficial`)
  }
  // The November 3, 2026 Supervisor result is shown beside the money, labelled unofficial until the County certifies it.
  const race = html.slice(html.indexOf('data-unofficial-result'), html.indexOf('id="general-2026-reports"'))
  for (const text of ['The 2026 Supervisor race', 'unofficial count', '6,779', '6,152', 'are not certified']) if (!race.includes(text)) fail(`the Supervisor race does not say “${text}”`)
  for (const last of ['Halpin', 'Rothwell']) { const o = officials.find((x) => x.last === last); if (!race.includes(usd(totalsFile.committees[o.name].cycleRaised))) fail(`the Supervisor race does not show what ${last} raised`) }
  // The limits are the County's 2026 index for the Town of Riverhead, not the 2025 index or the Business Council's 2022 figures.
  for (const figure of ['$1,219.30', '$6,096.50', '$1,685.75', '$2,148.50', 'Campaign Contribution Limit Index for 2026']) {
    if (!html.includes(figure)) fail(`the contribution limits section does not show “${figure}” from the County's 2026 index`)
  }
  for (const stale of ['counted once, where it was first raised', 'who’s funding the Town Board', 'Avg. donation / donor', 'Currently outstanding', '>Passed<', '$1,109.30', '$1,688.75', 'Business Council of New York State', 'Refresh from NY Open Data', 'Threshold exceeded', 'Every committee at a glance']) {
    if (html.includes(stale)) fail(`the built page still says “${stale.replace(/[<>]/g, '')}”`)
  }
  const reports = html.slice(html.indexOf('id="general-2026-reports"'))
  for (const report of Object.keys(REPORTS)) {
    const start = reports.indexOf(`${report} report`)
    const next = Object.keys(REPORTS).map((r) => reports.indexOf(`${r} report`)).filter((i) => i > start).sort((a, b) => a - b)[0] ?? reports.indexOf('Contributions are Schedules A to C')
    const section = reports.slice(start, next)
    for (const filer of [...new Set(store.rows.filter((r) => r.report === report).map((r) => r.filerID))]) {
      const rows = store.rows.filter((r) => r.report === report && r.filerID === filer)
      const row = section.slice(section.indexOf(committee[filer]))
      if (!section.includes(committee[filer])) { fail(`the ${report} table has no row for ${committee[filer]}`); continue }
      const cells = row.slice(0, row.indexOf('</tr>'))
      for (const [what, schedules] of [['contributions', ['A', 'B', 'C']], ['spending', ['F']]]) {
        if (!cells.includes(usd(sum(rows, schedules)))) fail(`the ${report} row for ${committee[filer]} does not show ${what} of ${usd(sum(rows, schedules))}`)
      }
      checked += 1
    }
  }
}

if (!process.exitCode) {
  const eleven = new Set(store.rows.filter((r) => r.report === '11-Day Pre-General').map((r) => r.filerID)).size
  console.log(`campaign reports: ${store.rows.length} rows from data.ny.gov (${store.fetchedOn}); ${checked} committee reports on the page, ${eleven} in the 11-Day Pre-General`)
}
