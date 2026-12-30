// Finds the dollar amounts on a page that belong to an earlier year, and says what to add beside each when "Adjust for
// inflation" is on. The Town's own figure is never changed: a table cell or a headline figure gets a second one under it,
// and a passage gets a line at its end. Charts carry their own second version (components/charts/ChartFrame.tsx).
//
// It works out each amount's year from the page itself: the table column or row it is in, the words of its tile, or the
// words right after it in a sentence. Where that isn't enough, a page says so in its markup:
//
//   data-dollars="2024"   the amounts in here are in 2024's dollars, unless their own column or row says another year
//   data-dollars="none"   leave the amounts in here alone
//
// The same rules run in the reader's browser (components/InflationNotes.ts), in the build, which marks the pages that have
// something to adjust (scripts/mark-inflation.mjs), and in the checks (scripts/verify-inflation.mjs), so a page is read
// through a small View rather than as a DOM.
import { AMOUNT, amountsSaid, canAdjust, compares, inTodays, lineFor, yearOf, yearOfRow, yearsIn } from './inflation'

export type View<N> = {
  /** The element's name in small letters, or "#text". */
  tag(n: N): string
  kids(n: N): N[]
  parent(n: N): N | null
  attr(n: N, name: string): string | null
  /** A text node's words. */
  text(n: N): string
  /** What a reader doesn't see, or what no note belongs in: a menu, a form control, a drawing, a note already added. */
  skip(n: N): boolean
  /** How it is laid out: a line of text, a block, or a row whose parts are boxes. */
  layout(n: N): 'inline' | 'block' | 'row'
}
export type Note<N> = {
  /** The element the note goes at the end of. */
  at: N
  /** "figure": the adjusted amount alone, under a figure that stands alone. "line": a sentence under a passage. */
  kind: 'figure' | 'line'
  text: string
  year: number | null
}

type Context = number | 'none' | null
const HEADING = /^h[1-6]$/
const SIGNED = new RegExp(`[+−-]?${AMOUNT.source}`, 'g')
/** What may stand beside an amount in a cell or a tile that is only an amount: signs, "a year", "of", "per resident". */
const ASIDE = /\b(?:about|around|almost|nearly|over|under|up to|to|of|or|and|a|an|per|each|year|month|hour|night|resident|household|person|yr|total|spending|spent|raised|people)\b|[\s+−–\-~≈()/·,.*†:]/gi

