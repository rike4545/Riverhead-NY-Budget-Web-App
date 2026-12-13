// Adds a canonical link to every built page, so search engines index one address
// per page, with its trailing slash. The address is the GitHub Pages one that
// `metadataBase` in app/layout.tsx names. A Netlify build serves from its own
// domain, so it is skipped rather than pointed at the wrong site.
//
// Runs as part of `npm run build`, after add-csp.mjs.

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const SITE = 'https://rike4545.github.io/Riverhead-NY-Budget-Web-App'
const OUT = join(process.cwd(), 'out')

if (process.env.NETLIFY) {
  console.log('canonical: skipped for the Netlify build, which has its own domain')
  process.exit(0)
}

function* pages(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      if (name !== '_next') yield* pages(path)
    } else if (name === 'index.html') {
      yield path
    }
  }
}

let added = 0
for (const file of pages(OUT)) {
  const rel = relative(OUT, file).split(sep).join('/')
  // The 404 page is not an address to index.
  if (rel === '404/index.html' || rel === '404.html') continue
  const route = rel.replace(/index\.html$/, '') // '' for the home page, 'reserves/' for /reserves/
  const href = `${SITE}/${route}`
  const html = readFileSync(file, 'utf8')
  if (/<link rel="canonical"/.test(html)) continue
  const close = html.indexOf('</head>')
  if (close === -1) throw new Error(`canonical: no </head> in ${rel}`)
  writeFileSync(file, html.slice(0, close) + `<link rel="canonical" href="${href}"/>` + html.slice(close))
  added++
}

console.log(`canonical: added a canonical link to ${added} pages`)
