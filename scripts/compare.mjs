// Rephotograph two real builds with the same lens, time and playhead.
// Usage: node scripts/compare.mjs previous.html [dist/index.html]
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { makeViewer } from './viewer.mjs'

const previous = process.argv[2]
if (!previous) throw new Error('Give the earlier copy of Komorebi.html as the first argument.')
const folder = '.checks/comparison'
mkdirSync(folder, { recursive: true })
const frames = {
  cherry: [[-10, 4, 2], [-0.876, 2.147, -4.018], 18.74, 15.75],
  deck: [[5.13, 5.36, 3.518], [2.77, 3.676, -0.773], 29.74, 16.233],
  outside: [[36, 24, -70], [1.48, 2.191, -2.39], 6, 13.57],
  blinds: [[7.78, 2.243, 0.154], [3.72, 1.29, -1.485], 32.3, 10.44],
  till: [[1.331, 1.21, -0.428], [1.601, 1.025, -2.47], 67.4, 15.75, 1],
  orbit: [[-52.8, 20.25, 49.98], [1.53, 2.25, -1.74], 6.38, 15.75],
}
const w = 1440,
  h = 900,
  fps = 30,
  seconds = 7.2
const args = ['-nostdin', '-v', 'error', '-y']
const codec = [
  '-c:v',
  'libx264',
  '-preset',
  'fast',
  '-crf',
  '14',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  '+faststart',
]
async function encode(input, output, draw) {
  const child = spawn('ffmpeg', [...args, ...input, ...codec, output], { stdio: ['pipe', 'ignore', 'inherit'] })
  const exit = once(child, 'close')
  if (draw) await draw(child.stdin)
  child.stdin.end()
  if ((await exit)[0]) throw new Error('Could not encode ' + output)
}
const src = (name, ext = 'webp') =>
  'data:' +
  (ext === 'mp4' ? 'video/' : 'image/') +
  ext +
  ';base64,' +
  readFileSync(folder + '/' + name + '.' + ext).toString('base64')
async function capture(path, label) {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--disable-crashpad-for-testing', '--enable-gpu'],
  })
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await page.goto(pathToFileURL(resolve(path)).href + '?studio')
    await page.waitForFunction(() => window.ready)
    const scene = await page.evaluate(
      ({ w, h }) => {
        const { shop: s, renderer: r, cam } = window
        cancelAnimationFrame(s.frame)
        r.resize(w, h, 1)
        s.director.resize(w, h)
        window.photo = ([eye, at, fov, hour, inside = 0]) => {
          cam.position.fromArray(eye)
          cam.near = Math.max(0.017, cam.position.length() - 11)
          cam.fov = fov
          cam.aspect = w / h
          cam.lookAt(...at)
          cam.updateProjectionMatrix()
          r.setSun(hour, inside)
          s.cast.time = 0
          s.cast.pulse.fill(-500)
          s.cast.update(0, inside && eye[1] < 2.66 ? 1 : 0, inside && eye[1] >= 2.66 ? 1 : 0)
          r.dirty = true
          r.render(cam, 0)
        }
        window.turn = (time, png) => {
          const d = s.director
          d.street.turn = -0.81 + (time * Math.PI * 2) / 7.2
          d.lens = d.streetFrame()
          d.apply()
          s.cast.update(time - s.cast.time, 0, 0)
          s.breeze.update(time, cam, 0, r.params.uDay.value)
          r.render(cam, time)
          return r.gl.domElement.toDataURL(png ? 'image/png' : 'image/jpeg', 0.979).split(',')[1]
        }
        return { count: r.model.triangles, lights: r.info.cache }
      },
      { w, h },
    )
    if (!scene.lights) throw new Error('Incomplete lighting')
    console.log(label, scene)
    for (const [name, frame] of Object.entries(frames)) {
      if (process.env.STILL_ONLY && name !== process.env.STILL_ONLY) continue
      const pixels = await page.evaluate(
        ({ frame, turn }) => {
          window.photo(frame)
          return turn
            ? window.turn(0, true)
            : window.renderer.gl.domElement.toDataURL('image/png').split(',')[1]
        },
        { frame, turn: name === 'orbit' },
      )
      const image = sharp(Buffer.from(pixels, 'base64'))
      await image
        .clone()
        .png()
        .toFile(folder + '/' + name + '-' + label + '.png')
      await image
        .clone()
        .webp({ quality: 94, smartSubsample: true })
        .toFile(folder + '/' + name + '-' + label + '.webp')
      if (label === 'now')
        await image
          .resize(176, 110)
          .webp({ quality: 82 })
          .toFile(folder + '/' + name + '-thumb.webp')
    }
    if (process.env.STILL_ONLY) {
      if (errors.length) throw new Error(errors.join(' '))
      return
    }
    await page.evaluate((frame) => window.photo(frame), frames.orbit)
    await encode(
      ['-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'],
      folder + '/' + label + '.mp4',
      async (stream) => {
        for (let i = 0; i < fps * seconds; i++) {
          const data = await page.evaluate((t) => window.turn(t, false), i / fps)
          if (!stream.write(Buffer.from(data, 'base64'))) await once(stream, 'drain')
        }
      },
    )
    if (errors.length) throw new Error(errors.join(' '))
  } finally {
    await browser.close()
  }
}
if (!process.env.VIEW_ONLY) {
  if (!process.env.SKIP_FIRST) await capture(previous, 'before')
  if (process.env.FIRST_ONLY) process.exit(0)
  await capture(process.argv[3] || 'dist/index.html', 'now')
  if (!process.env.STILL_ONLY)
    await encode(
      ['-i', folder + '/before.mp4', '-i', folder + '/now.mp4', '-filter_complex', 'hstack=inputs=2'],
      folder + '/turn.mp4',
    )
}
const pairs = Object.keys(frames).map((key) => ({
  key,
  old: src(key + '-before'),
  fresh: src(key + '-now'),
  mini: src(key + '-thumb'),
}))
const font = readFileSync(
  'node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2',
).toString('base64')
writeFileSync(folder + '/Before and after.html', makeViewer({ pairs, clip: src('turn', 'mp4'), font, w, h }))
