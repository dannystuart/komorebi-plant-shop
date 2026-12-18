// Inspect the delivered file through the same keys and controls a visitor uses.
// Decode its saved negative with an independent OpenEXR implementation.
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { FloatType } from 'three'
import sharp from 'sharp'
const folder = process.env.PICS || '.checks/light-check'
mkdirSync(folder, { recursive: true })
const width = +(process.env.W || 1472),
  height = +(process.env.H || 920)
const url = (process.env.SITE || pathToFileURL(resolve('dist/index.html')).href) + '?studio'
const engine = process.env.WEBKIT
  ? await webkit.launch()
  : await chromium.launch({
      channel: process.env.BROWSER || 'chrome',
      args: ['--enable-gpu', '--disable-crashpad-for-testing'],
    })
const p = await engine.newPage({
  viewport: { width, height },
  deviceScaleFactor: +(process.env.D || 1),
  isMobile: !!process.env.M,
  hasTouch: !!process.env.M,
})
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.error(m.text().slice(0, 500))
  }
})
const tap = (name) => p.getByRole('button', { name, exact: true }).click({ timeout: 6000 })
const settle = (ms) => p.waitForTimeout(ms)
const shot = (key) => p.screenshot({ path: folder + '/' + key + '.png' })
async function save(name, path) {
  const ready = p.waitForEvent('download', { timeout: 16000 })
  await tap(name)
  const file = await ready
  await file.saveAs(folder + '/' + path)
}
try {
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => window.ready)
  await p.evaluate(() => window.shop.quality('full'))
  await tap('Enter shop')
  await p.waitForFunction(() => window.shop.state.inside && !window.shop.state.busy)
  await settle(780)
  await tap('Set time of day')
  await tap('Compare lighting')
  await settle(570)
  await p.mouse.move(4, 2)
  await shot('Compare light')
  const result = await p.evaluate(() => {
    const s = window.shop,
      r = s.renderer,
      g = r.gl.getContext()
    const w = g.drawingBufferWidth,
      h = g.drawingBufferHeight
    const read = () => {
      r.render(s.cam, s.time)
      const x = new Uint8Array(w * h * 4)
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, x)
      return x
    }
    const split = r.params.uDivide.value,
      actual = read()
    r.params.uDivide.value = -1
    const full = read()
    r.params.uBounce.value = 0
    const direct = read()
    r.params.uBounce.value = 1
    r.params.uDivide.value = split
    r.render(s.cam, s.time)
    let err = 0,
      change = 0,
      k = 0,
      lit = 0
    for (let i = 0; i < actual.length; i += 4) {
      const x = (i / 4) % w
      if (Math.abs(x - w / 2) < w * 0.055) continue
      const target = x < w / 2 ? direct : full
      for (let c = 0; c < 3; c++) {
        err += Math.abs(actual[i + c] - target[i + c])
        change += Math.abs(full[i + c] - direct[i + c])
        if (Math.abs(full[i + c] - direct[i + c]) > 4) lit++
        k++
      }
    }
    return { fraction: split / w, error: err / k, change: change / k, affected: lit / k }
  })
  console.log('Live comparison', result)
  assert(
    Math.abs(result.fraction - 0.5) < 0.001 &&
      result.error < 0.6 &&
      result.change > 1 &&
      result.affected > 0.15,
  )
  await p.mouse.move(width * 0.5, height * 0.47)
  await p.mouse.down()
  await p.mouse.move(width * 0.275, height * 0.54, { steps: 12 })
  await p.mouse.up()
  await settle(210)
  const cut = await p.evaluate(() => window.shop.state.split)
  assert(Math.abs(cut - 0.275) < 0.005)
  const divider = p.getByRole('slider', { name: 'Compare direct and bounced light' })
  await divider.press('ArrowRight')
  assert((await p.evaluate(() => window.shop.state.split)) > cut)
  await tap('Done')
  await settle(393)
  await p.keyboard.press('c')
  await settle(375)
  assert.equal(await p.evaluate(() => window.shop.state.panel), 'compare')
  await p.keyboard.press('Escape')
  await settle(416)
  await tap('Photo mode')
  await settle(515)
  await p.mouse.move(2, 4)
  await shot('Camera')
  await save('Save HDR photo', 'Window light.exr')
  await save('Save photo', 'Window light.png')
  await tap('Back to the shop')
  assert.equal(errors.length, 0)
} finally {
  await engine.close()
}

const file = readFileSync(folder + '/Window light.exr')
const hdr = new EXRLoader()
  .setDataType(FloatType)
  .parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
const picture = await sharp(folder + '/Window light.png')
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
assert.equal(picture.info.width, hdr.width)
assert.equal(picture.info.height, hdr.height)
const film = (c) => {
  c = c < 0.492 ? c : 0.492 + 0.519 * (1 - Math.exp(-1.928 * (c - 0.492)))
  c = c ** 1.018
  return Math.min(255, (c < 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255)
}
let peak = 0,
  mse = 0,
  total = 0,
  bright = 0
for (let y = 0; y < hdr.height; y += 5)
  for (let x = 0; x < hdr.width; x += 5) {
    for (let c = 0; c < 3; c++) {
      const raw = hdr.data[((hdr.height - 1 - y) * hdr.width + x) * 4 + c]
      const encoded = picture.data[(y * hdr.width + x) * 3 + c]
      peak = Math.max(peak, raw)
      if (raw > 1) bright++
      mse += Math.abs(film(raw) - encoded)
      total++
    }
  }
console.log(
  'HDR negative',
  hdr.width,
  hdr.height,
  'peak',
  peak,
  'above display white',
  bright / total,
  'display mean error',
  mse / total,
)
assert(peak > 1.68 && bright / total > 0.002 && mse / total < 2.8)
console.log('Lighting checks passed.')
