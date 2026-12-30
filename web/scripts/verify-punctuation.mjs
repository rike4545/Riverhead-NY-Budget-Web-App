// Punctuation gate for the site's own prose, read from the built pages. It fails on
//   1. two sentences run together ("inside the cap.The Board"), usually a missing {' '} in JSX;
//   2. a doubled or stray mark ("$20.1M.,", ",,", " ,");
//   3. a full date in the middle of a sentence with no comma after its year ("On July 7, 2026 the Board");
//   4. a paragraph of two sentences or more whose last has no end mark;
//   5. a quotation shown on its own with no end mark (lib/ended.ts adds one). A paragraph or quotation whose sentence
//      goes on below it is marked data-runs-on.
//
// Words inside quotation marks are left out of 1 to 3, since a quotation keeps the punctuation of its record. So are
// resolution and account titles, which are the Town's. This runs on pull requests and in `npm run verify`, but not on a
// deploy, so an oddly typed record can't hold up the day's data.
//
//   node scripts/verify-punctuation.mjs [folder of built pages]

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv[2] ?? 'out', pages = []
const find = (dir) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) { if (!/^(_next|data)$/.test(f)) find(p) } else if (f === 'index.html') pages.push(p) } }
find(out)

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#x27': '’', '#39': '’', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–', hellip: '…' }
const words = (html) => html.replace(/<br\s*\/?>/g, ' ').replace(/<q\b[^>]*>/g, '“').replace(/<\/q>/g, '”').replace(/<[^>]+>/g, '').replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e) => ENTITIES[e] ?? (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : all)).replace(/\s+/g, ' ').trim()
/** The words with every quotation blanked. */
const own = (text) => text.replace(/“[^“”]*(?:“[^“”]*”[^“”]*)*”/g, '“◊”').replace(/"[^"]*"/g, '"◊"')

const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\\.|Feb\\.|Aug\\.|Sept\\.|Oct\\.|Nov\\.|Dec\\.)'
// Words that carry a sentence on. "to" and "through" are left out (a range reads well without), and so is a noun the date
// describes ("the July 7, 2026 meeting").
const ON = 'the|a|an|and|but|or|it|he|she|they|this|that|which|who|as|at|with|without|by|from|for|on|in|under|against|after|before|because|when|while|rather|is|was|are|were|has|had|have|would|will|did|does|show|shows|says|said|ran|raised|raises|reported'
const RULES = [
  ['two sentences run together', /[a-z’%)\d][a-z%)\d][.?!][”’]?[A-Z][a-z]+(?!\.(?:xls|pdf|csv))/g],
  ['a doubled or stray mark', /(?<![.…])\.\.(?!\.)|,,|;;|(?<!\b(?:Inc|Corp|Co|Ltd|Jr|Sr|Esq|etc|al|No|St|Ave|vs|ft|[ap]\.m|e\.g|i\.e|Sept|[A-Z]))\.,|,\.|\?\.|[A-Za-z)] [,;](?=\s|$)/g],
  ['a date with no comma after its year', new RegExp(`${MONTH} \\d{1,2}, (?:19|20)\\d\\d (?!and (?:19|20)\\d\\d)(?:${ON})\\b`, 'g')],
]
const ENDED = /[.?!:;…][”’"')\]]*$/
let read = 0; const problems = new Map()
const say = (rule, text, page) => { const key = `${rule}: ${text}`; problems.set(key, [...(problems.get(key) ?? []), page]) }

for (const file of pages) {
  const page = '/' + file.slice(out.length + 1, -'index.html'.length), html = readFileSync(file, 'utf8')
  const main = html.slice(Math.max(0, html.indexOf('<main')), html.lastIndexOf('</main>')).replace(/<!--.*?-->/gs, '').replace(/<(script|style|svg|template|select)\b.*?<\/\1>/gs, ' ')
  for (const [, tag, attributes, inner] of main.matchAll(/<(p|blockquote|dd|li|figcaption)\b([^>]*)>((?:(?!<(?:p|blockquote|dd|li|ul|ol|div|table|figcaption|h[1-6]|details)\b).)*?)<\/\1>/gs)) {
    const text = words(inner); if (!/[A-Za-z]{3}/.test(text)) continue
    read++; const mine = own(text)
    // A list entry can hold labels set on their own lines, which touch only in the source.
    for (const [rule, find] of tag === 'p' || tag === 'blockquote' ? RULES : RULES.slice(1)) for (const m of mine.matchAll(find)) say(rule, `…${mine.slice(Math.max(0, m.index - 45), m.index + m[0].length + 30)}…`, page)
    // The last words are plain text, not a link, a label, a source in brackets or a resolution's "be it".
    if (tag === 'p' && !/data-runs-on/.test(attributes) && /[a-z%)\d][.?!][”’)]* [A-Z“]/.test(text) && !ENDED.test(text) && !/<\/\w+>\s*$/.test(inner) && !/\)$|\bbe it$/.test(text)) say('a paragraph that ends with no mark', `…${text.slice(-90)}`, page)
    if (tag === 'blockquote' && !/data-runs-on/.test(attributes) && /[A-Za-z0-9%)]”/.test(text.slice(0, text.lastIndexOf('”') + 1).slice(-2)) && !/^“[^”]*”\s[a-z]/.test(text)) say('a quotation that ends with no mark', `${text.slice(0, 60)}… ${text.slice(0, text.lastIndexOf('”') + 1).slice(-50)}`, page)
  }
}
if (read < 3000) { console.error(`PUNCTUATION: only ${read} paragraphs were read on ${pages.length} pages; has the markup changed?`); process.exit(1) }
for (const [what, where] of problems) console.error(`PUNCTUATION: ${where[0]}${where.length > 1 ? ` and ${where.length - 1} more` : ''}: ${what}`)
if (problems.size) { console.error(`${problems.size} problem(s) in ${read} pieces of text on ${pages.length} pages. If the words are the Town's, put them in quotation marks.`); process.exit(1) }
console.log(`Punctuation: ${read} pieces of text on ${pages.length} pages, no problem found.`)
