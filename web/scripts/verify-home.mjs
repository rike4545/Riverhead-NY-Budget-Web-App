// The home page (app/page.tsx). Every figure it shows is worked out again here
// from the same files, so a change to the data or to a component can't leave it
// saying something the records don't:
// - the Town tax card's opening estimate for a typical home (the 2026 roll's
//   median one-family home, at the newest 2027 rate), its change from 2026 and
//   its split among the three funds, which must add up to the town-wide rate;
// - Latest from Town Hall: the newest meeting with votes on record and its
//   count, the next meeting and where its link goes (/meetings/ only for a
//   meeting the Town has posted), and the newest pages (lib/site-pages.ts
//   NEW_PAGES), each a real page;
// - the 2027 glance: the adopted totals, levy and rate against 2026;
// - the nine topics (lib/home-facts.ts): each figure is worked out again, and the
//   page it links to must state it too.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { AUDITED_GENERAL_FUND } from '../lib/audits.ts'

const root = process.cwd()
const fail = (m) => { console.error(`HOME VERIFY FAILED: ${m}`); process.exitCode = 1 }
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`

const out = join(root, 'out/index.html')
if (!existsSync(out)) { fail('out/index.html was not built'); process.exit() }
const html = readFileSync(out, 'utf8').replace(/<!-- -->/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const shows = (s, what) => { if (!text.includes(s)) fail(`the home page doesn't show ${what} (${s})`) }

// The tax card's opening estimate.
const roll = json('public/data/assessment-roll-2026.json')
const taxBill = json('public/data/tax-bill.json')
const stages = json('public/data/history/budget-stages.json')
const book = stages.years['2027']?.adopted ?? stages.years['2027']?.preliminary ?? stages.years['2027']?.tentative
const rates = book?.townWide?.fundRates
if (!book?.townWide || !rates?.A01 || !rates.DA1 || !rates.SL1) fail('no 2027 book with fund rates to check the tax card against')
else {
  const sum = rates.A01.rate + rates.DA1.rate + rates.SL1.rate
  if (Math.abs(sum - book.townWide.rate) > 0.0015) fail(`the 2027 fund rates add up to ${sum.toFixed(3)}, not the town-wide ${book.townWide.rate}`)
  const assessed = Math.round((roll.oneFamilyHomes.median * roll.final.uniformPercent) / 100 / 100) * 100
  const t2027 = (assessed / 1000) * book.townWide.rate
  const t2026 = (assessed / 1000) * taxBill.rates2026.totalTownWide
  const change = t2027 - t2026
  shows(`Use a typical home: ${usd(assessed)}`, 'the typical home')
  shows(`${usd(t2027)} for a typical home`, "a typical home's 2027 Town tax")
  shows(`${change >= 0 ? 'Up' : 'Down'} ${usd(Math.abs(change))} (${((Math.abs(change) / t2026) * 100).toFixed(1)}%) from 2026`, 'the change from 2026')
  for (const [label, code] of [['General Fund', 'A01'], ['Highway Fund', 'DA1'], ['Street Lighting', 'SL1']]) shows(`${label} ${usd((assessed / 1000) * rates[code].rate)}`, `the ${label} share`)
}

