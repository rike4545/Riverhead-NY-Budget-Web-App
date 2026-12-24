// Works /campaign-finance/ as a reader would (components/CampaignExplorer.tsx, CampaignDonors.tsx):
// - every person's panel shows the stored figures, and who gave adds up to what they raised;
// - Donors and By year read the State's records for that one person. The State is played by a few made-up filings here, so
//   the check never depends on data.ny.gov: which names show, which are flagged, the filters, and what happens when it is down;
// - on a phone nobody is open at first, a name opens under itself and closes again, and a link opens the person it names;
// - the tabs work by keyboard, and axe finds nothing in the open panel in light or dark mode.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/campaign-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { load } from './load-ts.mjs'
import { steady } from './steady.mjs'

const require = createRequire(import.meta.url)
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const totals = JSON.parse(readFileSync('public/data/campaign-finance-totals.json', 'utf8'))
const { campaignOfficials } = load('lib/campaign-officials.ts')
const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const nameOf = (o) => o.name.replace(/^Honorable /, '')
const GROUPS = { board: 'Town Board', office: 'Other offices', party: 'Party committees', former: 'Former members' }

// The State's two answers: every report added up by schedule, and every gift.
const report = (year, name, schedule, amount, type) => ({ filer_id: '154927', election_year: year, filing_desc: name, r_amend: 'N', filing_sched_abbrev: schedule, ...(type && { cntrbr_type_desc: type }), amount: String(amount), row_count: '1', last_date: `${year}-07-01T00:00:00.000` })
const gift = (year, schedule, amount, name, type) => ({ election_year: year, filing_sched_abbrev: schedule, org_amt: String(amount), flng_ent_name: name, ...(type && { cntrbr_type_desc: type }) })
const many = Array.from({ length: 40 }, (_, i) => gift('2026', 'B', 10 + i, `Made Up Company ${String.fromCharCode(65 + (i % 26))}${i} Inc.`))
const FILINGS = {
  grouped: [report('2026', 'July Periodic', 'A', 900, 'Individual'), report('2026', 'July Periodic', 'B', 2000 + many.reduce((t, g) => t + +g.org_amt, 0)), report('2025', 'July Periodic', 'C', 700, 'Political Action Committee (PAC)'), report('2025', 'January Periodic', 'F', 5000)],
  gifts: [
    { election_year: '2026', filing_sched_abbrev: 'A', org_amt: '900', flng_ent_first_name: 'Private', flng_ent_last_name: 'Neighbor', cntrbr_type_desc: 'Individual' },
    gift('2026', 'B', 1500, 'Made Up Paving Corp.'), gift('2026', 'B', 500, 'J. Petrocelli Contracting Inc.'), gift('2025', 'C', 700, 'Made Up Workers PAC', 'Political Action Committee (PAC)'), ...many,
  ],
}

