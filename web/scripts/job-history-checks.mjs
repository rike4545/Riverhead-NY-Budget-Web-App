// Works /job-history/ (components/JobHistory.tsx) in a browser, on a laptop and a phone: a link that names someone, a search by
// job, a name chosen from a year's list, each thing the list can show, and what a reader sees when the file doesn't come.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/job-history-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { steady } from './steady.mjs'

const { people, titles, last } = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../public/data/payroll/job-history.json'), 'utf8'))
const START = ['here', 'first', 'listed', 'again']
const moves = people.flatMap((p) => p.j.filter((j, i) => i > 0 && !START.includes(j.k)).map((j) => ({ p, j })))
const FIRST = 20, some = (n) => (n <= FIRST + 5 ? n : FIRST)

export async function checkJobHistory(browser, site, axeUrl) {
  const problems = []
  let finished = 0
  await Promise.all([{ width: 1280, height: 900 }, { width: 390, height: 844 }].map(async (viewport) => {
    const name = `${viewport.width} px`
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    await steady(context)
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
    try {
      // A link from the payroll page: one person, open, with every job they held and the vote behind each.
      const one = people.find((p) => p.id === 'greenwood-frank')
      await page.goto(`${site}/job-history/?q=${encodeURIComponent(one.k)}`, { waitUntil: 'networkidle', timeout: 30000 })
      const look = page.locator('#look-up').locator('..'), list = page.locator('#by-year').locator('..')
      const cards = look.locator('.jh-person'), find = look.getByLabel('Name or job title')
      await cards.first().waitFor({ timeout: 30000 })
      is(await cards.count() === 1 && await cards.first().evaluate((el) => el.open), `a link to ${one.n} opens ${await cards.count()} people`)
      const jobs = await cards.first().locator('.jh-jobs > li').allInnerTexts()
      is(jobs.length === one.j.length && jobs.every((t, i) => t.includes(titles[one.j[i].t]) && (!one.j[i].r || t.includes(`Resolution ${one.j[i].r}`))), `${one.n}’s jobs read “${jobs.join(' / ').replace(/\s+/g, ' ').slice(0, 200)}”`)
      is(jobs.some((t) => t.includes('at lower pay')), 'a move to lower pay isn’t marked')
      is(await fits(), 'an open person is wider than the window')

      // A job finds whoever has held it, today's holder first.
      await find.fill('town engineer')
      const held = people.filter((p) => p.j.some((j) => /town engineer/i.test(titles[j.t]) || j.b?.some((b) => /town engineer/i.test(titles[b]))) || p.x?.some((x) => /town engineer/i.test(titles[x.t])))
      is((await look.getByRole('status').innerText()).startsWith(`${held.length} people`), `“town engineer” finds “${await look.getByRole('status').innerText()}”, expected ${held.length}`)
      is((await cards.first().locator('> summary').innerText()).includes('since'), 'the first person found isn’t in the job today')
      await find.fill('zzzz')
      is(await look.getByRole('status').innerText() === 'No name or job title matches “zzzz”.', 'a search that finds nothing doesn’t say so')
      await find.fill('')
      await look.getByRole('button', { name: 'Chief of Police' }).click()
      is(await cards.count() >= 2, `the example finds ${await cards.count()} chiefs of police`)
      await find.fill('')

      // The list by year: what it opens with, each kind, and every year at once.
      const year = list.getByLabel('Year'), what = list.getByLabel('What to list'), rows = list.locator('tbody tr')
      const now = moves.filter((m) => m.j.s.startsWith(String(last))).length
      is(await rows.count() === some(now), `${last} opens with ${await rows.count()} of its ${now} changes`)
      await year.selectOption('all')
      for (const [choice, n] of [['promoted', moves.filter((m) => m.j.k === 'promoted').length], ['retitled', moves.filter((m) => m.j.k === 'retitled').length], ['back', moves.filter((m) => m.j.k === 'back').length], ['down', moves.filter((m) => m.j.down).length]]) {
        await what.selectOption(choice)
        is((await list.getByRole('status').innerText()).includes(`${n}, latest first`), `“${choice}” says “${await list.getByRole('status').innerText()}”, expected ${n}`)
      }
      is(await rows.count() === moves.filter((m) => m.j.down).length && (await rows.first().innerText()).includes('down from'), 'the moves to lower pay are not all shown with the pay before')
      await what.selectOption('moves')
      await list.getByRole('button', { name: `Show all ${moves.length}` }).click()
      is(await rows.count() === moves.length, `“Show all” lists ${await rows.count()} changes, expected ${moves.length}`)
      is(await fits(), 'the whole list is wider than the window')
      // A name in it shows that person's jobs.
      const chosen = await rows.nth(3).locator('.jh-name').innerText()
      await rows.nth(3).locator('.jh-name').click()
      is(await find.inputValue() === chosen && (await cards.first().innerText()).includes(chosen), `choosing ${chosen} doesn’t show their jobs`)

      if (axeUrl) {
        await page.addScriptTag({ url: axeUrl })
        const bad = await page.evaluate(async () => (await window.axe.run('main', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
        is(bad.length === 0, `axe: ${bad.join(' | ')}`)
      }

      // The file doesn't come: the page says so, keeps its words, and trying again works.
      const alone = await context.newPage()
      alone.setDefaultTimeout(6000)
      let down = true
      await alone.route('**/job-history.json', (r) => (down ? r.abort() : r.continue()))
      await alone.goto(`${site}/job-history/`, { waitUntil: 'networkidle', timeout: 30000 })
      const again = alone.getByRole('button', { name: /try again/i }).first()
      await again.waitFor()
      is((await alone.locator('main').innerText()).includes('The job records didn’t load.'), 'a file that doesn’t come isn’t explained')
      down = false
      await again.click()
      await alone.locator('#by-year').locator('..').locator('tbody tr').first().waitFor()
      finished++
    } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }))
  return { problems, finished }
}

if (process.argv[1]?.endsWith('job-history-checks.mjs')) {
  const { createRequire } = await import('node:module')
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const { problems, finished } = await checkJobHistory(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', process.argv[3])
  await browser.close()
  for (const p of problems) console.error(p)
  console.log(problems.length || finished < 2 ? `${problems.length} problem(s)` : 'The job lookup and the yearly list work, on a laptop and a phone.')
  process.exitCode = problems.length || finished < 2 ? 1 : 0
}
