// The sitemap, which search engines read, lists every public page once, under its own address, and nothing else.
//
// Until December 30, 2026 the list was typed by hand and had fallen 74 pages behind, My Tax Bill among them. Now
// app/sitemap.ts takes it from the site's own lists, and this compares it with the pages that were really built. A page that
// asks not to be indexed (the 404 page and the one that isn't in the menu) must not be in it.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const SITE = 'https://rike4545.github.io/Riverhead-NY-Budget-Web-App', OUT = join(process.cwd(), 'out')
const problems = []

/** Every built page, by its path: whether it asks not to be indexed, and the address it gives as its own. */
const built = new Map()
const walk = (path) => {
  for (const entry of readdirSync(join(OUT, path), { withFileTypes: true })) {
    if (entry.isDirectory()) { if (entry.name !== '_next') walk(`${path}${entry.name}/`) }
    else if (entry.name === 'index.html') {
      const head = readFileSync(join(OUT, path, entry.name), 'utf8').split('</head>')[0]
      built.set(path, { hidden: /<meta name="robots" content="[^"]*noindex/.test(head), own: head.match(/<link rel="canonical" href="([^"]+)"/)?.[1] })
    }
  }
}
walk('/')

const listed = [...readFileSync(join(OUT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const paths = listed.map((url) => (url.startsWith(`${SITE}/`) ? url.slice(SITE.length) : null))
if (built.size < 100) problems.push(`only ${built.size} pages were found in out/, so this check has nothing to compare with`)
listed.forEach((url, i) => {
  const page = paths[i] === null ? null : built.get(paths[i])
  if (!page) problems.push(`${url} is listed, but no such page was built`)
  else if (page.hidden) problems.push(`${paths[i]} is listed, but it asks not to be indexed`)
  else if (page.own && page.own !== url) problems.push(`${paths[i]} is listed as ${url}, but gives its own address as ${page.own}`)
  if (listed.indexOf(url) !== i) problems.push(`${url} is listed twice`)
})
const open = [...built].filter(([, page]) => !page.hidden).map(([path]) => path)
for (const path of open) if (!paths.includes(path)) problems.push(`${path} is not in the sitemap. Every page belongs in SITE_PAGES (lib/site-pages.ts), and the sitemap is made from it`)
if (!readFileSync(join(OUT, 'robots.txt'), 'utf8').split('\n').includes(`Sitemap: ${SITE}/sitemap.xml`)) problems.push('robots.txt does not say where the sitemap is')

if (problems.length) {
  for (const p of problems) console.error(`SITEMAP: ${p}`)
  process.exit(1)
}
console.log(`Sitemap: all ${open.length} public pages are listed, each once, and ${built.size - open.length} that ask not to be indexed are not.`)