export function findAmounts<N>(root: N, v: View<N>): Note<N>[] {
  const notes: Note<N>[] = []

  /** The words in a node, with a space where one box ends and the next begins. */
  function words(n: N): string {
    if (v.tag(n) === '#text') return v.text(n)
    if (v.skip(n)) return ''
    if (v.tag(n) === 'br') return '\n'
    let inside = ''
    for (const k of v.kids(n)) {
      const next = words(k)
      // "2018" and a small "Tentative" set beside it are two words, though nothing in the text comes between them.
      const apart = v.layout(n) === 'row' || (v.tag(k) !== '#text' && /\d$/.test(inside) && /^[A-Za-z]/.test(next))
      inside += apart ? ` ${next} ` : next
    }
    // Words marked "none" say for themselves what their amounts come to, so theirs aren't amounts to adjust.
    if (v.attr(n, 'data-dollars') === 'none') inside = inside.replace(/\$/g, '')
    return v.layout(n) === 'inline' ? inside : `\n${inside}\n`
  }
  const tidy = (s: string) => s.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n[\s]*/g, '\n').trim()
  const said = (n: N) => tidy(words(n))
  const money = (s: string) => s.search(AMOUNT) >= 0
  const alone = (s: string) => money(s) && !s.replace(AMOUNT, '').replace(ASIDE, '')

  const markOf = (n: N, around: Context): Context => {
    const mark = v.tag(n) === '#text' ? null : v.attr(n, 'data-dollars')
    return mark === null ? around : mark === 'none' ? 'none' : /^\d{4}$/.test(mark) ? +mark : null
  }
  /** The amounts alone: "$228,380 under" gives "$295,700", and "$30,000 / $28,500" gives both. */
  const figure = (at: N, text: string, year: number | null) => {
    const now = inTodays(alone(text) ? text : (text.match(SIGNED) ?? []).join(' and '), year)
    if (now) notes.push({ at, kind: 'figure', text: now, year })
  }

  function descend(n: N, test: (n: N) => boolean, found: N[] = []): N[] {
    for (const k of v.kids(n)) {
      if (v.tag(k) === '#text' || v.skip(k)) continue
      if (test(k)) found.push(k)
      else descend(k, test, found)
    }
    return found
  }

  // ---- Tables

  function table(n: N, around: Context) {
    const rows = descend(n, (k) => v.tag(k) === 'tr')
    const cells = (r: N) => v.kids(r).filter((c) => /^t[dh]$/.test(v.tag(c)))
    const span = (c: N) => Math.max(1, Number(v.attr(c, 'colspan') ?? 1) || 1)
    const inHead = (r: N) => { const p = v.parent(r); return p !== null && v.tag(p) === 'thead' }
    const heads = rows.filter((r, i) => inHead(r) || (i === 0 && cells(r).length > 1 && cells(r).every((c) => v.tag(c) === 'th')))

    // The words above each column, from every heading row, and the year they name.
    const above: string[] = []
    for (const r of heads) {
      let col = 0
      for (const c of cells(r)) for (let i = span(c); i > 0; i--, col++) above[col] = `${above[col] ?? ''} ${said(c)}`
    }
    const columns = above.map((h) => ({ year: yearOf(h), years: yearsIn(h).length, change: /\b(?:change|growth|gain|increase|decrease|more|pace|since|rate|cumulative|running)\b/i.test(h) }))
    const caption = v.kids(n).find((k) => v.tag(k) === 'caption')
    const whole = markOf(n, around) ?? (caption ? yearOf(said(caption)) : null)
    if (whole === 'none') return

    for (const r of rows) {
      if (heads.includes(r)) continue
      const row = cells(r)
      if (!row.length) continue
      const marked = markOf(r, null)
      if (marked === 'none') continue
      const name = said(row[0]), year = marked ?? yearOfRow(name)
      let col = 0
      for (const c of row) {
        const at = columns[col], here = markOf(c, null)
        col += span(c)
        if (here === 'none') continue
        const text = said(c)
        if (!money(text)) continue
        // A long cell is a passage, and so is one that sets two years side by side. Its amounts say their own year or are left out.
        if (c === row[0] || (!alone(text) && (text.length > 70 || /\b(?:vs\.?|versus|from|than|was)\b/i.test(text)))) { passage(c, text); continue }
        if (here !== null) { figure(c, text, here); continue }
        if (/\b(?:per \$1,000|tax rate|assessed value|share of)\b/i.test(name)) continue
        // A column that names two years, or a change, is not in either year's dollars.
        const byColumn = at?.year ?? null
        if (byColumn !== null && year !== null && byColumn !== year) continue
        if (byColumn === null && (at?.years || (at?.change && year !== null))) continue
        const found = byColumn ?? year ?? (yearsIn(name).length ? null : whole)
        if (canAdjust(found)) figure(c, text, found)
        else passage(c, text)
      }
    }
  }

  // ---- Everything else

  function passage(at: N, text: string) {
    const line = lineFor(amountsSaid(text))
    if (line) notes.push({ at, kind: 'line', text: line, year: null })
  }

  /** The boxes in a box, leaving out loose text. */
  const parts = (n: N) => v.kids(n).filter((k) => v.tag(k) !== '#text' && !v.skip(k))
  /** Whether a box is one of a set of the same kind, like tiles in a row, so that what is around it is about its neighbours too. */
  function oneOfMany(n: N) {
    const p = v.parent(n)
    return p !== null && parts(n).length > 0 && parts(p).filter((k) => v.tag(k) === v.tag(n) && parts(k).length > 0).length > 1
  }

  /** The year a figure standing alone belongs to, from the words of the box it is in. */
  function yearAround(n: N, own: string): number | null {
    let inside = n
    for (let up = 0, box = v.parent(n); box !== null && up < 4; up++, inside = box, box = v.parent(box)) {
      if (oneOfMany(inside)) return null
      const all = said(box)
      if (all.length > 260 || /^(?:main|article|section|body|ul|ol|dl|table|tr)$/.test(v.tag(box))) return null
      const rest = all.replace(own, ' ')
      if (!rest.trim()) continue
      const others = (rest.match(AMOUNT) ?? []).length
      const years = yearsIn(rest)
      if (years.length > 1) return null
      if (years.length === 1) return others > 1 ? null : yearOf(rest.replace(/\n/g, ' '))
      if (others > 0) return null // the next box along, with nothing said of this one's year
    }
    return null
  }

  /** A box with no box inside it. */
  function leaf(n: N, around: Context) {
    const text = said(n)
    if (!money(text)) return
    if (around !== null && around !== 'none') {
      if (alone(text) || (text.length <= 70 && !compares(text, around))) figure(n, text, around)
      else passage(n, text)
      return
    }
    if (alone(text)) { figure(n, text, yearAround(n, text)); return }
    // "Adopted 2025: $69,113,159", and nothing else.
    if (text.length <= 70 && (text.match(AMOUNT) ?? []).length === 1 && !/[.?!]$/.test(text)) {
      const year = yearOf(text)
      if (canAdjust(year) && new RegExp(`${year}(?:[^\\d$]{0,24})\\$`).test(text)) { figure(n, text.slice(text.indexOf('$')), year); return }
    }
    passage(n, text)
  }

  function walk(n: N, around: Context) {
    if (v.tag(n) === '#text' || v.skip(n)) return
    const here = markOf(n, around)
    if (here === 'none' || HEADING.test(v.tag(n))) return
    if (v.tag(n) === 'table') { table(n, here); return }
    const kids = v.kids(n).filter((k) => v.tag(k) !== '#text' && !v.skip(k))
    const boxes = (k: N): boolean => v.layout(k) !== 'inline' || v.tag(k) === 'table' || v.kids(k).some((g) => v.tag(g) !== '#text' && !v.skip(g) && boxes(g))
    if (v.layout(n) !== 'row' && !kids.some(boxes)) { leaf(n, here); return }
    if (v.layout(n) === 'row' && kids.length === 0) { leaf(n, here); return }
    // Words loose between boxes are passages of their own, and rare; their amounts are left alone.
    for (const k of kids) {
      if (v.layout(n) === 'row' && v.layout(k) === 'inline' && !v.kids(k).some((g) => v.tag(g) !== '#text' && !v.skip(g) && boxes(g))) leaf(k, markOf(k, here))
      else walk(k, here)
    }
  }

  walk(root, null)
  return notes
}
