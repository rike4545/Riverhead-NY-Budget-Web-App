// The weather page in a browser (components/RiverheadWeather.tsx), with the Weather Service's own answers from the storm of
// December 24, 2026 played back (weather-service.mjs) and changed to try what that morning didn't have:
// - the warnings come first, on land and then on the water, and one that ends while the page is open goes;
// - with no answer about warnings it never says there are none: it says there may be some, and where to look;
// - one answer that doesn't come takes nothing else with it, one message says which, and trying again fills it in;
// - it asks again every ten minutes, not more;
// - the hours are a table to a screen reader on a wide screen, where it lies on its side, as on a phone.
// a11y-checks.mjs holds the page to WCAG with the same answers. verify-browser.mjs runs both on every pull request; alone:
//   node scripts/weather-page-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App [pattern of the cases to try]
import { createRequire } from 'node:module'
import { plain } from './steady.mjs'
import { STORM_AT, storm, weatherService } from './weather-service.mjs'

const MINUTE = 60_000, STORM = storm()
const OWN = 'https://forecast.weather.gov/MapClick.php?lat=40.917&lon=-72.662'
const NONE = { features: [] }

export async function checkWeatherPage(browser, site, only = /./) {
  const problems = [], cases = []
  const run = (name, say, body, options = {}) => only.test(name) && cases.push(async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Los_Angeles', reducedMotion: 'reduce', ...options }), is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    await context.clock.install({ time: STORM_AT }); await plain(context) // the clock runs from there, and can be moved on; Riverhead's times hold in any time zone
    const asked = await weatherService(context, STORM_AT, say), p = await context.newPage(); p.setDefaultTimeout(8000)
    p.on('pageerror', (e) => is(false, String(e).slice(0, 200)))
    try { await p.goto(`${site}/weather/`, { waitUntil: 'load', timeout: 30000 }); await body(p, is, asked) } catch (e) { is(false, String(e).split('\n').slice(0, 2).join(' ').slice(0, 260)) }
    await context.close()
  })
  const words = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim()
  const box = (p) => p.locator('[data-plain-callout] [role=status]'), errors = (p) => p.locator('.rbl-page-content [role=alert]')
  const says = (l, text) => l.filter({ hasText: text }).first().waitFor().then(() => true, () => false)

  for (const [size, options] of [['', {}], [' on a tablet', { viewport: { width: 820, height: 1100 } }], [' on a phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) run(`the storm${size}`, {}, async (p, is, asked) => {
    is(await says(box(p), 'Three alerts are in effect for Riverhead: a high wind warning until midnight tonight, a coastal flood warning until 2 PM today and a flood watch until 7 AM tomorrow. From the National Weather Service at 8:57 AM.'), `the answer is “${await words(box(p))}”`)
    await p.locator('.nws-week summary').first().waitFor()
    const ashore = p.locator('.nws-alerts:not([data-lines])>li'), afloat = p.locator('.nws-alerts[data-lines]>li')
    is(JSON.stringify(await ashore.locator('h3').allInnerTexts()) === JSON.stringify(['High wind warning', 'Coastal flood warning', 'Flood watch']), 'the warnings on land are not the three there were')
    is(/Widespread power outages are expected\. What to do: People are urged to secure loose objects/.test(await words(ashore.first())), 'the first warning does not say what it could do and what to do about it')
    is(!(await words(ashore.first())).includes('high profile vehicles'), 'the whole of a warning is shown before a reader asks for it'); await ashore.first().locator('summary').click(); is((await words(ashore.first())).includes('Travel will be difficult, especially for high profile vehicles.'), 'opening a warning does not show all of it')
    is(await afloat.count() === 2 && /^Storm warning on Peconic Bay Until 1 AM tomorrow$/.test(await words(afloat.first())), 'the warnings on the water are wrong')
    is(await p.evaluate(() => document.querySelector('.nws-alerts').getBoundingClientRect().bottom <= document.getElementById('now').getBoundingClientRect().top), 'the warnings do not come first')
    const now = await words(p.locator('.nws-card').filter({ has: p.locator('#now') })); is(/59°F Light rain and fog or mist Wind Southeast, 22 mph with gusts to 38 Humidity 94% Visibility 4 miles Seen at Gabreski Airport, about 5 miles from downtown, at 8:20 AM\./.test(now), `the weather now is “${now}”`)
    const rows = p.getByRole('table', { name: 'The forecast for each of the next twelve hours' }).getByRole('row'); is(await rows.count() === 13 && await rows.getByRole('columnheader').count() === 5 && await rows.getByRole('rowheader').count() === 12 && await rows.getByRole('cell').count() === 48, 'the hours are not a table to a screen reader')
    const placed = await p.evaluate(() => { const cells = [...document.querySelectorAll('.nws-hours tr')].map((r) => [...r.children].map((c) => c.getBoundingClientRect())), wide = innerWidth >= 900; return cells.slice(1).every((row, i, all) => row.every((c, k) => (wide ? Math.abs(c.top - all[0][k].top) < 1 && (!i || c.left > all[i - 1][k].left) : (!i || c.top > all[i - 1][k].top)))) }); is(placed, 'the hours are out of line')
    const sunday = p.locator('.nws-week>details').filter({ hasText: 'Sunday' }); is(await words(sunday.locator('summary')) === 'Sunday Partly sunny, then light rain at night 84% chance of rain or snow Low 38° High 51°', `Sunday is “${await words(sunday.locator('summary'))}”`); await sunday.locator('summary').click(); is(/Sunday: .+ Sunday Night: /.test(await words(sunday)), 'opening a day does not show the Service’s words for it')
    const tallest = await p.evaluate(() => Math.max(...[...document.querySelectorAll('.nws-week summary')].map((s) => s.getBoundingClientRect().height))); is(tallest <= 100, `a day’s words are squeezed into a row ${Math.round(tallest)}px tall`)
    is((await words(p.locator('#week ~ .nws-note'))).endsWith('The Service last changed this forecast at 2:23 AM today.'), 'the forecast does not say how old it is')
    is(await p.locator('.rbl-weather-link').count() === 0, 'the page has a link to itself at the top'); is(await errors(p).count() === 0, 'it says something went wrong')
    is(await p.evaluate(() => document.documentElement.scrollWidth) <= p.viewportSize().width, 'it scrolls sideways'); is(asked.length === 6, `it asked ${asked.length} things: ${asked}`)
  }, options)
  run('as the afternoon goes on', {}, async (p, is, asked) => {
    await says(box(p), 'Three alerts'); await p.clock.runFor(9 * MINUTE); is(asked.length === 6, 'it asks again within ten minutes')
    await p.clock.runFor(2 * MINUTE); await p.waitForTimeout(200); is(asked.length === 12, `after ten minutes it had asked ${asked.length} times, not 12`)
    await p.clock.pauseAt(STORM_AT + 6 * 60 * MINUTE); await p.clock.runFor(2 * MINUTE); is(await says(box(p), 'Two alerts are in effect for Riverhead: a high wind warning until midnight tonight and a flood watch until 7 AM tomorrow.'), `at 3 PM it still says “${await words(box(p))}”`)
  })
  run('a quiet day', { alerts: NONE }, async (p, is) => { is(await says(box(p), 'No warnings, watches or advisories are in effect for Riverhead. From the National Weather Service at 8:57 AM.'), `the answer is “${await words(box(p))}”`); is(await p.locator('.nws-alerts').count() === 0 && await says(p.locator('.nws-card'), 'Nothing is in effect for Long Island Sound or Peconic Bay.'), 'the water is not said to be quiet too') })
  const tomorrow = structuredClone(STORM.alerts); tomorrow.features = tomorrow.features.filter((f) => f.properties.event === 'Coastal Flood Warning'); Object.assign(tomorrow.features[0].properties, { event: 'Ice Storm Warning', onset: '2026-12-25T05:00:00-05:00', ends: '2026-12-25T14:00:00-05:00' })
  run('one for tomorrow', { alerts: tomorrow }, async (p, is) => is(await says(box(p), 'One alert is in effect for Riverhead: an ice storm warning from 5 AM to 2 PM tomorrow.'), `the answer is “${await words(box(p))}”`))
  const quiet = { alerts: null }
  run('no answer about warnings', quiet, async (p, is) => {
    is(await says(box(p), 'We couldn’t check for warnings just now, so there may be some in effect. See the Service’s own page for Riverhead.'), `it says “${await words(box(p))}”`); is(await box(p).locator(`a[href="${OWN}"]`).count() === 1, 'it does not lead to the Service’s own page')
    await p.locator('.nws-week summary').first().waitFor(); const all = await words(p.locator('.rbl-page-content')); is(!/no warnings|nothing is in effect/i.test(all), 'it says there are none'); is(await errors(p).count() === 1 && /^We couldn’t get the warnings\. api\.weather\.gov had an error on its end \(HTTP 503\)\..* The rest of this page doesn’t depend on it\. Try again/.test(await words(errors(p))), `the message is “${await words(errors(p))}”`)
    quiet.alerts = undefined; await errors(p).getByRole('button', { name: 'Try again' }).click(); is(await says(box(p), 'Three alerts are in effect') && await errors(p).count() === 0, 'trying again does not bring them')
  })
  const later = {}
  run('an answer that stops coming', later, async (p, is) => { await says(box(p), 'Three alerts'); later.alerts = null; await p.clock.runFor(11 * MINUTE); is(await says(errors(p), 'What this page shows of that is from the last time it answered.'), 'it does not say that the next try failed'); is(await says(box(p), 'Three alerts are in effect') && /From the National Weather Service at 8:57 AM, the last time it answered\./.test(await words(box(p))), `it says “${await words(box(p))}”`)
    await p.clock.pauseAt(STORM_AT + 6 * 60 * MINUTE); await p.clock.runFor(2 * MINUTE); is(await says(box(p), 'Two alerts are in effect for Riverhead: a high wind warning until midnight tonight and a flood watch until 7 AM tomorrow.'), `at 3 PM, with no new answer, it still says “${await words(box(p))}”`)
  })
  const calm = { alerts: NONE }
  run('a quiet day, and then no answer', calm, async (p, is) => { await says(box(p), 'No warnings'); calm.alerts = null; await p.clock.runFor(11 * MINUTE); is(await says(box(p), 'We couldn’t check for warnings just now, so there may be some in effect. There were none at 8:57 AM. See the Service’s own page for Riverhead.'), `it says “${await words(box(p))}”`); is(!/no warnings|nothing is in effect/i.test(await words(p.locator('.rbl-page-content'))), 'it still says there are none') })
  run('nothing answers', { alerts: null, reports: null, point: null }, async (p, is) => { is(await says(errors(p), 'We couldn’t get the warnings, the weather now and the forecast.'), 'it does not say what is missing'); is(await errors(p).count() === 1, 'it says so more than once'); is(await p.getByText('This didn’t come. See the Service’s own page for Riverhead.').count() === 4, 'a part of the page does not say that it is missing') })
  run('no forecast', { week: null }, async (p, is) => { is(await says(errors(p), 'We couldn’t get the forecast.'), 'it does not say so'); is(await says(box(p), 'Three alerts') && await p.getByText('59°F').count() === 1, 'it takes something else with it') })
  run('the closest airport is down', { KFOK: null }, async (p, is) => is(await says(p.locator('.nws-note'), 'Seen at Brookhaven Airport, about 13 miles from downtown, at 8:20 AM.'), 'it does not turn to the next one, or say so'))
  const airport = (now, words, more = {}) => { const news = structuredClone(STORM.reports); for (const { properties: r } of news.features) if (r.textDescription) Object.assign(r, { textDescription: words, presentWeather: now, temperature: { value: 1 }, windChill: { value: null }, ...more }); return news }, SNOW = [{ intensity: 'light', weather: 'snow' }]
  run('snow at the farther airport only', { KFOK: airport([], 'Partly Cloudy'), KHWV: airport(SNOW, 'Light Snow') }, async (p, is) => { is(await says(p.locator('.nws-nearby'), 'Light snow at Brookhaven Airport, about 13 miles from downtown, at 8:20 AM.'), 'it does not say where it is snowing'); const now = await words(p.locator('.nws-card').filter({ has: p.locator('#now') })); is(/34°F Partly cloudy .+Seen at Gabreski Airport, about 5 miles from downtown, at 8:20 AM\. Light snow at Brookhaven Airport/.test(now), `the weather now is “${now}”`) })
  run('snow at the farther airport, when the closest says nothing of the sky', { KFOK: airport([], 'Windy', { cloudLayers: [] }), KHWV: airport(SNOW, 'Light Snow') }, async (p, is) => { is(await says(p.locator('.nws-nearby'), 'Light snow at Brookhaven Airport, about 13 miles from downtown, at 8:20 AM.'), 'it does not say where it is snowing'); is(await says(p.locator('.nws-now'), 'Windy'), 'the closest airport’s report is not the one shown') })
  run('snow at the farther airport, and no answer from the closest', { KFOK: null, KHWV: airport(SNOW, 'Light Snow') }, async (p, is) => { is(await says(p.locator('.nws-note'), 'Seen at Brookhaven Airport, about 13 miles from downtown, at 8:20 AM.'), 'it does not say where it is snowing'); is(await p.locator('.nws-nearby').count() === 0, 'it says it twice') })
  run('snow at both airports', { reports: airport(SNOW, 'Light Snow') }, async (p, is) => { is(await says(p.locator('.nws-now'), 'Light snow'), 'it does not say it is snowing'); is(await p.locator('.nws-nearby').count() === 0, 'it says it twice') })
  run('both airports are silent', { reports: NONE }, async (p, is) => { is(await says(p.locator('.nws-note'), 'Neither of the two closest airports has sent a report in the last two and a half hours.'), 'it does not say so'); is(await errors(p).count() === 0, 'it calls that an error') })
  run('without scripts', {}, async (p, is) => { is((await words(p.locator('[data-plain-callout]'))).includes('It needs JavaScript, which is off in your browser. The Service’s own page for Riverhead does not.'), 'it does not say why it is empty') }, { javaScriptEnabled: false })

  const total = cases.length
  await Promise.all(Array.from({ length: 5 }, async () => { while (cases.length) await cases.shift()() }))
  return { problems, cases: total }
}

if (process.argv[1]?.endsWith('weather-page-checks.mjs')) {
  const browser = await createRequire(import.meta.url)('playwright').chromium.launch()
  const { problems, cases } = await checkWeatherPage(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', new RegExp(process.argv[3] ?? '.'))
  await browser.close()
  for (const p of problems) console.error(`WEATHER PAGE: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : `Weather page: ${cases} kinds of day and of trouble, and each reads as it should.`)
  process.exitCode = problems.length ? 1 : 0
}
