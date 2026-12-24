// The photos of Riverhead behind the top of the home page (lib/riverhead-photos.ts, components/HomePhotos.tsx).
// - each has a wide and a phone file, WebP, the right shape and light enough to load quickly;
// - each says what it shows, who took it and when, on the built page, and site.css can show it;
// - they stay in reach of the switch: the page can hold them back before the first paint, and only the home page has them.
// scripts/home-photo-checks.mjs measures the words over them in a browser.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { load } from './load-ts.mjs'

const root = process.cwd()
const fail = (m) => { console.error(`HOME PHOTOS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (p) => readFileSync(join(root, p), 'utf8')
const { PHOTOS } = load('lib/riverhead-photos.ts'), css = read('app/site.css')

/** The width and height in a WebP file made without an alpha channel. */
function sizeOf(file) {
  const b = readFileSync(file)
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null
  for (let at = 12; at + 18 < b.length; at += 8 + b.readUInt32LE(at + 4) + (b.readUInt32LE(at + 4) % 2)) {
    const kind = b.toString('latin1', at, at + 4)
    if (kind === 'VP8 ') return [b.readUInt16LE(at + 14) & 0x3fff, b.readUInt16LE(at + 16) & 0x3fff]
    if (kind === 'VP8X') return [b.readUIntLE(at + 12, 3) + 1, b.readUIntLE(at + 15, 3) + 1]
  }
  return null
}
if (PHOTOS.length < 2) fail('there is no second photo for “Next photo” to show')
if (new Set(PHOTOS.map((p) => p.file)).size !== PHOTOS.length) fail('two photos share a file')
let total = 0
for (const [n, p] of PHOTOS.entries()) {
  for (const [end, width, height, most] of [['', 2000, 920, 200], ['-phone', 900, 1500, 160]]) {
    const file = join(root, 'public/photos', `${p.file}${end}.webp`)
    if (!existsSync(file)) { fail(`public/photos/${p.file}${end}.webp is missing`); continue }
    const size = sizeOf(file), kb = Math.round(statSync(file).size / 1024)
    total += kb
    if (!size || Math.abs(size[0] / size[1] - width / height) > 0.35 || size[0] < width * 0.6) fail(`${p.file}${end}.webp is ${size?.join(' by ') ?? 'not a WebP file'}; it should be about ${width} by ${height}`)
    if (kb > most) fail(`${p.file}${end}.webp is ${kb} KB; keep it to ${most}`)
  }
  if (!p.place || !p.by || !/^https:\/\//.test(p.source) || !/^\d{4}-\d{2}-\d{2}$/.test(p.taken)) fail(`${p.file} needs its place, who took it, a link and the date`)
  if (!css.includes(`:root[data-photo="${n}"] :is(.home-photos,.home-captions)>:nth-child(${n + 1})`)) fail(`site.css has no rule to show photo ${n + 1}; add one`)
}
for (const name of readdirSync(join(root, 'public/photos'))) if (!PHOTOS.some((p) => name === `${p.file}.webp` || name === `${p.file}-phone.webp`)) fail(`public/photos/${name} is not in lib/riverhead-photos.ts, so nobody can see it or who took it`)

const home = join(root, 'out/index.html')
if (!existsSync(home)) fail('the site was not built')
else {
  const html = readFileSync(home, 'utf8'), text = html.replace(/<!-- -->/g, '')
  for (const p of PHOTOS) {
    if (!new RegExp(`<img src="[^"]*/photos/${p.file}\\.webp"[^>]*>`).test(html) || !html.includes(`/photos/${p.file}-phone.webp`)) fail(`the built home page does not hold ${p.file}`)
    if (!text.includes(`<li>${p.place}. <a href="${p.source}">${p.by}</a>`)) fail(`the built home page does not say what ${p.file} shows and who took it`)
  }
  for (const img of html.match(/<img [^>]*\/photos\/[^>]*>/g) ?? []) if (!img.includes('loading="lazy"') || !img.includes('alt=""')) fail(`a photo would be fetched before it is needed, or read out as if it were more than a background: ${img.slice(0, 120)}`)
  if (!html.slice(0, html.indexOf('</head>')).includes("['photos','weather'].forEach(function(k){var h=g('rbl-'+k)") || !html.includes(`%${PHOTOS.length})`)) fail('the built page cannot hold the photos back, or pick the day’s, before it is drawn')
  if (/<html[^>]*data-photos/.test(html)) fail('the built page starts with the photos off')
  for (const other of ['tax-bill', 'meetings', 'search']) if (readFileSync(join(root, 'out', other, 'index.html'), 'utf8').includes('/photos/')) fail(`/${other}/ holds the home page’s photos`)
}
if (!process.exitCode) console.log(`Home page photos verified: ${PHOTOS.length} places in Riverhead, each captioned and credited, ${total} KB in all and one loaded at a time.`)
