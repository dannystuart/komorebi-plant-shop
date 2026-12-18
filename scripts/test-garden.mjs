import { chromium, webkit } from 'playwright'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const url = (process.env.SITE || pathToFileURL('dist/index.html').href) + '?studio'
const touch = Boolean(process.env.M)
const width = +(process.env.W || 1312),
  height = +(process.env.H || 850)
const browser = process.env.WEBKIT
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome', args: ['--disable-crashpad-for-testing', '--enable-gpu'] })
const page = await browser.newPage({
  viewport: { width, height },
  hasTouch: touch,
  isMobile: touch,
  deviceScaleFactor: +(process.env.D || 1),
})
page.setDefaultTimeout(8500)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 1000))
})
const wait = (t) => page.waitForTimeout(t)
const tap = async (name) => {
  const control = page.getByRole('button', { name, exact: true })
  if (touch) await control.tap()
  else await control.click()
}
const snap = async (name) => {
  if (!process.env.PICS) return
  mkdirSync(process.env.PICS, { recursive: true })
  await page.screenshot({ path: process.env.PICS + '/yard-' + name + '.png' })
}
const settled = async (stop) => {
  await page.waitForFunction((k) => !window.shop.state.busy && window.shop.state.stop === k, stop)
  await wait(340)
}
const visit = async (name, stop) => {
  await tap('Choose a spot in the shop')
  await tap(name)
  await settled(stop)
}
async function door(target) {
  const p = await page.evaluate(() => {
    const s = window.shop,
      cam = s.cam
    const hit = (x, y) => {
      if (
        x < 0.04 ||
        x > 0.96 ||
        y < 0.142 ||
        y > 0.84 ||
        document.elementFromPoint(x * innerWidth, y * innerHeight) !== s.canvas
      )
        return
      const pick = s.pick(2 * x - 1, 1 - 2 * y)
      if (pick?.thing?.kind === 'gardenDoor') return [x * innerWidth, y * innerHeight]
    }
    const m = s.cast.matrices[s.cast.get('garden-door').id]
    for (const tx of [2.583, 2.823, 3.148, 3.232])
      for (const ty of [1.021, 1.299, 0.828, 0.624, 1.49, 1.75]) {
        const projected = cam.position.clone().set(tx, ty, -3.437).applyMatrix4(m).project(cam)
        const found = hit((projected.x + 1) / 2, (1 - projected.y) / 2)
        if (found) return found
      }
    for (let i = 2; i < 49; i++)
      for (const y of [0.42, 0.55, 0.26, 0.68]) {
        const found = hit(i / 50, y)
        if (found) return found
      }
  }, undefined)
  assert(p, 'A visible part of the garden door must respond')
  if (touch) await page.touchscreen.tap(...p)
  else await page.mouse.click(...p)
  await page.waitForFunction((o) => window.shop.cast.gardenSwing === Number(o), target)
  await wait(120)
  const amplitude = await page.evaluate(() => window.renderer.params.uDoorLight.value)
  assert(target ? amplitude > 0.99 : amplitude === 0)
  console.log(
    target ? 'Opened' : 'Closed',
    'from',
    await page.evaluate(() => window.shop.state.stop),
    p.map(Math.round),
  )
}
async function stepAcross(outward) {
  const p = await page.evaluate((fromShop) => {
    const s = window.shop
    for (const z of [-3.38, -3.55, -3.69, -3.27, -3.885, -3.102, -4.076, -3.009, -4.402]) {
      for (const x of [2.827, 2.694, 2.512, 3.026, 3.154]) {
        const hit = s.cam.position.clone().set(x, 0.047, z).project(s.cam)
        const px = innerWidth * (1 + hit.x) * 0.5,
          py = innerHeight * (1 - hit.y) * 0.5
        if (document.elementFromPoint(px, py) !== s.canvas) continue
        const aim = s.pick(hit.x, hit.y)
        if (aim?.floor && s.describe(aim) === (fromShop ? 'Back garden' : 'Back to shop')) return [px, py]
      }
    }
  }, outward)
  assert(p, 'The open threshold must lead through the garden door')
  if (touch) await page.touchscreen.tap(...p)
  else await page.mouse.click(...p)
  await settled(outward ? 'garden' : 'till')
  console.log('Tapping the step took us', outward ? 'out' : 'back in', p.map(Math.round))
}
try {
  await page.goto(url, { timeout: 25000 })
  await page.waitForFunction(() => window.ready, undefined, { timeout: 20000 })
  await wait(430)
  await tap('Enter shop')
  await settled('entrance')
  await snap('start')
  await door(true)
  await snap('in')
  await door(false)
  await page.evaluate(() => {
    window.path = []
    const frame = () => {
      const game = window.shop,
        { x, y, z } = game.cam.position
      if (game.state.busy) window.path.push([x, y, z, game.cast.gardenSwing])
      requestAnimationFrame(frame)
    }
    frame()
  })
  await tap('Choose a spot in the shop')
  await snap('locations')
  await tap('Back garden')
  await settled('garden')
  await snap('view')
  assert(await page.evaluate(() => window.shop.cast.gardenOpen))
  // Portrait framing looks straight at the flowers. Turn left to face the doorway.
  if (width / height < 1) {
    const dx = height * 0.522
    const drags = Math.ceil(dx / (width * 0.67))
    for (let i = 0; i < drags; i++) {
      await page.mouse.move(width * 0.16, height * 0.47)
      await page.mouse.down()
      await page.mouse.move(width * 0.16 + dx / drags, height * 0.47, { steps: 10 })
      await page.mouse.up()
    }
    await wait(420)
    await snap('turn')
  }
  await door(false)
  await snap('out')
  await door(true)
  await stepAcross(false)
  await snap('till')
  const path = await page.evaluate(() => window.path)
  const aisle = path.filter(([, , z]) => z < -2.043 && z > -2.343)
  const threshold = path.filter(([, , z]) => z > -3.585 && z < -3.204)
  console.log(path.length, 'frames,', aisle.length, 'by the till,', threshold.length, 'across the sill')
  assert(aisle.length >= 2 && aisle.every(([x]) => x > 2.241 && x < 2.618), 'Camera entered the furniture')
  assert(
    threshold.length >= 2 && threshold.every(([x, , , gate]) => gate > 0.93 && x > 2.506 && x < 3.207),
    'Camera crossed a wall or a closed door',
  )
  await visit('Doorway', 'entrance')
  await stepAcross(true)
  await tap('Step outside')
  await page.waitForFunction(() => !window.shop.state.busy && !window.shop.state.inside)
  await snap('shop')
  assert.deepEqual(errors, [])
  console.log('Garden checks passed.')
} catch (e) {
  await snap('failed')
  console.error(errors)
  throw e
} finally {
  await browser.close()
}
