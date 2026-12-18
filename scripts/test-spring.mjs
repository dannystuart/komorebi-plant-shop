import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const b = process.env.WEBKIT
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome', args: ['--disable-crashpad-for-testing', '--enable-gpu'] })
const page = await b.newPage({ viewport: { width: 1440, height: 900 } })
const url = (process.env.SITE || pathToFileURL(resolve('dist/index.html')).href) + '?studio'
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 550))
})
const press = async (name) => page.getByRole('button', { name, exact: true }).click({ timeout: 6000 })
const rest = async () => page.waitForFunction(() => window.shop?.still, null, { timeout: 7500 })
const report = async () =>
  page.evaluate(() => {
    const s = window.shop
    return {
      awake: s.cast.time,
      time: s.time,
      breeze: s.breeze.time,
      petals: s.breeze.falling.instanceMatrix.version,
      lights: s.breeze.flashes.instanceMatrix.version,
      tri: s.renderer.gl.info.render.triangles,
      err: s.renderer.gl.getContext().getError(),
    }
  })
async function orbit(width, height, pot, dir) {
  await page.setViewportSize({ width, height })
  await page.evaluate((pot) => {
    const s = window.shop,
      d = s.director
    s.set({ displayed: pot ? 'fuji' : null })
    s.flower.show(pot ? s.cast.get('fuji') : undefined)
    s.resize()
    d.reset()
    d.update(3)
    const readings = (window.samples = [])
    const v = d.cam.position.clone()
    window.active = true
    const take = () => {
      if (!window.active) return
      const {
        street: { turn, down },
        cam,
        lens,
      } = d
      const feet = v.set(3.6, -0.17, 2.4).project(cam).toArray()
      const potPos = v.set(4.119, -0.171, 2.931).project(cam).toArray()
      const centre = v.set(1.53, 2.205, -1.74).project(cam).toArray()
      readings.push({ feet, potPos, centre, turn, down, y: lens.eye.y, scale: cam.fov })
      requestAnimationFrame(take)
    }
    take()
  }, pot)
  const drags = Math.ceil((Math.max(340, Math.min(width, height)) * 1.64) / (width - 42))
  const length = (Math.max(340, Math.min(width, height)) * 1.64) / drags
  const start = dir > 0 ? 20 : width - 20
  for (let i = 0; i < drags; i++) {
    await page.mouse.move(start, height * 0.5)
    await page.mouse.down()
    const steps = Math.ceil(95 / drags)
    if (width === 1440 && pot) {
      for (let j = 1; j <= steps; j++) {
        await page.mouse.move(start + (dir * length * j) / steps, height * 0.5 + 3 * Math.sin(0.29 * j))
      }
    } else await page.mouse.move(start + dir * length, height * 0.5, { steps })
    await page.mouse.up()
  }
  await page.waitForTimeout(650)
  const rows = await page.evaluate(() => {
    window.active = false
    return window.samples
  })
  const delta = (fn) => Math.max(...rows.map(fn)) - Math.min(...rows.map(fn))
  const movement = delta((r) => r.centre[1]) * height * 0.5
  const floor = Math.max(
    ...rows.flatMap((r) => [r.feet[1], ...(pot ? [r.potPos[1]] : [])].map((y) => (1 - y) * height * 0.5)),
  )
  const margin = Math.min(
    ...rows.flatMap((r) =>
      [r.feet[0], ...(pot ? [r.potPos[0]] : [])].map((x) => (1 - Math.abs(x)) * width * 0.5),
    ),
  )
  const bar = await page.locator('.navigation').boundingBox()
  console.log(
    width,
    height,
    pot ? 'pot' : 'plain',
    'samples',
    rows.length,
    'degrees',
    Math.round((delta((r) => r.turn) * 180) / Math.PI),
    'vertical shift px',
    +movement.toFixed(5),
    'feet above controls px',
    Math.round(bar.y - floor),
    'side clearance px',
    Math.round(margin),
  )
  assert(delta((r) => r.turn) > 2 * Math.PI)
  assert(
    movement < 0.001 &&
      delta((r) => r.y) < 0.00001 &&
      delta((r) => r.down) < 0.00001 &&
      delta((r) => r.scale) < 0.00001,
  )
  assert(margin > 0 && floor < bar.y)
}
try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready)
  await rest()
  const a = await report()
  await page.waitForTimeout(850)
  const z = await report()
  assert(
    z.awake === a.awake && z.petals > a.petals && z.breeze > a.breeze + 0.6 && z.tri < 10000 && z.err === 0,
  )
  console.log('Settled garden', z)
  const pause = await page.evaluate(async () => {
    // Simulate the tab visibility signal even on headless browsers which keep
    // all their pages foregrounded. Let real display frames go by behind it.
    const s = window.shop
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    const t = s.time
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    await frames()
    const hidden = s.time - t
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
    await frames()
    return { hidden, resumed: s.time - t }
  })
  assert.equal(pause.hidden, 0)
  assert(pause.resumed > 0)
  console.log('Visibility pause and resume OK')
  for (const [width, height, pot, dir] of [
    [1440, 900, false, -1],
    [390, 844, true, 1],
    [844, 390, false, 1],
    [1440, 900, true, 1],
  ]) {
    await orbit(width, height, pot, dir)
  }
  await rest()
  const beforePitch = await page.evaluate(() => window.shop.director.street.down)
  await page.mouse.move(201, 410)
  await page.mouse.down()
  await page.mouse.move(301, 410, { steps: 5 })
  await page.mouse.move(401, 480, { steps: 5 })
  await page.mouse.up()
  await page.waitForFunction((start) => window.shop.director.street.down - start > 0.14, beforePitch, {
    timeout: 2500,
  })
  console.log('A deliberate tilt after horizontal motion stays available')
  await press('Background colour')
  for (const tone of ['Sky', 'Blush', 'Wisteria', 'Sage', 'Rice paper', 'Celadon']) {
    await press(tone)
    assert.equal(
      await page.getByRole('button', { name: tone, exact: true }).getAttribute('aria-pressed'),
      'true',
    )
    await page.waitForFunction(() => window.renderer.paper === window.shop.state.paper)
  }
  await page.getByLabel('Custom background colour').fill('#7089ab')
  await page.waitForFunction(() => window.renderer.paper === '#7089ab')
  await page.keyboard.press('Escape')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.ready)
  assert.equal(await page.evaluate(() => window.renderer.paper), '#7089ab')
  await page.evaluate(() => window.shop.setHour(22))
  await rest()
  const night = await report()
  await page.waitForTimeout(500)
  const end = await report()
  assert(
    end.awake === night.awake && end.lights > night.lights && end.breeze > night.breeze + 0.24 && end.err === 0,
  )
  const heading = await page.evaluate(() => window.shop.director.street.turn)
  await page.mouse.move(1200, 400)
  await page.mouse.down()
  await page.mouse.move(1120, 400, { steps: 3 })
  await page.mouse.up()
  // WebKit can deliver all three pointer events before the next paint.
  // Sample the actual position on that first paint.
  const firstPaint = await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => {
          const s = window.shop
          done({ still: s.still, turn: s.director.street.turn, time: s.cast.time })
        }),
      ),
  )
  assert.equal(firstPaint.still, false)
  assert(firstPaint.turn > heading && firstPaint.time > end.awake)
  console.log('Colour, persistence, fireflies and immediate wake OK')
  await page.evaluate(() => window.shop.openPot('ame'))
  await rest()
  await page.mouse.click(471, 448)
  await page.waitForFunction(() => !window.shop.still, null, { timeout: 2000 })
  assert(
    await page.evaluate(() => {
      const { cast, booth } = window.shop
      return cast.time - cast.pulse[booth.item.id] < 1.3
    }),
  )
  console.log('A tap wakes the pot on its stand')
  const load = await page.evaluate(() => {
    const s = window.shop
    s.closePot()
    s.quality('auto')
    const snapshot = () => {
      const f = s.renderer.frame
      return { trial: s.trial, width: f.width, samples: f.samples }
    }
    const normal = snapshot()
    // One late frame should leave the image alone. A sustained pattern of
    // one missed refresh in each three should trigger one adjustment.
    for (let i = 0; i < 150; ++i) s.budget(i === 12 ? 0.05 : 1 / 60)
    const occasional = snapshot()
    for (let i = 0; i < 90; ++i) s.budget(i % 3 ? 1 / 60 : 1 / 30)
    return { normal, occasional, busy: snapshot() }
  })
  assert.deepEqual(load.occasional, load.normal)
  assert.equal(load.busy.trial, 1)
  assert(load.busy.width < load.normal.width && load.busy.samples <= 2)
  await rest()
  const after = await report()
  assert(after.err === 0 && after.tri < 25000)
  console.log('Auto reacts to sustained pressure and keeps the garden at rest')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
