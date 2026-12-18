import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const url = (process.env.SITE || pathToFileURL(resolve('dist/index.html')).href) + '?studio'
const b = await chromium.launch({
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
  scale = +(process.env.D || 2)
const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
p.on('console', (msg) => {
  if (['error', 'warning'].includes(msg.type())) console.log(msg.type(), msg.text().slice(0, 350))
})
p.on('pageerror', (e) => console.log('page failure', e))
const presented = []
// Measured intervals, FPS, median ms, 95th percentile ms, gaps over 41 ms.
function stats(frames) {
  if (frames.length < 2) return null
  const times = frames
    .slice(1)
    .map((v, i) => v - frames[i])
    .filter((d) => d > 0.01)
    .sort((a, b) => a - b)
  const avg = times.reduce((sum, v) => sum + v, 0) / times.length
  const percentile = (pct) => +times[Math.floor(pct * (times.length - 1))]?.toFixed(1)
  return [
    times.length,
    +(1000 / avg).toFixed(1),
    percentile(0.5),
    percentile(0.95),
    times.filter((t) => t > 41).length,
  ]
}
try {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 23000 })
  await p.waitForFunction(() => window.ready, undefined, { timeout: 17000 })
  const settings = JSON.parse(process.argv[2] || '{}')
  console.log(
    await p.evaluate((opt) => {
      const s = window.shop,
        r = window.renderer
      if (opt.width) {
        s.cap = (opt.width * opt.width * innerHeight) / innerWidth
        s.resize()
      }
      if (opt.lock) s.trial = 3
      if (opt.samples !== undefined) {
        r.frame.samples = opt.samples
        r.frame.dispose()
      }
      if (opt.ao !== undefined) r.aoEnabled = opt.ao
      if (opt.side !== undefined) {
        r.opaque.side = opt.side
        r.opaque.needsUpdate = true
      }
      if (opt.hour !== undefined) s.setHour(opt.hour)
      if (opt.quality) s.quality(opt.quality)
      const g = r.gl.getContext()
      return [
        r.info,
        g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        [innerWidth, innerHeight, devicePixelRatio],
        r.frame.width,
        r.frame.samples,
      ]
    }, settings),
  )
  const client = await p.context().newCDPSession(p)
  if (!settings.noCast) {
    client.on('Page.screencastFrame', (event) => {
      void client.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {})
      presented.push(event.metadata.timestamp * 1000)
    })
    await client.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 24,
      maxWidth: 384,
      maxHeight: 256,
      everyNthFrame: 1,
    })
  }
  await p.waitForTimeout(1400)
  for (const mode of settings.modes || [
    'orbit',
    'enter',
    'walk',
    'clock',
    'compare',
    'garden',
    'return',
    'studio',
    'clay',
    'balcony',
    'cross',
    'leave',
    'orbit',
  ]) {
    const first = presented.length
    const r = await p.evaluate(
      async ([mode, span]) => {
        const s = window.shop,
          d = s.director,
          r = s.renderer
        if (mode === 'enter') {
          d.enter()
        }
        if (mode === 'walk') {
          d.keys.add('ArrowLeft')
          d.keys.add('KeyS')
        }
        if (mode === 'orbit') {
          d.keys.add('ArrowRight')
        }
        if (mode === 'compare') {
          s.show('compare')
          d.keys.add('ArrowRight')
        }
        if (mode === 'garden') d.go('garden')
        if (mode === 'return') d.go('till')
        if (mode === 'studio') d.go('studio')
        if (mode === 'balcony') d.go('balcony')
        if (mode === 'cross') d.go('studio')
        if (mode === 'leave') d.leave()
        if (mode === 'clay') {
          s.openCraft()
          s.editPot({ shape: 1, finish: 2, motif: 1 })
        }
        if (mode === 'clock') {
          s.playDay()
        }
        return new Promise((done) => {
          const values = []
          function loop(now) {
            values.push(now)
            if (mode === 'compare') s.set({ split: 0.5 + 0.45 * Math.sin((now - values[0]) * 0.0022) })
            if (mode === 'clay') s.cast.turnWheel(0.061)
            if (now - values[0] < span) requestAnimationFrame(loop)
            else {
              if (mode === 'clock') s.playDay()
              if (mode === 'compare') s.close()
              if (mode === 'clay') s.close()
              d.keys.clear()
              done({ values, state: [r.frame.width, r.frame.height, r.info.triangles, r.info.draws] })
            }
          }
          requestAnimationFrame(loop)
        })
      },
      [mode, mode === 'enter' ? 2810 : mode === 'garden' || mode === 'return' ? 3580 : settings.span || 3160],
    )
    const shown = presented.slice(first + 1)
    console.log(
      JSON.stringify({
        mode,
        pixels: r.state,
        raf: stats(r.values.slice(3)),
        presented: stats(shown.slice(2)),
      }),
    )
  }
  if (!settings.noCast) await client.send('Page.stopScreencast')
} finally {
  await b.close()
}
