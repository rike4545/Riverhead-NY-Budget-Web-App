// Works "Work out a borrowing" on /capital-debt/ (components/BorrowingCost.tsx) in a browser: each kind of borrowing, a box left
// wrong, and the buttons that start from a project, on a laptop and a phone. The answers below were worked out by hand from the
// price lists in etl/data/capital-projects, so a slip in lib/borrowing-costs.ts shows here.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/borrowing-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { steady } from './steady.mjs'

/** Kind, amount, rate, length, then the interest, Orrick's fee, Hawkins's fee, the advisor's, and the two totals. */
const CASES = [
  ['ban', '18,500,000', '3.25', '12', '$601,250', '$15,720', '$5,950', '$17,800', '$634,770', '$625,000'],
  ['ban', '250000', '3.25', '12', '$8,125', '$2,210', '$1,775', '$6,850', '$17,185', '$16,750'],
  ['ban', '1500000', '4', '6', '$30,000', '$3,895', '$2,400', '$7,600', '$41,495', '$40,000'],
  ['tan', '10000000', '3.25', '12', '$325,000', '$15,005', '$5,950', 'No price', '$340,005', '$330,950'],
  ['ran', '10000000', '3.25', '12', '$325,000', '$12,505', '$5,950', 'No price', '$337,505', '$330,950'],
  ['budget', '2000000', '3.25', '12', '$65,000', '$6,505', '$2,650', 'No price', '$71,505', '$67,650'],
  ['bond', '18500000', '4', '20', '$8,725,248', '$30,980', '$10,950', '$20,800', '$8,777,028', '$8,756,998'],
  ['smallBond', '1880000', '4', '15', '$656,339', '$7,804', '$3,098', '$10,828', '$674,971', '$670,265'],
  ['installment', '500000', '4', '5', '$61,568', '$4,110', '$1,925', 'No price', '$65,678', '$63,493'],
]

export async function checkBorrowing(browser, site, axeUrl) {
  const problems = []
  let finished = 0
  await Promise.all([{ width: 1280, height: 900 }, { width: 390, height: 844 }].map(async (viewport) => {
    const name = `${viewport.width} px`
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    await steady(context)
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const is = (ok, what) => { if (!ok) problems.push(`borrowing calculator, ${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`borrowing calculator, ${name}: ${String(e).slice(0, 200)}`))
    try {
      await page.goto(`${site}/capital-debt/`, { waitUntil: 'networkidle', timeout: 30000 })
      const box = page.locator('#cost-of-borrowing')
      await page.waitForFunction(() => Object.keys(document.querySelector('#cost-of-borrowing select') ?? {}).some((k) => k.startsWith('__reactProps')), null, { timeout: 30000 })
      const kind = box.getByLabel('Kind of borrowing'), amount = box.getByLabel('Amount, in dollars'), rate = box.getByLabel('Interest rate, in percent'), length = box.getByLabel('For how long')
      const table = box.locator('table', { hasText: 'In all' }), status = box.getByRole('status')
      const row = async (label) => (await table.locator('tr').filter({ has: page.locator('th', { hasText: label }) }).locator('td').allInnerTexts()).join(' ')
      for (const [k, a, r, n, interest, orrick, hawkins, advisor, first, second] of CASES) {
        await kind.selectOption(k); await amount.fill(a); await rate.fill(r); await length.selectOption(n)
        const got = [await row('Interest'), await row('Bond counsel'), await row('Financial advisor'), await row('In all')].join(' | ')
        const want = [`${interest} ${interest}`, `${orrick} ${hawkins}`, `${advisor} ${advisor}`, `${first} ${second}`].join(' | ')
        is(got === want, `${k} of ${a} at ${r}% for ${n}: “${got}”, expected “${want}”`)
        is((await status.innerText()).includes(first) && (await status.innerText()).includes(second), `${k}: the sentence reads “${await status.innerText()}”`)
      }
      // A box left wrong says what to do, and takes the answer away rather than leaving an old one.
      await kind.selectOption('bond'); await amount.fill('5')
      is(await box.getByText('Enter an amount from $10,000 to $100,000,000.').isVisible() && await amount.getAttribute('aria-invalid') === 'true' && await table.count() === 0, 'a tiny amount isn’t refused')
      await kind.selectOption('smallBond'); await amount.fill('6000000')
      is(await box.getByText('The private sale price is for less than $5,000,000.').isVisible(), 'a private sale of $6,000,000 isn’t refused')
      await amount.fill('4000000'); await rate.fill('')
      is(await box.getByText('Enter a rate from 0 to 15.').isVisible() && await table.count() === 0, 'an empty rate isn’t refused')
      await rate.fill('0')
      is((await row('Interest')) === '$0 $0', `interest at 0% is “${await row('Interest')}”`)
      // Starting from a project the Board has approved.
      await box.getByRole('button', { name: 'Ambulance building, $8,100,000' }).click()
      is(await kind.inputValue() === 'bond' && await amount.inputValue() === '8,100,000', 'the ambulance building button doesn’t fill in the boxes')
      is(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'the page is wider than the window')
      if (axeUrl) {
        await amount.fill('5')
        await page.addScriptTag({ url: axeUrl })
        const bad = await page.evaluate(async () => (await window.axe.run('#cost-of-borrowing', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
        is(bad.length === 0, `axe: ${bad.join(' | ')}`)
      }
      finished++
    } catch (error) { problems.push(`borrowing calculator, ${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }))
  return { problems, finished }
}

if (process.argv[1]?.endsWith('borrowing-checks.mjs')) {
  const { createRequire } = await import('node:module')
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const { problems, finished } = await checkBorrowing(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', process.argv[3])
  await browser.close()
  for (const p of problems) console.error(p)
  console.log(problems.length || finished < 2 ? `${problems.length} problem(s)` : 'The borrowing calculator works, on a laptop and a phone.')
  process.exitCode = problems.length || finished < 2 ? 1 : 0
}
