// The Separation Pay tab of /payroll/ (lib/separation-pay.ts, lib/overtime-staffing.ts), worked out again from the published
// records without the page's own code:
//   - how many people left, what their last year paid above their own average, and how few of them make up most of it;
//   - what it says about overtime at the end of a career, and how many officers that rests on. It once said overtime falls,
//     from ten officers, seven of whom still worked for the Town: most only had a middle initial added to their names.
// Someone counts as one person whichever way a year's report writes the name ("w" is the later one).

import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(process.cwd())
const fail = (m) => { console.error(`SEPARATION PAY VERIFY FAILED: ${m}`); process.exitCode = 1 }
const { records } = JSON.parse(readFileSync(join(root, 'public/data/payroll/records.json'), 'utf8'))
const last = Math.max(...records.map((r) => r.y))

const people = new Map()
for (const r of records) { const who = r.w ?? r.n; people.set(who, [...(people.get(who) ?? []), r]) }
const leavers = [...people.values()].map((ys) => ys.sort((a, b) => a.y - b.y)).filter((ys) => ys[ys.length - 1].y < last)

const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length
const extra = (r) => r.g - r.r - r.o
const above = leavers.filter((ys) => ys.length >= 3).map((ys) => extra(ys[ys.length - 1]) - mean(ys.slice(0, -1).map(extra)))
const total = above.reduce((s, x) => s + Math.max(0, x), 0), large = above.filter((x) => x > 5000)

const sworn = leavers.map((ys) => ys.filter((r) => r.u === 'PBA' || r.u === 'SOA')).filter((ys) => ys.length >= 3)
let compared = 0, more = 0
for (const ys of sworn) {
  const end = ys[ys.length - 1], full = ys.slice(0, -1).filter((r) => r.r > 40_000)
  if (end.r < 40_000 || !full.length || mean(full.map((r) => r.o)) <= 0) continue
  compared++
  if (end.o > mean(full.map((r) => r.o))) more++
}
const word = (n) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n)
const cap = (s) => s[0].toUpperCase() + s.slice(1)

const page = join(root, 'out/payroll/index.html')
if (!existsSync(page)) fail('/payroll/ was not built')
else {
  // The tab is drawn when it is chosen, so its figures are in the data the page carries.
  const data = readFileSync(page, 'utf8').replace(/\\"/g, '"')
  const has = (text, what) => { if (!data.includes(text)) fail(`${what}: /payroll/ doesn’t have ${text}`) }
  has(`"separations":${above.length},`, 'people who left')
  has(`"concentratedCount":${large.length},`, 'people more than $5,000 above their average')
  const shown = Number(data.match(/"totalExcess":([\d.]+)/)?.[1])
  if (!(Math.abs(shown - total) < 1)) fail(`paid above average: the page has ${shown}, the records come to ${total.toFixed(2)}`)
  has(`Of the ${sworn.length} police officers who left with at least three years on record, most went partway through a year, so only ${word(compared)} have a full last year to compare. ${cap(word(more))} had more overtime in it than in their average earlier year, and ${word(compared - more)} had less.`, 'overtime at the end of a career')
  if (/overtime falls at the end of a career|own prior average/i.test(data)) fail(`the page says again that overtime falls at the end of a career, which ${word(compared)} officers can’t show`)
}
if (!process.exitCode) console.log(`Separation pay: ${above.length} people who left, $${Math.round(total).toLocaleString('en-US')} above their own averages, and ${compared} of ${sworn.length} officers with a full last year, worked out again and as the page has them.`)