// Latest from Town Hall.
const meetings = json('public/data/meetings/index.json').meetings
const latest = meetings[0]
if (meetings.some((m) => m.slug > latest.slug)) fail('meetings/index.json is not newest first, so the home page may show an old meeting')
shows(`The ${latest.date} ${latest.type.toLowerCase()}`, 'the newest meeting on record')
if (!html.includes(`/meetings/?meeting=${latest.slug}`)) fail(`the home page doesn't link the ${latest.slug} meeting`)
if (latest.voteSource === 'minutes') shows(`${latest.total} resolution${latest.total === 1 ? '' : 's'}`, "the newest meeting's resolution count")
// The next meeting, as the build renders it: the schedule's generatedAt stands
// in for today until the browser reads its clock. Only a meeting the Town has
// posted may link to /meetings/, whose timeline lists posted meetings alone. A
// date that is only on the Board's calendar, or none at all, points to the
// Town's schedule instead. A date with a posted meeting, even one already held,
// is not calendar-only: the card must never say it has no agenda.
const schedule = json('public/data/meetings/upcoming.json')
const nextDd = html.match(/<dt>Next Board meeting<\/dt>\s*<dd>([\s\S]*?)<\/dd>/)?.[1]
if (nextDd === undefined) fail('the home page has no "Next Board meeting" entry')
else {
  const nextText = nextDd.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  const today = schedule.generatedAt
  const posted = schedule.meetings.some((m) => m.startDateTime.slice(0, 10) >= today)
  const postedDays = new Set([...schedule.meetings, ...(schedule.recent ?? [])].map((m) => m.startDateTime.slice(0, 10)))
  const calendarDay = schedule.officialSchedules.flatMap((s) => s.starts.map((at) => at.slice(0, 10))).filter((d) => d >= today && !postedDays.has(d)).sort()[0]
  const source = schedule.officialSchedules.find((s) => s.year === Number(calendarDay?.slice(0, 4))) ?? schedule.officialSchedules.at(-1)
  const toMeetings = /href="[^"]*\/meetings\/"/.test(nextDd)
  if (posted) {
    if (!toMeetings || !nextText.includes('Agenda and timeline')) fail('a posted next meeting should link to its agenda and timeline on /meetings/')
  } else {
    if (toMeetings || nextText.includes('Agenda and timeline')) fail('the next meeting is not posted, so /meetings/ will not list it; the card must not link there')
    if (source && !nextDd.includes(source.url)) fail("the next-meeting entry doesn't link the schedule its date is from")
    if (calendarDay) {
      const day = new Date(`${calendarDay}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
      if (!nextText.includes(`${day}, on the Board's calendar. No agenda is posted yet.`)) fail(`the next-meeting entry should name ${day} as a calendar date with no agenda yet`)
    } else if (!nextText.includes('lists no meeting after')) fail('with no meeting ahead, the next-meeting entry should say the schedule lists none yet')
  }
}
const sitePages = readFileSync(join(root, 'lib/site-pages.ts'), 'utf8')
const newBlock = sitePages.match(/export const NEW_PAGES[^=]*=\s*\[([\s\S]*?)\n\]/)?.[1] ?? ''
const newPages = [...newBlock.matchAll(/path: '([^']+)', label: '([^']+)', about: '([^']+)', added: '(\d{4}-\d{2}-\d{2})'/g)].map((m) => ({ path: m[1], label: m[2], about: m[3], added: m[4] }))
if (newPages.length === 0 || newPages.length !== (newBlock.match(/path:/g) ?? []).length) fail('NEW_PAGES in lib/site-pages.ts is empty, or has an entry that could not be read')
newPages.forEach((p, i) => {
  if ((sitePages.match(new RegExp(`path: '${p.path.replace(/\//g, '\\/')}'`, 'g')) ?? []).length < 2) fail(`NEW_PAGES lists ${p.path}, which is not in SITE_PAGES`)
  if (!existsSync(join(root, 'out', p.path, 'index.html'))) fail(`NEW_PAGES lists ${p.path}, which was not built`)
  if (i > 0 && p.added > newPages[i - 1].added) fail('NEW_PAGES is not newest first')
  if (p.about.length > 90) fail(`NEW_PAGES: the line for ${p.path} is ${p.about.length} characters; the home page has room for 90`)
})

if ((Date.parse(schedule.generatedAt.slice(0, 10)) - Date.parse(newPages[0]?.added ?? '')) / 86_400_000 <= 60) for (const p of newPages.slice(0, 2)) shows(p.about, `what ${p.path} is about, in full`)

// The 2027 glance, once the budget is adopted.
const adopted = stages.years['2027']?.adopted
if (adopted?.townWide) {
  const w = adopted.townWide
  for (const [s, what] of [[usd(adopted.totals.appropriations), 'spending across all funds'], [usd(w.levy), 'the town-wide levy'], [usd(w.priorLevy), "2026's levy"], [`$${w.rate.toFixed(3)}`, 'the 2027 rate'], [`$${w.priorRate.toFixed(3)}`, "2026's rate"]]) shows(s, what)
  shows(`${(w.levy / w.priorLevy - 1) * 100 >= 0 ? 'up' : 'down'} ${Math.abs((w.levy / w.priorLevy - 1) * 100).toFixed(2)}% from 2026`, "the levy's change")
}

