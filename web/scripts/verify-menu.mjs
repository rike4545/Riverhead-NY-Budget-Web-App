// The site menu (lib/site-menu.ts, drawn by components/SiteNav.tsx): how its pages are organized, and that every page of the site carries it whole.
// - at most nine topics, each with a hint, in two to five headed sections of no more than five pages;
// - every page of the site is in the menu once, except the one hidden on purpose, and every menu link was built;
// - the shortcuts repeat pages that have a place in a topic;
// - each topic has its own key and its own colour, in light and dark mode, with enough contrast for the words and icons set on it;
// - a built page holds every link inside the menu, with closed panels hidden, so no reader has to tab through 99 links.
// How it opens, searches and moves by keyboard is tested in a browser by scripts/menu-checks.mjs (run by verify-browser.mjs).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SITE_PAGES } from '../lib/site-pages.ts'

const root = process.cwd()
const fail = (m) => { console.error(`MENU VERIFY FAILED: ${m}`); process.exitCode = 1 }
const src = readFileSync(join(root, 'lib/site-menu.ts'), 'utf8')
const between = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + 1); if (a < 0 || b < 0) { fail(`could not find ${from} … ${to} in lib/site-menu.ts`); return '' } return src.slice(a, b) }
const linksIn = (s) => [...s.matchAll(/\['([^']+)', `\$\{base\}([^`]+)`\]/g)].map((m) => ({ label: m[1], href: m[2] }))

const primary = linksIn(between('const PRIMARY', 'const GROUPS'))
const groups = between('const GROUPS', 'const QUICK')
const quick = linksIn(between('const QUICK', 'export const slug'))
const topics = groups.split(/\n  \{ label: /).slice(1).map((block) => ({
  label: block.match(/^'([^']+)'/)?.[1],
  key: block.match(/key: '([a-z]+)'/)?.[1],
  hint: block.match(/hint: '([^']+)'/)?.[1],
  sections: block.split(/\n    \{ title: /).slice(1).map((s) => ({ title: s.match(/^'([^']+)'/)?.[1], links: linksIn(s) })),
}))
const all = [...primary, ...topics.flatMap((t) => t.sections.flatMap((s) => s.links))]

if (topics.length < 5 || topics.length > 9) fail(`${topics.length} topics; a reader can take in about nine at once`)
for (const t of topics) {
  if (!t.label || !t.hint) fail(`a topic is missing its label or hint (${t.label})`)
  else if (t.hint.length > 43) fail(`the hint for “${t.label}” is ${t.hint.length} characters and would wrap on a phone, beside its icon; keep it to 43`)
  if (t.sections.length < 2 || t.sections.length > 5) fail(`“${t.label}” has ${t.sections.length} sections; give it two to five`)
  for (const s of t.sections) {
    if (!s.title) fail(`a section of “${t.label}” has no title`)
    if (s.links.length < 2 || s.links.length > 5) fail(`“${t.label}: ${s.title}” has ${s.links.length} pages; a section holds two to five`)
  }
}
const linkCount = (groups.match(/\$\{base\}/g) ?? []).length
if (linkCount !== all.length - primary.length) fail(`${linkCount} links in GROUPS, but only ${all.length - primary.length} could be read; keep each as ['Label', \`\${base}/path/\`]`)
for (const key of ['href', 'label']) {
  const seen = new Set()
  for (const l of all) { if (seen.has(l[key])) fail(`the menu has “${l[key]}” twice`); seen.add(l[key]) }
}
for (const l of all) if (l.label.length > 38) fail(`“${l.label}” is ${l.label.length} characters; keep a menu label to 38`)
const routes = new Set(all.map((l) => l.href.split('#')[0]))
for (const r of routes) if (!existsSync(join(root, 'out', r, 'index.html'))) fail(`the menu links ${r}, which was not built`)
// One page is kept out of the menu on purpose. Search lists it and every page's footer links it.
const hidden = src.match(/export const HIDDEN_PAGE = '([^']+)'/)?.[1]
for (const p of SITE_PAGES) if (!routes.has(p.path) && p.path !== hidden) fail(`${p.path} (${p.title}) is not in the menu`)
if (!hidden) fail('lib/site-menu.ts names no HIDDEN_PAGE')
else {
  if (routes.has(hidden)) fail(`${hidden} is in the menu, so it is not hidden`)
  if (!SITE_PAGES.some((p) => p.path === hidden)) fail(`${hidden} is not in lib/site-pages.ts, so search can't find it`)
  for (const page of ['index.html', 'tax-bill/index.html', 'meetings/index.html']) if (!new RegExp(`<a href="[^"]*${hidden}" class="rbl-foot-leaf"[^>]*aria-label="[^"]+"`).test(readFileSync(join(root, 'out', page), 'utf8'))) fail(`out/${page} has no footer link to ${hidden}`)
}
for (const l of quick) if (!routes.has(l.href)) fail(`the shortcut ${l.href} has no place in a topic`)

// Topic colours (site.css, "Topic colours"): four for each topic in each mode, measured against what is set on them.
const css = readFileSync(join(root, 'app/site.css'), 'utf8')
const tokens = readFileSync(join(root, 'app/layout.tsx'), 'utf8')
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
const coloursIn = (text, selector) => Object.fromEntries([...(text.match(new RegExp(`(?:^|\\n)${selector.replace(/[[\]]/g, '\\$&')}\\{([^}]*)\\}`))?.[1] ?? '').matchAll(/--tp-(band|line|mark|ink):(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]))
const noScript = css.slice(css.indexOf('@media (scripting:none) and (prefers-color-scheme:dark)'))
const seenColours = new Set()
if (new Set(topics.map((t) => t.key)).size !== topics.length) fail('two topics share a key, or one has none')
for (const [mode, from, before] of [['light', 'const LIGHT_TOKENS', ''], ['dark', 'const DARK_TOKENS', '[data-theme=dark] ']]) {
  const block = tokens.slice(tokens.indexOf(from), tokens.indexOf('`', tokens.indexOf('`', tokens.indexOf(from)) + 1))
  const token = (name) => block.match(new RegExp(`--rbl-${name}:(#[0-9a-f]{6})`))?.[1]
  for (const { key } of topics) {
    const c = coloursIn(css, `${before}[data-topic=${key}]`)
    if (Object.keys(c).length !== 4) { fail(`site.css needs band, line, mark and ink for “${key}” in ${mode} mode`); continue }
    if (seenColours.has(c.band)) fail(`“${key}” has the same ${mode} band as another topic`)
    seenColours.add(c.band)
    for (const [what, fg, bg, least] of [['its ink', c.ink, c.band, 4.5], ['its ink on a card', c.ink, token('surface'), 4.5], ['a title', token('title'), c.band, 4.5], ['body text', token('text-sub'), c.band, 4.5], ['its icon', c.mark, c.band, 3], ['its icon on a card', c.mark, token('surface'), 3]]) {
      if (contrast(fg, bg) < least) fail(`${what} on “${key}” in ${mode} mode is ${contrast(fg, bg).toFixed(2)} to 1; it needs ${least}`)
    }
    if (mode === 'dark' && JSON.stringify(coloursIn(noScript, `[data-topic=${key}]`)) !== JSON.stringify(c)) fail(`the dark colours for “${key}” differ when scripts are off`)
  }
}

// A built page: the whole menu once, closed.
const html = readFileSync(join(root, 'out/payroll/index.html'), 'utf8')
const nav = html.match(/<nav[^>]*id="site-menu"[\s\S]*?<\/nav>/)?.[0] ?? ''
if (!nav) fail('the built payroll page has no site menu')
else {
  const base = nav.match(/href="([^"]*)\/tax-bill\/"/)?.[1] ?? ''
  for (const l of all) if (!nav.includes(`href="${base}${l.href}"`)) fail(`the built menu does not link ${l.href}`)
  const panels = nav.match(/<div id="nav-[^"]*" class="nav-panel"[^>]*>/g) ?? []
  if (panels.length !== topics.length || panels.some((p) => !p.includes('hidden'))) fail('a topic’s panel is missing or starts open')
  for (const id of [...nav.matchAll(/aria-(?:controls|describedby|labelledby)="([^"]+)"/g)].map((m) => m[1])) if (!html.includes(`id="${id}"`)) fail(`the menu points at #${id}, which is not on the page`)
  if (!/<a [^>]*href="[^"]*\/payroll\/"[^>]*aria-current="page"/.test(nav) || !nav.includes('You’re on: Employee pay and overtime')) fail('the menu does not mark the page the reader is on')
}
if (!process.exitCode) console.log(`Menu: ${routes.size} pages in ${topics.length} topics and ${topics.reduce((n, t) => n + t.sections.length, 0)} sections, each once; the longest topic holds ${Math.max(...topics.map((t) => t.sections.reduce((n, s) => n + s.links.length, 0)))}.`)
