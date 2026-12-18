import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const url = (process.env.SITE || pathToFileURL(resolve('dist/index.html')).href) + '?studio'
const b = process.env.WEBKIT
  ? await webkit.launch({ headless: true, timeout: 30000 })
  : await chromium.launch({
      channel: process.env.BROWSER || 'chrome',
      headless: true,
      args: [
        '--disable-crashpad-for-testing',
        '--enable-gpu',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
      ],
      timeout: 30000,
    })
const width = +(process.env.W || 1440),
  height = +(process.env.H || 900),
  scale = +(process.env.D || 1),
  touch = !!process.env.M
const shots = process.env.PICS || '.checks'
mkdirSync(shots, { recursive: true })
const p = await b.newPage({
  viewport: { width, height },
  deviceScaleFactor: scale,
  isMobile: touch,
  hasTouch: touch,
})
const errors = []
p.on('console', (msg) => {
  if (['error', 'warning'].includes(msg.type())) {
    console.log(msg.type(), msg.text().slice(0, 660))
    if (msg.type() === 'error') errors.push(msg.text())
  }
})
p.on('pageerror', (e) => {
  console.log('page failure', e)
  errors.push(e.message)
})
const wait = (ms) => p.waitForTimeout(ms),
  snapshot = async (name) => {
    if (!process.env.PICS) return
    await wait(360)
    await p.screenshot({ path: shots + '/' + name + '.png' })
  }
