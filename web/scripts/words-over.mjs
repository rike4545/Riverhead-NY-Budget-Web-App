// Measures words over a picture: the lowest contrast between each line of them and any pixel behind it. Other checks read
// background colors, which say nothing about a photo or the weather. home-photo-checks.mjs and weather-checks.mjs use it.

/** Runs in a blank page. For each box of words, the lowest contrast with any pixel behind it. */
export async function lowest([png, boxes]) {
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
/** Runs in the page: every line of words inside an element, leaving out what `skip` matches, with its color and the contrast it needs. */
export function wordsIn([root, skip]) {
  const boxes = []
  const walk = document.createTreeWalker(document.querySelector(root), NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement
    if (!n.textContent.trim() || el.closest(`.rbl-sr-only, svg, ${skip}`) || !el.checkVisibility()) continue
    const style = getComputedStyle(el), size = parseFloat(style.fontSize), color = style.color.match(/[\d.]+/g).slice(0, 3).map(Number)
    const range = document.createRange(); range.selectNodeContents(n)
    for (const r of range.getClientRects()) boxes.push({ x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height, color, need: size >= 24 || (size >= 18.66 && +style.fontWeight >= 700) ? 3 : 4.5, words: n.textContent.trim().slice(0, 40) })
  }
  return boxes
}
