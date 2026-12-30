// /town-website/ (lib/town-website.ts, public/data/town-website-test.json) and /accessibility/.
// - every count on the page comes out of the test's own results, and what the page says already works is what the test saw;
// - the contrast figures are worked out again from the colors, and each color the page suggests passes;
// - the rule's dates and size limit, and what the Town's pages say, are in etl/data/town-website/records.txt, word for word;
// - the page says it is a volunteers' test of a rule that starts in 2028, not a finding that a law was broken;
// - it names no committee member, member of staff or coordinator, and links only to the places it names;
// - /accessibility/ claims no more than scripts/a11y-checks.mjs does, and every page's footer links it.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`TOWN WEBSITE VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (...f) => readFileSync(join(root, ...f), 'utf8')
const squash = (s) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
const plain = (html) => squash(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'))
const TEST = JSON.parse(read('public/data/town-website-test.json')), lib = read('lib/town-website.ts'), page = read('app/town-website/page.tsx')
const records = squash(read('../etl/data/town-website/records.txt'))
const opened = TEST.pages.filter((p) => p.status === 200), docs = TEST.documents

// ── The test's results ────────────────────────────────────────────────────────
const has = (code) => opened.filter((p) => [...p.faults, ...p.phoneFaults].some((f) => f.code.includes(code))).length
if (TEST.pages.length !== 34 || opened.length !== 33) fail(`the test covers ${TEST.pages.length} pages, ${opened.length} opened`)
const missing = TEST.pages.filter((p) => p.status !== 200)
if (missing.length !== 1 || missing[0].status !== 404 || !missing[0].url.includes('Paperless-Water-Billing')) fail('the one page that no longer exists is not the paperless billing page')
if (!opened.every((p) => p.title && p.lang === 'en')) fail('“Every page has a title and says it is in English” is not what the test saw')
if (!opened.every((p) => p.widthAt320 <= 320)) fail('“Every page fits a small phone” is not what the test saw')
if (!/role="menu"/.test(TEST.phoneMenuButton) || /aria-(label|expanded)/.test(TEST.phoneMenuButton)) fail('the phone menu button is not coded the way the page says')
if (TEST.boardPhotos[0] !== '1.06.halpin' || TEST.boardPhotos.length !== 5 || !TEST.boardPhotos.slice(1).every((n) => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(n))) fail('the Board members’ photos are not described the way the page says')
const waits = TEST.slideshow.changesAtSeconds.slice(1).map((s, i) => s - TEST.slideshow.changesAtSeconds[i])
if (waits.some((w) => Math.abs(w - 9) > 0.6) || TEST.slideshow.pauseButton) fail(`the photos change every ${waits.map((w) => w.toFixed(1)).join(', ')} seconds, or can be paused`)
if (TEST.recordings.withCaptionFile !== 0 || TEST.recordings.from.slice(0, 7) !== '2025-01' || TEST.recordings.to.slice(0, 7) !== '2026-12') fail('the recordings are not the ones the page describes')
if (!TEST.streetLightForm.every(([, auto]) => auto === '' || auto === 'off')) fail('a box on the street light form does say what it is for')
if (docs.length !== 15 || docs.find((d) => d.num === '4276')?.pagesWithNoText !== 2) fail('the emergency notice is not two typed pages and two pictures')
const taxes = TEST.services.find((s) => s.url.includes('tax.egov.basgov.com')), rules = new Set(taxes?.faults.map((f) => f.rule))
for (const r of ['select-name', 'image-alt', 'html-has-lang', 'color-contrast']) if (!rules.has(r)) fail(`the test did not find ${r} on the property tax page`)
if (TEST.services.some((s) => s.url !== taxes?.url && s.status === 200 && s.faults.length > taxes.faults.length)) fail('the property tax page does not have the most faults')
for (const s of ['nextrequest.com', 'govoutreach.com']) if (TEST.services.find((x) => x.url.includes(s))?.faults.length !== 0) fail(`the test found a fault on ${s}`)
const videoPages = opened.filter((p) => p.faults.some((f) => f.rule === 'frame-title')).length
if (videoPages !== 2) fail(`${videoPages} pages, not two, show the live video without a title`)

// ── Contrast, worked out again ────────────────────────────────────────────────
const light = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255) }
const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
for (const [ink, ground, said, better] of [['#ffffff', '#5c80a1', '4.15', ['#ffffff', '#567998']], ['#ffffff', '#2e8b57', '4.24', ['#ffffff', '#2c8553']], ['#2c82c9', '#fafafa', '3.91', ['#2674b4', '#fafafa']]]) {
  if (Math.abs(contrast(ink, ground) - +said) > 0.012 || !lib.includes(said)) fail(`${ink} on ${ground} is ${contrast(ink, ground).toFixed(2)}, and the page does not say ${said}`)
  if (contrast(...better) < 4.5 || !better.some((c) => lib.includes(c))) fail(`the color suggested for ${ink} on ${ground} does not pass, or is not on the page`)
}

