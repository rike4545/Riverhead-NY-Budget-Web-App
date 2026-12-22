// The site menu (components/SiteNav.tsx): how its pages are organized, and that every page of the site carries it whole.
// - at most nine topics, each with a hint, in two to five headed sections of no more than five pages;
// - every page of the site is in the menu once, and every menu link was built;
// - the shortcuts repeat pages that have a place in a topic;
// - a built page holds every link inside the menu, with closed panels hidden, so no reader has to tab through 99 links.
// How it opens, searches and moves by keyboard is tested in a browser by scripts/menu-checks.mjs (run by verify-browser.mjs).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SITE_PAGES } from '../lib/site-pages.ts'

const root = process.cwd()
const fail = (m) => { console.error(`MENU VERIFY FAILED: ${m}`); process.exitCode = 1 }
const src = readFileSync(join(root, 'components/SiteNav.tsx'), 'utf8')
const between = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + 1); if (a < 0 || b < 0) { fail(`could not find ${from} … ${to} in SiteNav.tsx`); return '' } return src.slice(a, b) }
const linksIn = (s) => [...s.matchAll(/\['([^']+)', `\$\{base\}([^`]+)`\]/g)].map((m) => ({ label: m[1], href: m[2] }))

const primary = linksIn(between('const PRIMARY', 'const GROUPS'))
const groups = between('const GROUPS', 'const QUICK')
const quick = linksIn(between('const QUICK', 'const FOUND'))
const topics = groups.split(/\n  \{ label: /).slice(1).map((block) => ({
  label: block.match(/^'([^']+)'/)?.[1],
  hint: block.match(/hint: '([^']+)'/)?.[1],
  sections: block.split(/\n    \{ title: /).slice(1).map((s) => ({ title: s.match(/^'([^']+)'/)?.[1], links: linksIn(s) })),
}))
const all = [...primary, ...topics.flatMap((t) => t.sections.flatMap((s) => s.links))]

if (topics.length < 5 || topics.length > 9) fail(`${topics.length} topics; a reader can take in about nine at once`)
for (const t of topics) {
  if (!t.label || !t.hint) fail(`a topic is missing its label or hint (${t.label})`)
  else if (t.hint.length > 50) fail(`the hint for “${t.label}” is ${t.hint.length} characters and would wrap on a phone; keep it to 50`)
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
for (const p of SITE_PAGES) if (!routes.has(p.path)) fail(`${p.path} (${p.title}) is not in the menu`)
for (const l of quick) if (!routes.has(l.href)) fail(`the shortcut ${l.href} has no place in a topic`)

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
