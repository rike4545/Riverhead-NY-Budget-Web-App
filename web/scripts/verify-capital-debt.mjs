// /capital-debt/'s 2027 section sets what the 2027 Tentative budgets for debt
// beside the 2025 Annual Financial Report's repayment schedule, and its
// "since" list adds the September 1, 2026 ambulance bond resolution. This
// re-derives the budget's debt lines from the 2027 Budget Supplement and the
// resolution's figures from the meeting's fiscal-impact record, then holds the
// built page to them.
//
// It also reads the Town's list of approved borrowing that isn't in bonds yet
// again (Schedule A in the January 5, 2027 draft packet), adds it up, and ties
// it to the 2025 audit; and it reads both law firms' price lists, the financial
// advisor's and the audits' note sales, and works out the page's costs again.

import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'

const root = resolve(process.cwd())
const repo = resolve(root, '..')
const path = (...parts) => {
  const target = resolve(root, ...parts)
  const rel = relative(repo, target)
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error(`refusing to read outside ${repo}: ${target}`)
  return target
}
const read = (p) => JSON.parse(readFileSync(path(p), 'utf8'))
const fail = (message) => { console.error(`CAPITAL DEBT VERIFY FAILED: ${message}`); process.exitCode = 1 }
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`

// The AFR's Bond Repayment schedule (p. 144), as the page charts it.
const SCHEDULE_2027 = { principal: 5_845_778, interest: 1_036_167 }

const lines = read('public/data/budget-supplement/current-lines.json').lines.filter((l) => l.kind === 'expenditure' && !/fee/i.test(l.name))
const sum = (fn, obj, col) => lines.filter((l) => l.account.split('-')[2] === fn && l.account.split('-')[3] === obj).reduce((s, l) => s + (l[col] ?? 0), 0)
const plan = {
  bondPrincipal: [sum('9710', '600', 'adopted'), sum('9710', '600', 'tentative')],
  bondInterest: [sum('9710', '700', 'adopted'), sum('9710', '700', 'tentative')],
  notePrincipal: [sum('9730', '600', 'adopted'), sum('9730', '600', 'tentative')],
  noteInterest: [sum('9730', '700', 'adopted'), sum('9730', '700', 'tentative')],
}
if (plan.bondPrincipal[1] >= SCHEDULE_2027.principal) fail('the Tentative no longer budgets less bond principal than the schedule; the page’s explanation no longer holds')
if (plan.noteInterest[1] <= 0) fail('the Tentative budgets no note interest, so the page should not say the Town Hall note is expected to be outstanding')

const r833 = read('public/data/meetings/2026-09-01-fiscal.json').resolutions.find((r) => r.number === '2026-833')
const amounts = new Set((r833?.statedAmounts ?? []).map((a) => a.amount))
for (const n of [14_100_000, 6_000_000, 8_100_000]) if (!amounts.has(n)) fail(`Resolution 2026-833 does not state ${usd(n)}`)

const built = 'out/capital-debt/index.html'
if (!existsSync(path(built))) { fail(`${built} was not built`); process.exit() }
const visible = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const html = readFileSync(path(built), 'utf8')
const i = html.indexOf('data-debt-plan-2027')
const section = i === -1 ? '' : visible(html.slice(i, html.indexOf('</section>', i)))
if (!section) fail('/capital-debt/ has no 2027 plan section')
for (const s of [
  ...Object.values(plan).flat().map(usd), usd(SCHEDULE_2027.principal), usd(SCHEDULE_2027.interest),
  `${usd(SCHEDULE_2027.principal - plan.bondPrincipal[1])} less`,
]) if (section && !section.includes(s)) fail(`the 2027 plan section does not show ${s}`)
const text = visible(html)
for (const s of ['Resolution 2026-833', '$14,100,000', '$8,100,000', '“$6,000,000 provided by Riverhead Volunteer Ambulance Corp, as Lessee, from private funding secured by Lessee,”', '$49,965,000', '$480,000']) {
  if (!text.includes(s)) fail(`/capital-debt/ does not show ${s}`)
}

// ---- Approved but not yet in bonds, and what borrowing costs. Read again from the documents kept in etl/data, not from the page's own data files.
const evidence = (p) => Object.fromEntries(readFileSync(path('..', p), 'utf8').split(/===== packet page /).slice(1).map((t) => [t.slice(0, t.indexOf('\n')), t.slice(t.indexOf('\n') + 1)]))
const flat = (s) => s.replace(/\s+/g, ' ').trim()
const draft = evidence('etl/data/capital-projects/draft-packet-2027-01-05-debt.txt')
const counsel2026 = evidence('etl/data/capital-projects/packet-2026-01-06-bond-counsel.txt')
const part = (mark) => { const at = html.indexOf(mark); if (at === -1) fail(`/capital-debt/ has no ${mark} section`); return at === -1 ? '' : html.slice(at, html.indexOf('</section>', at)) }
const rowsOf = (table) => [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => visible(c[1]).trim())).filter((r) => r.length)
const tablesOf = (h) => [...h.matchAll(/<table[\s\S]*?<\/table>/g)].map((m) => rowsOf(m[0]).slice(1))
const need = (where, name, words) => { for (const w of words) if (!where.includes(w)) fail(`${name} does not show ${w}`) }
const num = (s) => Number(s.replace(/[$,]/g, ''))
const short = (d) => { const [m, dd, y] = d.split('/').map(Number); return new Date(Date.UTC(y, m - 1, dd, 12)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) }

// Schedule A. One line prints its amount on the row above, and the last splits its dates and resolutions over several rows.
const listed = []
{
  let above = null
  for (const line of draft[228].split('\n')) {
    const only = /^\s+([\d,]+)\.00$/.exec(line)
    if (only) { above = num(only[1]); continue }
    const m = /^\s*(\d+\/\d+\/\d{4})\s{2,}(\S.*?)\s{2,}(\d{4}-\d+)\s+\d{5}\s+(20\d\d)\s+(?:([\d,]+)\.00\s+)?(Orrick|Hawkins)$/.exec(line)
    if (m) { listed.push({ date: m[1], purpose: m[2], resolution: m[3], expires: m[4], amount: m[5] ? num(m[5]) : above, counsel: m[6] }); above = null }
  }
  const last = /9\/1\/2026\s+1\/5\/2027\s+Ambulance Building Project\s+2026-833\/\s+2027-TBD\s+12506\s+2036\s+([\d,]+)\.00\s+Hawkins/.exec(draft[228])
  if (last) listed.push({ date: '9/1/2026', purpose: 'Ambulance Building Project', resolution: '2026-833', expires: '2036', amount: num(last[1]), counsel: 'Hawkins' })
}
const unissued = part('data-unissued'), waiting = tablesOf(unissued), unissuedText = visible(unissued)
const all = listed.reduce((s, l) => s + l.amount, 0)
if (listed.length !== 18) fail(`read ${listed.length} lines on Schedule A, not 18`)
if (waiting.length !== 2) fail(`the approved-borrowing section has ${waiting.length} tables, not 2`)
else {
  const want = listed.map((l) => [l.purpose, short(l.date), l.resolution, l.expires, l.counsel, usd(l.amount)].join(' | '))
  const got = waiting[1].map((r) => r.join(' | '))
  want.forEach((w, n) => { if (got[n] !== w) fail(`line ${n + 1} of the Town’s list reads “${got[n]}”, not “${w}”`) })
  const groups = { 'Sewer plant': /Biosolids/, 'Town Hall': /West Second/, 'Water district': /Manganese|Well|Plant|Tank|Water District/, 'Ambulance building': /Ambulance/, 'Justice Court': /Justice Court/, 'Highway barn': /Highway Barn/, 'Parking district': /Parking/ }
  const seen = new Set()
  for (const [name, re] of Object.entries(groups)) {
    const mine = listed.filter((l) => re.test(l.purpose)); mine.forEach((l) => { if (seen.has(l)) fail(`${l.purpose} falls in two groups`); seen.add(l) })
    const row = waiting[0].find((r) => r[0].startsWith(name))
    if (row?.[1] !== usd(mine.reduce((s, l) => s + l.amount, 0))) fail(`the ${name} group shows ${row?.[1]}, not ${usd(mine.reduce((s, l) => s + l.amount, 0))}`)
    if (name === 'Water district' && mine.length !== 10) fail(`the water district has ${mine.length} lines, not ten`)
  }
  if (seen.size !== 18) fail('a line on the list is in no group')
  if (waiting[0].at(-1).join(' | ') !== `In all | ${usd(all)}`) fail(`the groups’ last row reads “${waiting[0].at(-1).join(' | ')}”, not ${usd(all)} in all`)
}
// The tie: the audited balance, plus the 2026 approvals, less what the notes paid down.
const audit = read('../etl/data/audits/2025-audited-financial-statements.json').pages
const audited = num(/the Town had \$([\d,]+) in general obligation bonds, which were authorized but/.exec(flat(audit[157]))[1])
const notes2025 = [...flat(audit[157]).matchAll(/bond anticipation note in the amount of \$([\d,]+)/g)].map((m) => num(m[1]))
const hall = listed.find((l) => /West Second/.test(l.purpose)).amount
const new2026 = listed.filter((l) => l.date.endsWith('2026')).reduce((s, l) => s + l.amount, 0)
const paid2026 = notes2025.reduce((a, b) => a + b, 0) - hall
if (notes2025.length !== 2 || audited + new2026 - paid2026 !== all) fail(`${usd(audited)} + ${usd(new2026)} - ${usd(paid2026)} is not the list’s total, ${usd(all)}`)
need(unissuedText, 'the approved-borrowing section', [`They add up to ${usd(all)}`, `The other ${usd(all - hall)} is permission, not debt`, `The 2025 audit counted ${usd(audited)}. The Board approved ${usd(new2026)} more in 2026, and the Town paid ${usd(paid2026)} on its two notes`])
// The two ambulance documents, word for word, and what the draft leaves out.
const order = 'it is expected that funds received by the Town from the Lessee pursuant to the Lease Agreement shall be sufficient to pay debt service'
if (!flat(readFileSync(path('../etl/data/meetings/2026-09-01-vote-packet.txt'), 'utf8')).includes(order)) fail('the September 1, 2026 order does not say what the page quotes')
need(unissuedText, 'the ambulance paragraphs', [order, '“available funds.”'])
const resolution = flat(draft[294] + draft[295] + draft[296])
if (!resolution.includes('$6,000,000.00 in available funds') || !resolution.includes('assessment, levy and collection of assessments') || /\blease|lessee|donation|private funding/i.test(resolution)) fail('the draft ambulance resolution now says something else about the lease, the donations or the assessments')

// The price lists.
const per = (s) => Number(s.replace(/\s/g, '').replace(/^S/, ''))
const o229 = flat(draft[229]), o230 = flat(draft[230]), o231 = flat(draft[231]), o232 = flat(draft[232]), h118 = flat(counsel2026[118]), h119 = flat(counsel2026[119]), m153 = flat(draft[153])
const grab = (text, re, what) => { const m = re.exec(text); if (!m) { fail(`cannot find ${what} in the price list`); return [] } return m.slice(1).map((x) => per(x.replace(/,/g, ''))) }
const bracket = [...o229.matchAll(/\$ ?([\d,]+) (?:to \$ ?[\d,]+|and up) \$ ?([\d,]+)(?: plus \$(0\.\d\d))?/g)].map((m) => [num(m[1]), num(m[2]), Number(m[3] ?? 0)])
const upTo99 = grab(o229, /Up to \$ 99,000 \$ (\d+)/, 'the smallest note price')[0]
if (bracket.length !== 10) fail(`read ${bracket.length} note prices from Orrick’s list, not 10`)
const [os, cont, tax] = [grab(o229, /\$(\d+) for review of Notice of Sale\/Official Statement/, 'the official statement review')[0], grab(o229, /\$(\d+) for Material Events/, 'the disclosure review')[0], grab(o229, /\$(\d+) for bond tax law review/, 'the tax review')[0]]
const steps = (amount, tiers) => tiers.reduce((s, [from, to, rate]) => s + (Math.max(0, Math.min(amount, to) - from) / 1000) * rate, 0)
const [bondBase] = grab(o231, /\$([\d,]+) base fee PLUS/, 'the bond base fee'), [b1, b2, b3] = grab(o231, /\$(1\.30)\/\$1,000 .*?\$(1\.10)\/\$1,000 .*?\$(0\.95)\/\$1,000 thereafter/, 'the bond rates')
const [privateBase] = grab(o231, /fee shall be \$([\d,]+) for issues sold on a non-competitive basis/, 'the private sale base fee')
const [tanBase, t1, t2, t3] = grab(o230, /TANs: Base fee \$([\d,]+), plus \$(1\.00) per \$1,000 for the first \$10,000,000, (\d\d) cents per \$1,000 for the next \$30,000,000 and (\d\d) cents/, 'the tax note price')
const bondFee = (a) => steps(a, [[0, 15e6, b1], [15e6, 50e6, b2], [50e6, Infinity, b3]])
const orrick = {
  ban: (a) => { const b = bracket.filter(([from]) => a >= from).pop(); return (b ? b[1] + ((a - b[0]) / 1000) * b[2] : upTo99) + os + cont + tax },
  bond: (a) => bondBase + bondFee(a) + os + cont + tax,
  smallBond: (a) => privateBase + bondFee(a) + tax,
  tan: (a) => tanBase + steps(a, [[0, 10e6, t1], [10e6, 40e6, t2 / 100], [40e6, Infinity, t3 / 100]]) + os + cont + tax,
}
const [hb, h1, h2, h3, hmax] = grab(h118, /base charge of \$([\d,]+) for the preparation .*?\$(0\.85) per \$1,000 for the first \$5,000,000 financed S(\.65) per .*? S(\.45) per \$1,000 thereafter\. The above calculation would be limited to a maximum of \$([\d,]+)\./, 'Hawkins’s bond price')
const [hn, n1, n2, n3, nmax] = grab(h118, /base charge of \$(\d+), plus a fee of: \$ (\.50) per .*? S (\.40) per .*? S (\.30) per \$1,000 thereafter\. The above calculation would be limited to a maximum of \$([\d,]+)\./, 'Hawkins’s note price')
const [hp, pmax] = grab(h118, /base charge would be reduced to \$([\d,]+) and the maximum fee would be \$([\d,]+)/, 'Hawkins’s private sale price')
const [review] = grab(h119, /compensated in the amount of \$(\d+) for any time spent reviewing/, 'Hawkins’s review charge')
const five = (a, x, y, z) => steps(a, [[0, 5e6, x], [5e6, 10e6, y], [10e6, Infinity, z]])
const hawkins = {
  ban: (a) => Math.min(nmax, hn + five(a, n1, n2, n3)) + review,
  bond: (a) => Math.min(hmax, hb + five(a, h1, h2, h3)) + review,
  smallBond: (a) => Math.min(pmax, hp + five(a, h1, h2, h3)),
}
hawkins.tan = hawkins.ban
const [advBond, advBondRate, advNote, advNoteRate] = grab(m153, /Serial Bonds - \$([\d,]+) for each bond issue plus \$(0\.60) per .*?Bond Anticipation Notes – Base fee of \$([\d,]+) for each note plus \$(0\.60) per/, 'the advisor’s price')
const advisor = { ban: (a) => advNote + (a / 1000) * advNoteRate, bond: (a) => advBond + (a / 1000) * advBondRate, tan: () => null }
advisor.smallBond = advisor.bond

// The Town Hall note, from each audit's own page.
const reports = read('public/data/financial-reports/index.json').documents
const noteSales = [[2022, 82, 'February 22, 2023'], [2023, 81, 'February 21, 2024'], [2024, 84, 'February 20, 2025'], [2025, 174, 'February 19, 2026']].map(([year, page, sold]) => {
  const doc = reports.find((d) => d.title.startsWith(`${year} Audited`))
  const words = flat(year === 2025 ? audit[page] : read(`public/data/financial-reports/${doc.json}`).pages.find((p) => p.page === page).text)
  const m = new RegExp(`On ${sold}, the Town issued a bond anticipation note in the amount of \\$([\\d,]+) with an interest rate of ([\\d.]+)%, and a premium on issuance of \\$([\\d,]+)\\.`).exec(words)
  if (!m) { fail(`the ${year} audit does not give the note sold on ${sold}`); return [sold, 0, 0, 0] }
  return [sold, num(m[1]), Number(m[2]), num(m[3])]
})
const lastNote = noteSales[3]
const level = (a, r, n) => { const y = (a * r) / (1 - (1 + r) ** -n); return y * n - a }
const cost = part('data-borrowing-cost'), costText = visible(cost), costTables = tablesOf(cost)
const barn = listed.find((l) => /Highway Barn/.test(l.purpose)).amount, corps = listed.find((l) => /Ambulance/.test(l.purpose)).amount
const wantCosts = [
  ['ban', hall, lastNote[2], (hall * lastNote[2]) / 100], ['bond', hall, 4, level(hall, 0.04, 20)], ['bond', corps, 4, level(corps, 0.04, 25)],
  ['smallBond', barn, 4, level(barn, 0.04, 15)], ['tan', 10e6, lastNote[2], (10e6 * lastNote[2]) / 200],
]
const shown = costTables[0] ?? []
const ratios = wantCosts.map(([kind, a]) => orrick[kind](a) / hawkins[kind](a))
wantCosts.forEach(([kind, a, r, interest], n) => {
  const adv = advisor[kind](a), want = [usd(interest), usd(orrick[kind](a)), usd(hawkins[kind](a)), adv === null ? 'No price listed' : usd(adv)]
  if (shown[n]?.slice(1).join(' | ') !== want.join(' | ') || !shown[n][0].endsWith(`at ${r.toFixed(2)}%`)) fail(`cost example ${n + 1} reads “${shown[n]?.join(' | ')}”, not “${want.join(' | ')}” at ${r.toFixed(2)}%`)
})
const noteTable = costTables.find((t) => t[0]?.[0] === 'February 22, 2023') ?? []
noteSales.forEach(([sold, a, r, p], n) => { const want = [sold, usd(a), `${r.toFixed(2)}%`, usd((a * r) / 100), usd(p)].join(' | '); if (noteTable[n]?.join(' | ') !== want) fail(`the Town Hall note sold ${sold} reads “${noteTable[n]?.join(' | ')}”, not “${want}”`) })
const interestPaid = noteSales.reduce((s, [, a, r]) => s + (a * r) / 100, 0), premiums = noteSales.reduce((s, n) => s + n[3], 0)
need(costText, 'the cost section', [
  `${Math.min(...ratios).toFixed(1)} to ${Math.max(...ratios).toFixed(1)} times Hawkins’s`, `about ${usd(interestPaid)}. Buyers paid ${usd(premiums)} more`, `about ${usd(interestPaid - premiums)} , plus the fees`,
  `The latest note is due February 19, 2027`, '$10,000 for a public bond sale and $5,000 for a note or a private sale', '$215 an hour', `is ${usd(hall / 1000)} a year`, '$260 at Orrick, $300 at Hawkins',
])
if (!/\$215 per hour/.test(h119) || !/\$260 for the drafting/.test(o229) || !/\$300 per bond resolution/.test(h118) || !/NO HOURLY RATES/.test(o229) || !/5,000$/.test(String(nmax.toLocaleString('en-US'))) || pmax !== nmax || hmax !== 10_000) fail('a price quoted in the cost section’s text is not on the lists')
if (!/continue as bond counsel limited to the projects/.test(flat(draft[225])) || listed.filter((l) => l.counsel === 'Hawkins').length !== 5) fail('the draft no longer keeps Hawkins on for five projects')
need(text, '/capital-debt/', [
  `Approved, not yet in bonds ${usd(all)} ${usd(hall)} of it is the Town Hall note. As of December 31, 2026`,
  `The $19,250,000 note came due on February 20, 2026. The Town sold a new one for ${usd(noteSales[2][1] - lastNote[1])} less, at ${lastNote[2]}% interest, and buyers paid ${usd(lastNote[3])} above its face value. It comes due on February 19, 2027.`,
  `The Town paid ${usd(noteSales[2][1] - lastNote[1])} of it in February 2026 and renewed the other ${usd(lastNote[1])} for a year at ${lastNote[2]}%`,
])
need(section, 'the 2027 plan section', [`renewed at ${usd(lastNote[1])} on February 19, 2026, at ${lastNote[2].toFixed(2)}%, and is due on February 19, 2027, with about ${usd((lastNote[1] * lastNote[2]) / 100)} of interest`, `renew the other ${usd(lastNote[1] - plan.notePrincipal[1])}`])

if (!process.exitCode) console.log(`Capital-debt verification passed: the 2027 Tentative budgets ${usd(plan.bondPrincipal[1])} of bond principal against the schedule’s ${usd(SCHEDULE_2027.principal)}; ${listed.length} approved borrowings add up to ${usd(all)} and tie to the 2025 audit; ${wantCosts.length} borrowing costs worked out again from the price lists.`)
