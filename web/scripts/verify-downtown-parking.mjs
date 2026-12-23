// /downtown-parking/ (lib/downtown-parking.ts).
// - the lots, prices, season, tickets and costs are the ones in the draft plan's own text
//   (etl/data/downtown-parking/parking-plan-2026-12-17.txt), and every stay costs what its table says;
// - the 2018 count, the 2022 memo, the September projections, the consultant's contract, the 2024 and
//   2025 trial, State law and the nearby villages match the excerpts in records.txt;
// - the revenue table is rebuilt here from the two versions' spaces, days and hours;
// - the resolutions the page names were adopted, and the request for proposals was withdrawn;
// - the hotel's lease, the two-hour limits and the Town's answer on the garage are in the Town's records;
// - the parking district's savings, tax and spending are rebuilt from the filed report and the budget;
// - every source is linked, on a known domain, with no email address;
// - the built page says the Board took no vote, and that the suggestions are this site's.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as p from '../lib/downtown-parking.ts'

const root = process.cwd()
const fail = (m) => { console.error(`DOWNTOWN PARKING VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const whole = (n) => n.toLocaleString('en-US')
const says = (text, where, ...lines) => { for (const s of lines) if (!text.includes(squash(s))) fail(`${where} does not say "${s}"`) }
/** A figure in the text as a whole number, so 25 can't pass inside 2025 or $125. */
const has = (text, n) => new RegExp(`(?<![\\d,.])${String(n).replace(/[.$]/g, '\\$&')}(?![\\d,]|\\.\\d)`).test(text)

// ── The draft plan (its text is in columns, so some phrases break across them) ────────────────────────────────────────────────────────────
const raw = read('../etl/data/downtown-parking/parking-plan-2026-12-17.txt')
const plan = squash(raw)
const listed = [...raw.matchAll(/^(\d+) - (.+?) - (\d+)$/gm)].map((m) => ({ n: +m[1], name: m[2], spaces: +m[3] }))
if (listed.length !== 13) fail(`the kept list of lots has ${listed.length} lots`)
const plain = (s) => s.toLowerCase().replace(/^main and union lot$/, 'main and union').replace(/two-hour/, '2 hour').replace(/\s+/g, ' ')
for (const l of p.LOTS) {
  const k = listed.find((x) => x.n === l.n)
  if (!k || k.spaces !== l.spaces || k.name.toLowerCase() !== plain(l.name)) fail(`Lot ${l.n} is "${l.name}" with ${l.spaces} spaces, and the plan lists ${JSON.stringify(k)}`)
}
const permits = Object.fromEntries(p.LOTS.filter((l) => l.permits).map((l) => [l.n, l.permits]))
says(plan, 'the plan', `Paid Core - ${p.paidSpaces} Interior spaces`, `Core Perimeter Permits - ${p.permitSpaces} Spaces`, `(Lot 1: ${permits[1]} | Lot 2: ${permits[2]} | Lot 4: ${permits[4]})`,
  `Free Municipal Lots - ${p.spacesOf('free')} Spaces`, `Shared Overflow - ${p.spacesOf('shared')} Spaces`, `On-Street Curb - ${p.CURB.spaces} Spaces`, `Total spaces ${whole(p.mappedSpaces)}`,
  '2-hour shopper limits (Lots 5 & 6)', 'Free evening, weekend, and major event overflow capacity', 'Free 1-hour & 15 minute Main Street quick-turnover spaces',
  `*${whole(p.DOWNTOWN_SPACES)} Spaces: Current system-wide`, 'Thu-Sun 12-9 PM; first 30 mins free, $1/hr (hrs 1-3), $2/hr (4+ hrs)', 'First 30 Minutes FREE', '(1x daily per plate)', 'Seasonally expected April 1 through October 30th',
  `Permits ($${p.PRICE.permit}/yr)`, `Out of 3,500`, `(and ${p.TICKETS.downtown} downtown)`, 'from Jan-Oct 2025', `<${p.TICKETS.overtimeUnder} were issued for`, `$${p.COSTS.helpersPerEvening} / Evening (2 Students)`, `$${p.COSTS.helpersPerWeek} / Week (Thu-Sun)`, `$${p.WAGE.helpers}.00/hr per ambassador`,
  `Minimum investment in physical kiosks are $${whole(p.COSTS.kiosk)} per`, `${p.VALET.spaces} - dedicated valet spaces`, 'parking garage opens (projected Fall Page 2030)', 'processing fees paid by user', 'can be adjusted "at', 'Handicap spaces remain 100% free', 'with zero time limits as well as any', 'valid NYS handicap permit',
  'reinvestment reports every 90', 'Faded striping', 'missing crosswalks', 'confusing signs', '"at will"')
if (!plan.includes('Occupancy Split') || !plan.includes('58% vs 85%+')) fail('the plan no longer gives 58% and 85%')
if (/retention|privacy|public hearing/i.test(plan)) fail('the plan mentions privacy, retention or a hearing, so the page can no longer say it does not')
if (p.TICKETS.townwide !== 3500 || p.permitSpaces + p.paidSpaces !== p.spacesOf('paid')) fail('the paid lots do not add up')
// Its table of what drivers would pay: "1 Hour, 30 mins ... $1.00".
const table = raw.slice(raw.indexOf('Driver Cost Examples'), raw.indexOf('Official Town Branding'))
const priced = [[1.5, 1], [2.5, 2], [3.5, 3], [4.5, 5], [5.5, 7]]
for (const [h, cost] of priced) {
  const row = squash(table.slice(table.indexOf(`${Math.floor(h)} Hour`), table.indexOf(`${Math.floor(h)} Hour`) + 260))
  if (!row.startsWith(`${Math.floor(h)} Hour${h > 2 ? 's' : ''}, 30 mins`) || !row.includes(`$${cost}.00`)) fail(`the plan's table does not price ${h} hours at $${cost}`)
  if (p.visitCost(h) !== cost) fail(`${h} hours costs $${p.visitCost(h)} on the page and $${cost} in the plan`)
  if (p.visit({ lot: 1, when: 'thufri', stay: h, permit: false }).head !== `$${cost}, plus a fee`) fail(`the tool misprices ${h} hours`)
}
if (JSON.stringify(p.STAYS) !== JSON.stringify([0.5, ...priced.map(([h]) => h)])) fail('the tool offers a stay the plan does not price')
for (const l of p.LOTS) for (const w of p.WHEN) for (const stay of p.STAYS) {
  const a = p.visit({ lot: l.n, when: w.id, stay, permit: false })
  if (/^\$/.test(a.head) !== (l.kind === 'paid' && w.charged && stay > 0.5)) fail(`Lot ${l.n}, ${w.label}, ${stay} hours: the tool says ${a.head}`)
  if (p.visit({ lot: l.n, when: w.id, stay, permit: true }).head !== 'Free') fail('a State permit does not park free in the tool')
}

// ── The other records ─────────────────────────────────────────────────────────
const records = read('../etl/data/downtown-parking/records.txt')
const part = (name) => { const i = records.indexOf(`\n${name}`); if (i < 0) { fail(`records.txt has no ${name} part`); return '' } const rest = records.slice(i + 1); const end = rest.search(/\n\n[A-Z][A-Z0-9 ,']{8}/); return squash(end < 0 ? rest : rest.slice(0, end)) }
const study = part('STRATEGIC PARKING PLAN')
says(study, 'the 2020 study', `parking demand: ${p.COUNT_2018.map((c) => `${c.hour === 'Noon' ? '12pm' : c.hour.replace(' a.m.', 'am').replace(' p.m.', 'pm')} ${c.share}%`).join(', ')}.`, 'completed on Wednesday, July 17, 2018 between the hours of 9:00 am and 6:00 pm',
  'recorded was 58% at 10:00am', `reaches an ${p.FULL}% occupancy rate, meaning that 10% to 15% of spaces are not occupied`, 'Lots K, L and I are 86 - 100% +, and Lot V is 0 - 50%', 'Parking meters were removed due to lack of demand and enforcement', 'a minimum of six (6) months', 'Distribute a survey to merchants',
  'extend the hours of enforcement to 8:30pm', 'Bi-annual utilization counts', '(summer and winter)', 'lists 15 steps', 'None is to charge for parking')
const memo = part('PARKING GENERATION AND ANALYSIS')
says(memo, 'the 2022 memo', `a total of ${whole(p.MEMO_2022.spaces)} spaces`, `Parking to be Removed ${p.MEMO_2022.removed}`, `Total Parking Spaces ${whole(p.MEMO_2022.spaces - p.MEMO_2022.removed)}`, '647 spaces')
if (p.MEMO_2022.spaces - p.MEMO_2022.removed !== p.DOWNTOWN_SPACES) fail('the memo and the draft no longer give the same number of spaces')
const sept = part('SEPTEMBER 10, 2026 WORK SESSION')
says(sept, 'the September projections', `${p.SEPTEMBER.spaces} spaces`, `(${p.SEPTEMBER.days} days / 26 weeks)`, `(${p.SEPTEMBER.hours} hours/day)`, `= ${whole(p.septemberHours)} potential`, 'talking points only', 'Overall peak system-wide occupancy reached 58% at 10:00 AM')
for (const r of p.SEPTEMBER.rates) for (const s of p.SEPTEMBER.shares) { const n = whole(p.septemberHours * s * r); if (!sept.includes(`$${n}`) && !sept.includes(`$${n.replace(',', '.')}`)) fail(`the September packet has no $${n}`) }
let days = 0
for (let d = new Date(`${p.SEASON.start}T12:00:00Z`); d <= new Date(`${p.SEASON.end}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) if (['Thu', 'Fri', 'Sat', 'Sun'].includes(d.toUTCString().slice(0, 3))) days++
if (days !== p.chargingDays || p.decemberHours !== 502 * 9 * days) fail(`the season has ${days} charging days`)
const agreement = part('RESOLUTION 2024-353')
says(agreement, 'the 2024 agreement', '$140 per hour')
if ([...agreement.matchAll(/maximum fee of \$([\d,]+)/g)].reduce((n, m) => n + +m[1].replace(/,/g, ''), 0) !== p.COSTS.consultant2024) fail('the 2024 agreement’s fees do not add up to the page’s figure')
says(part('RESOLUTION 2026-525'), 'the 2026 extension', `shall not exceed $${whole(p.COSTS.consultant2026)}.00`, 'Revenue Modeling with projections', 'and ultimately a paid parking system for the downtown area')
says(part('RESOLUTION 2025-202'), 'the 2025 trial agreement', 'three (3) month trial period', '$0.35 minimum')
says(part('LETTER FROM THE BUSINESS'), 'the September 4 letter', 'Clearly designated parking for downtown residents and employees who require parking for periods longer than two hours')
says(part('NEW YORK TOWN LAW'), 'Town Law', 'The town board may fix reasonable charges for the use of such public parking places')
says(part('NEW YORK LABOR LAW'), 'Labor Law', '(m) by a federal, state or municipal government or political subdivision thereof')
says(part('NEW YORK STATE MINIMUM WAGE'), 'the State', `$${p.WAGE.minimum}.00 per hour in New York City, Long Island, and Westchester County`)
says(part('VILLAGE OF GREENPORT'), 'Greenport', 'ParkMobile retains 15%', 'calling the toll-free number')
says(part('VILLAGE OF PORT JEFFERSON'), 'Port Jefferson', 'park free in Village lots', 'coins or credit cards')
const news = part('WHAT THE NEWS REPORTED')
says(news, 'the news', 'did not adopt the plan or set a public hearing', `"about ${p.WORKERS}."`, 'vehemently opposed', 'slid right back to where it was', "We don't have actual numbers", 'opened up spaces for restaurant customers', `startup cost will be $${whole(p.COSTS.handhelds)}`, '35 cent', 'about $104,000', '$165,000', '$2 an hour', '$3 an hour on weekends', 'used to cost $1 an hour', 'at least 20%')

// ── The Town's own records ────────────────────────────────────────────────────
const result = (date, number) => JSON.parse(read(`public/data/meetings/${date}.json`)).resolutions.find((r) => r.number === number)
for (const [date, number, title] of [['2025-02-19', '2025-202', /HonkMobile/i], ['2026-05-20', '2026-525', /Parking and Mobility Consultants/i], ['2026-07-21', '2026-708', /Parking Time Limited/i]]) {
  const r = result(date, number)
  if (!r?.adopted || !title.test(r.title)) fail(`Resolution ${number} was not adopted on ${date} as the page says`)
}
const minutes = (f) => squash(read(`../etl/data/meetings/${f}`))
says(minutes('2026-06-10-vote-packet.txt'), 'the hotel staff report', 'leased (by and through Parking District No. 1) to the Master Developer in the rear (north) of The Suffolk Theater')
const limits = minutes('2026-07-21-vote-packet.txt')
says(limits, 'the July 21 packet', 'between the hours of 9:00 a.m. and 5:30 p.m., except Sundays and holidays', 'Peconic River parking lot', 'Roanoke Avenue parking lot', 'limit parking time to two hours in the 30 parking stalls', 'between the hours of 8:00 a.m. and 11:00 p.m.')
const spoken = JSON.parse(read('public/data/transcripts/2026-07-21.json'))
const at = +(p.SOURCES.garage.url.match(/#t=(\d+)$/)?.[1] ?? 0)
if (!p.SOURCES.garage.url.startsWith(spoken.video)) fail('the garage link is not that meeting’s video')
says(squash(spoken.segments.filter((s) => (s[0] ?? s.start) >= at - 5 && (s[0] ?? s.start) <= at + 40).map((s) => s[2] ?? s.text).join(' ')), 'the July 21 transcript', 'working towards parking enforcement and paid parking', 'fund the balance of the cost of that parking garage from anticipated revenue from those fees')

// ── The parking district's money ──────────────────────────────────────────────
const fund = JSON.parse(read('public/data/afr/2025.json')).funds.find((f) => f.code === 'ST')
const line = (a) => JSON.parse(read('public/data/budget-supplement/line-history.json')).accounts.find((x) => x.account === a)
const budget = JSON.parse(read('public/data/budget-2027-preliminary-lines.json')).lines.filter((l) => l.fund === 'ST1')
const sum = (rows) => rows.reduce((n, l) => n + l.preliminary, 0)
const spending = sum(budget.filter((l) => l.kind === 'expenditure')), tax = sum(budget.filter((l) => l.account.startsWith('ST1-1001-')))
if (spending !== sum(budget.filter((l) => l.kind === 'revenue')) || tax / spending < 0.95) fail('downtown property owners no longer pay almost all of the district’s budget')
const work = line('ST1-5-5650-400-000-00000')

// ── Links ─────────────────────────────────────────────────────────────────────
const domains = ['townofriverheadny.gov', 'civicclerk.com', 'azureedge.net', 'riverheadlocal.com', 'suffolktimes.timesreview.com', 'longisland.news12.com', 'villageofgreenport.gov', 'portjeff.com', 'governor.ny.gov', 'newyork.public.law']
for (const s of Object.values(p.SOURCES)) {
  const host = new URL(s.url).hostname
  if (!domains.some((d) => host === d || host.endsWith(`.${d}`))) fail(`link to an unexpected domain: ${s.url}`)
}
for (const id of [12358, 3972, 11919, 8600, 12366]) if (!records.includes(`fileId=${id},`) || !Object.values(p.SOURCES).some((s) => s.url.includes(`fileId=${id},`))) fail(`packet ${id} is not both kept and linked`)
if (!raw.includes(p.SOURCES.plan.url)) fail('the kept plan names another packet')
for (const k of ['study', 'memo', 'townLaw', 'laborLaw', 'wage', 'greenport', 'greenportJune', 'greenportJuly', 'portJefferson', 'news12', 'december', 'september', 'july', 'trialPlan', 'trialDelay']) if (!records.includes(p.SOURCES[k].url)) fail(`records.txt does not name the ${k} source's address`)
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(read('lib/downtown-parking.ts') + read('app/downtown-parking/page.tsx') + records + raw)) fail('the page or its records contain an email address')
if (!JSON.parse(read('../etl/data/agent-topics.json')).topics.some((t) => t.pages.includes('/downtown-parking/'))) fail('etl/data/agent-topics.json has no topic for /downtown-parking/')

// ── The built page ────────────────────────────────────────────────────────────
const out = join(root, 'out/downtown-parking/index.html')
if (!existsSync(out)) fail('out/downtown-parking/index.html was not built')
else {
  const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '')
  const text = squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<')).replace(/ ([.,;:)])/g, '$1').replace(/\( /g, '(')
  for (const s of Object.values(p.SOURCES)) if (!html.includes(`href="${s.url}"`)) fail(`the page does not link ${s.url}`)
  says(text, 'the page', 'It took no vote and set no public hearing.', "These steps are this site's suggestions. The Town has not adopted them.", "This site's view: the goal is sound, but the draft isn't ready to adopt.",
    `The draft would charge for ${p.paidSpaces} spaces`, "That column is this site's arithmetic.", `${usd(fund.fundBalance['2025'])} saved at the end of 2025. It spent ${usd(fund.expenditures['2025'])} that year.`, `${usd(tax)} in tax from downtown property owners for 2027, toward a budget of ${usd(spending)}.`,
    `${usd(work.adopted['2025'])} budgeted for contracted work in 2025. It used ${usd(work.actual['2025'])}.`, `hold ${p.allDaySpaces} cars`, `about ${usd(Math.round((p.COSTS.helpersPerEvening * days) / 100) * 100)} a season`)
  for (const s of p.SEPTEMBER.shares) {
    for (const r of p.SEPTEMBER.rates) if (!has(text, usd(p.septemberHours * s * r))) fail(`the revenue table has no ${usd(p.septemberHours * s * r)}`)
    const n = usd(Math.round((502 * 9 * days * s) / 1000) * 1000)
    if (!text.includes(`about ${n}`)) fail(`the revenue table has no December figure of ${n}`)
  }
  const label = squash(html.match(/aria-label="(In 2018, downtown was busiest[^"]*)"/)?.[1] ?? '')
  for (const c of p.COUNT_2018) if (!label.includes(`${c.hour}: ${c.share}%`)) fail(`the 2018 chart does not show ${c.share}% at ${c.hour}`)
  if (!process.exitCode) console.log(`Downtown parking: ${p.LOTS.length} lots, ${priced.length} prices, ${days} charging days and the parking district's money match the Town's records, and the page links all ${Object.keys(p.SOURCES).length} sources.`)
}
