import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const fixture = JSON.parse(
  process.argv[2] || readFileSync(new URL('./viewpoints.json', import.meta.url), 'utf8'),
)
// Look across the sill in both directions, with the garden door in
// different positions. A moving leaf cannot be a permanent occluder.
if (!process.argv[2]) {
  // Include the narrow strips where a view through a doorway becomes
  // a view from inside. The first pose is frame 581 of the 60 fps tour.
  fixture['front-sill'] = [
    [1.199796, 1.211052, -0.151285],
    [1.350364, 1.128189, -1.136406],
    76.54838,
    15.75,
    0.9681,
  ]
  fixture['terrace-sill'] = [[2.4, 3.5, -1.93], [2.26, 3.53, -2.8], 76, 15.75, 1]
  fixture['back-sill'] = [[2.7, 1.31, -3.27], [1.531, 1, -2.4], 76, 15.75, 1, 1]
  fixture['window-sill'] = [[3.497, 1.304, -1.26], [2.42, 1.18, -1.4], 76, 15.75, 1]
  const through = {
    threshold: [[2.89, 1.285, -2.723], [2.81, 1.107, -4.58], 67, 15, 1],
    wide: [[1.477, 1.439, -0.741], [2.047, 1.19, -2.855], 66, 15.75, 1],
    outside: [[2.915, 1.168, -5.82], [2.514, 1.193, -3.386], 54, 15.75],
    night: [[2.915, 1.168, -5.82], [2.514, 1.193, -3.386], 54, 20.33],
    doorway: [[2.426, 1.344, -1.595], [2.847, 1.062, -3.34], 64, 16, 1],
    rear: [[7.47, 3.08, -7.93], [2.554, 1.56, -2.56], 33, 13.66],
    day: [[1.77, 1.4, -7.74], [1.86, 1.32, -3.3], 39, 9.33],
    insideNight: [[1.29, 1.187, -0.904], [1.892, 1.203, -3.071], 69, 20.5, 1],
    garden: [[2.775, 1.637, -4.905], [2.286, 1.039, -1.947], 61, 15.45, 1],
    gardenWindow: [[1.123, 1.407, -2.269], [0.675, 1.61, -3.366], 56, 14, 1],
    aisle: [[2.514, 1.214, -2.526], [2.76, 0.867, -3.9], 66, 13, 1],
    crossing: [[2.851, 1.276, -3.739], [2.491, 1.065, -2.554], 76, 15, 1],
    fromBlooms: [[1.981, 0.935, -4.453], [2.848, 1.368, -3.291], 75, 15, 1],
    porch: [[3.006, 1.035, -4.898], [1.682, 1.015, -3.644], 74.4, 15, 1],
    backLight: [[2.376, 1.872, -4.468], [1.89, 1.35, -3.514], 63, 20.42, 1],
  }
  for (const [name, view] of Object.entries(through))
    for (const progress of [0, 0.48, 1])
      fixture['garden-' + name + '-' + progress] = [...view.slice(0, 4), view[4] || 0, progress]
  fixture['garden-stop'] = [3, 'garden', 10.66]
}
let total = 0,
  failures = 0
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-crashpad-for-testing', '--enable-gpu'],
})
const p = await browser.newPage({ viewport: { width: 874, height: 562 } })
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 500))
})
try {
  await p.goto(process.env.SITE || 'http://127.0.0.1:5267/?test')
  await p.waitForFunction(() => window.ready)
  for (const [key, view] of Object.entries(fixture)) {
    const difference = await p.evaluate((b) => {
      const r = window.renderer,
        g = r.gl.getContext(),
        n = g.drawingBufferWidth,
        h = g.drawingBufferHeight
      function display(side) {
        if (!window.cull) {
          window.cull = r.openings
          window.lists = r.coverage
        }
        if (side === 2) {
          for (let i = 0; i < r.meshes.length; i++) window.lists[i]?.restore(r.meshes[i].geometry)
        }
        r.coverage = side === 2 ? [] : window.lists
        r.openings =
          side === 2
            ? {
                update() {},
                visible() {
                  return true
                },
                village: true,
              }
            : window.cull
        if (typeof b[0] === 'number') window.view(...b)
        else {
          if (b.length === 6) {
            const cast = window.cast
            cast.gardenOpen = b[5] > 0.5
            cast.gardenSwing = b[5]
            cast.update(0, b[4])
            r.dirty = true
          }
          window.place(...b)
        }
        const v = new Uint8Array(n * h * 4)
        g.readPixels(0, 0, n, h, g.RGBA, g.UNSIGNED_BYTE, v)
        return v
      }
      const x = display(2),
        y = display(0)
      let total = 0,
        k = 0,
        peak = 0
      for (let i = 0; i < x.length; i += 4) {
        const a = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]))
        if (a > 15) k++
        total += a
        peak = Math.max(peak, a)
      }
      return { total, k, peak }
    }, view)
    total++
    if (difference.total) {
      console.log(key, difference)
      failures++
    }
  }
  console.log(total - failures, 'of', total, 'views matched pixel for pixel.')
  if (failures) process.exitCode = 1
} finally {
  await browser.close()
}
