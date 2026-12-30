// Riverhead's weather in a browser (components/Weather.tsx, WeatherScene.tsx) and the line under it (WeatherLink.tsx), with
// made-up reports in place of the National Weather Service's, so no check depends on the real weather or asks it anything:
// - it is not distracting: no kind of weather changes the top of a page by more than a little (SLIGHT), it moves only on the
//   first page of a visit, for less than three seconds (snow, less than five), never under reduced motion, and nothing flashes;
// - snow falls, the way the wind blows it, and no flake comes to rest behind a word, even when the typeface comes after it;
// - every line of words in front of each kind of weather meets WCAG AA against the worst spot behind it, by day and by night,
//   on a wide screen and a phone; and on the home page it stays over the map, where there are no words;
// - the line under it says what it is, or the worst warning on land, and leads to the weather page; it is there from the start
//   and moves nothing when the news comes; without news about warnings it doesn't mention them;
// - it asks two airports once, not on every page; when only the farther one sees rain or snow it shows that and says "nearby";
//   and it draws nothing when no one answers or the news is old;
// - Display settings says what it is, stops it moving ("A little") and turns both off, and they start off for a reader who saves
//   data or asks for more contrast.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/weather-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App [pattern of the visits to make]
import { createRequire } from 'node:module'
import { plain } from './steady.mjs'
import { lowest, wordsIn } from './words-over.mjs'

const NOON = '2026-02-10T12:00:00-05:00', NIGHT = '2026-02-10T21:00:00-05:00'
const PAGE = '/campaign-finance/', NEXT = '/reserves/'
/** A report as api.weather.gov writes one. */
const report = (at, textDescription, amount, now = [], ago = 20) => ({ timestamp: new Date(Date.parse(at) - ago * 60_000).toISOString(), textDescription, temperature: { value: -1 }, windSpeed: { value: 24 }, windDirection: { value: 300 }, cloudLayers: amount ? [{ base: { value: 900 }, amount }] : [], presentWeather: now.map(([weather, intensity = null]) => ({ weather, intensity, modifier: null, rawString: '' })) })
const SKIES = {
  clear: (at) => report(at, 'Clear', 'CLR'), 'partly cloudy': (at) => report(at, 'Partly Cloudy', 'SCT'), 'mostly cloudy': (at) => report(at, 'Mostly Cloudy', 'BKN'), covered: (at) => report(at, 'Cloudy', 'OVC'),
  'heavy rain': (at) => report(at, 'Thunderstorms and Heavy Rain', 'OVC', [['thunderstorms'], ['rain', 'heavy']]), 'heavy snow': (at) => report(at, 'Heavy Snow', 'OVC', [['snow', 'heavy']]), sleet: (at) => report(at, 'Ice Pellets', 'OVC', [['ice_pellets']]), fog: (at) => report(at, 'Fog', 'SCT', [['fog']]),
}
/** How much the weather may change the top of a page: by how much on average, and over how much of it, in percent. The first version reached 1% and 12%, and the owner asked for one that doesn't distract. The snow that came later keeps to the same limit. */
const SLIGHT = { strength: 0.45, area: 6 }
/** A warning as the Service writes one, for Northeast Suffolk or for the water. */
const warning = (event, until, zone = 'NYZ079', severity = 'Severe') => ({ geometry: null, properties: { id: event, event, status: 'Actual', messageType: 'Alert', severity, affectedZones: [`https://api.weather.gov/zones/forecast/${zone}`], onset: '2026-02-10T06:00:00-05:00', effective: '2026-02-10T06:00:00-05:00', ends: until, expires: until, headline: null, description: '* WHAT...Words.', instruction: null } })
// One page of each of the menu's nine topics, whose title bands differ in color.
const TOPICS = ['/tax-bill/', '/what-changed/', NEXT, '/contracts/', '/top-earners/', '/meetings/', '/town-square/', PAGE, '/guide/']

