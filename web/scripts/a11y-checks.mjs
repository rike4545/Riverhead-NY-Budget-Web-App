// Every page against WCAG 2.2 A and AA, as far as a browser can tell. One visit to each page, in dark mode and then in light:
// - axe finds nothing at laptop width with every fold open, or in what only a 320px phone shows;
// - every control and line of words has enough contrast in both modes and both color schemes. axe's own contrast rule is off:
//   it takes 16 seconds on the largest pages, and skips words over a gradient or a see-through fill, which this measures;
// - a field's outline is 3:1 against what is around it (1.4.11), and every stop for the keyboard looks different when it is
//   reached (2.4.7), neither of which axe checks;
// - nothing scrolls sideways at 1280px or 320px, and at 320px no words run past the edge (1.4.10).
// Then the pop-up definitions: they can be read in both modes, stay open under the pointer, and close with Escape (1.4.13).
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/a11y-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App [pattern]
// A page that passes can still be hard to use with a screen reader. Only a person can tell.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { steady } from './steady.mjs'

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/** Every page of the built site, as a path: "/", "/tax-bill/" and so on. */
export function allPages(out) {
  const pages = []
  const walk = (dir, rel) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      // downloads is a page as well as a folder of files, so it is walked like any other.
      if (statSync(full).isDirectory()) { if (!['_next', 'data', 'browser-snapshots'].includes(name)) walk(full, `${rel}${name}/`) }
      else if (name === 'index.html') pages.push(`/${rel}`)
    }
  }
  walk(out, ''); return pages.sort()
}

