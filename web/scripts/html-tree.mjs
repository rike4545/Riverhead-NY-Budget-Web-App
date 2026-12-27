// Reads a built page's HTML into a small tree, for scripts that need its structure rather than its text. React keeps the
// HTML it writes well formed, so a short parser is enough.
import { readFileSync } from 'node:fs'

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decode = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (all, hex, dec, name) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(+dec) : NAMED[name.toLowerCase()] ?? all))

/** The page as nodes: { tag, attrs, kids, parent }, and { tag: '#text', text }. */
export function parse(html) {
  const root = { tag: '#root', attrs: {}, kids: [], parent: null }
  const open = [root]
  const token = /<!--[\s\S]*?-->|<![^>]*>|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<\/([a-z][\w:-]*)\s*>|<([a-z][\w:-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|[^<]+/gi
  for (const [text, raw, close, tag, attrs, self] of html.matchAll(token)) {
    if (raw || text.startsWith('<!')) continue
    if (close) {
      const at = open.findLastIndex((n) => n.tag === close.toLowerCase())
      if (at > 0) open.length = at
    } else if (tag) {
      const node = { tag: tag.toLowerCase(), attrs: {}, kids: [], parent: open.at(-1) }
      for (const [, name, value] of attrs.matchAll(/([^\s=>/]+)(?:="([^"]*)")?/g)) node.attrs[name.toLowerCase()] = decode(value ?? '')
      node.parent.kids.push(node)
      if (!self && !VOID.has(node.tag)) open.push(node)
    } else {
      open.at(-1).kids.push({ tag: '#text', text: decode(text), attrs: {}, kids: [], parent: open.at(-1) })
    }
  }
  return root
}

const props = (text) => Object.fromEntries(text.split(';').filter((p) => p.includes(':')).map((p) => [p.slice(0, p.indexOf(':')).trim(), p.slice(p.indexOf(':') + 1).trim()]))
// What the style sheet says of a class on its own. Rules for narrower or wider screens, and for one element inside another, are passed over.
const SHEET = {}
for (const [, selectors, body] of readFileSync(new URL('../app/site.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@[^{;]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  for (const selector of selectors.split(',')) if (/^\.[\w-]+$/.test(selector.trim())) Object.assign((SHEET[selector.trim().slice(1)] ??= {}), props(body))
}
export const classes = (n) => (n.classes ??= new Set((n.attrs.class ?? '').split(/\s+/).filter(Boolean)))
export const has = (n, name) => classes(n).has(name)
/** The styles a node has of its own: its `style`, over its classes' rules in site.css. */
export const styleOf = (n) => (n.style ??= Object.assign({}, ...[...classes(n)].map((c) => SHEET[c] ?? {}), props(n.attrs.style ?? '')))

export const find = (n, test) => { for (const k of n.kids) { if (test(k)) return k; const f = find(k, test); if (f) return f } return null }
export const all = (n, test, found = []) => { for (const k of n.kids) { if (test(k)) found.push(k); all(k, test, found) } return found }
export const byClass = (n, name) => find(n, (k) => has(k, name))
export const byTag = (n, tag) => find(n, (k) => k.tag === tag)

/** Elements that run along a line of text, unless a style makes boxes of them. */
export const INLINE = new Set(['#text', 'a', 'abbr', 'b', 'bdi', 'br', 'button', 'cite', 'code', 'em', 'i', 'label', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr'])
/** "inline", "block", or "row" for a box whose parts are boxes side by side. */
export function layoutOf(n) {
  const display = styleOf(n).display ?? ''
  if (/^(inline-)?(flex|grid)/.test(display)) return 'row'
  if (display) return /^inline/.test(display) ? 'inline' : 'block'
  return INLINE.has(n.tag) ? 'inline' : 'block'
}
