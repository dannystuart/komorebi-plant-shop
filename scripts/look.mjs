import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
mkdirSync('.checks/views', { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--disable-crashpad-for-testing',
    '--enable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
  timeout: 14000,
})
const [width, height, dpr] = [
  Number(process.env.W || 1450),
  Number(process.env.H || 950),
  Number(process.env.D || 1),
]
const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: dpr })
p.on('console', (msg) => {
  if (msg.type() !== 'debug') console.log(msg.type(), msg.text().slice(0, 2300))
})
p.on('pageerror', (e) => console.log('error', e))
try {
  await p.goto(process.env.SITE || 'http://127.0.0.1:5267/?test', { waitUntil: 'load', timeout: 80000 })
  await p.waitForFunction(() => window.ready, undefined, { timeout: 60000 })
  await p.evaluate(() => document.fonts.ready)
  console.log(
    await p.evaluate(() => {
      const r = window.renderer
      return [r?.info, performance.now()]
    }),
  )
  const views = JSON.parse(process.argv[2] || '{"test":[]}')
  for (const [key, view] of Object.entries(views)) {
    if (view[0] === 'inspect') await p.evaluate((x) => window.inspect(...x), view.slice(1))
    else if (typeof view[0] === 'string') await p.evaluate((x) => window.probe(...x), view)
    else if (typeof view[0] === 'number') await p.evaluate((x) => window.view(...x), view)
    else await p.evaluate((x) => window.place(...x), view)
    await p.waitForTimeout(150)
    await p.screenshot({ path: '.checks/views/' + key + '.png' })
  }
} finally {
  await b.close()
}
