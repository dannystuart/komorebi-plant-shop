// Compare the lit, ribbed caps to a reference in which the sun depth is
// freshly rendered for every pose. Ordinary movement reuses the sun map.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-crashpad-for-testing', '--enable-gpu'],
})
const page = await browser.newPage({ viewport: { width: 1016, height: 678 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 700))
})
const pics = process.env.PICS
if (pics) mkdirSync(pics, { recursive: true })
try {
  await page.goto(process.env.SITE || 'http://127.0.0.1:5267/?test')
  await page.waitForFunction(() => window.ready)
  const results = await page.evaluate(() => {
    const { renderer: r, cast, cam } = window
    const gl = r.gl.getContext()
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const buffers = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)]
    const hero = cast.model.things.find(
      (t) => t.kind === 'plant' && t.name === 'Star cactus' && t.anchor[1] > 2.61 && t.anchor[0] > 0.6,
    )
    const leaf = cast.model.things.find((t) => t.parent === hero.id)
    const frames = []
    for (const hour of [10.46, 12.07, 13.48]) {
      window.place([2.041, 3.85, -0.33], [0.659, 3.577, -0.616], 29, hour, 1)
      for (const tap of [false, true]) {
        cast.time = 0
        cast.pulse.fill(-500)
        cast.update(0, 0)
        r.dirty = true
        r.render(cam, 0)
        const tests = tap
          ? [0.041, 0.09, 0.157, 0.215, 0.32, 0.42, 0.47, 0.59, 0.721, 0.945, 1.2, 1.381, 1.58, 2.3]
          : [0.17, 0.65, 1.11, 1.5, 2.33, 2.66, 3.41, 4.14, 4.55, 5.5, 6.27, 7.11]
        if (tap) cast.trigger(hero)
        let previous = 0,
          refresh = 0
        for (const t of tests) {
          // Restore the previously cached pose before each comparison. Do not
          // disturb the action clock or generate extra wind when testing it.
          const joint = cast.matrices[leaf.id]
          const reset = tap && t <= 1.4 && t - refresh > 0.065
          cast.update(t - previous, 0)
          if (reset) {
            r.dirty = true
            refresh = t
          }
          previous = t
          r.render(cam, t)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buffers[0])
          // Keep an independent snapshot to put back after the reference draw.
          const live = cast.painter.transforms,
            base = r.params.uShadowPose.value.image.data.slice()
          r.dirty = true
          r.render(cam, t)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buffers[1])
          const centre = cam.position.clone().set(0.898, 3.661, -0.807).applyMatrix4(joint).project(cam)
          const x0 = Math.max(0, Math.round(w * (0.5 + 0.5 * centre.x) - w * 0.168)),
            y0 = Math.max(0, Math.round(h * (0.5 + 0.5 * centre.y) - h * 0.223))
          const x1 = Math.min(w, x0 + Math.round(w * 0.33)),
            y1 = Math.min(h, y0 + Math.round(h * 0.47))
          let error = 0,
            big = 0,
            n = 0
          for (let y = y0; y < y1; y++)
            for (let x = x0; x < x1; x++) {
              const k = 4 * (w * y + x)
              if (buffers[1][k + 1] < buffers[1][k + 2] + 28 || buffers[1][k + 1] < buffers[1][k]) continue
              const diff = Math.abs(buffers[1][k + 1] - buffers[0][k + 1])
              error += diff
              if (diff > 28) big++
              n++
            }
          const temp = live.slice()
          live.set(base)
          r.pose.needsUpdate = true
          r.drawShadows()
          live.set(temp)
          r.pose.needsUpdate = true
          frames.push({ hour, t, tap, n, mean: error / Math.max(1, n), outliers: big / Math.max(1, n) })
        }
      }
    }
    return frames
  })
  console.log(results.length, 'sway and tap frames. Largest changes against continuously redrawn sun shadows:')
  for (const key of ['mean', 'outliers']) console.log(key, results.toSorted((a, b) => b[key] - a[key])[0])
  console.log('Minimum green area', Math.min(...results.map((f) => f.n)))
  assert(results.every((f) => f.n > 5000 && f.mean < 2.75 && f.outliers < 0.025))
  assert.deepEqual(errors, [])
  if (pics) await page.screenshot({ path: pics + '/noon.png' })
} finally {
  await browser.close()
}