export async function checkAccessibility(browser, site, pages) {
  const problems = [], report = [], queue = [...pages]
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: 'dark', reducedMotion: 'reduce' })
  await steady(context)
  /** What axe finds in the page, or in the elements marked `only`. */
  const run = (p, only) => p.evaluate(async ([tags, only]) => {
    const { violations } = await window.axe.run(only ? { include: [...document.querySelectorAll(`[${only}]`)] } : document, { runOnly: { type: 'tag', values: tags }, rules: { 'color-contrast': { enabled: false }, 'label-content-name-mismatch': { enabled: true } }, resultTypes: ['violations'] })
    return violations.map((v) => ({ rule: v.id, impact: v.impact, help: v.help, places: v.nodes.length, first: v.nodes[0].html.slice(0, 160), why: (v.nodes[0].failureSummary ?? '').replace(/\s+/g, ' ').slice(0, 220) }))
  }, [TAGS, only])
  const visit = async (path) => {
    const p = await context.newPage(); p.setDefaultTimeout(20000)
    const bad = (where, what) => problems.push(`${path} (${where}): ${what}`), found = []
    const axed = (where, list) => { for (const v of list) { found.push({ where, ...v }); bad(where, `axe ${v.rule}, ${v.places} place(s): ${v.first} ${v.why}`) } }
    try {
      await p.goto(`${site}${path}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => p.waitForLoadState('load'))
      await p.evaluate(() => document.fonts.ready); await p.evaluate(axe)
      await p.evaluate(() => { document.querySelectorAll('main details, footer details').forEach((d) => { d.open = true }) })
      axed('1280px', await run(p))
      await p.evaluate(() => { window.__seen = new WeakSet([...document.querySelectorAll('body *')].filter((e) => e.checkVisibility({ visibilityProperty: true }))) })
      const wide = await p.evaluate(() => document.documentElement.scrollWidth); if (wide > 1281) bad('1280px', `scrolls sideways, ${wide}px wide`)
      await p.keyboard.press('Tab') // from here on the browser shows focus the way it does for a keyboard
      for (const stop of await p.evaluate(unseenStops)) bad('keyboard', `nothing shows when it reaches ${stop}`)
      for (const scheme of ['dark', 'light']) {
        if (scheme === 'light') {
          await p.emulateMedia({ colorScheme: 'light' })
          if (!await p.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light', null, { timeout: 3000 }).then(() => true, () => false)) { bad('light', 'the page did not switch to light mode'); break }
        }
        for (const edge of await p.evaluate(faintEdges)) bad(scheme, `the outline of ${edge}; it needs 3:1`)
        // Then the same in Riverhead's colors, the scheme a reader can pick in Display settings.
        for (const colors of [null, 'riverhead']) {
          await p.evaluate((c) => { if (c) document.documentElement.setAttribute('data-colors', c); else document.documentElement.removeAttribute('data-colors') }, colors)
          for (const c of await p.evaluate(measureContrast)) bad(colors ? `${scheme}, Riverhead’s colors` : scheme, `${c.control} is ${c.ratio}:1, needs ${c.need}:1 (${c.colors})`)
        }
      }
      await p.evaluate(() => { document.documentElement.removeAttribute('data-colors'); document.querySelectorAll('header details, .display-settings').forEach((d) => { d.open = false }) })
      await p.setViewportSize({ width: 320, height: 640 }); await p.waitForTimeout(120)
      // Only what a phone shows and a laptop doesn't: the rest has the same names and roles at any width.
      const fresh = await p.evaluate(() => { const now = [...document.querySelectorAll('body *')].filter((e) => !window.__seen.has(e) && !e.closest('svg') && e.checkVisibility({ visibilityProperty: true })), all = new Set(now), top = now.filter((e) => !all.has(e.parentElement)); top.forEach((e) => e.setAttribute('data-a11y-new', '')); return top.length })
      if (fresh) axed('320px', await run(p, 'data-a11y-new'))
      const narrow = await p.evaluate(pastTheEdge); if (narrow.width > 322) bad('320px', `scrolls sideways, ${narrow.width}px wide`)
      for (const words of narrow.cut) bad('320px', `runs past the edge: ${words}`)
    } catch (error) { bad('load', String(error).split('\n')[0].slice(0, 260)) }
    report.push({ path, faults: found }); await p.close()
  }
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await visit(queue.shift()) }))

  // One sortable column's explanation (InfoTip) and one word's definition (Term), in each mode.
  let popups = 0
  const pops = [['/payroll/', 'button[aria-label^="What counts as"]', 'hover'], ['/funds/', 'main button[title][aria-expanded]:has(sup)', 'click']]
  for (const [path, trigger, how] of pops.filter(([path]) => pages.includes(path))) for (const scheme of ['light', 'dark']) {
    const p = await context.newPage(); p.setDefaultTimeout(20000); const bad = (what) => problems.push(`${path} (${scheme}): ${what}`)
    try {
      await p.emulateMedia({ colorScheme: scheme }); await p.goto(`${site}${path}`, { waitUntil: 'load' }); const button = p.locator(trigger).first(), tip = p.getByRole('tooltip')
      await button.waitFor(); await button.scrollIntoViewIfNeeded(); if (how === 'hover') await button.hover(); else await button.click()
      await tip.waitFor(); popups++
      if (await button.getAttribute('aria-describedby') !== await tip.getAttribute('id')) bad('the pop-up is not tied to its button, so a screen reader stays silent')
      for (const c of await tip.evaluate(measureTip)) bad(`in the pop-up, ${c}`)
      if (how === 'hover' && !await tip.hover({ timeout: 4000 }).then(() => p.waitForTimeout(500)).then(() => tip.isVisible(), () => false)) { bad('the pop-up closes when the pointer moves onto it'); await p.close(); continue }
      await p.keyboard.press('Escape'); await p.waitForTimeout(100); if (await tip.count()) bad('Escape does not close the pop-up')
    } catch (error) { bad(`the pop-up: ${String(error).split('\n')[0].slice(0, 200)}`) }
    await p.close()
  }
  await context.close()
  return { problems, pages: report.length, popups, report: report.sort((a, b) => a.path.localeCompare(b.path)) }
}

// ── These run in the page ─────────────────────────────────────────────────────

/** Stops for the keyboard that look the same whether or not it has reached them. */
function unseenStops() {
  const look = (e) => [e, e.parentElement, ...e.querySelectorAll('*')].slice(0, 7).map((x) => { const c = getComputedStyle(x); return [c.outlineStyle === 'none' ? '' : c.outlineWidth + c.outlineStyle + c.outlineColor, c.boxShadow, c.backgroundColor, c.borderTopColor, c.color, c.textDecorationLine].join('|') }).join()
  const found = []
  for (const e of document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex="0"]')) {
    if (e.disabled || !e.checkVisibility({ visibilityProperty: true })) continue
    document.activeElement?.blur?.(); const off = look(e); e.focus({ preventScroll: true })
    if (document.activeElement === e && look(e) === off) found.push(`${e.tagName.toLowerCase()} “${(e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40)}”`)
  }
  document.activeElement?.blur?.(); return found.slice(0, 5)
}

/** Fields whose outline, or whose own color where they have none, is under 3:1 against what is around them. */
function faintEdges() {
  const parse = (s) => { const m = s.match(/[\d.]+/g)?.map(Number) ?? [255, 255, 255]; return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 } }
  const light = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b) }
  const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  const behind = (e) => { for (; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.95) return c } return parse('255 255 255') }
  const found = new Set()
  for (const e of document.querySelectorAll('main :is(input:not([type=hidden],[type=radio],[type=checkbox],[type=range],[type=submit],[type=button]),select,textarea)')) {
    if (!e.checkVisibility()) continue
    const box = [e, e.parentElement].find((x) => { const c = getComputedStyle(x); return parseFloat(c.borderTopWidth) > 0 && parse(c.borderTopColor).a > 0.5 }) ?? e, around = behind(box.parentElement), style = getComputedStyle(box)
    const best = Math.max(parseFloat(style.borderTopWidth) > 0 ? contrast(parse(style.borderTopColor), around) : 1, contrast(behind(box), around))
    if (best < 3) found.add(`the ${e.tagName.toLowerCase()} “${(e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.placeholder || e.id).trim().slice(0, 40)}” is ${best.toFixed(2)}:1`)
  }
  return [...found].slice(0, 5)
}

/** How wide the page is, and words cut off at its edge. Tables, drawings and boxes that scroll are left out: a table may be wider than a phone. */
function pastTheEdge() {
  const scrolls = (e) => { for (let x = e.parentElement; x; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowX)) return true; return false }
  const cut = [...document.querySelectorAll('main *, footer *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 4 && r.width > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && e.checkVisibility({ visibilityProperty: true }) && !e.closest('table,svg,.rbl-sr-only') && !scrolls(e) })
  return { width: document.documentElement.scrollWidth, cut: cut.slice(0, 3).map((e) => `“${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 50)}”`) }
}

/** Words in a pop-up under 4.5:1 against its own fill. */
function measureTip(tip) {
  const parse = (s) => s.match(/[\d.]+/g).map(Number), light = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
  const fill = light(parse(getComputedStyle(tip).backgroundColor)), found = [], walk = document.createTreeWalker(tip, NodeFilter.SHOW_TEXT)
  for (let n; (n = walk.nextNode());) { if (!n.data.trim()) continue; const ink = light(parse(getComputedStyle(n.parentElement).color)), ratio = (Math.max(ink, fill) + 0.05) / (Math.min(ink, fill) + 0.05); if (ratio < 4.5) found.push(`“${n.data.trim().slice(0, 40)}” is ${ratio.toFixed(2)}:1`) }
  return found
}

/** The controls and the text below WCAG AA contrast. */
function measureContrast() {
  document.querySelectorAll('details').forEach((d) => { d.open = true })
  const parse = (s) => {
    let m = s && s.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/)
    if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] }
    m = s && s.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/)
    if (m) return { r: m[1] * 255, g: m[2] * 255, b: m[3] * 255, a: m[4] === undefined ? 1 : +m[4] }
    return null
  }
  const over = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 })
  const luminance = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b) }
  const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  const behind = (el) => {
    const layers = []
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e)
      let c = parse(cs.backgroundColor)
      if (cs.backgroundImage.includes('gradient')) { const stop = cs.backgroundImage.match(/rgba?\([^)]*\)/); if (stop) c = parse(stop[0]) }
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break }
    }
    let base = layers.length && layers[layers.length - 1].a >= 1 ? layers.pop() : { r: 255, g: 255, b: 255, a: 1 }
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base)
    return base
  }
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
  const found = []
  const fades = new Map(), fade = (e) => { if (!fades.has(e)) fades.set(e, parseFloat(getComputedStyle(e).opacity)); return fades.get(e) }
  const measure = (el, cs, text) => {
    let bg = behind(el)
    let fg = parse(cs.color)
    if (!fg) return
    if (fg.a < 1) fg = over(fg, bg)
    // A faded box fades its words and its own fill alike, into whatever is behind it.
    for (let e = el; e; e = e.parentElement) { const a = fade(e); if (a < 1) { const back = behind(e.parentElement); fg = over({ ...fg, a }, back); bg = over({ ...bg, a }, back) } }
    const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10)
    const need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5
    const ratio = contrast(fg, bg)
    if (ratio < need) found.push({ control: `${el.tagName.toLowerCase()} “${text.slice(0, 50)}”`, ratio: +ratio.toFixed(2), need, colors: `${hex(fg)} on ${hex(bg)}` })
  }
  for (const el of document.querySelectorAll('button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"], select, a, summary')) {
    const box = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    if (box.width < 2 || box.height < 2 || cs.visibility === 'hidden' || el.disabled || el.getAttribute('aria-disabled') === 'true') continue
    const tag = el.tagName.toLowerCase()
    const own = parse(cs.backgroundColor)
    const styled = (own && own.a > 0) || cs.backgroundImage.includes('gradient') || (parseFloat(cs.borderTopWidth) >= 1 && cs.borderTopStyle !== 'none' && parseFloat(cs.borderTopLeftRadius) > 0)
    if ((tag === 'a' || tag === 'summary') && !styled) continue
    const text = (el.innerText || el.value || '').trim().replace(/\s+/g, ' ')
    if (text) measure(el, cs, text)
  }
  // Text, once for each element that holds some itself. One faint column is one finding, not one for every row.
  const seen = new Set(found.map((f) => f.colors))
  for (const el of document.querySelectorAll('main :is(h1,h2,h3,h4,p,li,dt,dd,th,td,caption,figcaption,label,small,strong,span,a,summary), footer :is(p,a,span)')) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').trim().replace(/\s+/g, ' ')
    if (!text || el.closest('button, select, svg, .rbl-sr-only') || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue
    const before = found.length
    measure(el, getComputedStyle(el), text)
    if (found.length > before) { if (seen.has(found[before].colors)) found.pop(); else seen.add(found[before].colors) }
  }
  return found
}

if (process.argv[1]?.endsWith('a11y-checks.mjs')) {
  const pattern = new RegExp(process.argv[3] ?? '.'), pages = allPages(join(process.cwd(), 'out')).filter((p) => pattern.test(p))
  if (!pages.length) { console.error(`ACCESSIBILITY: no page matches ${pattern}, so nothing was checked`); process.exit(1) }
  const browser = await createRequire(import.meta.url)('playwright').chromium.launch()
  const result = await checkAccessibility(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App', pages)
  await browser.close()
  for (const p of result.problems) console.error(`ACCESSIBILITY: ${p}`)
  console.log(result.problems.length ? `${result.problems.length} problem(s) on ${result.pages} pages` : `Accessibility: ${result.pages} pages in light and dark at laptop and phone width, and ${result.popups} pop-ups, with no fault a browser can find.`)
  process.exitCode = result.problems.length ? 1 : 0
}
