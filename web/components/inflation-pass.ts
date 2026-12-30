// Puts the adjusted amounts into the page, and keeps them right as the page changes: a year picked, a row opened, a list
// filtered. It only ever adds its own elements, at the end of ones that are there, so React's own are never moved.
import { TODAYS } from '../lib/inflation'
import { findAmounts, type Note, type View } from '../lib/inflation-find'

/** What no note is looked for in. scripts/inflation-view.mjs has the same list. */
const SKIP = 'nav,footer,header,svg,script,style,noscript,input,select,textarea,.rbl-now,.rbl-sr-only,.rbl-tip,[aria-hidden=true],[hidden],[data-view]'

const view: View<Node> = {
  tag: (n) => (n.nodeType === Node.ELEMENT_NODE ? (n as Element).tagName.toLowerCase() : '#text'),
  kids: (n) => Array.from(n.childNodes).filter((k) => k.nodeType === Node.ELEMENT_NODE || k.nodeType === Node.TEXT_NODE),
  parent: (n) => n.parentNode,
  attr: (n, name) => (n as Element).getAttribute?.(name) ?? null,
  text: (n) => n.nodeValue ?? '',
  skip: (n) => n.nodeType === Node.ELEMENT_NODE && (n as Element).matches(SKIP),
  layout(n) {
    const { display } = getComputedStyle(n as Element)
    return /flex|grid/.test(display) ? 'row' : /^inline/.test(display) ? 'inline' : 'block'
  },
}

const span = (className: string, text = '') => Object.assign(document.createElement('span'), { className, textContent: text })
function written({ kind, text }: Note<Node>) {
  if (kind === 'line') return span('rbl-now is-line', text)
  const note = span('rbl-now'), sign = Object.assign(document.createElement('span'), { textContent: '≈ ' })
  sign.setAttribute('aria-hidden', 'true')
  note.append(sign, span('rbl-sr-only', 'about '), text, span('rbl-sr-only', ` in ${TODAYS}`))
  return note
}

/** Starts, and returns how to stop. */
export function start(main: Element) {
  let added: Element[] = [], waiting = 0
  const clear = () => { added.forEach((n) => n.remove()); added = [] }
  const watch = new MutationObserver((changes) => {
    const ours = (n: Node) => n instanceof Element && n.classList.contains('rbl-now')
    if (changes.some((c) => c.type === 'characterData' || [...Array.from(c.addedNodes), ...Array.from(c.removedNodes)].some((n) => !ours(n)))) {
      window.clearTimeout(waiting)
      waiting = window.setTimeout(pass, 60)
    }
  })
  function pass() {
    watch.disconnect()
    clear()
    for (const note of findAmounts<Node>(main, view)) {
      const element = written(note)
      ;(note.at as Element).append(element)
      added.push(element)
    }
    watch.observe(main, { childList: true, characterData: true, subtree: true })
  }
  pass()
  return () => { window.clearTimeout(waiting); watch.disconnect(); clear() }
}