export async function checkCampaign(browser, site) {
  const problems = []
  let panels = 0
  const visit = async (name, options, body, hash = '') => {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', timezoneId: 'America/New_York', ...options }), page = await context.newPage(), asked = []
    await steady(context)
    page.setDefaultTimeout(8000)
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
    const state = { down: false }
    await page.route(/data\.ny\.gov/, (route) => {
      const url = decodeURIComponent(route.request().url()); asked.push(url)
      return state.down ? route.abort() : route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(/sum\(org_amt\)/.test(url) ? FILINGS.grouped : FILINGS.gifts) })
    })
    try {
      await page.goto(`${site}/campaign-finance/${hash}`, { waitUntil: 'load', timeout: 30000 })
      await page.waitForFunction(() => Object.keys(document.querySelector('.cf-row') ?? {}).some((k) => k.startsWith('__reactProps')), null, { timeout: 15000 })
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 80))))
      await body(page, is, { asked, state })
    } catch (error) { problems.push(`${name}: ${String(error).split('\n').slice(0, 2).join(' ').slice(0, 260)}`) }
    await context.close()
  }
  const row = (p, who) => p.locator('.cf-row').filter({ hasText: who }), panel = (p) => p.locator('.cf-panel'), tab = (p, name) => p.getByRole('tab', { name, exact: true })
  const words = async (l) => (await l.evaluate((el) => el.textContent)).replace(/\s+/g, ' ')

  await Promise.all(Object.entries(GROUPS).map(([group, label]) => visit(label, {}, async (p, is) => {
    await p.locator('.cf-groups button').filter({ hasText: label }).click()
    const people = campaignOfficials.filter((o) => o.group === group)
    is(await p.locator('.cf-row').count() === people.length, `${await p.locator('.cf-row').count()} people are listed, not ${people.length}`)
    for (const o of people) {
      const who = nameOf(o), t = totals.committees[o.name]
      await row(p, who).click()
      const text = await words(panel(p)); panels++
      is(text.includes(who) && await row(p, who).getAttribute('aria-expanded') === 'true', `picking ${who} does not open their panel`)
      if (!t) { is(text.includes(o.note.slice(0, 40)) && await tab(p, 'Donors').count() === 0, `${who} has no committee, and the panel does not say so`); continue }
      const shown = [t.raised, ...Object.values(t.givers), t.transfersIn, t.internalTransfers, t.cycleRaised, t.owed, t.loansReceived, t.refunds, t.inKind].filter((n) => n > 0)
      for (const n of shown) is(text.includes(usd(n)), `${who}'s panel does not show ${usd(n)}`)
      const shares = await panel(p).locator('.rbl-stacklist strong').evaluateAll((all) => all.map((e) => parseFloat(e.textContent.replace('under ', ''))))
      is(Math.abs(shares.reduce((a, b) => a + b, 0) - 100) < 0.35, `${who}'s shares add up to ${shares.reduce((a, b) => a + b, 0).toFixed(1)}%`)
      if (o.nextTermStarts) is(text.includes('Next term:') && (o.nextTermStatus !== 'unofficial' || text.includes('unofficial result, not yet certified')), `${who}'s next term is missing, or not called unofficial`)
    }
  })))

  await visit('donors', {}, async (p, is, { asked, state }) => {
    is(asked.length === 0, 'the page asks the State for records before anyone wants them')
    await row(p, 'Kenneth Rothwell').click(); await tab(p, 'Donors').click()
    await p.locator('.cf-donors li').first().waitFor()
    is(asked.length === 2 && asked.every((u) => u.includes("'154927'") && !/addr|treasurer/i.test(u.replace('flng_ent_add1', ''))), `it makes ${asked.length} requests, or asks for more than one person's records`)
    const all = await words(panel(p))
    is(!all.includes('Neighbor') && all.includes('Other people gave $900'), 'a private donor is named, or their money is not counted')
    is(await p.locator('.cf-donors li').first().innerText().then((t) => t.includes('Made Up Paving Corp.') && t.includes('$1,500') && t.includes('Over $1,000 in 2026')), 'the largest donor, a corporation, is not first or not flagged')
    is(all.includes('Why $1,000 matters') && all.includes('not a violation in itself'), 'the $1,000 rule is not explained')
    is(await p.locator('.cf-donors li').count() === 8 && await p.getByRole('button', { name: 'Show 25 more of 35' }).isVisible(), 'the list does not start with eight donors')
    await p.getByRole('button', { name: 'Show 25 more of 35' }).click()
    is(await p.locator('.cf-donors li').count() === 33 && await p.getByRole('button', { name: 'Show the other 10' }).isVisible(), 'showing more does not show 25 more')
    for (const [label, name] of [['Over $1,000', 'Made Up Paving Corp.'], ['Unions, PACs and committees', 'Made Up Workers PAC'], ['Matched to a Town project', 'J. Petrocelli Contracting Inc.']]) {
      await p.locator('.cf-chips button').filter({ hasText: label }).click()
      is(await p.locator('.cf-donors li').count() === 1 && (await words(p.locator('.cf-donors'))).includes(name), `the filter “${label}” does not show just ${name}`)
    }
    await p.getByLabel('Find a donor').fill('workers')
    is(await p.locator('.cf-donors li').count() === 1, 'finding a donor by name does not work')
    await p.getByLabel('Find a donor').fill('zzz'); is((await words(panel(p))).includes('No named donor matches “zzz”'), 'a search with no match says nothing')
    await p.getByLabel('Find a donor').fill(''); await p.evaluate(axe)
    for (const scheme of ['light', 'dark']) {
      await p.emulateMedia({ colorScheme: scheme }); await p.waitForFunction((s) => document.documentElement.getAttribute('data-theme') === s, scheme)
      const bad = await p.evaluate(async () => (await window.axe.run('.cf', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`))
      is(bad.length === 0, `axe, ${scheme} mode: ${bad.join(' | ')}`)
    }
    // The next person on the same tab gets their own records, and the rule only where it applies.
    await tab(p, 'By year').click(); await p.locator('.cf-years summary').first().click()
    is(/July Periodic.{0,30}2 entries/.test(await words(p.locator('.cf-years li').first())) && await p.locator('.cf-years > li').count() === 2, 'By year does not open to that year’s reports')
    await tab(p, 'Donors').click(); await p.locator('.cf-groups button').filter({ hasText: 'Other offices' }).click(); await row(p, 'Sean Walter').click()
    await p.locator('.cf-donors li').first().waitFor()
    is(!(await words(panel(p))).includes('Over $1,000'), 'the $1,000 rule is applied to a Town Justice, whom the Town Code leaves out')
    // The State is down: say so, keep the figures, and try again.
    state.down = true; await row(p, 'Laurie Zaneski').click()
    await panel(p).getByRole('alert').waitFor()
    is((await words(panel(p))).includes('did not answer'), 'a failed fetch does not say what happened')
    state.down = false; await panel(p).getByRole('button', { name: 'Try again' }).click(); await p.locator('.cf-donors li').first().waitFor()
  })

  await visit('phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async (p, is) => {
    is(await panel(p).isHidden() && await p.locator('.cf-row').count() === 5, 'someone is open before the reader picks anyone')
    await row(p, 'Joann Waski').click()
    const at = async () => { const r = await row(p, 'Joann Waski').boundingBox(), b = await panel(p).boundingBox(), next = await row(p, 'Denise Merrifield').boundingBox(); return [r.y, r.y + r.height, b.y, b.y + b.height, next.y] }
    const [top, bottom, opens, ends, next] = await at()
    is(await panel(p).isVisible() && opens >= bottom - 1 && next >= ends - 1, 'the panel does not open under the name, before the next one')
    is(top >= 0 && top < 300, `the tapped name is ${Math.round(top)}px down the screen`)
    is(await p.evaluate(() => document.documentElement.scrollWidth) <= p.viewportSize().width, 'the page scrolls sideways with a panel open')
    await row(p, 'Joann Waski').click(); is(await panel(p).isHidden() && await row(p, 'Joann Waski').getAttribute('aria-expanded') === 'false', 'tapping the name again does not close it')
  })
  await visit('a link to a person, by keyboard', {}, async (p, is) => {
    is((await words(panel(p))).startsWith('LZ'), '#laurie-zaneski does not open Laurie Zaneski')
    await tab(p, 'Overview').focus(); await p.keyboard.press('ArrowLeft')
    is(await tab(p, 'About').getAttribute('aria-selected') === 'true' && (await words(panel(p))).includes('on the State’s list'), 'the arrow keys do not move between the tabs')
    await p.keyboard.press('Home'); is(await tab(p, 'Overview').getAttribute('aria-selected') === 'true', 'the Home key does not go to the first tab')
    await p.evaluate(() => { location.hash = '#open-committees' }); await p.waitForTimeout(150)
    is(await p.locator('#open-committees').evaluate((d) => d.open), 'a link to a folded section does not open it')
  }, '#laurie-zaneski')
  if (panels !== campaignOfficials.length) problems.push(`${panels} panels were opened, not ${campaignOfficials.length}`)
  return { problems, panels }
}

if (process.argv[1]?.endsWith('campaign-checks.mjs')) {
  const { chromium } = require('playwright')
  const browser = await chromium.launch()
  const { problems, panels } = await checkCampaign(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App')
  await browser.close()
  for (const p of problems) console.error(`CAMPAIGN PAGE: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : `Campaign page: ${panels} people's panels, donors, years and a phone, every check passed.`)
  process.exitCode = problems.length ? 1 : 0
}