async function load() {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 28000 })
  await p.waitForFunction(() => window.ready, undefined, { timeout: 12000 })
  await p.evaluate(() => document.fonts.ready)
  await wait(400)
}
const get = () => p.evaluate(() => window.shop.state)
const btn = (label) => p.getByRole('button', { name: label, exact: true })
const tap = async (label) => {
  const node = btn(label)
  if (touch) await node.tap({ timeout: 4000 })
  else await node.click({ timeout: 4000 })
}
const key = async (id) => p.keyboard.press(id)
const point = async (x, y) => {
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
}
const settled = async () => {
  await p.waitForFunction(() => !window.shop.state.busy)
  await wait(310)
}
// Look directly at the pot beside Sumi using the live camera's optics.
// Check real pixels. A correct saved record alone cannot guarantee the
// garden instance uses the same glaze and linework as the workshop.
async function indigoWaves() {
  const result = await p.evaluate(() => {
    const s = window.shop,
      r = s.renderer,
      cam = s.cam.clone(),
      g = r.gl.getContext()
    const w = g.drawingBufferWidth,
      h = g.drawingBufferHeight
    cam.clearViewOffset()
    cam.position.set(1.719, 0.858, 5.331)
    cam.fov = 13.3 / Math.min(1, w / h)
    cam.near = 0.06
    cam.far = 26
    cam.lookAt(4.119, 0.136, 2.931)
    cam.updateProjectionMatrix()
    const size = Math.floor(Math.min(w, h) * 0.294)
    const read = () => {
      r.render(cam, s.time)
      const pixels = new Uint8Array(size * size * 4)
      g.readPixels(
        Math.floor((w - size) / 2),
        Math.floor((h - size) / 2),
        size,
        size,
        g.RGBA,
        g.UNSIGNED_BYTE,
        pixels,
      )
      return pixels
    }
    const before = read(),
      old = r.params.uPattern.value
    r.params.uPattern.value = 2
    const other = read()
    r.params.uPattern.value = old
    r.render(s.cam, s.time)
    let blue = 0,
      changed = 0
    for (let k = 0; k < before.length; k += 4) {
      if (before[k + 2] > before[k] + 8 && before[k + 1] > before[k] + 5) blue++
      if (Math.abs(before[k] - other[k]) > 31) changed++
    }
    return { blue: blue / (size * size), changed: changed / (size * size) }
  })
  console.log('Garden glaze', result)
  assert(
    result.blue > 0.16 && result.changed > 0.08,
    'The pot must show indigo and its painted waves in the garden',
  )
}
async function locate(target) {
  return p.evaluate((target) => {
    const s = window.shop,
      c = s.cam
    const t = s.cast.get(target)
    if (!t) return null
    const bounds = s.cast.groups[t.id]
    const base = s.cast.place(t)
    const candidates = []
    function project(v) {
      v.project(c)
      if (v.x > -1 && v.x < 1 && v.y > -1 && v.y < 1 && v.z < 1) {
        const x = Math.round(innerWidth * (v.x * 0.5 + 0.5)),
          y = Math.round(innerHeight * (0.5 - v.y * 0.5))
        if (document.elementFromPoint(x, y) === s.canvas) candidates.push([x, y])
      }
    }
    const size = Math.min(0.5, t.size)
    for (const height of [size * 1.2, 0.09, 0, 0.21, size * 1.87, 0.453, 1.498, 2.167]) {
      const v = base.clone()
      v.y += height
      project(v)
    }
    for (const group of bounds) {
      project(group.bounds.getCenter(base.clone()))
      for (let j = 0; j < group.pieces.length; j += Math.max(1, Math.floor(group.pieces.length / 41))) {
        project(group.pieces[j].box.getCenter(base.clone()))
      }
    }
    for (const [x, y] of candidates)
      for (const [dx, dy] of [
        [0, 0],
        [-3, 0],
        [3, 0],
        [0, -3],
        [0, 3],
      ]) {
        const result = s.pick(((x + dx) * 2) / innerWidth - 1, 1 - ((y + dy) * 2) / innerHeight)
        if (result?.thing?.key === target) return [x + dx, y + dy]
      }
    return null
  }, target)
}
async function hit(target) {
  const here = await locate(target)
  assert.ok(here, 'Unable to see ' + target)
  await point(...here)
  await wait(120)
  const s = await get()
  console.log(target, here, s.toast?.label || s.panel || s.busy)
  return s
}
async function visible() {
  return await p.evaluate(() => {
    const s = window.shop
    const result = []
    for (const t of s.cast.model.things) {
      if (t.kind !== 'plant' || s.state.earned.includes(t.key)) continue
      const pt = s.cast.place(t)
      pt.y += t.size
      pt.project(s.cam)
      const x = Math.round(innerWidth * (pt.x + 1) * 0.5),
        y = Math.round(innerHeight * (1 - pt.y) * 0.5)
      if (
        pt.z > 1 ||
        Math.abs(pt.x) > 0.981 ||
        Math.abs(pt.y) > 0.98 ||
        document.elementFromPoint(x, y) !== s.canvas
      )
        continue
      const h = s.pick((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
      if (h?.thing === t) result.push([t.key, x, y])
    }
    return result
  })
}
async function plants(n) {
  for (const [key, x, y] of (await visible()).slice(0, n)) {
    console.log('Tap', key, x, y)
    await point(x, y)
    await wait(135)
    assert((await get()).earned.includes(key), key + ' was not rewarded')
  }
}
async function buy(name, cost) {
  const before = await get(),
    label = 'Buy ' + name + ' ' + cost
  console.log('Purchase', name, before.coins)
  assert(before.coins >= cost)
  await tap(label)
  const after = await get()
  assert.equal(after.coins, before.coins - cost)
  assert.equal(after.displayed, name.toLowerCase())
  await snapshot('bought-' + name)
}
try {
  await load()
  const info = await p.evaluate(() => window.renderer.info)
  assert(info.cache && info.hdr)
  console.log('Loaded', info)
  await snapshot('opening')
  await tap('Turn sound on')
  assert((await get()).sound)
  await tap('Mute sounds')
  const s = await hit('sumi')
  assert.equal(s.coins, 30)
  await hit('cherry')
  await hit('snail')
  await plants(6)
  await tap('Turn left')
  await wait(1100)
  await snapshot('side')
  console.log('Rear left', await locate('tori'), await locate('kinoko'))
  await hit('tori')
  await tap('Turn left')
  await wait(1120)
  await snapshot('back')
  const found = await hit('kinoko')
  assert.equal(found.found.length, 3)
  await plants(3)
  await tap('Turn left')
  await wait(1020)
  await snapshot('right')
  await hit('front')
  await settled()
  assert((await get()).inside)
  await snapshot('inside')
  await hit('globe')
  assert((await get()).mutedLight)
  await hit('globe')
  assert.equal((await get()).mutedLight, false)
  await hit('maneki')
  await hit('till')
  await tap('Next spot')
  await wait(1040)
  await snapshot('pots')
  const first = await hit('mikan')
  assert.equal(first.item, 'mikan')
  await buy('Mikan', 25)
  await tap('Next pot')
  await buy('Mochi', 15)
  await tap('Next pot')
  await buy('Fuji', 20)
  await tap('Next pot')
  await buy('Ame', 20)
  await tap('Put in bag')
  assert.equal((await get()).displayed, null)
  await tap('Display beside Sumi')
  await tap('See it outside')
  await settled()
  await snapshot('favourite')
  await tap('My bag')
  await snapshot('bag')
  await tap('View Fuji')
  await tap('Display beside Sumi')
  await tap('See it outside')
  await settled()
  const book = await get()
  await p.reload()
  await p.waitForFunction(() => window.ready)
  await wait(340)
  const again = await get()
  assert.deepEqual(again.earned, book.earned)
  assert.deepEqual(again.owned, ['mikan', 'mochi', 'fuji', 'ame'])
  assert.equal(again.coins, book.coins)
  assert.equal(again.displayed, 'fuji')
  assert.equal(again.found.length, 3)
  await snapshot('stored')
  // Navigate the same way a visitor does and operate real scene objects.
  await hit('sign-letters')
  await settled()
  assert.equal((await get()).stop, 'studio')
  await snapshot('studio')
  if (!touch) {
    const before = await get()
    await hit('copper')
    assert.equal((await get()).coins, before.coins + 4)
    await wait(500)
    await snapshot('watering')
    await wait(1460)
  }
  await hit('clay')
  await wait(921)
  assert.equal((await get()).panel, 'craft')
  await tap('Firefly')
  assert.equal((await get()).draft.finish, 5)
  await snapshot('unlocked')
  await tap('Bowl')
  await tap('Honey')
  await tap('Snow')
  await wait(600)
  assert.deepEqual((await get()).draft, { shape: 2, finish: 4, motif: 2 })
  await snapshot('bowl')
  await tap('Cancel changes')
  await wait(1010)
  assert.equal((await get()).made, null)
  assert.equal((await get()).displayed, 'fuji')
  await hit('kiln')
  await tap('Fluted')
  await tap('Indigo')
  await tap('Waves')
  await wait(1210)
  await snapshot('thrown')
  const purse = (await get()).coins
  await tap('Display beside Sumi')
  await settled()
  const made = await get()
  assert.equal(made.displayed, 'clay')
  assert.equal(made.coins, purse)
  assert.deepEqual(made.made, { shape: 1, finish: 2, motif: 1 })
  await snapshot('gift')
  await indigoWaves()
  await p.reload()
  await p.waitForFunction(() => window.ready)
  assert.deepEqual((await get()).made, made.made)
  await indigoWaves()
  assert.equal((await get()).displayed, 'clay')
  await tap('My bag')
  await tap('View Fuji')
  await tap('Display beside Sumi')
  await tap('Back')
  assert.equal((await get()).panel, 'bag')
  assert.equal((await get()).displayed, 'fuji')
  await tap('Display beside Sumi')
  assert.equal((await get()).displayed, 'clay')
  await wait(850)
  await tap('My bag')
  await tap('Edit')
  await p.waitForFunction(() => window.shop.state.panel === 'craft')
  await wait(1110)
  assert.deepEqual((await get()).draft, made.made)
  await tap('Leave on the wheel')
  await wait(1070)
  assert.equal((await get()).displayed, null)
  await tap('Choose a spot in the shop')
  await tap('Balcony')
  await settled()
  assert.equal((await get()).stop, 'balcony')
  await snapshot('balcony')
  await tap('Previous spot')
  await settled()
  assert.equal((await get()).stop, 'studio')
  await tap('Choose a spot in the shop')
  await tap('Counter')
  await settled()
  assert.equal((await get()).stop, 'till')
  await hit('behind-counter')
  await settled()
  assert.equal((await get()).stop, 'studio')
  await tap('Step outside')
  await settled()
  assert.equal((await get()).inside, false)
  await key('l')
  assert.equal((await get()).bounce, false)
  await key('l')
  assert.equal((await get()).bounce, true)
  await tap('Set time of day')
  await tap('Night')
  assert.equal((await get()).hour, 21.3)
  await tap('Return to the view')
  await snapshot('night')
  await tap('Photo mode')
  const download = p.waitForEvent('download', { timeout: 14000 })
  await tap('Save photo')
  const png = await download
  await png.saveAs(shots + '/photo.png')
  await tap('Back to the shop')
  await tap('How to play')
  await snapshot('help')
  await key('Escape')
  assert.equal((await get()).panel, null)
  assert.equal(errors.length, 0)
  console.log('All checks passed.')
} finally {
  await b.close()
}
