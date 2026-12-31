// Works /job-history/ (components/JobHistory.tsx) in a browser, on a laptop and a phone: a link that names someone, their yearly
// totals and nothing else until "See details", then their jobs, seasons, departures and pay year by year, an old surname, a search by job, a name chosen from a year's list, each thing the list
// can show, and what a reader sees when the file doesn't come.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/job-history-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { steady } from './steady.mjs'

const { people, titles, last, covered } = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../public/data/payroll/job-history.json'), 'utf8'))
const START = ['here', 'first', 'listed', 'again'], SHORT = /^(Seasonal|Temporary|Call-In)\b/
const moves = people.flatMap((p) => p.j.filter((j, i) => i > 0 && !START.includes(j.k) && !SHORT.test(titles[j.t])).map((j) => ({ p, j })))
const seasons = people.flatMap((p) => p.j.filter((j) => SHORT.test(titles[j.t])).flatMap((j) => [j, ...(j.z ?? [])])), leavings = people.flatMap((p) => p.q ?? [])
const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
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
      // A link that names someone: one person, with what the Town paid them each year, and their jobs only once a reader asks.
      const one = people.find((p) => p.id === 'greenwood-frank')
      await page.goto(`${site}/job-history/?q=${encodeURIComponent(one.k)}`, { waitUntil: 'networkidle', timeout: 30000 })
      const look = page.locator('#look-up').locator('..'), list = page.locator('#by-year').locator('..')
      const cards = look.locator('.jh-person'), find = look.getByLabel('Name or job title')
      await cards.first().waitFor({ timeout: 30000 })
      const first = (await cards.first().innerText()).replace(/\s+/g, ' ')
      is(await cards.count() === 1 && !(await cards.first().evaluate((el) => el.open)), `a link to ${one.n} lists ${await cards.count()} people, or opens their details`)
      is(Object.keys(covered).every((y) => { const g = one.y.find((x) => x.y === Number(y))?.g; return first.includes(g === undefined ? `${y} —` : `${y} ${usd(g)}`) }), `${one.n} starts with “${first}”, not each year’s total`)
      is(!one.j.some((j) => first.includes(titles[j.t])) && !first.includes('Resolution') && first.includes('See details'), `before “See details”, ${one.n} shows “${first}”`)
      const details = async () => { await cards.first().locator('> summary').click(); await cards.first().locator('.jh-jobs > li').first().waitFor() }
      await details()
      is((await cards.first().innerText()).includes('Hide details'), 'open details don’t say how to close them')
      const jobs = await cards.first().locator('.jh-jobs > li').allInnerTexts()
      is(jobs.length === one.j.length && jobs.every((t, i) => t.includes(titles[one.j[i].t]) && (!one.j[i].r || t.includes(`Resolution ${one.j[i].r}`))), `${one.n}’s jobs read “${jobs.join(' / ').replace(/\s+/g, ' ').slice(0, 200)}”`)
      is(jobs.some((t) => t.includes('at lower pay')), 'a move to lower pay isn’t marked')
      is(await fits(), 'an open person is wider than the window')
      // Their pay, year by year, is open too: the pay the Board set, what it comes to, and what the Town paid.
      const table = (await cards.first().locator('.jh-years tbody tr').allInnerTexts()).map((t) => t.replace(/\s+/g, ' '))
      is(table.length === one.y.length && one.y.every((y, i) => table[i].startsWith(String(y.y)) && ['p', 'e', 'g'].every((k) => y[k] === undefined || table[i].includes(usd(y[k])))), `${one.n}’s pay by year reads “${table.join(' / ').slice(0, 200)}”`)
      is(one.y.some((y, i) => y.a && table[i].includes('about $')), 'a year-end figure that is only about right doesn’t say so')

      // Someone who left and came back, found by the surname they no longer use.
      const back = people.find((p) => p.id === 'merrifield-denise')
      await find.fill('Timmons')
      is(await cards.count() === 1 && (await cards.first().innerText()).includes(back.n), 'an old surname doesn’t find its person')
      await details()
      const left = await cards.first().locator('.jh-jobs > li').allInnerTexts()
      is(left.length === back.j.length + back.q.length && left[1].includes('Resigned') && left[1].includes(`Resolution ${back.q[0].r}`), `${back.n}’s departure reads “${left[1]}”`)
      // A seasonal job given year after year is one entry, with each season inside it.
      const boat = people.find((p) => p.id === 'quick-richard')
      await find.fill('Quick Richard')
      await details()
      await cards.first().getByText(`The same job again ${boat.j[0].z.length} times`).click()
      is(await cards.first().locator('.jh-jobs details li').count() === boat.j[0].z.length, 'the seasons of a seasonal job are not all listed')
      is((await cards.first().innerText()).includes('the last day the vote gives'), 'a seasonal job doesn’t say when its vote ends it')
      is(await fits(), 'an open list of seasons is wider than the window')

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
      for (const [choice, n] of [['promoted', moves.filter((m) => m.j.k === 'promoted').length], ['retitled', moves.filter((m) => m.j.k === 'retitled').length], ['back', moves.filter((m) => m.j.k === 'back').length], ['fulltime', moves.filter((m) => m.j.ft).length], ['short', seasons.length], ['left', leavings.length], ['down', moves.filter((m) => m.j.down).length]]) {
        await what.selectOption(choice)
        is((await list.getByRole('status').innerText()).includes(`${n.toLocaleString('en-US')}, latest first`) || (await list.getByRole('status').innerText()).includes(`${n}, latest first`), `“${choice}” says “${await list.getByRole('status').innerText()}”, expected ${n}`)
      }
      is(await rows.count() === moves.filter((m) => m.j.down).length && (await rows.first().innerText()).includes('at lower pay'), 'the moves to lower pay are not all shown')
      is(!(await rows.allInnerTexts()).some((t) => t.includes('$')), 'the list by year shows pay before “See details”')
      await what.selectOption('moves')
      await list.getByRole('button', { name: `Show all ${moves.length}` }).click()
      is(await rows.count() === moves.length, `“Show all” lists ${await rows.count()} changes, expected ${moves.length}`)
      is(await fits(), 'the whole list is wider than the window')
      // A name in it opens that person's details.
      const chosen = await rows.nth(3).locator('.jh-name').innerText()
      await rows.nth(3).locator('.jh-name').click()
      await cards.first().locator('.jh-jobs > li').first().waitFor()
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
