// The two steps in a browser, on a laptop and a phone: every list of employees starts with a name and what the Town paid them, and
// their job, dates and kinds of pay come only after "See details". Employee pay, authorized salaries and raises (/payroll/), the
// people paid most (/top-earners/) and a person in site search. /job-history/ has its own check (job-history-checks.mjs).
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/privacy-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { steady } from './steady.mjs'

const json = (p) => JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../public/data', p), 'utf8'))
const { records } = json('payroll/records.json')
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const years = [...new Set(records.map((r) => r.y))].sort((a, b) => b - a)
const people = new Map()
for (const r of records) people.set(r.w ?? r.n, [...(people.get(r.w ?? r.n) ?? []), r])
const total = (rows, y) => rows.find((r) => r.y === y)?.g
/** What the pay list says of someone before their details: a total for each year, and a dash for a year without pay. */
const totals = (rows) => years.map((y) => (total(rows, y) === undefined ? '—' : usd(total(rows, y))))
const flat = (s) => s.replace(/\s+/g, ' ').trim()

export async function checkPrivacy(browser, site, axeUrl) {
  const problems = []
  let finished = 0
  await Promise.all([{ width: 1280, height: 900 }, { width: 390, height: 844 }].map(async (viewport) => {
    const name = `${viewport.width} px`
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    await steady(context)
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
    const fits = async (what) => is(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${what} is wider than the window`)
    const rows = page.locator('.pt > tbody > tr:not(.pt-details)'), open = page.locator('.pt-details'), find = page.getByLabel('Find an employee')
    /** What a row shows, without the label a phone puts above each amount. */
    const shown = async (row) => flat((await row.locator('th, td:not(.pt-act)').allInnerTexts()).join(' | ')).replaceAll(' not paid', '')
    try {
      // Everyone, highest paid in the latest year first, with a total for each year and nothing else.
      await page.goto(`${site}/payroll/`, { waitUntil: 'networkidle', timeout: 30000 })
      await rows.first().waitFor({ timeout: 30000 })
      const order = [...people.entries()].sort((a, b) => (total(b[1], years[0]) ?? -1) - (total(a[1], years[0]) ?? -1))
      is((await page.locator('.pt-wrap').getByRole('status').innerText()).includes(`of ${people.size.toLocaleString('en-US')} people`), `the list says “${await page.locator('.pt-wrap').getByRole('status').innerText()}”, expected ${people.size}`)
      for (const i of [0, 7, 30]) is(await shown(rows.nth(i)) === [order[i][0], ...totals(order[i][1])].join(' | '), `row ${i + 1} reads “${await shown(rows.nth(i))}”, expected ${order[i][0]}’s totals`)
      is(await open.count() === 0, 'someone’s details are open before a reader asks')
      const list = flat((await rows.allInnerTexts()).join(' '))
      for (const word of ['File #', 'Hired', 'Overtime', 'Police Officer', 'Sergeant', 'Resolution']) is(!list.includes(word), `the list shows “${word}” before “See details”`)
      await fits('the pay list')

      // A person whose name the reports write two ways is one row, with every year.
      const two = [...people.entries()].find(([, r]) => r.length === years.length && new Set(r.map((x) => x.n)).size > 1 && r.some((x) => x.l))
      const old = two[1].find((r) => r.n !== two[0]).n
      await find.fill(old)
      is(await rows.count() === 1 && await shown(rows.first()) === [two[0], ...totals(two[1])].join(' | '), `“${old}” finds “${await shown(rows.first())}”`)

      // "See details" opens their jobs, then each year's pay, whose parts add up; and it closes again.
      await rows.first().getByRole('button', { name: `See details: ${two[0]}` }).click()
      await open.locator('.jh-jobs > li').first().waitFor()
      const details = flat(await open.innerText())
      is(details.includes('Town service') && details.includes('What each year’s pay was made of') && /Resolution \d/.test(details), `the details read “${details.slice(0, 160)}”`)
      const also = details.match(/Also in the records as (.+?)\. (?:Payroll|What)/)?.[1].split('; ') ?? []
      is(also.includes(old) && !also.includes(two[0]), `under “${two[0]}”, the other names given are “${also.join('; ')}”, expected “${old}” among them and not the name shown`)
      is(await open.locator('.pt-year').count() === years.length, `the details have ${await open.locator('.pt-year').count()} years, expected ${years.length}`)
      const latest = two[1].find((r) => r.y === years[0]), parts = await open.locator('.pt-year[open] li b').allInnerTexts()
      is(parts.at(-1) === usd(latest.g) && Math.abs(parts.slice(0, -1).reduce((s, t) => s + Number(t.replace(/[$,]/g, '')), 0) - latest.g) <= parts.length, `the parts of a year’s pay are ${parts.join(' + ')}`)
      await fits('someone’s open details')
      if (axeUrl) {
        await page.addScriptTag({ url: axeUrl })
        const bad = await page.evaluate(async () => (await window.axe.run('main', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
        is(bad.length === 0, `axe: ${bad.join(' | ')}`)
      }
      await rows.first().getByRole('button', { name: `Hide details: ${two[0]}` }).click()
      is(await open.count() === 0, '“Hide details” leaves them open')

      // Someone no job record covers still has each year's job, inside the details.
      const summer = [...people.entries()].find(([, r]) => r.length > 2 && r.every((x) => !x.l) && r[0].t)
      await find.fill(summer[0])
      await rows.first().getByRole('button').click()
      is(flat(await open.innerText()).includes('give no job history for this person') && flat(await open.innerText()).includes(summer[1].at(-1).t.split(';')[0]), `${summer[0]}’s details read “${flat(await open.innerText()).slice(0, 160)}”`)

      // A file number finds nobody. One year, a department and overtime each still work.
      await find.fill('000980')
      is(await rows.count() === 0, 'a payroll file number finds someone')
      await find.fill('')
      await page.getByLabel('Year', { exact: true }).selectOption('2021')
      const that = records.filter((r) => r.y === 2021).sort((a, b) => b.g - a.g)
      is(await shown(rows.first()) === `${that[0].w ?? that[0].n} | ${usd(that[0].g)}`, `2021 starts with “${await shown(rows.first())}”`)
      const dept = records.filter((r) => r.y === years[0] && r.o > 0 && r.d === 'Squad 1 - Police').sort((a, b) => b.o - a.o)
      await page.goto(`${site}/payroll/?year=${years[0]}&dept=${encodeURIComponent('Squad 1 - Police')}&sort=overtime`, { waitUntil: 'networkidle', timeout: 30000 })
      await rows.first().waitFor({ timeout: 30000 })
      is(await shown(rows.first()) === `${dept[0].n} | ${usd(dept[0].o)} | ${usd(dept[0].g)}`, `a link to a department’s overtime starts with “${await shown(rows.first())}”, expected ${dept[0].n}`)
      // A link from inside someone's details opens them; one from search doesn't.
      await page.goto(`${site}/payroll/?q=${encodeURIComponent(two[0])}&open=2020`, { waitUntil: 'networkidle', timeout: 30000 })
      await open.locator('.pt-year[open]').first().waitFor({ timeout: 30000 })
      is((await open.locator('.pt-year[open] summary').innerText()).startsWith('2020'), 'a link to a year’s pay opens another year')

      // The two salary lists: names and yearly amounts, then the job.
      for (const [tab, second] of [['authorized&year=2026', 'Job'], ['raises&only=all', 'Job in 2026']]) {
        await page.goto(`${site}/payroll/?tab=${tab}`, { waitUntil: 'networkidle', timeout: 30000 })
        await rows.first().waitFor({ timeout: 30000 })
        const all = flat((await rows.allInnerTexts()).join(' '))
        for (const word of ['Police Officer', 'Account Clerk', 'Sergeant', 'General Fund']) is(!all.includes(word), `${tab}: “${word}” shows before “See details”`)
        await rows.first().getByRole('button', { name: /^See details: / }).click()
        is(flat(await open.innerText()).startsWith(second), `${tab}: the details read “${flat(await open.innerText()).slice(0, 80)}”`)
        await fits(tab)
      }

      // The people paid most: the figure each list ranks, then the job.
      const top = json('payroll/top-earners.json').top
      await page.goto(`${site}/top-earners/`, { waitUntil: 'networkidle', timeout: 30000 })
      const first = page.locator('#top .te-people > li').first()
      is(flat(await first.innerText()) === `${top[0].name} ${usd(top[0].gross)} See details`, `the highest paid reads “${flat(await first.innerText())}”`)
      await first.locator('summary').click()
      is(flat(await first.innerText()).includes(top[0].title) && flat(await first.innerText()).includes(`Total pay ${usd(top[0].gross)}`), `opened, it reads “${flat(await first.innerText())}”`)

      // Site search: a person's result is the year's total, unless the search was for a job.
      await page.goto(`${site}/search/?q=${encodeURIComponent(top[0].name)}`, { waitUntil: 'networkidle', timeout: 30000 })
      const hit = page.getByRole('region', { name: 'Results' }).locator('a').filter({ hasText: 'gross pay' }).first()
      await hit.waitFor({ timeout: 30000 })
      is(flat(await hit.innerText()).includes(`${top[0].name} ${years[0]} gross pay`) && !flat(await hit.innerText()).includes(top[0].job), `search shows “${flat(await hit.innerText())}”`)
      finished++
    } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }))
  return { problems, finished }
}

if (process.argv[1]?.endsWith('privacy-checks.mjs')) {
  const { createRequire } = await import('node:module')
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const { problems, finished } = await checkPrivacy(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', process.argv[3])
  await browser.close()
  for (const p of problems) console.error(p)
  console.log(problems.length || finished < 2 ? `${problems.length} problem(s)` : 'Every list of employees starts with totals and opens on request, on a laptop and a phone.')
  process.exitCode = problems.length || finished < 2 ? 1 : 0
}
