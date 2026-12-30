// Marks the built pages where "Adjust for inflation" has something to change, so site.css shows the button on those and no
// others: <html data-amounts="64"> says 64 amounts and charts. Runs as part of `npm run build`; scripts/verify-inflation.mjs
// checks the result.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { adjustable } from './inflation-view.mjs'

function* pages(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    if (f.isDirectory()) { if (f.name !== '_next' && f.name !== 'data') yield* pages(join(dir, f.name)) }
    else if (f.name === 'index.html') yield join(dir, f.name)
  }
}

let marked = 0, amounts = 0
for (const file of pages(join(process.cwd(), 'out'))) {
  const html = readFileSync(file, 'utf8')
  const { notes, charts, later } = adjustable(html)
  const count = notes.length + charts.length
  if (!count && !later) continue
  if (!html.includes('<html ')) throw new Error(`mark-inflation: no <html> tag in ${file}`)
  writeFileSync(file, html.replace(/<html (?:data-amounts="\d+" )?/, `<html data-amounts="${count}" `))
  marked++
  amounts += count
}
console.log(`inflation: ${amounts.toLocaleString('en-US')} amounts and charts to adjust, on ${marked} pages`)