// The nine topics: each leads with a figure worked out again here, and the page it links to states the same figure.
const builtText = (path) => readFileSync(join(root, 'out', path, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ')
const million = (n) => `$${(n / 1e6).toFixed(1)} million`
const pay = json('public/data/payroll/summary.json').yearSummaries.at(-1)
const votes = json('public/data/vote-agreement.json')
const parcels = json('public/data/geo/riverhead-preserved-farmland.json').features
const acres = parcels.reduce((n, f) => n + f.properties.acres, 0)
const race = json('public/data/board-elections.json').priorElections.find((e) => e.year === 2025).races.find((r) => r.office === 'Supervisor')
const [won, lost] = [race.winners[0].votes, race.runnersUp[0].votes]
const savings = AUDITED_GENERAL_FUND[2025].classes.Unassigned
const savingsShare = (savings / json('public/data/history/general-fund.json').rows.find((r) => r.year === 2026).appropriations) * 100
const tentative = stages.years['2027'].tentative.townWide.levy
const num = (n) => Math.round(n).toLocaleString('en-US')
// figure: how the topic must open. alsoSays: the rest of what it claims. proof: the same figure as its own page writes it. share: the bar.
const facts = {
  taxes: { figure: usd(roll.oneFamilyHomes.median), alsoSays: [], proof: usd(roll.oneFamilyHomes.median) },
  ...(adopted?.townWide && adopted.townWide.levy !== tentative ? { budget: { figure: usd(Math.abs(adopted.townWide.levy - tentative)), alsoSays: [adopted.townWide.levy < tentative ? 'landed below' : 'landed above'], proof: usd(Math.abs(adopted.townWide.levy - tentative)) } } : {}),
  finances: { figure: million(savings), alsoSays: ['at the end of 2025, as audited', `${savingsShare.toFixed(1)}% of a year’s budget`, 'floor is 15%'], proof: usd(savings), share: savingsShare },
  spending: { figure: /\d+%/, alsoSays: [], proof: (f, says) => `${f} ${says.match(/^of everything in the \d{4} adopted budget/)?.[0]}` },
  pay: { figure: million(pay.totalGross), alsoSays: [`the ${num(pay.headcount)} people on the Town’s ${pay.year} payroll`, `Overtime was ${million(pay.totalOvertime)}`], proof: usd(pay.totalGross), share: (pay.totalOvertime / pay.totalGross) * 100 },
  board: { figure: num(votes.contested.length), alsoSays: [`of ${num(votes.resolutions)} resolutions since January 2025`], proof: `the Board voted on ${num(votes.resolutions)} resolutions at ${votes.meetings} meetings, and did not agree on ${votes.contested.length} of them`, share: (votes.contested.length / votes.resolutions) * 100 },
  land: { figure: `${num(acres)} acres`, alsoSays: [], proof: (f, says) => `${f} of preserved farmland in Riverhead, on ${parcels.length} parcels: ${says.match(/about \d+% of the Town/)?.[0]}` },
  elections: { figure: `${num(won - lost)} votes`, alsoSays: [`${num(won)} to ${num(lost)}`], proof: `${num(won)} to ${num(lost)}: a ${won - lost}-vote margin that held through a full manual recount` },
  help: { figure: num(json('public/data/meta.json').datasets.searchEntries), alsoSays: [] },
}
const topics = [...html.matchAll(/<li id="([a-z]+)" data-topic="\1">([\s\S]*?)<\/li>/g)].map((m) => ({ key: m[1], body: m[2], figure: m[2].match(/<strong>([^<]+)<\/strong>/)?.[1], says: (m[2].match(/<\/strong>([\s\S]*?)<\/p>/)?.[1] ?? '').trim(), href: m[2].match(/<div class="home-topic-links"><a href="[^"]*?(\/[a-z0-9-]+\/)"/)?.[1], bar: m[2].match(/class="home-share"[^>]*><span style="width:([\d.]+)%/)?.[1] }))
if (topics.length !== 9) fail(`${topics.length} topics on the home page, not the menu's nine`)
for (const t of topics) {
  const f = facts[t.key]
  if (!f) { if (t.figure) fail(`the “${t.key}” topic states ${t.figure}, which this check does not know`); continue }
  if (typeof f.figure === 'string' ? t.figure !== f.figure : !f.figure.test(t.figure ?? '')) fail(`the “${t.key}” topic opens with ${t.figure}; the data says ${f.figure}`)
  for (const part of f.alsoSays) if (!t.says.includes(part)) fail(`the “${t.key}” topic should say “${part}”; it says “${t.says}”`)
  if (!t.href || !existsSync(join(root, 'out', t.href, 'index.html'))) { fail(`the “${t.key}” topic links ${t.href}, which was not built`); continue }
  const proof = typeof f.proof === 'function' ? f.proof(t.figure, t.says) : f.proof
  if (proof && !builtText(t.href).replace(/ (?=[,.:;])/g, '').includes(proof)) fail(`the “${t.key}” topic links ${t.href}, which does not say “${proof}”`)
  if (f.share !== undefined && Math.abs(Number(t.bar) - Math.max(f.share, 1)) > 0.01) fail(`the “${t.key}” bar is drawn at ${t.bar}%, not ${f.share.toFixed(2)}%`)
}

if (!process.exitCode) console.log(`Home: the typical-home tax, its change and fund split, the ${latest.slug} meeting, ${newPages.length} new pages, the 2027 glance and the nine topics' figures match the data and the pages they link to.`)
