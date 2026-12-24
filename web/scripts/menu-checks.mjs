// Drives the site menu (components/SiteNav.tsx) in a browser, in each of its three layouts, by mouse and keyboard,
// with the two other things every page opens with: the masthead's name and the "On this page" list.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/menu-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { steady } from './steady.mjs'

const PAGE = '/top-earners/' // a page inside a topic ("Pay and staff"), long enough to scroll

export async function checkMenu(browser, site, axeUrl) {
  const problems = []
  const run = async (name, options, body) => {
    const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce', ...options })
    await steady(context)
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
    try {
      await page.goto(`${site}${PAGE}`, { waitUntil: 'networkidle', timeout: 30000 })
      // The page is drawn before React takes charge of its buttons, and a click in between is lost. On a busy
      // machine that gap can outlast the network, so wait until the menu and the page's topic button both work.
      await page.waitForFunction(() => ['.nav-root button', '.rbl-topic-link'].every((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith('__reactProps'))), null, { timeout: 30000 })
      await body(page, is)
    } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }
  const layout = (p) => p.evaluate(() => getComputedStyle(document.getElementById('site-menu')).getPropertyValue('--nav-layout').trim())
  const focused = (p) => p.evaluate(() => (document.activeElement?.textContent ?? '').trim())
  const openPanels = (p) => p.locator('.nav-panel:visible').count()
  const topic = (p, t) => p.locator('.nav-topic-button', { hasText: t })
  const fits = (p) => p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
  const labels = (p) => p.locator('.nav-topic-button > span').allTextContents()
  const results = async (p, q) => { await p.locator('.nav-field input').fill(q); await p.waitForFunction(() => document.querySelector('.nav-found')); await p.waitForTimeout(350); return p.locator('.nav-hit strong').allTextContents() }
  const axe = async (p, is, what) => {
    if (!axeUrl) return
    await p.addScriptTag({ url: axeUrl })
    const bad = await p.evaluate(async () => (await window.axe.run('header', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
    is(bad.length === 0, `axe, with ${what}: ${bad.join(' | ')}`)
  }

  // A page's own topic button, in its title band, opens the menu at that topic.
  const fromPage = async (p, is) => {
    await p.locator('.rbl-topic-link').click(); await p.waitForTimeout(100)
    is(await topic(p, 'Pay and staff').getAttribute('aria-expanded') === 'true' && await openPanels(p) === 1, 'the page’s topic button does not open the menu at its topic')
    is(await p.evaluate(() => document.activeElement?.matches('.nav-topic-button')), 'the page’s topic button does not move the keyboard into the menu')
    await p.keyboard.press('Escape'); is(await openPanels(p) === 0, 'Escape does not close the menu the page opened')
  }

  await Promise.all([
    run('from a page at 1280px', { viewport: { width: 1280, height: 720 } }, fromPage),
    run('from a page at 1024px', { viewport: { width: 1024, height: 720 } }, fromPage),
    run('from a page at 390px', { viewport: { width: 390, height: 844 } }, fromPage),
    run('from the end of a page at 390px', { viewport: { width: 390, height: 844 } }, async (p, is) => {
      await p.locator('.rbl-topic-all').click(); await p.waitForTimeout(100)
      is(await topic(p, 'Pay and staff').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }) && await openPanels(p) === 1, 'the last list’s button does not show the topic in the menu')
    }),
    run('bar at 1280px', { viewport: { width: 1280, height: 720 } }, async (p, is) => {
      is(await layout(p) === 'bar', `the layout is "${await layout(p)}", not the bar`)
      is(await fits(p), 'the masthead is wider than the window')
      const stops = await p.evaluate(() => [...document.querySelectorAll('.nav-root button, .nav-root a, .nav-root input')].filter((e) => e.checkVisibility()).length)
      is(stops === 10, `${stops} tab stops in the closed menu, not 10 (Search and nine topics)`)
      for (const t of await labels(p)) {
        await topic(p, t).click()
        is(await topic(p, t).getAttribute('aria-expanded') === 'true' && await openPanels(p) === 1, `opening “${t}” does not show it alone`)
        const box = await p.locator('.nav-panel:visible').boundingBox()
        is(box && box.x >= 0 && box.x + box.width <= 1280 && box.y + box.height <= 720, `the “${t}” panel runs off the window`)
      }
      await axe(p, is, 'a topic open')
      await topic(p, 'Help').click()
      is(await openPanels(p) === 0, 'a second click does not close the topic')
      await topic(p, 'Taxes').hover(); await p.waitForTimeout(200)
      is(await openPanels(p) === 0, 'pointing at a topic opens it')
      await topic(p, 'Taxes').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown')
      is(await focused(p) === 'The 2027 budget', `down from “2027 budget” goes to “${await focused(p)}”`)
      await p.keyboard.press('ArrowDown'); is(await focused(p) === 'What changed from 2026', 'down does not move to the next page')
      await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp')
      is((await focused(p)).startsWith('2027 budget'), 'up from the first page does not go back to its topic')
      await p.keyboard.press('Tab'); await p.keyboard.press('Escape')
      is(await openPanels(p) === 0 && (await focused(p)).startsWith('2027 budget'), 'Escape does not close the topic and go back to it')
      await topic(p, 'Elections').click(); await p.mouse.click(640, 700)
      is(await openPanels(p) === 0, 'a click elsewhere does not close the menu')
      await p.locator('.nav-find-button').click()
      is(await p.evaluate(() => document.activeElement?.matches('.nav-field input')), 'Search does not put the cursor in the field')
      is((await results(p, 'apartments')).includes('Train station project'), '“apartments” does not find the train station project')
      is((await results(p, 'overtme'))[0]?.includes('overtime'), 'a misspelled “overtme” does not find overtime')
      await p.keyboard.press('ArrowDown'); is((await focused(p)).includes('overtime'), 'down from the field does not go to the first result')
      await axe(p, is, 'search results showing')
      const none = await results(p, 'zzzqqq'); is(none.length === 0 && await p.locator('.nav-all').getAttribute('href').then((h) => h.endsWith('/search/?q=zzzqqq')), 'a search with no page does not offer the full search')
      await results(p, 'top earners'); await p.locator('.nav-field input').press('Enter'); await p.waitForURL(/top-earners/)
    }),
    run('two panes at 1024px', { viewport: { width: 1024, height: 720 } }, async (p, is) => {
      is(await layout(p) === 'pane', `the layout is "${await layout(p)}", not two panes`)
      await p.locator('.nav-toggle').click()
      is(await topic(p, 'Pay and staff').getAttribute('aria-expanded') === 'true', 'the panel does not open on the reader’s own topic')
      for (const t of await labels(p)) { await topic(p, t).click(); is(await topic(p, t).getAttribute('aria-expanded') === 'true' && await openPanels(p) === 1, `“${t}” does not show its pages`) }
      await axe(p, is, 'the panel open')
      await p.keyboard.press('ArrowRight'); is(await focused(p) === 'Start here', 'right does not go from a topic to its pages')
      await p.keyboard.press('ArrowLeft'); is((await focused(p)).startsWith('Help'), 'left does not go back to the topic')
      await p.keyboard.press('Escape'); is(await focused(p) === 'Menu', 'Escape does not go back to the Menu button')
    }),
    run('phone at 390px', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async (p, is) => {
      is(await layout(p) === 'list', `the layout is "${await layout(p)}", not the list`)
      await p.locator('.nav-toggle').click()
      const sheet = await p.locator('#site-menu').boundingBox()
      is(sheet && sheet.x === 0 && sheet.width === 390 && Math.abs(sheet.y + sheet.height - 844) < 2, `the menu does not fill the screen (${JSON.stringify(sheet)})`)
      is(await p.locator('.nav-topic-button').last().evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight), 'the last topic is below the fold')
      is(await p.evaluate(() => getComputedStyle(document.documentElement).overflowY === 'hidden'), 'the page behind the menu still scrolls')
      is((await topic(p, 'Pay and staff').textContent()).includes('You’re on: Top earners and overtime'), 'the menu does not say where the reader is')
      await topic(p, 'Spending').tap(); await topic(p, 'Elections').tap()
      // Under the search field, or lower only if everything in it is already showing.
      const seen = await topic(p, 'Elections').evaluate((e) => ({ top: Math.round(e.getBoundingClientRect().top), bottom: Math.round(e.closest('li').getBoundingClientRect().bottom), window: innerHeight }))
      is(await openPanels(p) === 1 && seen.top > 120 && (seen.top < 190 || seen.bottom <= seen.window), `the opened topic is out of view (${JSON.stringify(seen)})`)
      await p.locator('#site-menu').evaluate((e) => e.scrollTo(0, 0)) // axe counts a topic half under the search field as too small a target
      await axe(p, is, 'a topic open')
      is((await results(p, 'who gets a tax break'))[0] === 'IDA tax breaks', '“who gets a tax break” does not lead with IDA tax breaks')
      await p.locator('.nav-toggle').tap(); is(!await p.locator('#site-menu').isVisible(), 'Close does not close the menu')
      // The masthead comes back when the reader scrolls up, and goes again on the way down.
      const mast = () => p.locator('header').first().evaluate((e) => Math.round(e.getBoundingClientRect().bottom))
      await p.evaluate(() => scrollTo(0, 2400)); await p.waitForTimeout(150); is(await mast() <= 0, 'the masthead stays on screen while scrolling down')
      await p.evaluate(() => scrollBy(0, -200)); await p.waitForTimeout(150); is(await mast() >= 60, 'the masthead does not come back when scrolling up')
      await p.locator('.nav-toggle').tap(); is(await p.locator('.nav-topic-button').first().isVisible(), 'the menu does not open from the middle of a page')
    }),
    run('the contents list at 1280px', { viewport: { width: 1280, height: 720 } }, async (p, is) => {
      const list = p.locator('.rbl-on-this-page ol'), button = p.locator('.rbl-on-this-page summary')
      const before = await p.locator('.rbl-page-content').boundingBox()
      await button.click(); is(await list.isVisible(), 'the button does not show the list')
      is((await p.locator('.rbl-page-content').boundingBox()).y === before.y, 'opening the list moves the page')
      await p.keyboard.press('Escape'); is(!await list.isVisible() && await button.evaluate((e) => e === document.activeElement), 'Escape does not put the list away and go back to its button')
      await button.click(); await list.locator('a').last().click(); await p.waitForTimeout(200)
      is(!await list.isVisible() && await p.evaluate(() => scrollY > 200 && location.hash.length > 1), 'choosing a section does not go there and put the list away')
    }),
    ...['100', '130'].flatMap((zoom) => [320, 360, 375, 390].map((width) => run(`masthead at ${width}px, text at ${zoom}%`, { viewport: { width, height: 700 } }, async (p, is) => {
      await p.evaluate((z) => document.documentElement.setAttribute('data-zoom', z), zoom)
      const [name, menu] = await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.brand-name')); return [r.getBoundingClientRect().right, document.querySelector('.nav-toggle').getBoundingClientRect().left] })
      is(name <= menu, `the site's name runs ${Math.round(name - menu)}px under the Menu button`)
      is(await fits(p), 'the page is wider than the window')
    }))),
    run('narrow phone at 320px', { viewport: { width: 320, height: 640 } }, async (p, is) => {
      await p.locator('.nav-toggle').click(); is(await fits(p), 'the open menu is wider than the window')
      await topic(p, 'Land and projects').click(); is(await fits(p), 'an open topic is wider than the window')
    }),
    run('largest text at 1440px', { viewport: { width: 1440, height: 900 } }, async (p, is) => {
      await p.evaluate(() => document.documentElement.setAttribute('data-zoom', '130'))
      is(await layout(p) === 'pane', `at the largest text size the layout is "${await layout(p)}", not two panes`)
      await p.locator('.nav-toggle').click(); await topic(p, 'Help').click()
      const box = await p.locator('#site-menu').boundingBox()
      is(await fits(p) && box && box.y + box.height <= 900, 'at the largest text size the menu runs off the window')
    }),
  ])
  return problems
}

if (process.argv[1]?.endsWith('menu-checks.mjs')) {
  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const problems = await checkMenu(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', process.argv[3])
  await browser.close()
  for (const p of problems) console.error(`MENU: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : 'Menu: every check passed in all three layouts.')
  process.exitCode = problems.length ? 1 : 0
}
