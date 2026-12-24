// Drives the easter eggs in the search boxes (components/Festive.tsx) in a browser: the holiday decorations, on days that
// are and are not holidays, and the Tomcat flyby.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/holiday-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
const PAGE = '/top-earners/', NEXT = '/reserves/'

export async function checkHolidays(browser, site, axeUrl) {
  const problems = [], visits = []
  /** Adds a visit: a page on a day, in New York, and what to check there. */
  const run = (...visit) => visits.push(visit)
  const make = async (name, day, path, options, body) => {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 760 }, ...options })
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
    const open = async (to) => {
      await page.goto(`${site}${to}`, { waitUntil: 'networkidle', timeout: 30000 })
      await page.waitForFunction(() => Object.keys(document.querySelector('.nav-root button') ?? {}).some((k) => k.startsWith('__reactProps')), null, { timeout: 30000 })
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 80)))) // React sets its listeners just after
    }
    try {
      await page.clock.setFixedTime(new Date(`${day}T19:00:00Z`))
      // The plane is held where it starts, so a slow machine can't miss it. The checks move it.
      await page.addInitScript(() => addEventListener('animationstart', (e) => { if (e.animationName === 'fly-over') document.getAnimations().filter((a) => /^fly-/.test(a.animationName ?? '')).forEach((a) => a.pause()) }, true))
      await open(path)
      await body(page, is, open)
    } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }
  const box = async (p) => { const b = p.locator('.nav-find-button'); await ((await b.isVisible()) ? b : p.locator('.nav-toggle')).click(); return p.locator('.nav-field input') }
  const type = async (field, text) => { await field.fill(text); await field.press('Enter') }
  const garland = (p) => p.locator('.fest-garland > svg')
  const goesUp = (p) => garland(p).waitFor({ state: 'attached' }).then(() => true, () => false)
  const isDown = async (p) => { await p.waitForTimeout(150); return (await p.locator('.fest-garland, .fest-wrap').count()) === 0 }
  const note = (p) => p.locator('.fest-note')
  const greeting = async (p, words) => note(p).getByRole('status').filter({ hasText: words }).waitFor().then(() => true, () => false)
  /** Scrolls to the footer and gives its icon time to load: longer when it should be there, on a busy machine. */
  const offered = async (p, time = 2500) => { await p.locator('.rbl-foot').scrollIntoViewIfNeeded(); return p.locator('.rbl-foot-fest').waitFor({ timeout: time }).then(() => true, () => false) }
  /** When the last thing to move stops, in milliseconds. It is read from the styles, so it doesn't matter whether that has passed. */
  const longest = (p) => p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.fest-garland *, .fest-wrap *, .fly *')].flatMap((el) => {
    const c = getComputedStyle(el), each = (v) => v.split(', ').map((t) => (t.endsWith('ms') ? parseFloat(t) : parseFloat(t) * 1000))
    const [length, delay, times] = [each(c.animationDuration), each(c.animationDelay), c.animationIterationCount.split(', ').map(Number)]
    return c.animationName === 'none' || !el.checkVisibility() ? [0] : c.animationName.split(', ').map((_, i) => delay[i % delay.length] + length[i % length.length] * times[i % times.length])
  })))
  const axe = async (p, is, what) => {
    if (!axeUrl) return
    await p.addScriptTag({ url: axeUrl })
    const bad = await p.evaluate(async () => (await window.axe.run('.fest-note', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
    is(bad.length === 0, `axe, ${what}: ${bad.join(' | ')}`)
  }

  run('in the menu’s search on December 23', '2026-12-23', PAGE, {}, async (p, is, open) => {
    const field = await box(p)
    await type(field, '/festive')
    is(await goesUp(p), '/festive puts nothing up')
    is(p.url().endsWith(PAGE) && (await field.inputValue()) === '', 'the command is still in the box, or was searched for')
    is(await greeting(p, 'Merry Christmas.'), 'the note does not say Merry Christmas')
    is(await p.locator('.nav-field .fest-wrap .fest-lit').count() > 12 && await p.locator('.fest-garland .fest-lit').count() > 20, 'the lights do not go around the box and along the masthead')
    const ends = await longest(p); is(ends > 0 && ends < 5000, `something moves for ${Math.round(ends)} ms; it must hold still within five seconds`)
    await axe(p, is, 'the note in light mode')
    await field.fill('police'); await p.locator('.nav-hit').first().waitFor()
    is(await garland(p).count() === 1, 'the lights go out when the next search is typed')
    await open(NEXT)
    is(await goesUp(p), 'the lights do not stay up on the next page')
    is(await note(p).isHidden() && await longest(p) === 0, 'on the next page the note opens again, or the lights move')
    const again = await box(p)
    await type(again, '/festive'); is(await greeting(p, 'Season’s greetings, Riverhead.'), '/festive again does not bring the greeting for everyone')
    await type(again, '/festive'); is(await isDown(p), 'the third /festive does not take them down')
    await open(PAGE)
    is(await isDown(p), 'they are back on the page after')
  })
  run('during Hanukkah, with the Christmas lights in season too', '2026-12-06', PAGE, { colorScheme: 'dark' }, async (p, is) => {
    const field = await box(p)
    await type(field, '/festive'); await goesUp(p)
    is(await greeting(p, 'Tonight is the third night'), 'the note does not say which night it is')
    is(await p.locator('.fest-garland .fest-flame').count() === 4 && await p.locator('.nav-field .fest-flame').count() === 4, 'the third night does not show three candles and the shamash')
    is((await note(p).innerText()).includes('again for Christmas'), 'the note does not say what /festive does next')
    await axe(p, is, 'the note in dark mode')
    await type(field, '/festive'); is(await greeting(p, 'Merry Christmas.'), 'the second /festive does not bring the Christmas lights')
    await type(field, '/festive'); is(await greeting(p, 'Season’s greetings'), 'the third /festive does not bring the greeting for everyone')
    await type(field, '/festive'); is(await isDown(p), 'the fourth /festive does not take them down')
  })
  run('the greeting for everyone', '2026-12-23', PAGE, {}, async (p, is) => {
    await type(await box(p), '/greetings'); await goesUp(p)
    is(await greeting(p, 'Wading River'), 'the note does not greet the hamlets')
    const tongues = await note(p).locator('.fest-tongues li').evaluateAll((all) => all.map((li) => li.lang))
    is(tongues.length > 12 && new Set(tongues).size === tongues.length && tongues.every(Boolean), 'the greetings in other languages are missing, repeated or not marked with their language')
    is(await p.locator('.fest-garland .fest-item').count() > 40, 'the string is bare')
    await axe(p, is, 'the greeting for everyone')
  })
  run('Kwanzaa’s third day', '2026-12-28', PAGE, {}, async (p, is) => {
    const field = await box(p); await type(field, '/festive'); await goesUp(p)
    is(await greeting(p, 'Ujima'), 'the note does not name the day’s principle')
    is(await note(p).getByRole('status').locator('strong').getAttribute('lang') === 'sw', 'the Swahili greeting is not marked as Swahili')
    is(await p.locator('.fest-garland .fest-flame').count() === 3, 'the third day does not show three lit candles')
    const lit = await p.locator('.fest-garland .fest-item:has(.fest-flame) rect').evaluateAll((all) => all.map((r) => r.getAttribute('fill')).sort().join())
    is(lit === '#23252b,#d2403f,#d2403f', `the black candle and the first two red ones are not the ones lit (${lit})`)
  })
  run('Memorial Day', '2026-05-24', PAGE, {}, async (p, is) => {
    is(!await offered(p), 'the footer offers decorations on Memorial Day weekend')
    await p.evaluate(() => scrollTo(0, 0)); await type(await box(p), '/festive'); await goesUp(p)
    is(await greeting(p, 'Remembering those who died in military service.') && await longest(p) === 0, 'the poppies move, or the note is not the day’s')
  })
  run('the Fourth of July on a Saturday', '2026-07-02', PAGE, { colorScheme: 'dark' }, async (p, is) => {
    await type(await box(p), '/4th of July'); await goesUp(p)
    is(await greeting(p, 'Independence Day is Saturday, July 4. Federal offices close on Friday, July 3.'), 'the note does not say when offices close')
    const ends = await longest(p); is(ends > 0 && ends < 5000, `something moves for ${Math.round(ends)} ms`)
  })
  run('the Tomcat', '2026-07-15', '/', {}, async (p, is) => {
    const field = p.locator('.home-search input'); await type(field, '/F-14')
    const plane = p.locator('.fly-path'); await plane.waitFor()
    is((await field.inputValue()) === '' && !p.url().includes('search'), 'the command is still in the box, or was searched for')
    const ends = await longest(p); is(ends > 0 && ends < 5000, `it flies for ${Math.round(ends)} ms; it must be over within five seconds`)
    /** Holds the flight at a moment, and gives where the plane is and how far its wings are swept back. */
    const at = (ms) => p.evaluate((ms) => {
      document.getAnimations().filter((a) => /^fly-/.test(a.animationName ?? '')).forEach((a) => { a.pause(); a.currentTime = ms })
      const [a, b] = getComputedStyle(document.querySelector('.fly .fly-wing')).transform.match(/-?[\d.]+/g)?.map(Number) ?? [1, 0]
      return { x: document.querySelector('.fly-path').getBoundingClientRect().x, sweep: Math.round((Math.atan2(-b, a) * 180) / Math.PI) }
    }, ms)
    const [start, middle, end] = [await at(500), await at(2000), await at(3400)]
    is(start.x < middle.x && middle.x < end.x && start.sweep === 0 && middle.sweep > 5 && end.sweep === 48, `it does not cross with its wings sweeping back: ${JSON.stringify([start, middle, end])}`)
    is(await p.evaluate(() => { const r = document.querySelector('.fly-path').getBoundingClientRect(); return !document.elementFromPoint(Math.min(innerWidth - 5, Math.max(5, r.x + 20)), r.y + 20)?.closest('.fly') }), 'the plane is in the way of clicks')
    await p.evaluate(() => document.getAnimations().filter((a) => /^fly-/.test(a.animationName ?? '')).forEach((a) => a.finish()))
    await plane.waitFor({ state: 'detached' }).catch(() => is(false, 'the plane stays after it has crossed'))
    is(await greeting(p, 'It first flew from there on December 21, 1970.'), 'the note does not say where it first flew')
    await axe(p, is, 'the Tomcat’s note')
    await note(p).getByRole('button', { name: 'Fly it again' }).click(); is(await plane.waitFor().then(() => true, () => false), 'it does not fly again')
    await type(field, '/purim'); await goesUp(p); is(await note(p).count() === 1 && await greeting(p, 'Happy Purim.'), 'its note stays up beside a holiday’s')
    await type(field, '/tomcat'); await plane.waitFor(); is(await garland(p).count() === 1 && await p.locator('.fest-note:visible').count() === 1, 'it takes the decorations down, or two notes show')
    await p.locator('.fest-note:visible').getByRole('button', { name: 'Hide this note' }).click(); is(await p.locator('.fest-note:visible').count() === 0 && await field.evaluate((e) => e === document.activeElement), 'closing its note does not return the keyboard to the search box')
  })
  run('the Tomcat’s note, from the menu’s search', '2026-07-15', PAGE, {}, async (p, is) => {
    await type(await box(p), '/tomcat'); await note(p).waitFor()
    await note(p).getByText('One stands beside').click(); await note(p).getByRole('button', { name: 'Hide this note' }).click()
    is(await p.evaluate(() => document.activeElement?.matches('.nav-find-button, .nav-toggle, .nav-field input')), 'closing it after the menu has closed leaves the keyboard nowhere')
  })
  run('the Tomcat under reduced motion', '2026-07-15', '/', { reducedMotion: 'reduce' }, async (p, is) => {
    await type(p.locator('.home-search input'), '/tomcat'); await note(p).waitFor()
    is(await longest(p) === 0 && await p.locator('.fly').isHidden() && await p.locator('.fly-still').isVisible(), 'something moves, or the plane is not shown still')
  })
  run('a holiday by name, on the home page', '2026-12-23', '/', {}, async (p, is) => {
    const field = p.locator('.home-search input')
    await field.fill('/Purim'); await p.locator('.home-search button').click()
    is(await goesUp(p) && !p.url().includes('search'), 'the Search button searches for the command')
    is(await greeting(p, 'In 2026 it ran from sundown on March 2'), 'the note does not say when Purim was')
    await note(p).locator('select').selectOption('hanukkah'); is(await greeting(p, 'Happy Hanukkah.') && await p.locator('.fest-garland .fest-flame').count() === 9, 'the list does not change the holiday, or the candles are not all lit')
    await type(field, '/passover'); is(await greeting(p, 'Happy Passover.'), 'another command does not replace what is up')
    await type(field, '/festive'); is(await isDown(p), '/festive does not take down a holiday that is out of season')
    await type(field, '/tu bishvat'); await goesUp(p); await note(p).getByRole('button', { name: 'Take them down' }).click()
    is(await isDown(p) && await note(p).isHidden(), 'the button does not take them down')
    is(await field.evaluate((e) => e === document.activeElement), 'taking them down does not return the keyboard to the search box')
    await type(field, '/budget'); await p.waitForURL(/\/search\/\?q=%2Fbudget/).catch(() => is(false, 'something else that starts with a slash is not searched for'))
  })
  run('on the search page', '2026-12-23', '/search/', {}, async (p, is) => {
    await type(p.locator('#site-search'), '/rosh hashanah'); is(await goesUp(p) && await p.locator('.rbl-search-field .fest-wrap').count() === 1, 'the search page’s box is not decorated')
    await p.getByRole('button', { name: 'Ask AI', exact: true }).first().click(); await p.locator('#site-ask').waitFor(); await p.waitForTimeout(200)
    is(await p.locator('.rbl-search-field .fest-wrap').count() === 1, 'the other box is not decorated when it opens')
  })
  run('Yom Kippur', '2026-09-21', PAGE, {}, async (p, is) => {
    is(!await offered(p), 'the footer offers decorations on Yom Kippur')
    await p.evaluate(() => scrollTo(0, 0)); await type(await box(p), '/festive'); await goesUp(p)
    is(await longest(p) === 0 && await p.locator('.fest-garland .fest-flame').count() === 1, 'it is not one still candle')
  })
  run('the footer’s icon in season', '2026-12-23', PAGE, {}, async (p, is) => {
    is(await p.locator('.rbl-foot-fest').count() === 0, 'the drawings load before anyone reaches the footer')
    const icon = p.locator('.rbl-foot-fest')
    is(await offered(p, 9000), 'no icon appears')
    is(await icon.getAttribute('aria-label') === 'Christmas decorations' && await icon.getAttribute('aria-pressed') === 'false', 'its name does not say what it does, or it reads as pressed')
    await icon.click(); is(await goesUp(p) && await icon.getAttribute('aria-pressed') === 'true', 'it does not put them up')
    await note(p).getByRole('button', { name: 'Hide this note' }).press('Enter')
    is(await note(p).isHidden() && await icon.evaluate((e) => e === document.activeElement), 'closing the note does not return the keyboard to the icon')
    await icon.press('Enter'); is(await isDown(p), 'it does not take them down')
  })
  run('the footer out of season', '2026-07-15', PAGE, {}, async (p, is) => {
    is(!await offered(p), 'an icon is in the footer when no holiday is on')
  })
  run('under reduced motion', '2026-12-23', PAGE, { reducedMotion: 'reduce' }, async (p, is) => {
    await type(await box(p), '/festive'); is(await goesUp(p) && await longest(p) === 0, 'something moves, or nothing goes up')
  })
  // The iPhone app's web view: Apple's rules bar hidden features.
  run('inside the iPhone app', '2026-12-23', PAGE, { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148', viewport: { width: 390, height: 844 } }, async (p, is, open) => {
    const field = await box(p); await field.fill('/festive'); await p.waitForTimeout(150)
    await field.press('Enter'); await p.waitForURL(/\/search\//).catch(() => is(false, 'the command is not treated as an ordinary search'))
    is(await p.locator('.fest-garland').count() === 0, 'decorations go up')
    await open(PAGE); const again = await box(p); await again.fill('/tomcat'); await p.waitForTimeout(150)
    await again.press('Enter'); await p.waitForURL(/\/search\//).catch(() => is(false, 'the Tomcat’s command is not treated as an ordinary search'))
  })
  for (const [key, width, zoom] of [['hanukkah', 320, '130'], ['greetings', 320, '130'], ['kwanzaa', 320, '100'], ['tomcat', 390, '130']]) run(`/${key} at ${width}px, text at ${zoom}%`, '2026-12-23', '/', { viewport: { width, height: 700 }, isMobile: true, hasTouch: true }, async (p, is) => {
    await p.evaluate((z) => document.documentElement.setAttribute('data-zoom', z), zoom)
    await type(p.locator('.home-search input'), `/${key}`); await note(p).waitFor(); if (key !== 'tomcat') await goesUp(p)
    const r = await note(p).evaluate((e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, w: innerWidth, h: innerHeight } })
    is(r.left >= 0 && r.right <= r.w + 1 && r.top >= 0 && r.bottom <= r.h + 1, `the note runs off the screen: ${JSON.stringify(r)}`)
    is(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'the page scrolls sideways')
  })
  // Six at a time, so a small machine keeps up.
  await Promise.all(Array.from({ length: 6 }, async () => { while (visits.length) await make(...visits.shift()) }))
  return problems
}

if (process.argv[1]?.endsWith('holiday-checks.mjs')) {
  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const problems = await checkHolidays(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', process.argv[3])
  await browser.close()
  for (const p of problems) console.error(`HOLIDAYS: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : 'Holidays: every check passed.')
  process.exitCode = problems.length ? 1 : 0
}
