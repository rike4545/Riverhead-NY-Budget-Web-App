// Opens every page as a reader far away on a later day would: 400 days after it was built, in Tokyo, in a browser set to
// German. A page is built once and read on other days. If the browser works out different words from the ones built into
// the page, React throws the page away and draws it all again (error 418). Until December 2026 the campaign finance page
// did that on every day but the one it was built, because of its count of days to the next election, and five more did it
// for readers whose browser writes 1,234 another way.
//
// Then it reads that count on the days around an election, on both sides of midnight in Riverhead.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/wake-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { existsSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const DAY = 86_400_000
const out = resolve(process.cwd(), 'out')
const built = (rel = '') => readdirSync(join(out, rel), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== '_next')
  .flatMap((d) => [`${rel}${d.name}/`, ...built(`${rel}${d.name}/`)]).filter((path) => existsSync(join(out, path, 'index.html')))

/** Waits until React has taken over the whole page, down to the last link in the footer, and had time to report an error. */
const awake = async (page) => {
  await page.waitForFunction(() => Object.keys([...document.querySelectorAll('footer a')].at(-1) ?? {}).some((k) => k.startsWith('__reactProps')), null, { timeout: 15000 })
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 120))))
}

export async function checkWaking(browser, site) {
  const problems = [], paths = ['', ...built()], total = paths.length
  await Promise.all(Array.from({ length: 4 }, async () => {
    const context = await browser.newContext({ locale: 'de-DE', timezoneId: 'Asia/Tokyo' }), page = await context.newPage()
    await context.route(/api\.weather\.gov/, (route) => route.abort()) // two for every page would be rude, and these are as far off as the pages' own clocks
    let errors = []
    page.on('pageerror', (e) => errors.push(/#(418|423|425)\b|hydrat/i.test(String(e)) ? 'its words are not the ones it was built with, so React draws the whole page again' : String(e).slice(0, 160)))
    await page.clock.setFixedTime(new Date(Date.now() + 400 * DAY))
    while (paths.length) {
      const path = paths.shift(); errors = []
      try { await page.goto(`${site}/${path}`, { waitUntil: 'load', timeout: 30000 }); await awake(page) } catch (e) { errors.push(String(e).split('\n')[0].slice(0, 160)) }
      for (const e of new Set(errors)) problems.push(`/${path} opened 400 days later in Tokyo, in German: ${e}`)
    }
    await context.close()
  }))

  // The count to an election, in the panel of the first person on /campaign-finance/ with one to come. The built page gives a
  // date alone, because a count built into it would be old the next day.
  const read = async (at, zone, hash) => {
    const context = await browser.newContext({ timezoneId: zone, viewport: { width: 1280, height: 900 } }), page = await context.newPage()
    await context.route(/api\.weather\.gov/, (route) => route.abort())
    try {
      if (at) await page.clock.setFixedTime(at)
      await page.goto(`${site}/campaign-finance/${hash}`, { waitUntil: 'load', timeout: 30000 }); await awake(page)
      for (const row of hash ? [null] : await page.locator('.cf-row').all()) {
        if (row) await row.click()
        const text = await page.locator('.cf-panel').evaluate((el) => el.textContent.replace(/\s+/g, ' ')), date = text.match(/Next election: (\w{3} \d{1,2}, \d{4})/)?.[1]
        if (hash || date) return { text, date, hash: new URL(page.url()).hash }
      }
      return {}
    } finally { await context.close() }
  }
  try {
    const html = (await (await fetch(`${site}/campaign-finance/`)).text()).replace(/<!--.*?-->|<[^>]+>/g, '')
    for (const [, on, after] of html.matchAll(/Next election: (\w{3} \d{1,2}, \d{4})(.{12})/g)) {
      if (/^ \(/.test(after)) problems.push(`/campaign-finance/ as built: the count of days is part of the page (“${on}${after}”), so it is old the next day`)
      if (Date.parse(`${on} 17:00 UTC`) < Date.now() - 2 * DAY) problems.push(`/campaign-finance/ as built: ${on} is called the next election, and it has been held`)
    }
    const { date, hash } = await read(null, 'America/New_York', '')
    if (!date) problems.push('/campaign-finance/: no one on the Town Board has a next election')
    const noon = Date.parse(`${date} 17:00 UTC`) // midday in Riverhead, summer or winter
    const cases = !date ? [] : [
      [noon - 30 * DAY, 'America/New_York', `Next election: ${date} (30 days)`],
      [noon - DAY, 'America/New_York', `Next election: ${date} (1 day)`],
      [noon - DAY, 'Asia/Tokyo', `Next election: ${date} (1 day)`], // already election day in Tokyo
      [noon - 14 * 3_600_000, 'America/New_York', `Next election: ${date} (1 day)`], // ten or eleven at night, the evening before
      [noon, 'America/New_York', `Next election: ${date} (today)`],
      [noon + DAY, 'America/New_York', `Election held: ${date}`],
    ]
    await Promise.all(cases.map(async ([at, zone, want]) => {
      const { text } = await read(new Date(at), zone, hash)
      if (!text.includes(want)) problems.push(`/campaign-finance/${hash} at ${new Date(at).toISOString().slice(0, 16)} UTC in ${zone}: it does not say “${want}”`)
    }))
  } catch (e) { problems.push(`/campaign-finance/: ${String(e).split('\n')[0].slice(0, 200)}`) }
  return { problems, pages: total }
}

if (process.argv[1]?.endsWith('wake-checks.mjs')) {
  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const { problems, pages } = await checkWaking(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App')
  await browser.close()
  for (const p of problems) console.error(`WAKING UP: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : `${pages} pages wake up as they were built, and the count to the next election is right.`)
  process.exitCode = problems.length ? 1 : 0
}
