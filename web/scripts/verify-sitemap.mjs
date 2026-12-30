// The sitemap (app/sitemap.ts), which robots.txt gives to search engines, against the built pages:
// - every built page is listed, unless it is marked noindex;
// - every listed page was built, is listed once, and isn't marked noindex.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const SITE = 'https://rike4545.github.io/Riverhead-NY-Budget-Web-App'
const out = join(process.cwd(), 'out')
const fail = (m) => { console.error(`SITEMAP VERIFY FAILED: ${m}`); process.exitCode = 1 }

const built = new Map() // each page's path, and whether it is marked noindex
const find = (route) => {
  for (const f of readdirSync(join(out, route), { withFileTypes: true })) {
    if (f.isDirectory()) { if (f.name !== '_next') find(`${route}${f.name}/`) }
    else if (f.name === 'index.html') {
      const metas = readFileSync(join(out, route, f.name), 'utf8').match(/<meta\b[^>]*>/g) ?? []
      built.set(route, metas.some((m) => /name="robots"/.test(m) && /noindex/.test(m)))
    }
  }
}
find('/')

const listed = new Set()
for (const [, url] of readFileSync(join(out, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)) {
  if (!url.startsWith(`${SITE}/`)) { fail(`${url} is not an address on ${SITE}`); continue }
  const route = url.slice(SITE.length)
  if (listed.has(route)) fail(`${route} is listed twice`)
  listed.add(route)
  if (!built.has(route)) fail(`${route} is listed, but was not built`)
  else if (built.get(route)) fail(`${route} is listed, but is marked noindex`)
}
for (const [route, noindex] of built) if (!noindex && !listed.has(route)) fail(`${route} was built, but is not listed; add it to lib/site-pages.ts, or mark it noindex`)

if (!process.exitCode) console.log(`Sitemap: all ${listed.size} public pages listed; left out as noindex: ${[...built].filter(([, n]) => n).map(([r]) => r).sort().join(', ')}.`)
