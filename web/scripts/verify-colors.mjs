// Riverhead's colors, the scheme a reader can pick in Display settings (app/site.css, components/DisplaySettings.tsx).
// - its navy, green and gold are the Town seal's, as the Town's website shows them;
// - text, icons and controls drawn from its tokens meet WCAG AA in light and dark mode, in every topic;
// - it changes only what is brand: charts, maps and the warning colors keep theirs;
// - every page can apply it before the first paint, and no page is built with it on.
// scripts/verify-browser.mjs measures the same scheme on the pages themselves.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const fail = (m) => { console.error(`COLORS VERIFY FAILED: ${m}`); process.exitCode = 1 }
const read = (p) => readFileSync(join(root, p), 'utf8')
const css = read('app/site.css'), layout = read('app/layout.tsx'), settings = read('components/DisplaySettings.tsx'), saved = read('lib/display.ts')

// Read from the seal's image on townofriverheadny.gov (ImageRepository, document 95) on December 23, 2026.
const SEAL = { navy: '#003b84', green: '#008b70', gold: '#ffd300' }

const tokensIn = (text) => Object.fromEntries([...text.matchAll(/--([\w-]+):([^;}]+)/g)].map((m) => [m[1], m[2].trim()]))
const listIn = (name) => tokensIn(layout.slice(layout.indexOf(`const ${name}`), layout.indexOf('`\n', layout.indexOf(`const ${name}`) + 30)))
const rules = [...css.matchAll(/(?:^|\n)([^\n{}]*\[data-colors=riverhead\][^\n{]*)\{([^}]*)\}/g)].map((m) => ({ selector: m[1], tokens: tokensIn(m[2]), dark: m[1].includes('[data-theme=dark]') }))
if (rules.length < 10) fail(`site.css has ${rules.length} rules for the scheme; it needs the page's tokens and four sets of topic colors, in light and dark`)
const TOPICS = ['taxes', 'budget', 'finances', 'spending', 'pay', 'board', 'land', 'elections', 'help']

const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
let pairs = 0
for (const dark of [false, true]) {
  const mode = dark ? 'dark' : 'light', page = rules.find((r) => r.dark === dark && r.selector.startsWith(':root'))
  if (!page) { fail(`no ${mode} tokens`); continue }
  const base = listIn(dark ? 'DARK_TOKENS' : 'LIGHT_TOKENS'), t = { ...base, ...page.tokens }
  for (const name of Object.keys(page.tokens)) {
    if (/^rbl-(series|map|danger|success|warn|violet|teal|note)|^tc-/.test(name)) fail(`the ${mode} scheme changes --${name}, a color that carries meaning`)
    if (!name.startsWith('tp-') && !(name in base)) fail(`the ${mode} scheme sets --${name}, which the site does not have`)
  }
  const least = (what, a, b, need) => { pairs++; if (!/^#[0-9a-f]{6}$/.test(a ?? '') || !/^#[0-9a-f]{6}$/.test(b ?? '')) return fail(`${what} in ${mode} mode is not a plain color: ${a} on ${b}`); if (contrast(a, b) < need) fail(`${what} in ${mode} mode is ${contrast(a, b).toFixed(2)} to 1 (${a} on ${b}); it needs ${need}`) }
  for (const ground of ['rbl-page', 'rbl-surface', 'rbl-surface-2', 'rbl-surface-3', 'rbl-info-bg']) for (const text of ['rbl-text', 'rbl-text-body', 'rbl-text-sub', 'rbl-title', 'rbl-accent', 'rbl-link']) least(`${text} on ${ground}`, t[text], t[ground], 4.5)
  least('words in an information box', t['rbl-info-text'], t['rbl-info-bg'], 4.5)
  least('words on the masthead', '#ffffff', t['rbl-fill-brand'], 7)
  least('the footer’s words', '#cfdfec', t['rbl-fill-brand'], 4.5)
  least('words on a button', t['rbl-on-fill'], t['rbl-primary'], 4.5)
  least('words on a button under the pointer', t['rbl-on-fill'], t['rbl-primary-hover'], 4.5)
  least('words on a gold button', t['rbl-cta-fg'], t['rbl-cta-bg'], 4.5)
  least('words on a gold bar', t['rbl-on-gold'], t['rbl-fill-gold'], 4.5)
  least('selected words', t['rbl-selection-text'], t['rbl-selection'], 4.5)
  least('the focus ring', t['rbl-focus'], t['rbl-surface'], 3)
  least('the focus ring on the masthead', t['rbl-focus-on-dark'], t['rbl-fill-brand'], 3)
  for (const topic of TOPICS) {
    const c = rules.find((r) => r.dark === dark && r.selector.includes(`[data-topic=${topic}]`))?.tokens
    if (!c || ['band', 'line', 'mark', 'ink'].some((k) => !c[`tp-${k}`])) { fail(`${topic} has no ${mode} colors`); continue }
    least(`${topic}’s ink on its band`, c['tp-ink'], c['tp-band'], 4.5); least(`${topic}’s ink on a card`, c['tp-ink'], t['rbl-surface'], 4.5)
    least(`a title on ${topic}’s band`, t['rbl-title'], c['tp-band'], 4.5); least(`body text on ${topic}’s band`, t['rbl-text-sub'], c['tp-band'], 4.5)
    least(`${topic}’s icon on its band`, c['tp-mark'], c['tp-band'], 3); least(`${topic}’s icon on a card`, c['tp-mark'], t['rbl-surface'], 3)
  }
  if (!dark) {
    for (const [name, where] of [['navy', 'rbl-fill-brand'], ['green', 'rbl-accent-border'], ['gold', 'rbl-gold']]) if (page.tokens[where] !== SEAL[name]) fail(`the seal’s ${name} is ${SEAL[name]}, but --${where} is ${page.tokens[where]}`)
  }
}
if (!settings.includes('pick(chooseColors)') || !saved.includes("'rbl-colors'") || !saved.includes("'data-colors'")) fail('Display settings does not apply and save the choice')
for (const hex of Object.values(SEAL)) if (!settings.includes(hex)) fail(`the choice in Display settings does not show ${hex}`)

const home = join(root, 'out/index.html')
if (!existsSync(home)) fail('the site was not built')
else {
  const html = readFileSync(home, 'utf8'), head = html.slice(0, html.indexOf('</head>'))
  if (!head.includes("g('rbl-colors')==='riverhead'")) fail('the built page does not apply the choice before it is drawn')
  if (/<html[^>]*data-colors/.test(html)) fail('the built page starts in Riverhead’s colors; they are for a reader to pick')
}
if (!process.exitCode) console.log(`Riverhead’s colors verified: the seal’s navy, green and gold, and ${pairs} pairings at WCAG AA in light and dark.`)
