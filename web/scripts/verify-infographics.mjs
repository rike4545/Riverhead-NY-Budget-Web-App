// The infographics (components/infographics) and the charts under them
// (components/charts). Every headline figure is worked out again here from the
// data files, so a chart can't go on saying something the records don't:
// - where each Town levy dollar goes, the 2027 levy's steps, its growth against
//   the stated limit, the General Fund balance against the policy floor, budget
//   against spending, dollars by meeting, and the Supervisor-race margins.
// It also holds two rules a reader relies on: a chart whose figures are only
// drawn carries them in a table, and a status colour never stands for a series
// (DESIGN.md).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
let failed = 0
const fail = (m) => { console.error(`INFOGRAPHICS VERIFY FAILED: ${m}`); failed++ }
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const pct = (n, d = 1) => `${n.toFixed(d)}%`
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const word = (n) => WORDS[n] ?? String(n)

const cards = {}
/** The text of a page's infographic cards, with its curly quotes straightened. */
function page(path) {
  if (cards[path]) return cards[path]
  const file = join(root, 'out', path, 'index.html')
  if (!existsSync(file)) { fail(`/${path}/ was not built`); return (cards[path] = { html: '', text: '', titles: [] }) }
  const html = readFileSync(file, 'utf8').replace(/<!-- -->/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/[‘’]/g, "'").replace(/<td data-label="[^"]*">/g, '<td>')
  const own = html.split('data-infographic').slice(1).map((s) => s.slice(0, s.indexOf('</section>'))).join('\n')
  if (!own) fail(`/${path}/ shows no infographic`)
  return (cards[path] = { html: own, text: own.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), titles: [...own.matchAll(/class="rbl-fig-title">([^<]+)</g)].map((m) => m[1]) })
}
/** A chart's visible headline must say exactly this (its table's hidden caption repeats it, so the text alone proves little). */
const headline = (paths, s) => { for (const p of [paths].flat()) if (!page(p).titles?.some((t) => t.startsWith(s))) fail(`/${p}/ has no chart headed "${s}"; it has ${JSON.stringify(page(p).titles ?? [])}`) }
const shows = (paths, s, what) => { for (const p of [paths].flat()) if (!page(p).text.includes(s)) fail(`/${p}/ doesn't show ${what} ("${s}")`) }

const stages = json('public/data/history/budget-stages.json').years
const WIDE = ['A01', 'DA1', 'SL1']

// Where each levy dollar goes: the newest adopted budget, all funds with a levy.
{
  const year = Object.keys(stages).filter((y) => stages[y].adopted).sort().pop()
  const funds = Object.entries(stages[year].adopted.funds).filter(([, f]) => f.levy > 0)
  const total = funds.reduce((n, [, f]) => n + f.levy, 0)
  const on = ['tax-bill', 'taxpayer-impact']
  headline(on, `${Math.round((stages[year].adopted.funds.A01.levy / total) * 100)}¢ of every Town levy dollar goes to the General Fund`)
  shows(on, usd(total), 'the whole levy')
  for (const c of WIDE) shows(on, `${pct((stages[year].adopted.funds[c].levy / total) * 100)} ${usd(stages[year].adopted.funds[c].levy)}`, `${stages[year].adopted.funds[c].name}'s share`)
  const rest = funds.filter(([c]) => !WIDE.includes(c))
  shows(on, `${word(rest.length)} special districts ${pct((rest.reduce((n, [, f]) => n + f.levy, 0) / total) * 100)} ${usd(rest.reduce((n, [, f]) => n + f.levy, 0))}`, 'the special districts')
  for (const [, f] of funds) shows(on, `${f.name} ${usd(f.levy)} ${pct((f.levy / total) * 100)}`, `${f.name} in the table`)
}

