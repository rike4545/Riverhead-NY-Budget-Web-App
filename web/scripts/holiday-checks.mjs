// Drives the holiday decorations (components/Festive.tsx) in a browser: going up by themselves on a holiday, the question
// that asks a reader once how much they want (components/AskEffects.tsx), and the easter eggs in the search boxes, /festive,
// the Tomcat flyby, snow, the New Year's ball, the Big Duck, the two hats and the Town Board's, on days that are and are not
// holidays.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site, all of
// it or the visits whose names match a pattern (a third argument is axe-core's address on that server, for its rules too):
//   node scripts/holiday-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App 'ball|duck|hat'
import { load } from './load-ts.mjs'
import { plain } from './steady.mjs'

const PAGE = '/top-earners/', NEXT = '/reserves/'
const { BOARD_EGGS, MEMBERS } = load('lib/board-eggs.ts')

export async function checkHolidays(browser, site, axeUrl, only = /./) {
  const problems = [], visits = []
  /** Adds a visit: a page on a day, in New York, and what to check there. Nothing goes up by itself unless it says `auto`, so the rest see only what a reader asks for. The question has been asked before unless it says `ask`. */
  const run = (...visit) => { if (only.test(visit[0])) visits.push(visit) }
  const make = async (name, day, path, { auto, ask, flows, contrast, saveData, late, ...options }, body) => {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 760 }, ...options })
    const page = await context.newPage(), when = new Date(day.includes('T') ? day : `${day}T19:00:00Z`)
    if (contrast) await page.emulateMedia({ contrast })
    // A reader who is asked has chosen nothing yet, the weather included, so the Weather Service is kept out instead.
    if (ask) await context.route(/api\.weather\.gov/, (route) => route.abort()); else await plain(context, auto && 'rbl-decorations')
    if (!ask) await context.addInitScript(() => { try { localStorage.setItem('rbl-effects-asked', 'yes') } catch { /* a page with no storage */ } })
    if (saveData) await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
    // A phone so slow that nothing hears of a change in size before the first frame is drawn.
    if (late) await context.addInitScript(() => { window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } })
    page.setDefaultTimeout(8000)
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
    const open = async (to) => {
      await page.goto(`${site}${to}`, { waitUntil: 'networkidle', timeout: 30000 })
      await page.waitForFunction(() => Object.keys(document.querySelector('.nav-root button') ?? {}).some((k) => k.startsWith('__reactProps')), null, { timeout: 30000 })
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 80)))) // React sets its listeners just after
    }
    try {
      if (flows) await page.clock.install({ time: when }); else await page.clock.setFixedTime(when)
      // The plane is held where it starts, so a slow machine can't miss it. The checks move it.
      await page.addInitScript(() => addEventListener('animationstart', (e) => { if (e.animationName === 'fly-over') document.getAnimations().filter((a) => /^fly-/.test(a.animationName ?? '')).forEach((a) => a.pause()) }, true))
      await open(path)
      await body(page, is, open, context)
    } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }
  const box = async (p) => { const b = p.locator('.nav-find-button'); await ((await b.isVisible()) ? b : p.locator('.nav-toggle')).click(); return p.locator('.nav-field input') }
  const type = async (field, text) => { await field.fill(text); await field.press('Enter') }
  const garland = (p) => p.locator('.fest-garland > svg')
  const goesUp = (p) => garland(p).waitFor({ state: 'attached' }).then(() => true, () => false)
  const isDown = async (p) => { await p.waitForTimeout(150); return (await p.locator('.fest-garland, .fest-wrap').count()) === 0 }
  const note = (p) => p.locator('.fest-note'), shown = (p) => p.locator('.fest-note:visible')
  const greeting = async (p, words) => note(p).getByRole('status').filter({ hasText: words }).waitFor().then(() => true, () => false)
  /** Scrolls to the footer and gives its icon time to load: longer when it should be there, on a busy machine. */
  const offered = async (p, time = 2500) => { await p.locator('.rbl-foot').scrollIntoViewIfNeeded(); return p.locator('.rbl-foot-fest').waitFor({ timeout: time }).then(() => true, () => false) }
  /** When the last thing to move stops, in milliseconds. It is read from the styles, so it doesn't matter whether that has passed. */
  const longest = (p) => p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.fest-garland *, .fest-wrap *, .fly *, .snow *, .midnight *, .duck *, .boats *, .hat, .tb *')].flatMap((el) => {
    const c = getComputedStyle(el), each = (v) => v.split(', ').map((t) => (t.endsWith('ms') ? parseFloat(t) : parseFloat(t) * 1000))
    const [length, delay, times] = [each(c.animationDuration), each(c.animationDelay), c.animationIterationCount.split(', ').map(Number)]
    return c.animationName === 'none' || !el.checkVisibility() ? [0] : c.animationName.split(', ').map((_, i) => delay[i % delay.length] + length[i % length.length] * times[i % times.length])
  })))
  /** Holds a show at a moment, by the start of its animations' names, and says where one of its parts is and whether that is in the way of clicks. */
  const held = (p, names, ms, part) => p.evaluate(([names, ms, part]) => {
    document.getAnimations().filter((a) => a.animationName?.startsWith(names)).forEach((a) => { a.pause(); a.currentTime = ms })
    const { left, right, top, bottom } = document.querySelector(part).getBoundingClientRect(), within = (v, most) => Math.min(most - 5, Math.max(5, v))
    return { left, right, top, bottom, blocks: Boolean(document.elementFromPoint(within((left + right) / 2, innerWidth), within((top + bottom) / 2, innerHeight))?.closest('.midnight, .duck, .boats, .tb')) }
  }, [names, ms, part])
  /** Lets a show that was held run from a moment close to its end. */
  const letGo = (p, names, ms) => p.evaluate(([names, ms]) => document.getAnimations().filter((a) => a.animationName?.startsWith(names)).forEach((a) => { a.currentTime = ms; a.play() }), [names, ms])
  const axe = async (p, is, what, where = '.fest-note') => {
    if (!axeUrl) return
    await p.addScriptTag({ url: axeUrl })
    // Words that are still fading in are pale for a moment, so what is measured is what is there once they have.
    await p.evaluate((where) => Promise.all([...document.querySelectorAll(where)].flatMap((e) => e.getAnimations({ subtree: true })).filter((a) => a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime)).map((a) => a.finished.catch(() => {}))), where)
    const bad = await p.evaluate(async (where) => (await window.axe.run(where, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`), where)
    is(bad.length === 0, `axe, ${what}: ${bad.join(' | ')}`)
  }

  /** Whether the string stays down, given time for the calendar to have put it up: it waits for an idle moment, then for the drawings. */
  const staysDown = async (p) => { await p.evaluate(() => new Promise((done) => requestIdleCallback(() => setTimeout(done, 350), { timeout: 3000 }))); return (await p.locator('.fest-garland, .fest-wrap').count()) === 0 }
  const which = (p) => p.locator('.fest-garland').getAttribute('data-holiday')
  const setting = (p) => p.getByRole('group', { name: 'Holiday decorations' })
  const drawings = (p) => p.evaluate(async () => (await Promise.all(performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.js') && r.name.startsWith(location.origin)).map((r) => fetch(r.name).then((x) => x.text())))).some((js) => js.includes('fest-garland')))

  run('by itself, two days before Christmas', '2026-12-23', PAGE, { auto: true }, async (p, is, open) => {
    is(await goesUp(p) && await which(p) === 'greetings', 'the season’s greetings do not go up by themselves')
    is(await note(p).isHidden() && await p.locator('.fest-wrap').count() === 0, 'a note opens, or the search box is decorated, without anyone asking')
    const ends = await longest(p); is(ends > 0 && ends < 5000, `something moves for ${Math.round(ends)} ms; it must hold still within five seconds`)
    const place = () => p.evaluate(() => [document.querySelector('main h1, h1').getBoundingClientRect().top + scrollY, document.documentElement.scrollHeight].join())
    const withThem = await place()
    await open(NEXT); is(await goesUp(p) && await longest(p) === 0, 'they are not up on the next page, or they move again')
    await open(PAGE); await goesUp(p)
    const icon = p.locator('.rbl-foot-fest'); is(await offered(p, 9000) && await icon.getAttribute('aria-pressed') === 'true' && await icon.getAttribute('aria-label') === 'Season’s greetings decorations', 'the footer’s icon does not say that they are up')
    await icon.click(); is(await isDown(p), 'the icon does not take them down'); is(await place() === withThem, 'they move the page when they go up or come down')
    await open(NEXT); is(await staysDown(p), 'once taken down, they are back on the next page')
    await p.locator('.display-settings-trigger').click()
    is(await setting(p).getByRole('button', { name: 'Off' }).getAttribute('aria-pressed') === 'true', 'Display settings does not say that they are off')
    await setting(p).getByRole('button', { name: 'Full' }).click(); is(await goesUp(p), 'turning them on in Display settings does nothing')
    is((await p.locator('.display-panel').innerText()).includes('Today: Season’s greetings.'), 'Display settings does not say what today is')
    await setting(p).getByRole('button', { name: 'Off' }).click(); is(await isDown(p), 'turning them off in Display settings does nothing')
  })
  // The question, on the first holiday a reader sees.
  const card = (p) => p.locator('.fest-ask')
  const asks = (p) => card(p).waitFor({ timeout: 9000 }).then(() => true, () => false)
  /** Whether no question comes, given longer than it takes to. */
  const silent = async (p) => { await p.waitForTimeout(2200); return (await card(p).count()) === 0 }
  const answer = (p, name) => card(p).getByRole('button', { name, exact: true }).click()
  const saved = (p) => p.evaluate(() => ['rbl-decorations', 'rbl-weather'].map((k) => localStorage.getItem(k)).join())
  /** How far across the window the drawn string begins, from 0 at the left to 1 at the right, and how many shapes are on it. */
  const reach = (p) => p.evaluate(() => { const all = [...document.querySelectorAll('.fest-garland .fest-item')].map((e) => e.getBoundingClientRect()); return { from: Math.min(...all.map((r) => r.left)) / innerWidth, to: Math.max(...all.map((r) => r.right)) / innerWidth, shapes: all.length } })
  for (const [scheme, day, holidayName] of [['light', '2026-12-31', 'New Year’s Day'], ['dark', '2026-12-30', 'Kwanzaa'], ['light', '2026-12-02', 'the holiday season']]) run(`the question for ${holidayName}, in ${scheme} mode`, day, PAGE, { auto: true, ask: true, colorScheme: scheme }, async (p, is, open, context) => {
    await goesUp(p); const place = () => p.evaluate(() => [document.querySelector('h1').getBoundingClientRect().top + scrollY, document.documentElement.scrollHeight].join())
    const before = await place(), full = await reach(p)
    is(full.from < 0.06 && full.to > 0.94, `before an answer the string does not go right across: ${JSON.stringify(full)}`)
    is(await asks(p), 'it does not come'); is(await place() === before, 'it moves the page')
    is((await card(p).innerText()).includes(`Today’s decorations are for ${holidayName}.`), 'it does not say what they are for')
    is(await p.evaluate(() => document.activeElement === document.body), 'it takes the keyboard')
    is((await card(p).getByRole('button').evaluateAll((all) => all.map((b) => b.getBoundingClientRect()).filter((r) => r.width < 24 || r.height < 24).length)) === 0 && await card(p).getByRole('button').count() === 4, 'a button is too small, or missing')
    await axe(p, is, `the question for ${holidayName}`, '.fest-ask')
    await answer(p, 'A little'); await card(p).waitFor({ state: 'detached' }).catch(() => is(false, 'it stays after an answer'))
    await p.waitForFunction(() => document.querySelector('.fest-garland')?.dataset.still); const few = await reach(p)
    is(few.from > 0.6 && few.to <= 1.01 && few.shapes > 2 && few.shapes < full.shapes, `“A little” does not leave a few in the corner: ${JSON.stringify([full, few])}`)
    is(await longest(p) === 0 && await saved(p) === 'little,little', '“A little” leaves something moving, or is not saved for the weather too')
    await open(NEXT); is(await goesUp(p) && (await reach(p)).from > 0.6 && await longest(p) === 0, '“A little” is forgotten on the next page'); is(await silent(p), 'it asks again on the next page')
    await p.locator('.display-settings-trigger').click()
    for (const name of ['Holiday decorations', 'Riverhead’s weather']) is(await p.getByRole('group', { name }).getByRole('button', { name: 'A little' }).getAttribute('aria-pressed') === 'true', `Display settings does not show the answer for ${name}`)
    is((await p.locator('.display-panel').innerText()).includes('A few in the corner, holding still.'), 'Display settings does not say what “A little” does')
    await setting(p).getByRole('button', { name: 'Full' }).click(); await p.waitForTimeout(200); is((await reach(p)).from < 0.06, '“Full” in Display settings does not bring the rest back')
    const later = await context.newPage(); await later.goto(`${site}${PAGE}`, { waitUntil: 'networkidle' }); await goesUp(later); is(await silent(later), 'it asks again in a new tab')
  })
  run('the question, answered Off', '2026-12-30', PAGE, { auto: true, ask: true }, async (p, is, open) => {
    is(await asks(p), 'it does not come'); await answer(p, 'Off'); is(await isDown(p) && await saved(p) === 'off,off', 'Off does not take everything down')
    await open(NEXT); is(await staysDown(p) && await silent(p), 'they are back on the next page, or it asks again')
  })
  run('the question, closed from the keyboard', '2026-12-30', PAGE, { auto: true, ask: true }, async (p, is, open) => {
    is(await asks(p), 'it does not come'); await card(p).getByRole('button', { name: 'Full', exact: true }).focus(); await p.keyboard.press('Escape')
    is(await card(p).count() === 0 && await garland(p).count() === 1, 'Escape does not close it, or takes the decorations down')
    is(await p.evaluate(() => document.activeElement?.matches('.display-settings-trigger')), 'the keyboard does not go to Display settings, where the choice is')
    await open(NEXT); is(await goesUp(p) && (await reach(p)).from < 0.06 && await silent(p), 'closing it changes something, or it asks again')
  })
  run('the question, then /festive', '2026-12-30', PAGE, { auto: true, ask: true }, async (p, is) => {
    is(await asks(p), 'it does not come'); await type(await box(p), '/festive'); is(await note(p).waitFor().then(() => true, () => false) && await card(p).count() === 0, 'it stays up beside a holiday’s note')
  })
  run('the question, for a reader who had turned the weather off', '2026-12-30', PAGE, { auto: true, ask: true }, async (p, is, open, context) => {
    await context.addInitScript(() => { if (!localStorage.getItem('rbl-weather')) localStorage.setItem('rbl-weather', 'off') }); await p.evaluate(() => localStorage.removeItem('rbl-effects-asked')); await open(NEXT)
    is(await asks(p), 'it does not come'); const says = await card(p).innerText(); is(says.includes('Off hides them.') && !says.includes('weather'), `it speaks of a weather drawing that is off: “${says}”`)
    await answer(p, 'A little'); is(await saved(p) === 'little,off', `the answer changes the weather they had chosen: ${await saved(p)}`)
  })
  run('no question for a reader who has chosen', '2026-12-30', PAGE, { auto: true, ask: true }, async (p, is, open, context) => {
    await context.addInitScript(() => localStorage.setItem('rbl-decorations', 'on')); await p.evaluate(() => localStorage.removeItem('rbl-effects-asked')); await open(NEXT); is(await goesUp(p) && await silent(p), 'it asks anyway')
  })
  run('no question without storage', '2026-12-30', PAGE, { auto: true, ask: true }, async (p, is, open, context) => {
    await context.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('full') }; Storage.prototype.getItem = () => null }); await open(NEXT); is(await goesUp(p) && await silent(p), 'it asks, and would on every page')
  })
  run('no question on an ordinary day', '2026-07-15', PAGE, { auto: true, ask: true }, async (p, is) => { is(await staysDown(p) && await silent(p), 'it asks when nothing is up') })
  for (const [width, zoom] of [[390, '100'], [320, '130']]) run(`the question at ${width}px, text at ${zoom}%`, '2026-12-31', PAGE, { auto: true, ask: true, viewport: { width, height: 700 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, async (p, is) => {
    await p.evaluate((z) => document.documentElement.setAttribute('data-zoom', z), zoom); is(await asks(p), 'it does not come')
    const r = await card(p).evaluate((e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, w: innerWidth, h: innerHeight, cut: e.scrollWidth > e.clientWidth, moves: getComputedStyle(e).animationName } })
    is(r.left >= 0 && r.right <= r.w + 1 && r.top >= r.h * 0.3 && r.bottom <= r.h + 1 && !r.cut && r.moves === 'none', `it runs off the screen, covers most of it or moves: ${JSON.stringify(r)}`)
    is(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'the page scrolls sideways')
    await answer(p, 'A little'); await p.waitForTimeout(250); const few = await reach(p); is(few.from > 0.45 && few.shapes > 2, `“A little” does not leave a few in the corner: ${JSON.stringify(few)}`)
  })
  run('/festive, when they are already up', '2026-12-23', PAGE, { auto: true }, async (p, is, open, context) => {
    await goesUp(p); const field = await box(p); await type(field, '/festive')
    is(await greeting(p, 'Merry Christmas.') && await p.locator('.nav-field .fest-wrap').count() === 1, 'the note and the lights around the search box do not come')
    await note(p).getByRole('button', { name: 'Take them down' }).click(); is(await isDown(p), 'the button does not take them down')
    await open(NEXT); is(await staysDown(p), 'they are back on the next page')
    const later = await context.newPage(); await later.goto(`${site}${PAGE}`, { waitUntil: 'networkidle' }); is(await goesUp(later), 'they stay down in a new tab, though the setting is on')
  })
  run('/christmas, when Christmas is already up', '2026-12-24', PAGE, { auto: true }, async (p, is) => {
    await goesUp(p); is(await which(p) === 'christmas', 'Christmas Eve does not have its lights')
    await type(await box(p), '/christmas'); is(await greeting(p, 'Merry Christmas.') && await garland(p).count() === 1, 'its own command takes them down')
    await p.locator('.display-settings-trigger').click(); await setting(p).getByRole('button', { name: 'Off' }).click(); is(await isDown(p) && await note(p).isHidden(), 'turning decorations off leaves what a reader put up')
  })
  run('as the sun sets on the first night of Hanukkah', '2026-12-04T16:00:00-05:00', PAGE, { auto: true, flows: true }, async (p, is) => {
    is(await goesUp(p) && await which(p) === 'greetings', 'the greetings are not up in the afternoon')
    await p.clock.fastForward('30:00')
    is(await p.locator('.fest-garland[data-holiday=hanukkah] .fest-flame').nth(1).waitFor({ state: 'attached' }).then(() => true, () => false) && await p.locator('.fest-garland .fest-flame').count() === 2, 'the first candle and the shamash are not lit after sundown')
  })
  for (const [name, day] of [['Yom Kippur', '2026-09-21'], ['Memorial Day', '2026-05-25'], ['an ordinary day', '2026-07-15']]) run(`nothing by itself on ${name}`, day, PAGE, { auto: true }, async (p, is) => {
    is(await staysDown(p), 'something goes up'); is(!await drawings(p), 'the drawings are fetched')
    await p.locator('.display-settings-trigger').click(); is(/Next: (Sukkot, September 26|Juneteenth, June 19|Labor Day, September 7)\./.test(await p.locator('.display-panel').innerText()), 'Display settings does not say which is next')
  })
  for (const [name, options] of [['saves data', { saveData: true }], ['asks for more contrast', { contrast: 'more' }]]) run(`Christmas, for a reader whose browser ${name}`, '2026-12-25', PAGE, { auto: true, ...options }, async (p, is) => {
    is(await staysDown(p) && !await drawings(p), 'they go up'); await p.locator('.display-settings-trigger').click(); await setting(p).getByRole('button', { name: 'Full' }).click(); is(await goesUp(p), 'they cannot be turned on')
  })
  run('Christmas by itself, under reduced motion, on a phone', '2026-12-25', '/', { auto: true, reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async (p, is) => {
    is(await goesUp(p) && await longest(p) === 0, 'something moves, or nothing goes up'); is(await p.evaluate(() => document.documentElement.scrollWidth) <= p.viewportSize().width, 'the page scrolls sideways')
  })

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
  run('snow', '2026-07-15', '/', { flows: true }, async (p, is) => {
    const field = p.locator('.home-search input'), snow = p.locator('.snow'); await type(field, '/Let it snow'); await snow.waitFor()
    is((await field.inputValue()) === '' && !p.url().includes('search'), 'the command is still in the box, or was searched for')
    /** Holds the snow at a moment, and says how many flakes are in the window, above it and below it. */
    const at = (ms) => p.evaluate((ms) => { document.getAnimations().filter((a) => /^snow-/.test(a.animationName ?? '')).forEach((a) => { a.pause(); a.currentTime = ms }); const tops = [...document.querySelectorAll('.snow>i')].map((e) => e.getBoundingClientRect().top); return { above: tops.filter((y) => y <= -24).length, within: tops.filter((y) => y > -24 && y < innerHeight).length, below: tops.filter((y) => y >= innerHeight).length } }, ms)
    const [start, middle, end] = [await at(0), await at(5500), await at(12_000)]; is(start.within === 0 && middle.within > 40 && end.below > 90 && end.within + end.above === 0, `it does not fall from above the window to below it: ${JSON.stringify([start, middle, end])}`)
    await at(5500); is(await p.evaluate(() => { const r = [...document.querySelectorAll('.snow>i')].map((e) => e.getBoundingClientRect()).find((b) => b.top > 200 && b.top < 600); return !document.elementFromPoint(r.x + 2, r.y + 2)?.closest('.snow') }), 'the snow is in the way of clicks')
    is(await greeting(p, 'The adopted 2027 budget sets aside $394,608 for salt and outside contractors and $75,000 for plowing overtime.') && await note(p).getByRole('link', { name: 'What snow costs the Town' }).getAttribute('href').then((h) => h.endsWith('/weather/#snow')), 'the note does not say what clearing snow costs, or where that is from'); await axe(p, is, 'the note about snow')
    const button = (name) => note(p).getByRole('button', { name })
    await button('Stop the snow').click(); is(await snow.count() === 0, 'it does not stop when asked'); await button('Let it snow again').click(); is(await snow.waitFor().then(() => true, () => false), 'it does not snow again')
    await p.clock.runFor(12_100); is(await snow.count() === 0 && await button('Let it snow again').isVisible(), 'after twelve seconds it is still snowing')
    await type(field, '/purim'); await goesUp(p); is(await note(p).count() === 1 && await greeting(p, 'Happy Purim.'), 'its note stays up beside a holiday’s')
    await type(field, '/snow'); await snow.waitFor(); is(await garland(p).count() === 1 && await p.locator('.fest-note:visible').count() === 1, 'it takes the decorations down, or two notes show')
    await p.locator('.fest-note:visible').getByRole('button', { name: 'Hide this note' }).click(); is(await snow.count() === 0 && await p.locator('.fest-note:visible').count() === 0 && await field.evaluate((e) => e === document.activeElement), 'closing its note leaves the snow falling, or does not return the keyboard to the search box')
  })
  run('snow under reduced motion, in the dark', '2026-07-15', '/', { reducedMotion: 'reduce', colorScheme: 'dark' }, async (p, is) => {
    await type(p.locator('.home-search input'), '/snow'); await note(p).waitFor()
    is(await longest(p) === 0 && await p.locator('.snow').isHidden() && await p.locator('.snow-still').isVisible(), 'something moves, or there are no flakes in the note'); is(await note(p).getByRole('button').count() === 1, 'it offers to stop or start something that never moves'); await axe(p, is, 'the note about snow in dark mode')
  })
  // The New Year's ball, the Big Duck and the hats.
  run('the ball drop', '2026-12-31T15:00:00-05:00', '/', { auto: true, flows: true }, async (p, is) => {
    const field = p.locator('.home-search input'), ball = p.locator('.midnight'), left = async () => Number(await ball.locator('b').innerText()), button = (name) => shown(p).getByRole('button', { name })
    await goesUp(p); await type(field, '/Ball drop'); await ball.waitFor()
    is((await field.inputValue()) === '' && !p.url().includes('search'), 'the command is still in the box, or was searched for')
    const first = await left(); await p.clock.runFor(4000); const then = await left(); is(first >= 8 && then <= first - 4 && then > 2, `it does not count down from ten: ${first}, then ${then} four seconds later`)
    const [start, middle, end] = [await held(p, 'midnight-', 0, '.midnight-ball'), await held(p, 'midnight-', 5000, '.midnight-ball'), await held(p, 'midnight-', 10_000, '.midnight-ball')]
    is(start.top > 40 && start.top < middle.top && middle.top < end.top && end.bottom < p.viewportSize().height && !middle.blocks, `the ball does not come down the pole, or it is in the way of clicks: ${JSON.stringify([start, middle, end])}`)
    await p.clock.runFor(6000); is(await ball.locator('.midnight-year').innerText() === '2027' && await ball.locator('b').count() === 0 && await ball.locator('i').count() === 9, 'the year and the fireworks do not come when the count is over')
    is(await greeting(p, '2027 begins at midnight. Keep a page open tonight and the ball drops here too.'), 'the note does not say what happens tonight')
    const adopted = await p.evaluate(async (from) => (await (await fetch(from)).json()).years['2027'].totals.adopted, `${site}/data/history/budget-adoption.json`)
    is(adopted > 1e8 && (await shown(p).innerText()).includes(`The Town’s 2027 budget begins with the year: $${adopted.toLocaleString('en-US')} across all its funds.`), `the note’s budget is not the adopted one, $${adopted}`)
    is(await shown(p).getByRole('link', { name: 'Where it goes' }).getAttribute('href').then((h) => h.endsWith('/budget-flow/')), 'the note does not link where the budget goes'); await axe(p, is, 'the note about the ball', '.fest-note:not([hidden])')
    await p.clock.runFor(3700); is(await ball.count() === 0, 'it is still on after fourteen seconds'); await button('Drop it again').click(); is(await ball.waitFor().then(() => true, () => false), 'it does not drop again')
    await button('Stop the ball').click(); is(await ball.count() === 0, 'it does not stop when asked'); await button('Drop it again').click(); await ball.waitFor(); await button('Hide this note').click()
    is(await ball.count() === 0 && await shown(p).count() === 0 && await garland(p).count() === 1 && await field.evaluate((e) => e === document.activeElement), 'closing its note leaves the ball, takes the decorations down, or does not return the keyboard to the search box')
  })
  for (const [day, scheme, says, budget] of [['2026-07-15', 'dark', '2027 is 170 days away.', true], ['2026-12-31', 'light', '2027 begins at midnight.', true], ['2027-01-01', 'light', 'Happy New Year.', true], ['2027-01-02', 'light', '2028 is 364 days away.', false]]) run(`the ball drop on ${day}`, day, '/', { colorScheme: scheme }, async (p, is) => {
    await type(p.locator('.home-search input'), '/nye'); is(await greeting(p, says), `the note does not say “${says}”`)
    const all = await shown(p).innerText(); is(all.includes('budget begins with the year') === budget, 'it gives a budget for a year that has none, or leaves out the one it has'); is(!all.includes('tonight'), 'it promises a ball tonight to a reader who has decorations off')
    if (scheme === 'dark') await axe(p, is, 'the note about the ball in dark mode')
  })
  // By itself, at midnight in Riverhead, on a page left open all evening. The page looks at the clock once an hour, so the evening passes an hour at a time.
  const EVE = '2026-12-31T20:20:00-05:00', to = (p, when) => p.clock.pauseAt(new Date(when)), ready = (p) => p.evaluate(() => new Promise((done) => requestIdleCallback(() => setTimeout(done, 900), { timeout: 3000 })))
  const evening = async (p) => { await ready(p); for (const hour of ['21:21', '22:22', '23:23']) await to(p, `2026-12-31T${hour}:00-05:00`); await p.waitForTimeout(700) }
  run('the ball at midnight, by itself', EVE, PAGE, { auto: true, flows: true }, async (p, is) => {
    const ball = p.locator('.midnight'); await goesUp(p); await evening(p); await to(p, '2026-12-31T23:59:56-05:00'); is(await ball.count() === 0, 'it drops early')
    await p.clock.runFor(1200); is(await ball.waitFor({ timeout: 5000 }).then(() => true, () => false), 'it does not drop')
    is(await ball.locator('b').innerText() === '3' && await shown(p).count() === 0, 'it does not start at three, or a note opens without anyone asking')
    await p.clock.runFor(3000); is(await ball.locator('.midnight-year').innerText().catch(() => '') === '2027', 'the year does not come at midnight')
    const last = await ball.locator('i').evaluateAll((all) => Math.max(...all.map((e) => { const c = getComputedStyle(e); return (parseFloat(c.animationDuration) + parseFloat(c.animationDelay)) * 1000 }))), ends = 3000 + last
    is(last > 1000 && ends < 5000, `the last firework ends ${Math.round(ends)} ms after it began; it must be over within five seconds`)
    await p.clock.runFor(2000); await p.waitForTimeout(200); is(await ball.count() === 0 && await garland(p).count() === 1, 'it is still on five seconds after it began, or it takes the decorations down')
  })
  const LATE = '2027-01-01T08:00:00-05:00'
  for (const [why, options, first] of [
    ['chose “A little”', {}, (p) => p.evaluate(() => localStorage.setItem('rbl-decorations', 'little')).then(() => p.reload({ waitUntil: 'networkidle' }))],
    ['turned decorations off', { auto: false }], ['asks for reduced motion', { reducedMotion: 'reduce' }], ['has gone to another tab', {}, (p) => p.evaluate(() => Object.defineProperty(document, 'hidden', { get: () => true }))],
    ['took them down', {}, async (p, is) => {
      await type(await box(p), '/new year'); await shown(p).getByRole('button', { name: 'Take them down' }).click(); await type(await box(p), '/midnight')
      is(await greeting(p, '2027 begins at midnight.') && !(await shown(p).innerText()).includes('tonight'), 'the note promises a ball that will not drop'); await shown(p).getByRole('button', { name: 'Hide this note' }).click()
    }], ['had the computer asleep', { until: LATE }],
  ]) run(`no ball at midnight for a reader who ${why}`, EVE, PAGE, { auto: true, flows: true, ...options, until: undefined }, async (p, is) => {
    await ready(p); await first?.(p, is); await evening(p)
    if (options.until) await to(p, options.until); else { await to(p, '2026-12-31T23:59:56-05:00'); await p.clock.runFor(2000) }
    await p.waitForTimeout(700); is(await p.locator('.midnight').count() === 0, 'it drops')
  })
  run('the Big Duck', '2026-07-15', '/', {}, async (p, is) => {
    const field = p.locator('.home-search input'), duck = p.locator('.duck'), button = (name) => note(p).getByRole('button', { name }); await type(field, '/Big Duck'); await duck.waitFor()
    is((await field.inputValue()) === '' && !p.url().includes('search'), 'the command is still in the box, or was searched for')
    const egg = async (ms) => { await held(p, 'duck-', ms, '.duck-egg'); return Number(await p.locator('.duck-egg').evaluate((e) => getComputedStyle(e).opacity)) }, at = (ms) => held(p, 'duck-', ms, '.duck-path')
    const [start, middle, end] = [await at(0), await at(3700), await at(7399)]; is(start.right <= 1 && middle.left > 300 && middle.right < 900 && end.left >= 1279 && !middle.blocks, `it does not cross the foot of the window, or it is in the way of clicks: ${JSON.stringify([start, middle, end])}`)
    is(await egg(2500) === 0 && await egg(4500) === 1, 'it leaves no egg behind it'); is(await greeting(p, 'A Riverhead duck farmer had it built in 1931.'), 'the note does not say who built it'); await axe(p, is, 'the duck’s note')
    await letGo(p, 'duck-', 7380); is(await duck.waitFor({ state: 'detached', timeout: 4000 }).then(() => true, () => false), 'it stays after it has crossed')
    await button('Another egg').click(); is(await duck.waitFor().then(() => true, () => false), 'it does not come again'); await button('Stop the duck').click(); is(await duck.count() === 0, 'it does not stop when asked')
    await button('Hide this note').click(); is(await note(p).count() === 0 && await field.evaluate((e) => e === document.activeElement), 'closing its note does not return the keyboard to the search box')
  })
  /** Whether the hat is inside the window and clear of the letters under it, at moments while it is tipped and when it is at rest. */
  const fits = (p, moments) => p.evaluate((moments) => moments.map((ms) => {
    if (ms !== null) document.getAnimations().filter((a) => a.animationName === 'hat-tip').forEach((a) => { a.pause(); a.currentTime = ms })
    const all = [...document.querySelectorAll('.hat path, .hat circle')].map((e) => e.getBoundingClientRect()), letters = document.createRange(); letters.selectNodeContents([...document.querySelector('.rbl-brand-mark').childNodes].find((n) => n.nodeType === 3))
    return { top: Math.min(...all.map((r) => r.top)), left: Math.min(...all.map((r) => r.left)), clear: letters.getBoundingClientRect().top + 4 - Math.max(...all.map((r) => r.bottom)) }
  }), moments)
  for (const [command, typed, says, group, scheme] of [
    ['history', '/Riverhead Historical Society', 'A tall silk hat for the Suffolk County Historical Society, founded in 1886.', 'The Society has no part in this site.', 'light'],
    ['chamber', '/Riverhead Chamber of Commerce', 'A cardboard cap for the Riverhead Chamber of Commerce, which runs the Cardboard Boat Race.', 'The Chamber has no part in this site.', 'dark'],
  ]) run(`the hat, /${command}`, '2026-07-15', PAGE, { colorScheme: scheme }, async (p, is, open, context) => {
    const hat = p.locator('.rbl-brand-mark .hat'), field = await box(p), button = (name) => note(p).getByRole('button', { name }), isOn = () => hat.waitFor().then(() => true, () => false); await type(field, typed)
    // The race is held at its start, so a slow machine can't miss it.
    const boats = p.locator('.boats'), at = (ms) => held(p, 'boat-race', ms, '.boat'), start = command === 'chamber' && await boats.waitFor().then(() => at(0), () => null)
    is(await isOn() && await greeting(p, says) && (await note(p).innerText()).includes(group), 'no hat goes on, or the note does not say whose it is and that they have no part in this site')
    is(await field.isHidden() && await p.evaluate(() => document.activeElement?.matches('.nav-find-button')), 'the menu stays open in front of it, or closing the menu leaves the keyboard nowhere')
    const [tipped, rest] = await fits(p, [1000, 1900]); is(tipped.top >= 0 && rest.top >= 0 && rest.left >= 0 && rest.clear >= 0, `it is cut off by the window, or covers the letters: ${JSON.stringify([tipped, rest])}`); await axe(p, is, `the note for /${command}`)
    if (command === 'chamber') {
      is(start && await p.locator('.boat').count() === 3, 'three boats do not race')
      const [middle, end] = [await at(3000), await at(5590)]; is(start.right <= 1 && middle.left > 100 && end.left > 1100 && !middle.blocks, `a boat does not cross the foot of the window, or it is in the way of clicks: ${JSON.stringify([start, middle, end])}`)
      await letGo(p, 'boat-race', 6990); is(await boats.waitFor({ state: 'detached', timeout: 4000 }).then(() => true, () => false), 'the boats stay after the race')
      await button('Race again').click(); is(await boats.waitFor().then(() => true, () => false), 'they do not race again'); await button('Stop the race').click(); is(await boats.count() === 0, 'they do not stop when asked')
      await button('Race again').click(); await boats.waitFor(); await button('Hide this note').click(); is(await boats.count() === 0 && await hat.count() === 1, 'closing the note leaves the boats racing, or takes the hat off')
      const race = p.locator('.vote-row, article, li, tr').filter({ hasText: '2026-447' }).filter({ hasText: 'Cardboard Boat Race' }).first(); await open('/meetings/?meeting=2026-05-05&q=2026-447'); is(await race.waitFor().then(() => true, () => false), 'the note’s link does not show the Board’s vote on the race')
    } else { await button('Tip it again').click(); is(await isOn(), 'tipping it again takes it off'); await button('Hide this note').click() }
    await open(NEXT); is(await isOn() && await longest(p) === 0 && await note(p).count() === 0 && await p.locator('.boats').count() === 0, 'on the next page the hat is gone or moves, the note opens again, or the boats race again')
    const still = (await fits(p, [null]))[0]; is(still.top >= 0 && still.clear >= 0, `at rest it is cut off, or covers the letters: ${JSON.stringify(still)}`)
    const later = await context.newPage(); await later.goto(`${site}${PAGE}`, { waitUntil: 'networkidle' }); await later.waitForTimeout(500); is(await later.locator('.hat').count() === 0, 'it is on in a new tab too'); await later.close()
    await type(await box(p), `/${command}`); await p.waitForTimeout(200); is(await hat.count() === 0, 'the same command does not take it off'); await type(await box(p), `/${command}`); await isOn(); await button('Take it off').click(); is(await hat.count() === 0 && await note(p).count() === 0, 'the button does not take it off')
    await open(PAGE); await p.waitForTimeout(500); is(await hat.count() === 0, 'it is back on the page after')
  })
  // The Town Board's: one for each member, all in the same form.
  const PARTS = { halpin: ['tb-', 1500, '.tb-desk'], kern: ['tb-along', 4000, '.tb-roller'], merrifield: ['tb-', 1300, '.tb-pieces'], rothwell: ['tb-along', 2800, '.tb-drives'], waski: ['tb-along', 3500, '.tb-bag'] }
  MEMBERS.forEach((who, i) => run(`the Town Board’s, /${who}`, '2026-07-15', '/', { flows: true, colorScheme: i % 2 ? 'dark' : 'light' }, async (p, is) => {
    const egg = BOARD_EGGS[who], last = egg.name.split(' ').pop(), field = p.locator('.home-search input'), show = p.locator('.tb'), button = (name) => shown(p).getByRole('button', { name, exact: true }); await type(field, `/${egg.name}`); await show.waitFor()
    is((await field.inputValue()) === '' && !p.url().includes('search'), 'the command is still in the box, or was searched for')
    const part = await held(p, ...PARTS[who]); is(part.left >= 0 && part.right <= 1280 && part.bottom <= p.viewportSize().height + 1 && part.top > 200 && !part.blocks, `it is not along the foot of the window, or it is in the way of clicks: ${JSON.stringify(part)}`)
    const says = await greeting(p, egg.said) && await shown(p).innerText(); is(says && says.includes(egg.about) && says.includes(`${egg.office} ${last} has no part in this site.`), 'the note does not say whose it is, what it is about and that they have no part in this site')
    const link = (name) => shown(p).getByRole('link', { name }).getAttribute('href'); is(await link('See the minutes') === egg.url && (await link('How the Board votes')).endsWith('/board-votes/'), 'the note does not link the minutes and how the Board votes'); await axe(p, is, `the note for /${who}`)
    await p.clock.runFor(9000); is(await show.count() === 0, 'it is still on after nine seconds'); await button('Play again').click(); is(await show.waitFor().then(() => true, () => false), 'it does not play again'); await button('Stop').click(); is(await show.count() === 0, 'it does not stop when asked')
    const next = MEMBERS[(i + 1) % MEMBERS.length]; await button('Next member').click(); await p.clock.runFor(200); is(await greeting(p, BOARD_EGGS[next].said) && await show.getAttribute('data-who') === next && await shown(p).count() === 1, 'the button does not bring the next member')
    await button('Hide this note').click(); is(await show.count() === 0 && await shown(p).count() === 0 && await field.evaluate((e) => e === document.activeElement), 'closing its note leaves the show on, or does not return the keyboard to the search box')
  }))
  run('the Town Board’s, once two terms are over', '2028-01-02', '/', {}, async (p, is) => {
    const field = p.locator('.home-search input'), seen = []; await type(field, '/halpin'); await p.locator('.tb').waitFor()
    for (let i = 0; i < 3; i++) { await shown(p).getByRole('button', { name: 'Next member' }).click(); seen.push(await p.locator('.tb').getAttribute('data-who')) }
    is(seen.join() === 'kern,rothwell,halpin', `it goes on to members who have left: ${seen}`); await type(field, '/waski'); await p.waitForURL(/\/search\/\?q=%2Fwaski/).catch(() => is(false, 'the command of a member who has left still works'))
  })
  run('one note at a time', '2026-07-15', '/', {}, async (p, is) => {
    const field = p.locator('.home-search input')
    for (const [command, title] of [['/purim', 'Happy Purim.'], ['/duck', 'The Big Duck'], ['/history', 'Hats off to history'], ['/midnight', 'The ball drop'], ['/kern', 'Steamroller art'], ['/chamber', 'Aye aye, captain'], ['/tomcat', 'F-14 Tomcat'], ['/snow', 'Let it snow'], ['/history', 'Hats off to history'], ['/passover', 'Happy Passover.']]) {
      await type(field, command); is(await shown(p).filter({ hasText: title }).waitFor().then(() => true, () => false), `${command} does not open its note`); is(await shown(p).count() === 1, `${command} leaves another note open`)
    }
    is(await garland(p).count() === 1 && await p.locator('.hat').count() === 1 && await p.locator('.midnight, .duck, .boats, .fly, .snow, .tb').count() === 0, 'a show takes the decorations or the hat down, or one is still on under a holiday’s note')
  })
  run('decorations turned off with a hat on', '2026-12-30', PAGE, { auto: true }, async (p, is, open) => {
    await goesUp(p); await type(await box(p), '/history'); await p.locator('.hat').waitFor(); await p.locator('.display-settings-trigger').click(); await setting(p).getByRole('button', { name: 'A little' }).click(); await p.waitForTimeout(150)
    is(await p.locator('.hat').count() === 1, '“A little” takes the hat off'); await setting(p).getByRole('button', { name: 'Off' }).click(); is(await isDown(p) && await p.locator('.hat').count() === 0 && await shown(p).count() === 0, '“Off” leaves the hat on, or its note open')
    await open(NEXT); is(await staysDown(p) && await p.locator('.hat').count() === 0, 'the hat is back on the next page')
  })
  run('the question, then a show', '2026-12-30', PAGE, { auto: true, ask: true }, async (p, is, open) => {
    is(await asks(p), 'it does not come'); await type(await box(p), '/duck'); is(await shown(p).waitFor().then(() => true, () => false) && await card(p).count() === 0 && await garland(p).count() === 1, 'the question stays up beside a show’s note, or the show takes the decorations down')
    is(await saved(p) === ',', 'it saves an answer nobody gave'); await open(NEXT); is(await goesUp(p) && await silent(p), 'it asks again on the next page')
  })
  run('the shows and the hats under reduced motion', '2026-12-31', '/', { auto: true, reducedMotion: 'reduce' }, async (p, is) => {
    await goesUp(p); const field = p.locator('.home-search input')
    for (const [command, show, still, buttons] of [['/midnight', '.midnight', '.midnight-still', 1], ['/duck', '.duck', '.duck-still', 1], ['/history', '.boats', '.hat-still', 2], ['/chamber', '.boats', '.hat-still', 2], ...MEMBERS.map((who) => [`/${who}`, '.tb', '.tb-still', 2])]) {
      await type(field, command); await shown(p).filter({ hasText: BOARD_EGGS[command.slice(1)]?.title ?? '' }).waitFor(); await shown(p).filter({ has: p.locator(still) }).waitFor(); is(await longest(p) === 0 && await p.locator(show).isHidden() && await p.locator(still).isVisible(), `${command}: something moves, or the note has no picture of it`)
      is(await shown(p).getByRole('button').count() === buttons, `${command}: it offers to start or stop something that never moves`); is(!(await shown(p).innerText()).includes('tonight'), `${command}: it promises a ball that will not drop`)
    }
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
  run('inside the iPhone app', '2026-12-23', PAGE, { auto: true, ask: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148', viewport: { width: 390, height: 844 } }, async (p, is, open) => {
    is(await staysDown(p) && await silent(p), 'decorations go up by themselves, or it asks about them')
    const field = await box(p); await field.fill('/festive'); await p.waitForTimeout(150)
    await field.press('Enter'); await p.waitForURL(/\/search\//).catch(() => is(false, 'the command is not treated as an ordinary search'))
    is(await p.locator('.fest-garland').count() === 0, 'decorations go up')
    await open(PAGE); const again = await box(p); await again.fill('/tomcat'); await p.waitForTimeout(150)
    await again.press('Enter'); await p.waitForURL(/\/search\//).catch(() => is(false, 'the Tomcat’s command is not treated as an ordinary search'))
    await open(PAGE); const third = await box(p); await third.fill('/snow'); await p.waitForTimeout(150)
    await third.press('Enter'); await p.waitForURL(/\/weather\//).catch(() => is(false, 'the command for snow is not treated as an ordinary search, which finds the weather page')); is(await p.locator('.snow').count() === 0, 'it snows')
    for (const command of ['/midnight', '/duck', '/history', '/chamber', '/halpin']) {
      await open(PAGE); const box4 = await box(p); await box4.fill(command); await p.waitForTimeout(150); await box4.press('Enter')
      await p.waitForURL((u) => !u.pathname.endsWith(PAGE)).catch(() => is(false, `${command} is not treated as an ordinary search`)); is(await p.locator('.fest-note, .hat, .midnight, .duck, .boats, .tb').count() === 0, `${command} works there`)
    }
  })
  for (const [key, width, zoom, late] of [['duck', 390, '100', true], ['midnight', 390, '100', true], ['chamber', 390, '100', true], [MEMBERS[0], 390, '100', true], ['hanukkah', 320, '130'], ['greetings', 320, '130'], ['kwanzaa', 320, '100'], ['tomcat', 390, '130'], ['snow', 320, '130'], ['midnight', 390, '100'], ['midnight', 320, '130'], ['duck', 390, '100'], ['duck', 320, '130'], ['history', 320, '130'], ['chamber', 390, '100'], ['chamber', 320, '130'], ...MEMBERS.map((who, i) => [who, i % 2 ? 320 : 390, i % 2 ? '130' : '100'])]) run(`/${key} at ${width}px, text at ${zoom}%${late ? ', on a slow phone' : ''}`, '2026-12-23', '/', { viewport: { width, height: 700 }, isMobile: true, hasTouch: true, late }, async (p, is) => {
    await p.evaluate((z) => document.documentElement.setAttribute('data-zoom', z), zoom)
    await type(p.locator('.home-search input'), `/${key}`); await note(p).waitFor(); if (!['tomcat', 'snow', 'midnight', 'duck', 'history', 'chamber', ...MEMBERS].includes(key)) await goesUp(p)
    const r = await note(p).evaluate((e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, w: innerWidth, h: innerHeight } })
    is(r.left >= 0 && r.right <= r.w + 1 && r.top >= 0 && r.bottom <= r.h + 1, `the note runs off the screen: ${JSON.stringify(r)}`)
    is(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'the page scrolls sideways')
    // The note fills the foot of a phone's window, so what plays has to be above it.
    const part = { midnight: ['midnight-', 10_000, '.midnight-ball'], duck: ['duck-', 3700, '.duck-path'], chamber: ['boat-race', 3000, '.boat'], ...PARTS }[key]
    if (part) { const it = await held(p, ...part); is(it.bottom <= r.top + 3 && it.top >= 0 && it.left > 0 && it.right < r.w, `what plays is behind the note or off the screen: ${JSON.stringify([it, r])}`) }
    if (part || key === 'history') is(await p.evaluate(() => document.activeElement === document.body), 'the phone’s keyboard stays up, or something is left with the focus ring')
    if (key === 'history' || key === 'chamber') { const rest = (await fits(p, [1900]))[0]; is(rest.top >= 0 && rest.left >= 0 && rest.clear >= 0, `the hat is cut off, or covers the letters: ${JSON.stringify(rest)}`) }
  })
  // Six at a time, so a small machine keeps up.
  await Promise.all(Array.from({ length: 6 }, async () => { while (visits.length) await make(...visits.shift()) }))
  return problems
}

if (process.argv[1]?.endsWith('holiday-checks.mjs')) {
  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const problems = await checkHolidays(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', process.argv[4], new RegExp(process.argv[3] ?? '.'))
  await browser.close()
  for (const p of problems) console.error(`HOLIDAYS: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : 'Holidays: every check passed.')
  process.exitCode = problems.length ? 1 : 0
}