// ── The rule and the Town's own words ─────────────────────────────────────────
const community = JSON.parse(read('public/data/community.json'))
if (!lib.includes(`population: ${community.population.census2020} `) || community.population.census2020 >= 50000) fail('the population is not the 2020 Census figure in community.json')
for (const s of ['0 to 49,999 persons April 26, 2028', '50,000 or more persons April 26, 2027', 'developed by an outside technology company', 'kept in a special area for archived content', 'currently being used to apply for', '4.45:1', '800-949-4232', 'That no parking shall be permitted on either side of any roadway', 'The typed pages say nothing about parking on the road', 'WCAG 2.0 A and AA', '631-727-3200 Ext. 651', '1st Wednesday of the month, every 3 months', 'third Wednesday of each month at 2 pm', 'unless they are confirmed to be fully accurate', 'jw-icon-cc { display: none; }']) if (!records.includes(squash(s))) fail(`the kept records no longer say "${s}"`)
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(lib + page + records + JSON.stringify(TEST))) fail('an email address is on the page, in its records or in the test results')
const names = /Kuriloff|Fertal|Livoti|Cuomo|Bamburger|Gannon|Hurley|Shaug/
if (names.test(lib + page + records)) fail('the page or its records name a volunteer or a member of staff')

const out = (p) => join(root, 'out', p, 'index.html')
if (!existsSync(out('town-website')) || !existsSync(out('accessibility'))) fail('out/town-website or out/accessibility was not built')
else {
  const html = readFileSync(out('town-website'), 'utf8'), t = plain(html)
  for (const s of ["Not yet, and it doesn't have to be until April 26, 2028", 'Not a legal finding', "These steps are this site's suggestions. The Town has not adopted them", `${has('nav-open-btn')} of ${opened.length}`, `0 of ${TEST.recordings.meetings}`, `${docs.filter((d) => !d.tagged).length} of ${docs.length}`, `${docs.filter((d) => !d.title.trim()).length} have no title`, `${docs.filter((d) => d.figures[0] > d.figures[1]).length} have pictures with no description`,
    `off for ${opened.reduce((n, p) => n + p.documentLinks.switchedOff, 0)} of the ${opened.reduce((n, p) => n + p.documentLinks.switchedOff + p.documentLinks.cannotConvert + p.documentLinks.on, 0)} document links`, `${TEST.streetLightForm.length} boxes`, '35,902 people', ...[...lib.matchAll(/^    title: '([^']+)'/gm)].map((m) => m[1])]) if (!t.includes(squash(s))) fail(`the page does not show "${s}"`)
  if (/\b(violat|illegal|unlawful|in breach|noncomplian|non-complian)/i.test(t)) fail('the page says or suggests that a law was broken')
  const hosts = new Set([...html.matchAll(/<main[\s\S]*<\/main>/g)].flatMap((m) => [...m[0].matchAll(/href="https:\/\/([^/"]+)/g)].map((x) => x[1])))
  // data.bls.gov is the price index behind "Adjust for inflation", which every page with an earlier year's dollars links.
  for (const h of hosts) if (!['data.bls.gov', 'www.ada.gov', 'www.townofriverheadny.gov', 'riverheadny.portal.civicclerk.com', 'tax.egov.basgov.com', 'docaccess.com', 'www.w3.org', 'github.com'].includes(h)) fail(`the page links to ${h}`)
  const page = readFileSync(out('accessibility'), 'utf8'), own = plain(page), checks = read('scripts/a11y-checks.mjs')
  // What an accessibility statement needs: a commitment, that the work goes on, the standard, and a direct way to reach someone.
  for (const s of ['We want everyone to be able to use this site, and we keep working on it', 'We aim for WCAG 2.2, Level AA', "You don't need an account", 'People who use screen readers have not tested it']) if (!own.includes(squash(s))) fail(`/accessibility/ does not say "${s}"`)
  if (!page.includes('href="https://rb98.xyz/index.html#support"')) fail('/accessibility/ does not lead to the support page'); if (/<main[\s\S]*github\.com[\s\S]*<\/main>/.test(page)) fail('/accessibility/ sends people to GitHub, where they need an account')
  if (!["'wcag22aa'", "'wcag21aa'", 'width: 320', 'faintEdges', 'unseenStops', 'pastTheEdge'].every((s) => checks.includes(s)) || !read('scripts/verify-browser.mjs').includes('checkAccessibility(browser')) fail('/accessibility/ describes checks that scripts/a11y-checks.mjs no longer makes')
  for (const p of ['', 'tax-bill', 'meetings']) if (!/<footer[\s\S]*href="[^"]*\/accessibility\/"[\s\S]*<\/footer>/.test(readFileSync(out(p), 'utf8'))) fail(`the footer of /${p} does not link /accessibility/`)
}
if (!JSON.parse(read('../etl/data/agent-topics.json')).topics.some((x) => x.pages.includes('/town-website/'))) fail('etl/data/agent-topics.json has no topic for /town-website/')
if (!process.exitCode) console.log(`Town website verified: ${opened.length} pages, ${docs.length} documents, ${TEST.recordings.meetings} recordings and ${TEST.services.length} outside services, every count and color, and our own accessibility page.`)
