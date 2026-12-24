// The photos of Riverhead behind the top of the home page (components/HomePhotos.tsx), driven in a browser:
// - every word over every photo meets WCAG AA against the brightest spot behind it, on a wide screen and a phone, in
//   light and dark mode and in Riverhead's colors, and so do the words while no photo has arrived. The usual contrast
//   check reads background colors, not pictures;
// - one photo is fetched, or none when they are off, and the two switches agree and are remembered;
// - they start off for a reader who saves data or asks for more contrast.
// verify-browser.mjs runs this on every pull request; to run it alone against a server already serving the built site:
//   node scripts/home-photo-checks.mjs http://localhost:4319/Riverhead-NY-Budget-Web-App
import { load } from './load-ts.mjs'
import { steady } from './steady.mjs'

const { PHOTOS } = load('lib/riverhead-photos.ts')

/** Runs in a blank page. For each box of words, the lowest contrast with any pixel behind it. */
async function lowest([png, boxes]) {
  const image = new Image(); image.src = `data:image/png;base64,${png}`; await image.decode()
  const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight), draw = canvas.getContext('2d', { willReadFrequently: true })
  draw.drawImage(image, 0, 0)
  const linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const luminance = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
  return boxes.map((box) => {
    const x = Math.max(0, Math.floor(box.x)), y = Math.max(0, Math.floor(box.y)), w = Math.min(canvas.width - x, Math.ceil(box.w)), h = Math.min(canvas.height - y, Math.ceil(box.h))
    if (w < 1 || h < 1) return { ...box, ratio: 99 }
    const { data } = draw.getImageData(x, y, w, h), ink = luminance(...box.color)
    let ratio = 99
    for (let i = 0; i < data.length; i += 4) { const ground = luminance(data[i], data[i + 1], data[i + 2]); ratio = Math.min(ratio, (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05)) }
    return { ...box, ratio }
  })
}
/** Runs on the home page: every line of words in the banner, with its color and the contrast it needs. */
function wordsIn() {
  const boxes = []
  const walk = document.createTreeWalker(document.querySelector('.home-hero'), NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement
    if (!n.textContent.trim() || el.closest('.rbl-sr-only, svg, .home-search') || !el.checkVisibility()) continue
    const style = getComputedStyle(el), size = parseFloat(style.fontSize), color = style.color.match(/[\d.]+/g).slice(0, 3).map(Number)
    const range = document.createRange(); range.selectNodeContents(n)
    for (const r of range.getClientRects()) boxes.push({ x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height, color, need: size >= 24 || (size >= 18.66 && +style.fontWeight >= 700) ? 3 : 4.5, words: n.textContent.trim().slice(0, 40) })
  }
  return boxes
}

