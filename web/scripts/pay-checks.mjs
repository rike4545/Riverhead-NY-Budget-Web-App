// Works the salary lookup on /pay-and-inflation/ (components/PayLookup.tsx) in a browser: a job, a name, the two views, each
// kind of job, each order, "Show all" and a search that finds nothing, on a laptop and a phone.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/pay-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { steady } from './steady.mjs'

const data = join(dirname(fileURLToPath(import.meta.url)), '../public/data')
const { salaries } = JSON.parse(readFileSync(join(data, 'salary/pay-and-inflation.json'), 'utf8'))
const index = JSON.parse(readFileSync(join(data, 'price-index.json'), 'utf8')).years
const change = (pay, was, year) => pay / (was * index[2026].index / index[year].index) - 1
const said = (c) => (Math.abs(c) <= 0.02 ? 'About even' : `${(Math.abs(c) * 100).toFixed(1)}% ${c < 0 ? 'less' : 'more'}`)

export async function checkPay(browser, site, axeUrl) {
  const problems = []
  let finished = 0
  await Promise.all([{ width: 1280, height: 900 }, { width: 390, height: 844 }].map(async (viewport) => {
    const name = `${viewport.width} px`
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    await steady(context)
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const is = (ok, what) => { if (!ok) problems.push(`pay lookup, ${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`pay lookup, ${name}: ${String(e).slice(0, 200)}`))
    try {
      await page.goto(`${site}/pay-and-inflation/`, { waitUntil: 'networkidle', timeout: 30000 })
      const box = page.locator('#look-up').locator('..')
      await page.waitForFunction(() => Object.keys(document.querySelector('#look-up')?.parentElement?.querySelector('button') ?? {}).some((k) => k.startsWith('__reactProps')), null, { timeout: 30000 })
      const rows = box.locator('tbody tr')
      const find = box.getByLabel('Find a job or a name'), kind = box.getByLabel('Which jobs'), order = box.getByLabel('Order')
      const cell = (row, label) => row.locator(`td[data-label="${label}"]`).innerText()
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)

      // A job, by its name.
      await find.fill('receiver of')
      is(await rows.count() === 1, `“receiver of” finds ${await rows.count()} rows, expected 1`)
      const receiver = salaries.find((s) => s.title === 'Receiver of Taxes')
      is((await cell(rows.first(), 'What it buys')).startsWith(said(change(receiver.pay, receiver.then, 2019))), 'the Receiver of Taxes has the wrong figure')

      // A person who shares a line: the line says whose it is, and how many share it.
      const top = salaries.filter((s) => s.title === 'Police Officer' && s.step === 'Top step')
      await find.fill(top[3].name.split(',')[0])
      is((await box.innerText()).includes(`${top[3].name}, one of ${top.length} people`), `${top[3].name} isn’t shown as one of ${top.length} at the top step`)

      // The person's own pay.
      await box.getByRole('button', { name: 'The person' }).click()
      const own = rows.filter({ hasText: top[3].name })
      is(await own.count() === 1, `${top[3].name} isn’t in the people view`)
      is((await cell(own.first(), 'What it buys')).startsWith(said(change(top[3].pay, top[3].first.pay, top[3].first.year))), `${top[3].name} has the wrong figure for their own pay`)
      const fresh = salaries.find((s) => !s.first)
      await find.fill(fresh.name)
      is((await rows.first().innerText()).includes('First on the list in 2026'), `${fresh.name} isn’t shown as new`)

      // Nothing found, then everyone.
      await find.fill('zzzz')
      is(await box.getByRole('status').innerText() === 'Nothing matches “zzzz”.', 'a search that finds nothing doesn’t say so')
      await find.fill('')
      await box.getByRole('button', { name: `Show all ${salaries.length}` }).click()
      is(await rows.count() === salaries.length, `“Show all” lists ${await rows.count()} people, expected ${salaries.length}`)
      is(await fits(), 'the whole list is wider than the window')

      // Kinds and orders, by job.
      await box.getByRole('button', { name: 'The job' }).click()
      await kind.selectOption('elected')
      is(await rows.count() === new Set(salaries.filter((s) => s.kind === 'elected').map((s) => s.title)).size, `${await rows.count()} elected offices`)
      await kind.selectOption('manager')
      await order.selectOption('gain')
      const best = salaries.filter((s) => s.kind === 'manager' && s.then).sort((a, b) => change(b.pay, b.then, 2019) - change(a.pay, a.then, 2019))[0]
      is((await rows.first().innerText()).startsWith(best.title), `the biggest gain isn’t ${best.title}`)
      await order.selectOption('pay')
      const most = Math.max(...salaries.filter((s) => s.kind === 'manager').map((s) => s.pay))
      is((await rows.first().innerText()).includes(`$${Math.round(most).toLocaleString('en-US')}`), 'the highest pay isn’t first')
      if (axeUrl) {
        await page.addScriptTag({ url: axeUrl })
        const bad = await page.evaluate(async () => (await window.axe.run('main', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
        is(bad.length === 0, `axe: ${bad.join(' | ')}`)
      }
      finished++
    } catch (error) { problems.push(`pay lookup, ${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }))
  return { problems, finished }
}

if (process.argv[1]?.endsWith('pay-checks.mjs')) {
  const { createRequire } = await import('node:module')
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const { problems, finished } = await checkPay(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', process.argv[3])
  await browser.close()
  for (const p of problems) console.error(p)
  console.log(problems.length || finished < 2 ? `${problems.length} problem(s)` : 'The salary lookup works, on a laptop and a phone.')
  process.exitCode = problems.length || finished < 2 ? 1 : 0
}
