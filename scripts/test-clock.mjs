import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = process.env.WEBKIT
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--disable-crashpad-for-testing'] })
const failures = []
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => failures.push(String(e)))
  await page.goto((process.env.SITE || pathToFileURL('dist/index.html').href) + '?studio')
  await page.waitForFunction(() => window.ready)
  await page.evaluate(() => document.fonts.ready)
  const variations = (values) => Math.max(...values) - Math.min(...values)
  async function drag(selector, title) {
    const input = page.locator(selector + ' input').first()
    await input.waitFor({ state: 'visible', timeout: 4000 })
    const box = await input.boundingBox()
    const y = box.y + box.height / 2
    const positions = [
      0, 0.015, 0.04, 0.063, 0.24, 0.25, 0.29, 0.39, 0.4125, 0.42, 0.46, 0.49, 0.5, 0.54, 0.55, 0.67, 0.77,
      0.78, 0.9, 0.917, 0.93, 0.99, 1,
    ]
    const rects = [],
      values = []
    await page.mouse.move(box.x + 1, y)
    await page.mouse.down()
    for (const f of positions) {
      await page.mouse.move(box.x + 1 + f * (box.width - 2), y)
      const { bounds, value } = await input.evaluate(async (el) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const bounds = [el, el.parentElement, el.parentElement.parentElement].flatMap((x) => {
          const { x: left, y: top, width, height } = x.getBoundingClientRect()
          return [left, top, width, height]
        })
        return { bounds, value: el.valueAsNumber }
      })
      rects.push(bounds)
      values.push(value)
    }
    await page.mouse.up()
    const delta = Math.max(...rects[0].map((_, i) => variations(rects.map((r) => r[i]))))
    const range = await input.evaluate((el) => [+el.min, +el.max])
    console.log(title, 'max shift', delta, 'px, range', Math.min(...values), Math.max(...values))
    if (delta > 0.1) failures.push(title + ' layout shifted by ' + delta + 'px')
    if (values.some((v, i) => i > 0 && v < values[i - 1])) failures.push(title + ' reversed during drag')
    if (values[0] !== range[0] || values.at(-1) !== range[1]) failures.push(title + ' did not reach both ends')
  }
  for (const [width, height] of [
    [1366, 819],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(400)
    await drag('.time.plate .track', width + ' clock')
    await page.getByRole('button', { name: 'Set time of day' }).first().click()
    await page.waitForTimeout(400)
    await drag('.wide.time .track', width + ' time settings')
    await drag('.expose .track', width + ' brightness')
    await page.keyboard.press('Escape')
  }
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