export async function checkHomePhotos(browser, site) {
  const problems = [], tool = await (await browser.newContext()).newPage()
  let measured = 0
  const open = async (name, options, saved, body) => {
    const { contrast, saveData, missing, ...rest } = options, context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce', ...rest }), page = await context.newPage(), fetched = []
    await steady(context)
    page.setDefaultTimeout(9000)
    const is = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`) }
    page.on('pageerror', (e) => problems.push(`${name}: ${String(e).slice(0, 200)}`))
    page.on('request', (r) => { if (/\/photos\//.test(r.url())) fetched.push(r.url().split('/').pop()) })
    await context.addInitScript(([saved, saveData]) => { if (!sessionStorage.getItem('begun')) { sessionStorage.setItem('begun', '1'); for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v) } if (saveData) Object.defineProperty(navigator, 'connection', { value: { saveData: true } }) }, [saved, saveData])
    try {
      if (contrast) await page.emulateMedia({ contrast })
      if (missing) await page.route(/\/photos\//, (route) => route.abort())
      await page.goto(`${site}/`, { waitUntil: 'networkidle', timeout: 30000 })
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 250)))) // time for a photo that should not be fetched to be
      await body(page, is, fetched)
    } catch (error) { problems.push(`${name}: ${String(error).split('\n')[0].slice(0, 240)}`) }
    await context.close()
  }
  const wide = { viewport: { width: 1280, height: 900 } }, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  const BARE = '.bare .home-hero, .bare .home-hero *{color:transparent!important;text-decoration-color:transparent!important}.bare .home-hero :is(svg.lucide,.home-map svg){visibility:hidden}'
  /** Measures the banner's words against what is behind them now. Captions differ in length, so the buttons after them move: the words are found afresh each time, then hidden for the picture. */
  const words = async (page, is, options, over) => {
    const boxes = await page.evaluate(wordsIn)
    is(boxes.length > 8, 'the check found no words to measure')
    await page.evaluate(() => document.documentElement.classList.add('bare'))
    const png = (await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: options.viewport.width, height: await page.evaluate(() => Math.ceil(document.querySelector('.home-hero').getBoundingClientRect().bottom + scrollY)) } })).toString('base64')
    await page.evaluate(() => document.documentElement.classList.remove('bare'))
    for (const box of await tool.evaluate(lowest, [png, boxes])) { measured++; is(box.ratio >= box.need, `“${box.words}” is ${box.ratio.toFixed(2)} to 1 ${over}; it needs ${box.need}`) }
  }
  /** Shows each photo in turn and measures the words over it. */
  const measure = (name, options, saved) => open(name, options, saved, async (page, is, fetched) => {
    // A lazy image is asked for once the page is laid out, which on a busy machine can be after the network goes quiet.
    await page.waitForFunction(() => [...document.querySelectorAll('.home-photos img')].some((i) => i.getBoundingClientRect().width > 0 && i.complete && i.naturalWidth > 0))
    is(fetched.length === 1, `${fetched.length} photos are fetched at first (${fetched.join(', ')}), not one`)
    await page.addStyleTag({ content: BARE })
    for (let n = 0; n < PHOTOS.length; n++) {
      await page.evaluate(async (n) => {
        document.documentElement.setAttribute('data-photo', String(n))
        const image = document.querySelectorAll('.home-photos img')[n]
        if (!image.complete) await new Promise((done) => { image.onload = image.onerror = done })
        await image.decode() // loaded is not yet painted
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      }, n)
      await words(page, is, options, `on ${PHOTOS[n].file}`)
    }
    is(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'the page scrolls sideways')
  })
  await Promise.all([
    measure('light', { ...wide, colorScheme: 'light' }, {}),
    measure('dark', { ...wide, colorScheme: 'dark' }, {}),
    measure('light, Riverhead’s colors', { ...wide, colorScheme: 'light' }, { 'rbl-colors': 'riverhead' }),
    measure('dark, Riverhead’s colors', { ...wide, colorScheme: 'dark' }, { 'rbl-colors': 'riverhead' }),
    measure('on a phone', { ...phone, colorScheme: 'light' }, {}),
    measure('on a phone, dark, large text', { ...phone, colorScheme: 'dark' }, { 'rbl-zoom': '130' }),
    ...['light', 'dark'].map((colorScheme) => open(`${colorScheme}, when no photo arrives`, { ...wide, colorScheme, missing: true }, {}, async (page, is) => { await page.addStyleTag({ content: BARE }); await words(page, is, wide, 'with no photo behind it') })),
    open('the switches', { ...wide, colorScheme: 'light' }, {}, async (page, is) => {
      const caption = page.locator('.home-captions li:visible'), photo = page.locator('.home-photos img:visible'), off = page.getByRole('button', { name: 'Turn photos off' })
      const day = await page.evaluate(() => Number(document.documentElement.getAttribute('data-photo')))
      is(await photo.count() === 1 && await caption.count() === 1 && (await caption.innerText()).startsWith(PHOTOS[day].place) && (await photo.getAttribute('src')).includes(PHOTOS[day].file), 'the caption is not the one for the photo behind it')
      const nextPhoto = page.getByRole('button', { name: 'Next photo' })
      await nextPhoto.click(); const after = (day + 1) % PHOTOS.length
      is((await caption.innerText()).startsWith(PHOTOS[after].place) && (await photo.getAttribute('src')).includes(PHOTOS[after].file), 'Next photo does not show the next one and its caption')
      is((await page.locator('.home-credit [role=status]').textContent()).includes(PHOTOS[after].place), 'a screen reader is not told which photo came up')
      await off.click()
      is(await page.locator('.home-photos').isHidden() && await caption.count() === 0 && await nextPhoto.isHidden(), 'the photo or its caption is still there after they are turned off')
      is(await page.getByRole('button', { name: 'Show photos of Riverhead', exact: true }).evaluate((e) => e === document.activeElement), 'the button does not change its name, or loses the keyboard')
      await page.locator('.display-settings-trigger').click()
      const settings = page.getByRole('group', { name: 'Home page photos' })
      is(await settings.getByRole('button', { name: 'Off' }).getAttribute('aria-pressed') === 'true', 'Display settings still says they are on')
      await page.reload({ waitUntil: 'networkidle' })
      is(await page.locator('.home-photos').isHidden(), 'they come back after they are turned off')
      await page.locator('.display-settings-trigger').click(); await settings.getByRole('button', { name: 'On' }).click()
      is(await photo.count() === 1 && await off.isVisible(), 'Display settings does not turn them back on')
      await page.reload({ waitUntil: 'networkidle' }); is(await photo.count() === 1, 'turning them back on is not remembered')
    }),
    open('on a new visit after turning them off', wide, { 'rbl-photos': 'off' }, async (page, is, fetched) => is(await page.locator('.home-photos').isHidden() && fetched.length === 0, `the photos are on, or ${fetched.length} are fetched`)),
    ...[['when saving data', { ...wide, saveData: true }], ['when asking for more contrast', { ...wide, contrast: 'more' }]].map(([name, options]) => open(name, options, {}, async (page, is, fetched) => {
      is(await page.locator('.home-photos').isHidden() && fetched.length === 0, 'the photos are on, or are fetched, before the reader asks for them')
      await page.getByRole('button', { name: 'Show photos of Riverhead' }).click(); is(await page.locator('.home-photos').isVisible(), 'the reader cannot turn them on')
    })),
    open('on another page', wide, {}, async (page, is, fetched) => { fetched.length = 0; await page.goto(`${site}/tax-bill/`, { waitUntil: 'networkidle' }); is(fetched.length === 0, 'another page fetches a photo') }),
  ])
  await tool.context().close()
  return { problems, measured, photos: PHOTOS.length }
}

if (process.argv[1]?.endsWith('home-photo-checks.mjs')) {
  const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const { problems, measured, photos } = await checkHomePhotos(browser, process.argv[2] ?? 'http://localhost:4319/Riverhead-NY-Budget-Web-App')
  await browser.close()
  for (const p of problems) console.error(`HOME PHOTOS: ${p}`)
  console.log(problems.length ? `${problems.length} problem(s)` : `Home page photos: ${measured} lines of words over ${photos} photos, every check passed.`)
  process.exitCode = problems.length ? 1 : 0
}
