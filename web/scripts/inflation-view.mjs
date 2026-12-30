// Reads a built page the way components/inflation-pass.ts reads it in a browser, so the build and the checks use the same rules.
import { all, classes, find, has, layoutOf, parse } from './html-tree.mjs'
import { load } from './load-ts.mjs'

export const rules = load(new URL('../lib/inflation-find.ts', import.meta.url).pathname)
const TAGS = new Set(['nav', 'footer', 'header', 'svg', 'script', 'style', 'noscript', 'input', 'select', 'textarea'])
const CLASSES = ['rbl-now', 'rbl-sr-only', 'rbl-tip']

export const view = {
  tag: (n) => n.tag,
  kids: (n) => n.kids,
  parent: (n) => n.parent,
  attr: (n, name) => n.attrs[name] ?? null,
  text: (n) => n.text ?? '',
  skip: (n) => TAGS.has(n.tag) || n.attrs['aria-hidden'] === 'true' || 'hidden' in n.attrs || 'data-view' in n.attrs || CLASSES.some((c) => classes(n).has(c)),
  layout: layoutOf,
}

/** What the switch would change on a page: its notes, its charts with a second version, and whether it loads earlier dollars later. */
export function adjustable(html) {
  const main = find(parse(html), (n) => n.tag === 'main')
  if (!main) return { notes: [], charts: [], later: false }
  return {
    notes: rules.findAmounts(main, view),
    charts: all(main, (n) => n.tag === 'figure' && has(n, 'rbl-fig') && n.attrs['data-view'] === 'today'),
    later: 'data-earlier-dollars' in main.attrs,
  }
}
