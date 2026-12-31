// Works the salary lookup on /pay-and-inflation/ (components/PayLookup.tsx) in a browser: a job, a name, the three views, pay by
// the hour, each kind of job, each order, "Show all" and a search that finds nothing, on a laptop and a phone. Then the pay
// scales under it (components/PayScale.tsx): each scale, a group, a year and who is on a step. An hourly rate always has four
// decimals, as the Town prints one.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/pay-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { steady } from './steady.mjs'

const data = join(dirname(fileURLToPath(import.meta.url)), '../public/data')
const { salaries, next, hours, scale } = JSON.parse(readFileSync(join(data, 'salary/pay-and-inflation.json'), 'utf8'))
const index = JSON.parse(readFileSync(join(data, 'price-index.json'), 'utf8')).years
const change = (pay, was, year) => pay / (was * index[2026].index / index[year].index) - 1
const said = (c) => (Math.abs(c) <= 0.02 ? 'About even' : `${(Math.abs(c) * 100).toFixed(1)}% ${c < 0 ? 'behind' : 'ahead'}`)

const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`
/** "$73.2283 an hour", from the yearly pay and the hours in the person's week. */
const byHour = (pay, week) => `$${(pay / hours[week]).toFixed(4)} an hour`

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
      is((await cell(rows.first(), 'Beside prices')).startsWith(said(change(receiver.pay, receiver.then, 2019))), 'the Receiver of Taxes has the wrong figure')
      is((await cell(rows.first(), 'Kept up with prices')) === usd(Number((receiver.then * index[2026].index / index[2019].index).toPrecision(4))), `the Receiver of Taxes would have kept up at “${await cell(rows.first(), 'Kept up with prices')}”`)

      // A person who shares a line: the line says whose it is, and how many share it.
      const top = salaries.filter((s) => s.title === 'Police Officer' && s.step === 'Top step')
      await find.fill(top[3].name.split(',')[0])
      is((await box.innerText()).includes(`${top[3].name}, one of ${top.length} people`), `${top[3].name} isn’t shown as one of ${top.length} at the top step`)

      // The person's own pay, from their first salary on a list since 2009.
      await box.getByRole('button', { name: 'The person' }).click()
      const own = rows.filter({ hasText: top[3].name }), start = top[3].began
      is(await own.count() === 1, `${top[3].name} isn’t in the people view`)
      is((await cell(own.first(), 'Beside prices')).startsWith(said(change(top[3].pay, start.pay, start.year))), `${top[3].name} has the wrong figure for their own pay`)
      is((await cell(own.first(), 'First salary')).replace(/\s+/g, ' ') === `${usd(start.pay)} in ${start.year}`, `${top[3].name}’s first salary is “${await cell(own.first(), 'First salary')}”`)
      is((await cell(own.first(), 'Pays in 2026')).replace(/\s+/g, ' ') === `${usd(top[3].pay)} ${byHour(top[3].pay, top[3].week)}`, `${top[3].name} is shown at “${await cell(own.first(), 'Pays in 2026')}”`)
      // No hourly rate for an elected office, which has no set hours.
      await find.fill(salaries.find((s) => s.title === 'Receiver of Taxes').name)
      is(!(await rows.first().innerText()).includes('an hour'), 'an elected office has an hourly rate')
      const old = salaries.find((s) => s.began?.year === 2009 && s.began.title !== s.title)
      await find.fill(old.name)
      is((await rows.first().innerText()).includes(`Started as ${old.began.title}`), `${old.name}’s first job isn’t shown`)
      const fresh = salaries.find((s) => !s.began)
      await find.fill(fresh.name)
      is((await rows.first().innerText()).includes('First on the list in 2026'), `${fresh.name} isn’t shown as new`)

      // Nothing found, then everyone.
      await find.fill('zzzz')
      is(await box.getByRole('status').innerText() === 'Nothing matches “zzzz”.', 'a search that finds nothing doesn’t say so')
      await find.fill('')
      await box.getByRole('button', { name: `Show all ${salaries.length}` }).click()
      is(await rows.count() === salaries.length, `“Show all” lists ${await rows.count()} people, expected ${salaries.length}`)
      is(await fits(), 'the whole list is wider than the window')

      // The draft 2027 lists: a raise the lists give, one on top of them, and someone new.
      await box.getByRole('button', { name: '2027 raises' }).click()
      const raised = next.salaries.find((s) => s.was && s.raised && s.week), joined = next.salaries.find((s) => !s.was)
      await find.fill(raised.name)
      const up = rows.filter({ hasText: raised.name }).first()
      is((await cell(up, 'Proposed for 2027')).replace(/\s+/g, ' ') === `${usd(raised.raised)} ${byHour(raised.raised, raised.week)}`, `${raised.name} is proposed “${await cell(up, 'Proposed for 2027')}”`)
      is((await cell(up, 'Raise')).startsWith(`${((raised.raised / raised.was - 1) * 100).toFixed(1)}%`) && (await up.innerText()).includes(`Includes a separate raise of ${usd(raised.raised - raised.list)}.`), `${raised.name} has the wrong 2027 raise`)
      await find.fill(joined.name)
      is((await cell(rows.first(), 'Paid in 2026')) === 'Not on the 2026 list', `${joined.name} isn’t shown as new in 2027`)
      await find.fill('')
      const cut = await box.locator('[data-scroll-region]').evaluate((el) => el.scrollWidth - el.clientWidth)
      is(cut <= 1, `the 2027 raises run ${cut} px past the edge`)
      await box.getByRole('button', { name: `Show all ${next.salaries.length}` }).click()
      is(await rows.count() === next.salaries.length, `the 2027 view lists ${await rows.count()} people, expected ${next.salaries.length}`)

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
      // The pay scales: a group with people in it, next year's pay, then the police.
      const steps = page.locator('#steps').locator('..'), pick = (label) => steps.getByLabel(label, { exact: true })
      const operational = scale.schedules.find((s) => s.id === 'operational'), someone = salaries.find((s) => s.scale === 'operational' && /step \d+$/.test(s.step))
      const [, groupId, stepId] = /^Group (\w+), step (\d+)$/.exec(someone.step), group = operational.groups.find((g) => g.group === groupId)
      await pick('Pay scale').selectOption('operational'); await pick('Group').selectOption(groupId)
      const row = steps.locator('tbody tr').filter({ has: page.locator('th', { hasText: new RegExp(`^${stepId}$`) }) })
      const now = salaries.filter((s) => s.scale === 'operational' && s.step === someone.step).length
      is((await row.locator('td').first().innerText()).replace(/\s+/g, ' ') === `${usd(someone.pay)} ${byHour(someone.pay, operational.week)}, ${now} ${now === 1 ? 'person' : 'people'}`, `step ${stepId} of group ${groupId} reads “${await row.locator('td').first().innerText()}”`)
      is(await steps.locator('tbody tr').count() === 17, `the group has ${await steps.locator('tbody tr').count()} rows of steps, expected 17`)
      await pick('Year').selectOption('2027')
      const later = Math.round((group.start + scale.steps.indexOf(stepId) * group.half) * (1 + scale.terms[0].percent / 100) * 100 + scale.terms[0].flat * 100) / 100
      is((await row.locator('td').first().innerText()).startsWith(usd(later)), `step ${stepId} in 2027 reads “${await row.locator('td').first().innerText()}”, expected ${usd(later)}`)
      await pick('Pay scale').selectOption('police')
      is(await steps.locator('tbody tr').count() === 7, `the police officers’ scale has ${await steps.locator('tbody tr').count()} steps, expected 7`)
      const loose = (await page.locator('main').innerText()).match(/\$\d+\.\d+ an hour/g).filter((t) => !/^\$\d+\.\d{4} /.test(t))
      is(loose.length === 0, `an hourly rate without four decimals: ${loose[0]}`)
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
  console.log(problems.length || finished < 2 ? `${problems.length} problem(s)` : 'The salary lookup and the pay scales work, on a laptop and a phone.')
  process.exitCode = problems.length || finished < 2 ? 1 : 0
}