// The 2027 levy from Tentative to Adopted, and against the stated limit.
{
  const b = stages['2027']
  const tent = b.tentative.townWide
  const last = (b.adopted ?? b.preliminary).townWide
  const name = b.adopted ? 'adopted' : 'Preliminary'
  const on = ['tentative-2027', 'budget-adoption', 'budget-changes']
  const diff = last.levy - tent.levy
  if (diff !== 0) headline(on, `The ${name} 2027 levy is ${usd(Math.abs(diff))} ${diff < 0 ? 'below' : 'above'} the Tentative`)
  shows(on, `rises ${usd(last.levy - tent.priorLevy)} from 2026, to ${usd(last.levy)}`, "the levy's rise from 2026")
  for (const c of WIDE) {
    const d = b.preliminary.funds[c].levy - b.tentative.funds[c].levy
    if (d !== 0) shows(on, `${b.preliminary.funds[c].name} amendments ${d < 0 ? '−' : '+'}${usd(Math.abs(d))}`, `the ${b.preliminary.funds[c].name} change`)
  }
  const limit = Number(page('tax-cap').text.match(/Limit stated in the Supervisor's letter: ([\d.]+)%/)?.[1])
  if (!limit) fail('/tax-cap/ does not name the stated limit')
  const growth = (last.levy / last.priorLevy - 1) * 100
  const capped = ['tax-cap', 'tentative-2027', 'zero-percent-2027']
  headline(capped, `The ${name} levy grows ${pct(growth, 2)}, ${growth <= limit ? 'under' : 'over'} the stated ${limit}% limit`)
  if (growth < limit) shows(capped, `about ${usd(((limit - growth) / 100) * tent.priorLevy)} of room`, 'the room under the limit')
}

// General Fund balance against the policy floor: each percent in the table must be its dollars over that year's budget.
{
  const budgets = Object.fromEntries(json('public/data/history/general-fund.json').rows.map((r) => [r.year, r.appropriations]))
  for (const p of ['reserves', 'fund-balance-draws']) {
    const rows = [...page(p).html.matchAll(/<tr><th scope="row">(20\d\d)<\/th><td>([\d.]+)%<\/td><td>([\d.]+)%<\/td><td>\$([\d,]+)<\/td><\/tr>/g)]
    if (rows.length < 2) { fail(`/${p}/ has no year-end table for the General Fund balance`); continue }
    for (const [, year, free, whole, dollars] of rows) {
      const share = (Number(dollars.replace(/,/g, '')) / budgets[year]) * 100
      if (pct(share) !== `${whole}%`) fail(`/${p}/ gives ${year} as ${whole}% but its dollars are ${pct(share)} of that year's budget`)
      if (Number(free) > Number(whole)) fail(`/${p}/ shows more unassigned than total balance in ${year}`)
    }
    headline(p, `General Fund savings equal ${rows.at(-1)[3]}% of the budget; the policy floor is 15%`)
  }
}

// Budget against spending: the differences and the count in the headline follow from the two figures shown.
{
  const rows = [...page('budget-accuracy').html.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>\$([\d,]+)<\/td><td>\$([\d,]+)<\/td><td>([^<]+)<\/td><\/tr>/g)].map((m) => ({ label: m[1], budget: Number(m[2].replace(/,/g, '')), spent: Number(m[3].replace(/,/g, '')), said: m[4] }))
  if (!rows.length) fail('/budget-accuracy/ has no budget-against-spent table')
  for (const r of rows) {
    const off = r.spent - r.budget
    const want = off === 0 ? 'none' : `${Math.round(Math.abs(r.spent / r.budget - 1) * 100)}% ${off > 0 ? 'over' : 'under'}`
    if (r.said !== want) fail(`/budget-accuracy/ says ${r.label} was ${r.said}; its figures make it ${want}`)
    if (off !== 0) shows('budget-accuracy', `${r.label} ${usd(Math.abs(off))} ${off > 0 ? 'over' : 'under'}`, `how far ${r.label} missed`)
  }
  headline('budget-accuracy', `${word(rows.filter((r) => r.spent > r.budget).length)} of these ${word(rows.length).toLowerCase()} lines spent more than their`)
}

// Dollars by meeting: the last eight parsed, and the newest one's detail.
{
  const slugs = [...json('public/data/meetings/fiscal-index.json').meetings].sort().slice(-8)
  const all = slugs.map((s) => json(`public/data/meetings/${s}-fiscal.json`))
  const day = (iso, o) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' })
  const long = { month: 'long', day: 'numeric', year: 'numeric' }
  for (const m of all) {
    shows('meetings', `${day(m.meetingDate, long)} ${usd(m.summary.identifiedDollarsAtStake)} ${m.summary.total} ${m.summary.markedYes}`, `the ${m.meetingDate} meeting's row`)
    const sum = m.resolutions.reduce((n, r) => n + (r.amount ?? 0), 0)
    if (Math.abs(sum - m.summary.identifiedDollarsAtStake) > 0.05) fail(`${m.meetingDate}: resolutions add up to ${usd(sum)}, not the ${usd(m.summary.identifiedDollarsAtStake)} drawn`)
  }
  const peak = all.reduce((a, b) => (b.summary.identifiedDollarsAtStake > a.summary.identifiedDollarsAtStake ? b : a))
  headline('meetings', `The ${day(peak.meetingDate, { month: 'long', day: 'numeric' })} meeting put $${(peak.summary.identifiedDollarsAtStake / 1e6).toFixed(1)}M at stake`)
  const m = all.at(-1)
  shows('meetings', `${day(m.meetingDate, long)}: ${usd(m.summary.identifiedDollarsAtStake)}`, 'the newest meeting picked first')
  const top = m.resolutions.reduce((a, r) => ((r.amount ?? 0) > (a?.amount ?? 0) ? r : a), null)
  if (top?.number) shows('meetings', `Resolution ${top.number}`, "the newest meeting's largest resolution")
}

// Supervisor-race margins, from the County totals on the page.
{
  const races = json('public/data/board-elections.json').priorElections.map((e) => ({ year: e.year, r: e.races.find((r) => r.office === 'Supervisor') })).filter((e) => e.r?.runnersUp?.[0]).sort((a, b) => a.year - b.year)
  const margins = races.map(({ year, r }) => ({ year, m: r.winners[0].votes - r.runnersUp[0].votes, who: r.winners[0].name.split(' ').pop() }))
  for (const x of margins) shows('board-elections', `${x.year}, ${x.who} ${x.m.toLocaleString('en-US')}`, `the ${x.year} margin`)
  const two = Math.max(...margins.slice(-2).map((x) => x.m)); const rest = Math.min(...margins.slice(0, -2).map((x) => x.m))
  if (two < rest) headline('board-elections', `The last two Supervisor races were the closest of ${word(margins.length).toLowerCase()}`)
  else if (page('board-elections').text.includes('were the closest of')) fail('/board-elections/ calls the last two races the closest; they are not')
}

// The drawings themselves.
const src = (d) => readdirSync(join(root, 'components', d)).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, readFileSync(join(root, 'components', d, f), 'utf8')])
for (const [f, s] of [...src('charts'), ...src('infographics')]) {
  // StatusStrip draws a state (a yes, a no), which is what a status colour is for; its colours come from the page.
  const hit = s.match(/--rbl-(danger|warn|success)[a-z-]*/)
  if (hit) fail(`components/**/${f} draws with ${hit[0]}: a status colour never stands for a series (DESIGN.md)`)
  if (/<text[\s>]/.test(s)) fail(`components/**/${f} sets SVG text, which shrinks and grows with the drawing; use HTML`)
}
for (const f of ['ColumnChart.tsx', 'LineChart.tsx', 'Waterfall.tsx']) if (!/table=\{/.test(readFileSync(join(root, 'components/charts', f), 'utf8'))) fail(`${f} draws figures it does not list in a table`)

if (failed) process.exit(1)
console.log(`Infographics: seven charts on ${Object.keys(cards).length} pages match the data; the drawn ones list their figures, and no status colour stands for a series.`)