export async function checkWeather(browser, site, only = /./) {
  const problems = [], visits = [], tool = await (await browser.newContext()).newPage()
  let measured = 0
  const run = (...visit) => { if (only.test(visit[0])) visits.push(visit) }
  const make = async (name, when, { answer, second, warnings = [], contrast, saveData, saved, slowFont, ...options }, body) => {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 900 }, timezoneId: 'America/New_York', ...options }), asked = []
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    await context.clock.setFixedTime(new Date(when)); await plain(context, 'rbl-weather')
    if (saved) await context.addInitScript((v) => { if (!localStorage.getItem('rbl-weather')) localStorage.setItem('rbl-weather', v) }, saved)
    if (saveData) await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
    const reply = { of: [answer, second], warnings, warned: 0, wait: null, font: null }
    if (slowFont) await context.route(/\.woff2/, async (route) => { await reply.font; return route.continue() })
    await context.route(/api\.weather\.gov/, async (route) => {
      const url = route.request().url(); if (reply.wait) await reply.wait
      if (url.includes('/alerts/')) { reply.warned++; return route.fulfill({ status: reply.warnings ? 200 : 500, contentType: 'application/geo+json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: reply.warnings }) }) }
      const what = reply.of[/KFOK/.test(url) ? 0 : 1]; asked.push(url)
      if (!what) return route.fulfill({ status: 500, body: 'down', headers: { 'access-control-allow-origin': '*' } })
      return route.fulfill({ contentType: 'application/geo+json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [report(when, '', null), what].map((properties) => ({ properties })) }) }) // the newest is blank, as one in eight is
    })
    const open = async (path = PAGE, ready = true) => {
      const page = await context.newPage(); page.setDefaultTimeout(8000)
      page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
      if (contrast) await page.emulateMedia({ contrast })
      await page.goto(`${site}${path}`, { waitUntil: ready ? 'load' : 'domcontentloaded', timeout: 30000 }); if (ready) await page.evaluate(() => document.fonts.ready)
      return page
    }
    try { await body(open, is, asked, reply) } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }
  const comes = (p, sky) => p.locator(`.wx${sky ? `[data-sky=${sky}]` : ''}`).waitFor({ state: 'attached' }).then(() => sky !== 'snow' || p.locator('.wx-snow>i').first().waitFor({ state: 'attached' })).then(() => true, () => false)
  /** Whether no weather comes, given time for a report to be asked for and drawn. */
  const none = async (p) => { await p.evaluate(() => new Promise((done) => requestIdleCallback(() => setTimeout(done, 500), { timeout: 3000 }))); return (await p.locator('.wx').count()) === 0 }
  const panel = async (p) => { const box = p.locator('.display-panel'); if (!(await box.isVisible())) await p.locator('.display-settings-trigger').click(); return box }
  const words = async (l) => (await l.innerText()).replace(/\s+/g, ' ')
  const setting = (p) => p.getByRole('group', { name: 'Riverhead’s weather' }), line = (p) => p.locator('.rbl-weather-link')
  const reads = (p, text) => p.waitForFunction((t) => document.querySelector('.rbl-weather-link')?.innerText.replace(/\s+/g, ' ').trim() === t, text).then(() => true, () => false)
  const longest = (p) => p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.wx *')].flatMap((el) => {
    const c = getComputedStyle(el), each = (v) => v.split(', ').map((t) => (t.endsWith('ms') ? parseFloat(t) : parseFloat(t) * 1000)), [length, delay, times] = [each(c.animationDuration), each(c.animationDelay), c.animationIterationCount.split(', ').map(Number)]
    return c.animationName === 'none' ? [0] : c.animationName.split(', ').map((_, i) => delay[i % delay.length] + length[i % length.length] * times[i % times.length])
  })))
  /** The top of the page with the weather and without it, compared point by point. The words are left out of both: on some machines, GitHub's among them, the browser smooths their edges another way once nothing is drawn behind them, and that would count as weather. */
  const slight = async (p, is, root, what) => {
    const clip = await p.evaluate((r) => { const b = document.querySelector(r).getBoundingClientRect(); return { x: 0, y: Math.round(b.top), width: innerWidth, height: Math.round(Math.min(b.height, innerHeight - b.top)) } }, root), shot = async () => (await p.screenshot({ clip })).toString('base64')
    const words = await p.addStyleTag({ content: '*{color:transparent!important;text-decoration-color:transparent!important}' }), on = await shot(), hide = await p.addStyleTag({ content: '.wx{display:none!important}' }), off = await shot()
    for (const style of [words, hide]) await style.evaluate((e) => e.remove())
    const [strength, area] = await tool.evaluate(changed, [on, off]); is(strength > 0, `${what} does not show`); is(strength <= SLIGHT.strength && area <= SLIGHT.area, `${what} changes the top of the page by ${strength.toFixed(2)}% over ${area.toFixed(1)}% of it, more than ${SLIGHT.strength}% and ${SLIGHT.area}%`)
  }
  /** How many flakes there are, and which words one is resting behind. */
  const resting = (p) => p.evaluate(() => {
    const top = document.querySelector('.wx').parentElement, walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT), flakes = [...document.querySelectorAll('.wx-snow>i')].map((e) => e.getBoundingClientRect()), behind = []
    for (let n; (n = walk.nextNode());) { if (!n.data.trim() || n.parentElement.closest('.rbl-sr-only')) continue; const r = document.createRange(); r.selectNodeContents(n); for (const w of r.getClientRects()) if (flakes.some((f) => f.left < w.right && f.right > w.left && f.top < w.bottom && f.bottom > w.top)) behind.push(n.data.trim().slice(0, 30)) }
    return { many: flakes.length, behind }
  })
  /** Measures the words at the top of the page over whatever is behind them, once it has stopped. */
  const readable = async (p, is, root, over) => {
    const boxes = await p.evaluate(wordsIn, [root, '.home-search, .topic-menu, summary, button']); is(boxes.length > 3, 'the check found no words to measure')
    await p.addStyleTag({ content: `${root} *{color:transparent!important;text-decoration-color:transparent!important;caret-color:transparent!important}` })
    const png = (await p.screenshot({ clip: { x: 0, y: 0, width: p.viewportSize().width, height: Math.min(p.viewportSize().height, await p.evaluate((r) => Math.ceil(document.querySelector(r).getBoundingClientRect().bottom), root)) } })).toString('base64')
    for (const box of await tool.evaluate(lowest, [png, boxes.filter((b) => b.y + b.h < p.viewportSize().height)])) { measured++; is(box.ratio >= box.need, `“${box.words}” is ${box.ratio.toFixed(2)} to 1 ${over}; it needs ${box.need}`) }
  }

  // Reduced motion, so each picture is of the weather at rest, which is what it all comes to within five seconds.
  for (const [when, hour] of [[NOON, 'day'], [NIGHT, 'night']]) for (const [size, options] of [['', { viewport: { width: 1280, height: 900 } }], [' on a phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    for (const [i, [name, sky]] of Object.entries(SKIES).entries()) run(`${name} by ${hour}${size}`, when, { answer: sky(when), reducedMotion: 'reduce', ...options }, async (open, is) => {
      // Rain and snow, the busiest, in front of every topic's color; the rest take turns.
      for (const [n, path] of (/rain|snow/.test(name) ? TOPICS : [TOPICS[i % 9], TOPICS[(i + 5) % 9]]).entries()) { const p = await open(path); is(await comes(p), `no weather comes on ${path}`); is(await longest(p) === 0, 'something moves under reduced motion'); if (/snow|sleet/.test(name)) { await p.locator('.wx-snow>i').first().waitFor({ state: 'attached' }); const { many, behind } = await resting(p); is(many >= 5 && !behind.length, `on ${path} there are ${many} flakes, and some rest behind “${behind.slice(0, 3).join('”, “')}”`) } if (!n) await slight(p, is, '.rbl-page-header', `on ${path} it`); await readable(p, is, '.rbl-page-header', `in front of ${name} on ${path}`); is(await p.evaluate(() => document.documentElement.scrollWidth) <= p.viewportSize().width, `${path} scrolls sideways`); await p.close() }
      const p = await open('/'); is(await comes(p), 'no weather comes on the home page'); await slight(p, is, '.home-hero', 'on the home page it')
      const touched = await p.evaluate(() => { const w = document.querySelector('.wx').getBoundingClientRect(), t = document.createTreeWalker(document.querySelector('.home-hero'), NodeFilter.SHOW_TEXT), hit = []; for (let n; (n = t.nextNode());) { if (!n.data.trim() || n.parentElement.closest('svg, .rbl-sr-only') || !n.parentElement.checkVisibility()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.left < w.right && b.right > w.left + w.width * 0.06 && b.top < w.bottom - 1 && b.bottom > w.top + 1) hit.push(n.data.trim().slice(0, 30)) } return hit })
      is(touched.length === 0, `on the home page it is over words: ${touched.slice(0, 3).join(', ')}`); is(await p.evaluate(() => document.documentElement.scrollWidth) <= p.viewportSize().width, 'the home page scrolls sideways')
    })
  }
  run('snow, from the first page to the next', NOON, { answer: SKIES['heavy snow'](NOON) }, async (open, is, asked) => {
    const p = await open(); is(await comes(p, 'snow'), 'it does not snow')
    const ends = await longest(p); is(ends > 0 && ends < 5000, `something moves for ${Math.round(ends)} ms; snow must stop within five seconds`)
    /** Holds the snow at a moment, and says where each flake is. The wind is from the northwest, so they fall toward the right. */
    const at = (ms) => p.evaluate((ms) => { document.getAnimations().filter((a) => /^wx-/.test(a.animationName ?? '')).forEach((a) => { a.pause(); a.currentTime = ms }); return [...document.querySelectorAll('.wx-snow>i')].map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y] }) }, ms), [start, middle, end] = [await at(0), await at(2400), await at(4799)]
    is(start.length > 25 && start.every(([x, y], i) => y < middle[i][1] - 40 && middle[i][1] < end[i][1] - 15 && x < end[i][0] - 8), 'the flakes do not fall, or not the way the wind blows')
    is(asked.length === 2 && ['KFOK', 'KHWV'].every((id) => asked.some((url) => url.includes(`/stations/${id}/observations?limit=5`))), `it asks ${asked.length} times, or not the two closest stations`)
    const says = await words(await panel(p)); is(/Heavy snow, 30°F at 11:40 AM, from the National Weather Service at Gabreski Airport\./.test(says), `Display settings does not say what it is and who says so: “${says.slice(-330)}”`)
    await p.goto(`${site}${NEXT}`); is(await comes(p, 'snow') && asked.length === 2, 'the next page asks again, or has no snow')
    is(await longest(p) === 0 && await p.locator('.wx').evaluate((e) => parseFloat(getComputedStyle(e).animationDuration)) <= 0.6, 'it moves again on the second page of a visit')
    await panel(p); await setting(p).getByRole('button', { name: 'Off' }).click(); is(await p.locator('.wx').count() === 0 && !(await line(p).isVisible()), 'turning it off leaves it, or the line under it, up')
    const later = await open(PAGE); is(await none(later) && !(await line(later).isVisible()) && asked.length === 2, 'it is back on the next page, or asks for weather no one wants')
    await panel(later); await setting(later).getByRole('button', { name: 'Full' }).click(); is(await comes(later, 'snow') && await reads(later, 'Riverhead’s weather: Heavy snow, 30°F. Full forecast →'), 'turning it on does nothing, or does not bring back the line')
  })
  run('for a reader who wants a little', NOON, { answer: SKIES['heavy snow'](NOON), saved: 'little' }, async (open, is) => {
    const p = await open(); is(await comes(p, 'snow') && await longest(p) === 0 && await line(p).isVisible(), 'it moves, or is not drawn'); is((await words(await panel(p))).includes('The drawing holds still. Heavy snow at 11:40 AM'), 'Display settings does not say that it holds still')
  })
  run('turned down to a little while it snows', NOON, { answer: SKIES['heavy snow'](NOON) }, async (open, is) => {
    const p = await open(); await comes(p, 'snow'); is(await longest(p) > 0, 'nothing moves to begin with'); await panel(p); await setting(p).getByRole('button', { name: 'A little' }).click(); await p.waitForTimeout(100); is(await p.locator('.wx').count() === 1 && await longest(p) === 0, 'it goes on moving, or goes away')
  })
  // On a slow connection the typeface can come after the snow, and moves the words.
  for (const [size, options] of [['', {}], [' on a phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) run(`snow before the typeface comes${size}`, NIGHT, { answer: SKIES['heavy snow'](NIGHT), slowFont: true, ...options }, async (open, is, asked, reply) => {
    let late = 0
    for (const path of [PAGE, '/tax-bill/', '/meetings/', '/']) {
      let come; reply.font = new Promise((r) => { come = r }); const p = await open(path, false); is(await comes(p, 'snow'), `on ${path} it does not snow`)
      const wide = () => p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return r.getBoundingClientRect().width }), before = await wide()
      come(); await p.waitForFunction(() => document.fonts.status === 'loaded' && [...document.fonts].some((f) => f.status === 'loaded')); await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); if (path === PAGE) is(await wide() !== before, 'the typeface came before the snow, so this tests nothing')
      late += await p.locator('.wx-snow>i[data-late]').count(); is(await p.evaluate(() => [...document.querySelectorAll('.wx-snow>i[data-late]')].every((e) => getComputedStyle(e).animationName === 'none')), `on ${path} a flake that joins late falls, so the snow goes on for longer`)
      await p.evaluate(() => document.getAnimations().forEach((a) => a.finish())); const { many, behind } = await resting(p); is(many >= 5 && !behind.length, `on ${path} there are ${many} flakes, and some rest behind “${behind.slice(0, 3).join('”, “')}”`); await p.close()
    }
    is(late > 0, 'no flake joins late, so this does not test what one does')
  })
  run('snow at the farther airport only, as on Christmas Day 2026', NOON, { answer: SKIES['partly cloudy'](NOON), second: SKIES['heavy snow'](NOON) }, async (open, is) => { const p = await open(); is(await comes(p, 'snow'), 'it does not snow'); is(await reads(p, 'Riverhead’s weather: Heavy snow nearby, 30°F. Full forecast →'), `the line says “${await words(line(p))}”`); is((await words(await panel(p))).includes('from the National Weather Service at Brookhaven Airport.'), 'Display settings names the wrong airport') })
  run('snow at the farther airport, when the closest says nothing of the sky', NOON, { answer: report(NOON, 'Windy', null), second: SKIES['heavy snow'](NOON) }, async (open, is) => { const p = await open(); is(await comes(p, 'snow') && await reads(p, 'Riverhead’s weather: Heavy snow nearby, 30°F. Full forecast →'), `the line says “${await words(line(p))}”`) })
  run('rain at the closest airport and snow at the next', NOON, { answer: SKIES['heavy rain'](NOON), second: SKIES['heavy snow'](NOON) }, async (open, is) => { const p = await open(); is(await comes(p, 'rain') && await reads(p, 'Riverhead’s weather: Thunderstorms and heavy rain, 30°F. Full forecast →'), `the closest airport’s report is not the one used: “${await words(line(p))}”`) })
  run('snow that begins during a visit', NOON, { answer: SKIES.covered(NOON) }, async (open, is, asked, reply) => {
    const p = await open(), moves = () => p.locator('.wx').getAttribute('data-moves'), later = async (minutes, path) => { await p.clock.setFixedTime(Date.parse(NOON) + minutes * 60_000); await p.goto(`${site}${path}`) }
    is(await comes(p, 'cloud') && await moves() === 'true', 'the clouds do not drift on the first page'); const ends = await longest(p); is(ends > 0 && ends < 3000, `the clouds move for ${Math.round(ends)} ms; they must stop within three seconds`)
    reply.of[0] = SKIES['heavy snow'](NOON); await later(16, NEXT); is(await comes(p, 'snow') && await moves() === 'true', 'the first snow of the visit does not fall')
    await later(17, PAGE); is(await comes(p, 'snow') && await moves() === null, 'it falls again on the next page')
    reply.of[0] = SKIES.covered(NOON); await later(33, NEXT); is(await comes(p, 'cloud') && await moves() === null, 'the clouds that follow it move')
  })
  // The line under it, before the news and after, on a wide screen and a phone.
  const STORM = [warning('Flood Watch', '2026-02-11T07:00:00-05:00'), warning('Storm Warning', '2026-02-11T01:00:00-05:00', 'ANZ340'), warning('Wind Advisory', '2026-02-10T18:00:00-05:00', 'NYZ079', 'Moderate'), warning('Winter Storm Warning', '2026-02-11T00:00:00-05:00'), warning('Coastal Flood Warning', '2026-02-11T00:00:00-05:00', 'NYZ081')]
  for (const [size, options] of [['', {}], [' on a phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) for (const [where, says, warnings] of [['with no warnings', 'Riverhead’s weather: Heavy snow, 30°F. Full forecast →', []], ['in a storm', 'Riverhead’s weather: Winter storm warning and 2 more →', STORM], ['when the warnings don’t come', 'Riverhead’s weather: Heavy snow, 30°F. Full forecast →', null]]) run(`the line under it, ${where}${size}`, NOON, { answer: SKIES['heavy snow'](NOON), warnings, ...options }, async (open, is, asked, reply) => {
    for (const path of [PAGE, '/']) {
      let go; reply.wait = new Promise((r) => { go = r })
      const p = await open(path); await p.evaluate(() => { sessionStorage.clear(); window.__moved = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__moved += e.value }).observe({ type: 'layout-shift' }) })
      const place = () => p.evaluate(() => { const l = document.querySelector('.rbl-weather-link').getBoundingClientRect(), t = document.querySelector('.rbl-page-town, .home-map-sky').getBoundingClientRect(), top = document.querySelector('.rbl-page-header, .home-hero').getBoundingClientRect(); return { under: Math.round(l.top - t.bottom), edge: Math.round(Math.min(Math.abs(l.left - t.left), Math.abs(l.right - t.right))), tall: Math.round(l.height), top: Math.round(top.height), in: l.bottom <= top.bottom, wide: innerWidth >= 900 } }), before = await place()
      is(await words(line(p)) === 'Riverhead’s weather →', `on ${path}, before the news, it says “${await words(line(p))}”`); is(before.in && before.under >= 0 && before.under <= 24 && (!before.wide || before.edge <= 2), `on ${path} it is not under the weather: ${JSON.stringify(before)}`)
      go(); reply.wait = null; is(await reads(p, says), `on ${path} it says “${await words(line(p))}”, not “${says}”`); is(await comes(p, 'snow'), 'it does not snow')
      is(await line(p).locator('svg').count() === (warnings?.length ? 1 : 0), 'a warning has no mark, or something else has one'); const after = await place(); is(before.top === after.top && after.tall === before.tall, `on ${path} the news moves the page: ${JSON.stringify([before, after])}`); is(await p.evaluate(() => window.__moved) < 0.01, `on ${path} something moved when the news came`)
      if (path === PAGE) { await line(p).click(); await p.waitForURL('**/weather/'); is(await line(p).count() === 0, 'the weather page has a line that leads to itself') }
      await p.close()
    }
    is(reply.warned > 0, 'it never asks about warnings')
  })
  // A page with all three buttons leaves the notes beside them the least room.
  for (const width of [1024, 1280]) run(`the line under it, next to the page’s notes, ${width} wide`, NOON, { answer: SKIES.clear(NOON), viewport: { width, height: 800 } }, async (open, is) => {
    const p = await open('/top-earners/'), says = await p.evaluate(() => { const l = document.querySelector('.rbl-weather-link').getBoundingClientRect(); return { buttons: [...document.querySelectorAll('.rbl-page-tools :is(a,button,summary)')].filter((e) => e.checkVisibility()).length, notes: [...document.querySelectorAll('.rbl-page-notes>*')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); const at = r.getBoundingClientRect(); return { tall: Math.round(at.height), clear: at.bottom < l.top || at.top > l.bottom || Math.round(l.left - at.right) } }) } })
    is(says.buttons >= 3 && says.notes.length === 2, `the page no longer has three buttons and two notes: ${JSON.stringify(says)}`); is(says.notes.every((n) => n.tall < 30), `a note takes more than one line: ${JSON.stringify(says)}`); is(says.notes.every((n) => n.clear === true || n.clear >= 12), `it runs into a note: ${JSON.stringify(says)}`)
  })
  run('a warning that ends between two pages', NOON, { answer: SKIES.clear(NOON), warnings: [warning('Wind Advisory', '2026-02-10T12:05:00-05:00')] }, async (open, is, asked, reply) => { const p = await open(); is(await reads(p, 'Riverhead’s weather: Wind advisory →'), `it says “${await words(line(p))}”`); await p.clock.setFixedTime(Date.parse(NOON) + 6 * 60_000); await p.goto(`${site}${NEXT}`); is(await reads(p, 'Riverhead’s weather: Clear, 30°F. Full forecast →') && reply.warned === 1, 'it is still there after it ended') })
  run('a quarter of an hour later', NOON, { answer: SKIES.clear(NOON) }, async (open, is, asked, reply) => {
    const p = await open(); await comes(p, 'sun'); reply.of[0] = SKIES['heavy rain'](NOON)
    await p.clock.setFixedTime(Date.parse(NOON) + 14 * 60_000); await p.goto(`${site}${NEXT}`); await comes(p, 'sun'); is(asked.length === 2, 'it asks again too soon')
    await p.clock.setFixedTime(Date.parse(NOON) + 16 * 60_000); await p.goto(`${site}${PAGE}`); is(await comes(p, 'rain') && asked.length === 4, 'it does not ask again when the last answer is old')
  })
  run('lightning', NIGHT, { answer: SKIES['heavy rain'](NIGHT) }, async (open, is) => { const p = await open(); await comes(p); is(await p.locator('.wx-bolt').evaluate((e) => getComputedStyle(e).animationName) === 'none', 'the lightning is animated, and might flash') })
  run('the closest station is down', NOON, { second: SKIES.covered(NOON) }, async (open, is, asked) => { const p = await open(); is(await comes(p, 'cloud') && asked.length === 2, 'the second station is not asked'); is((await words(await panel(p))).includes('at Brookhaven Airport.'), 'Display settings names the wrong station') })
  run('no one answers', NOON, { warnings: null }, async (open, is) => { const p = await open(); is(await none(p), 'weather is made up'); is(await words(line(p)) === 'Riverhead’s weather →' && await line(p).isVisible(), 'the line under it is gone, or makes something up'); is((await words(await panel(p))).includes('The National Weather Service has no recent report.'), 'Display settings does not say why there is none') })
  run('the news is old', NOON, { answer: report(NOON, 'Clear', 'CLR', [], 200), second: report(NOON, 'Clear', 'CLR', [], 170) }, async (open, is) => { is(await none(await open()), 'weather from hours ago is drawn') })
  for (const [name, options] of [['saves data', { saveData: true }], ['asks for more contrast', { contrast: 'more' }]]) run(`a reader whose browser ${name}`, NOON, { answer: SKIES.clear(NOON), ...options }, async (open, is, asked, reply) => { const p = await open(); is(await none(p) && asked.length === 0 && reply.warned === 0, 'it is drawn, or asked for'); is(!(await line(p).isVisible()), 'the line under it is there') })
  run('inside the iPhone app', NOON, { answer: SKIES.clear(NOON), viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' }, async (open, is, asked) => { const p = await open(); is(await none(p) && asked.length === 0, 'it is drawn, or asked for'); is(!(await line(p).isVisible()), 'the line under it is there'); await panel(p); is(await setting(p).count() === 0, 'its setting is there') })

  // Five at a time, so a small machine keeps up.
  await Promise.all(Array.from({ length: 5 }, async () => { while (visits.length) await make(...visits.shift()) }))
  await tool.context().close()
  return { problems, measured }
}

/** Runs in a blank page: how much two pictures differ on average, and over how much of them, in percent. */
async function changed(pictures) {
  const [a, b] = await Promise.all(pictures.map(async (png) => { const image = new Image(); image.src = `data:image/png;base64,${png}`; await image.decode(); const draw = new OffscreenCanvas(image.width, image.height).getContext('2d'); draw.drawImage(image, 0, 0); return draw.getImageData(0, 0, image.width, image.height).data }))
  let sum = 0, touched = 0
  for (let i = 0; i < a.length; i += 4) { const by = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += by; if (by > 6) touched++ }
  return [sum / (a.length / 4) / 2.55, touched / (a.length / 4) * 100]
}

if (process.argv[1]?.endsWith('weather-checks.mjs')) {
  const browser = await createRequire(import.meta.url)('playwright').chromium.launch()
  const { problems, measured } = await checkWeather(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', new RegExp(process.argv[3] ?? '.'))
  await browser.close()
  for (const p of problems) console.error(`WEATHER: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s), ${measured} lines measured` : `Weather: ${measured} lines of words in front of it can be read, and every check passed.`)
  process.exitCode = problems.length ? 1 : 0
}
