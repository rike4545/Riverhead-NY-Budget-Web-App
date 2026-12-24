// Riverhead's weather in a browser (components/Weather.tsx, WeatherScene.tsx), with made-up reports in place of the National
// Weather Service's, so no check depends on the real weather or asks the Service for anything:
// - every line of words in front of each kind of weather meets WCAG AA against the worst spot behind it, by day and by night,
//   on a wide screen and a phone; and on the home page it stays over the map, where there are no words;
// - it holds still within five seconds, never moves under reduced motion, and nothing in it flashes;
// - it asks once, not on every page, tries a second station, and draws nothing when no one answers or the news is old;
// - Display settings says what it is and turns it off, and it starts off for a reader who saves data or asks for more contrast.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/weather-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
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
// One page of each of the menu's nine topics, whose title bands differ in color.
const TOPICS = ['/tax-bill/', '/what-changed/', NEXT, '/contracts/', '/top-earners/', '/meetings/', '/town-square/', PAGE, '/guide/']

export async function checkWeather(browser, site) {
  const problems = [], visits = [], tool = await (await browser.newContext()).newPage()
  let measured = 0
  const run = (...visit) => visits.push(visit)
  const make = async (name, when, { answer, second, contrast, saveData, saved, ...options }, body) => {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 900 }, timezoneId: 'America/New_York', ...options }), asked = []
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    await context.clock.setFixedTime(new Date(when)); await plain(context, 'rbl-weather')
    if (saved) await context.addInitScript((v) => { if (!localStorage.getItem('rbl-weather')) localStorage.setItem('rbl-weather', v) }, saved)
    if (saveData) await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
    const reply = { of: [answer, second] }
    await context.route(/api\.weather\.gov/, (route) => {
      const url = route.request().url(), what = reply.of[/KFOK/.test(url) ? 0 : 1]; asked.push(url)
      if (!what) return route.fulfill({ status: 500, body: 'down', headers: { 'access-control-allow-origin': '*' } })
      return route.fulfill({ contentType: 'application/geo+json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [report(when, '', null), what].map((properties) => ({ properties })) }) }) // the newest is blank, as one in eight is
    })
    const open = async (path = PAGE) => {
      const page = await context.newPage(); page.setDefaultTimeout(8000)
      page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
      if (contrast) await page.emulateMedia({ contrast })
      await page.goto(`${site}${path}`, { waitUntil: 'load', timeout: 30000 }); await page.evaluate(() => document.fonts.ready)
      return page
    }
    try { await body(open, is, asked, reply) } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }
  const comes = (p, sky) => p.locator(`.wx${sky ? `[data-sky=${sky}]` : ''}`).waitFor({ state: 'attached' }).then(() => true, () => false)
  /** Whether no weather comes, given time for a report to be asked for and drawn. */
  const none = async (p) => { await p.evaluate(() => new Promise((done) => requestIdleCallback(() => setTimeout(done, 500), { timeout: 3000 }))); return (await p.locator('.wx').count()) === 0 }
  const panel = async (p) => { const box = p.locator('.display-panel'); if (!(await box.isVisible())) await p.locator('.display-settings-trigger').click(); return box }
  const words = async (l) => (await l.innerText()).replace(/\s+/g, ' ')
  const setting = (p) => p.getByRole('group', { name: 'Riverhead’s weather' })
  const longest = (p) => p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.wx *')].flatMap((el) => {
    const c = getComputedStyle(el), each = (v) => v.split(', ').map((t) => (t.endsWith('ms') ? parseFloat(t) : parseFloat(t) * 1000)), [length, delay, times] = [each(c.animationDuration), each(c.animationDelay), c.animationIterationCount.split(', ').map(Number)]
    return c.animationName === 'none' ? [0] : c.animationName.split(', ').map((_, i) => delay[i % delay.length] + length[i % length.length] * times[i % times.length])
  })))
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
      for (const path of /rain|snow/.test(name) ? TOPICS : [TOPICS[i % 9], TOPICS[(i + 5) % 9]]) { const p = await open(path); is(await comes(p), `no weather comes on ${path}`); is(await longest(p) === 0, 'something moves under reduced motion'); await readable(p, is, '.rbl-page-header', `in front of ${name} on ${path}`); is(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} scrolls sideways`); await p.close() }
      const p = await open('/'); is(await comes(p), 'no weather comes on the home page')
      const touched = await p.evaluate(() => { const w = document.querySelector('.wx').getBoundingClientRect(), t = document.createTreeWalker(document.querySelector('.home-hero'), NodeFilter.SHOW_TEXT), hit = []; for (let n; (n = t.nextNode());) { if (!n.data.trim() || n.parentElement.closest('svg, .rbl-sr-only') || !n.parentElement.checkVisibility()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.left < w.right && b.right > w.left + w.width * 0.06 && b.top < w.bottom - 1 && b.bottom > w.top + 1) hit.push(n.data.trim().slice(0, 30)) } return hit })
      is(touched.length === 0, `on the home page it is over words: ${touched.slice(0, 3).join(', ')}`); is(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the home page scrolls sideways')
    })
  }
  run('snow, from the first page to the next', NOON, { answer: SKIES['heavy snow'](NOON) }, async (open, is, asked) => {
    const p = await open(); is(await comes(p, 'snow'), 'it does not snow')
    const ends = await longest(p); is(ends > 0 && ends < 5000, `something moves for ${Math.round(ends)} ms; it must hold still within five seconds`)
    is(asked.length === 1 && asked[0].includes('/stations/KFOK/observations?limit=5'), `it asks ${asked.length} times, or not the closest station`)
    const says = await words(await panel(p)); is(/Heavy snow, 30°F at 11:40 AM, from the National Weather Service at Gabreski Airport\./.test(says), `Display settings does not say what it is and who says so: “${says.slice(-330)}”`)
    await p.goto(`${site}${NEXT}`); is(await comes(p, 'snow') && asked.length === 1, 'the next page asks again, or has no snow')
    await panel(p); await setting(p).getByRole('button', { name: 'Off' }).click(); is(await p.locator('.wx').count() === 0, 'turning it off leaves it up')
    const later = await open(PAGE); is(await none(later) && asked.length === 1, 'it is back on the next page, or asks for weather no one wants')
    await panel(later); await setting(later).getByRole('button', { name: 'On' }).click(); is(await comes(later, 'snow'), 'turning it on does nothing')
  })
  run('a quarter of an hour later', NOON, { answer: SKIES.clear(NOON) }, async (open, is, asked, reply) => {
    const p = await open(); await comes(p, 'sun'); reply.of[0] = SKIES['heavy rain'](NOON)
    await p.clock.setFixedTime(Date.parse(NOON) + 14 * 60_000); await p.goto(`${site}${NEXT}`); await comes(p, 'sun'); is(asked.length === 1, 'it asks again too soon')
    await p.clock.setFixedTime(Date.parse(NOON) + 16 * 60_000); await p.goto(`${site}${PAGE}`); is(await comes(p, 'rain') && asked.length === 2, 'it does not ask again when the last answer is old')
  })
  run('lightning', NIGHT, { answer: SKIES['heavy rain'](NIGHT) }, async (open, is) => { const p = await open(); await comes(p); is(await p.locator('.wx-bolt').evaluate((e) => getComputedStyle(e).animationName) === 'none', 'the lightning is animated, and might flash') })
  run('the closest station is down', NOON, { second: SKIES.covered(NOON) }, async (open, is, asked) => { const p = await open(); is(await comes(p, 'cloud') && asked.length === 2, 'the second station is not asked'); is((await words(await panel(p))).includes('at Brookhaven Airport.'), 'Display settings names the wrong station') })
  run('no one answers', NOON, {}, async (open, is) => { const p = await open(); is(await none(p), 'weather is made up'); is((await words(await panel(p))).includes('The National Weather Service has no recent report.'), 'Display settings does not say why there is none') })
  run('the news is old', NOON, { answer: report(NOON, 'Clear', 'CLR', [], 200), second: report(NOON, 'Clear', 'CLR', [], 170) }, async (open, is) => { is(await none(await open()), 'weather from hours ago is drawn') })
  for (const [name, options] of [['saves data', { saveData: true }], ['asks for more contrast', { contrast: 'more' }]]) run(`a reader whose browser ${name}`, NOON, { answer: SKIES.clear(NOON), ...options }, async (open, is, asked) => { is(await none(await open()) && asked.length === 0, 'it is drawn, or asked for') })
  run('inside the iPhone app', NOON, { answer: SKIES.clear(NOON), viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' }, async (open, is, asked) => { const p = await open(); is(await none(p) && asked.length === 0, 'it is drawn, or asked for'); await panel(p); is(await setting(p).count() === 0, 'its setting is there') })

  // Five at a time, so a small machine keeps up.
  await Promise.all(Array.from({ length: 5 }, async () => { while (visits.length) await make(...visits.shift()) }))
  await tool.context().close()
  return { problems, measured }
}

if (process.argv[1]?.endsWith('weather-checks.mjs')) {
  const browser = await createRequire(import.meta.url)('playwright').chromium.launch()
  const { problems, measured } = await checkWeather(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App')
  await browser.close()
  for (const p of problems) console.error(`WEATHER: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s), ${measured} lines measured` : `Weather: ${measured} lines of words in front of it can be read, and every check passed.`)
  process.exitCode = problems.length ? 1 : 0
}
