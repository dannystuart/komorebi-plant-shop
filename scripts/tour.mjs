// Render the same model, materials, camera rig and interactions as the game.
// A deterministic clock makes the output independent of encoding speed.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { soundtrack } from './score.mjs'
const capture = process.argv[2] || 'proof'
const blush = capture === 'blush',
  checkSign = capture === 'check-sign',
  movie = capture === 'film' || blush,
  gallery = capture === 'gallery'
const folder = '.checks/' + capture
const title = blush ? 'A day at Komorebi - Blush' : 'A day at Komorebi'
mkdirSync(folder, { recursive: true })
const width = +(process.env.W || (movie || checkSign ? 1920 : gallery ? 3072 : 832))
const height = +(process.env.H || (movie || checkSign ? 1080 : gallery ? 1920 : 468))
const fps = +(process.env.FPS || 60),
  duration = 60
const url = (process.env.SITE || pathToFileURL(resolve('dist/index.html')).href) + '?studio'

function rig({ width, height, opening }) {
  const s = window.shop,
    d = s.director,
    r = s.renderer,
    cast = s.cast,
    fx = s.breeze
  cancelAnimationFrame(s.frame)
  d.resize(width, height)
  r.resize(width, height, 1)
  s.state.playing = false
  cast.time = 0
  fx.time = 0
  // Use the shop's own afternoon palette. Fade the opening paper out
  // with the studio backdrop as the camera passes through the doorway.
  const { uLo, uHi } = r.params
  let paper
  if (opening) {
    const original = r.paper
    r.paper = opening
    r.setSun(15.75)
    paper = [uLo.value.clone(), uHi.value.clone()]
    r.paper = original
  }
  const V = (x, y, z) => d.cam.position.clone().set(x, y, z)
  const sum = (a, b, t) => a + (b - a) * t
  const clamp = (t) => Math.max(0, Math.min(1, t))
  const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
  const slide = (a, b, t) =>
    V(...a)
      .lerp(V(...b), t)
      .toArray()
  const street = (turn, down, span, target = [1.53, 2.205, -1.74]) => ({ aim: V(...target), turn, down, span })
  const look = (from, to, fov, inside = 1) => {
    const eye = V(...from),
      dir = eye.clone().sub(V(...to))
    return {
      eye,
      fov,
      turn: Math.atan2(dir.x, dir.z),
      down: Math.atan2(dir.y, Math.hypot(dir.x, dir.z)),
      inside,
      part: inside && eye.y < 2.66 ? 1 : 0,
      loft: inside && eye.y >= 2.66 ? 1 : 0,
    }
  }
  const entry = look([1.331, 1.21, -0.428], [1.688, 1.032, -2.47], 79.4)
  const start = street(-0.593, 0.218, 7.83)
  const closeTo = (x, y, z) =>
    r.model.things
      .filter((t) => t.kind === 'plant')
      .sort(
        (a, b) => V(...a.anchor).distanceToSquared(V(x, y, z)) - V(...b.anchor).distanceToSquared(V(x, y, z)),
      )[0]
  const plant = closeTo(0.45, 0.932, -1.375)
  const barrel = closeTo(0.935, 2.689, -0.821)
  // Use the same smooth walk and door as the game, retimed for the film.
  d.reduced = false
  d.lens = look([1.493, 1.183, -1.386], [1.458, 1.026, -2.404], 42)
  d.walkAisle('garden')
  const follow = d.travel.at
  d.travel = undefined
  cast.gardenOpen = false
  const pose = (frame, hour) => {
    d.lens = frame
    d.apply()
    r.setSun(hour, frame.inside)
  }
  function paint(t, dt, touching = false) {
    const f = d.lens
    if (t > 26.84 && t < 31.62) dt = Math.min(dt, t - 26.84)
    cast.time = t - dt
    cast.update(dt, f.part, f.loft)
    s.wheel.update(dt)
    s.wheel.relight(cast.spindle)
    fx.update(t, d.cam, f.inside, r.params.uDay.value)
    if (touching) r.dirty = true
    r.render(d.cam, t)
  }
  const pulse = (key, age, where, size = 0.96) => {
    const item = cast.get(key)
    cast.pulse[item.id] = age
    if (where) {
      fx.time = age
      fx.celebrate(V(...where), d.cam, size, true)
    }
  }
  let last = -1,
    changed = 0
  window.shoot = (t) => {
    const dt = last < 0 ? 0 : t - last
    const crosses = (a) => t >= a && last < a
    const step = (a, b) => clamp((t - a) / (b - a))
    const ease = (a, b) => smooth(step(a, b))
    let hour = 15.75
    let frame
    if (t < 5.5) {
      const u = step(0, 5.5),
        k = 0.25 * u + 0.75 * smooth(u)
      frame = d.streetFrame(
        street(sum(-1.041, start.turn, k), sum(0.341, start.down, k), sum(8.553, start.span, k)),
      )
    } else if (t < 10) {
      frame = d.approachFront(start, (t - 5.5) / 4.5, entry)
    } else if (t < 12.6) {
      const v = ease(10, 12.93)
      frame = look(
        slide([1.331, 1.21, -0.428], [1.463, 1.178, -0.713], v),
        slide([1.688, 1.032, -2.47], [2.087, 1.017, -2.1], v),
        sum(79.4, 64.5, v),
      )
    } else if (t < 17.4) {
      const v = step(12.6, 17.4)
      frame = look(
        slide([1.469, 1.232, -0.857], [1.779, 1.11, -1.586], v),
        slide([2.806, 0.941, -1.417], [2.782, 0.949, -1.294], v),
        sum(42, 38.4, v),
      )
    } else if (t < 21.4) {
      const v = step(17.4, 21.4)
      frame = look(
        slide([1.849, 1.155, -1.726], [1.631, 1.208, -1.072], v),
        slide([0.393, 1.133, -1.397], [0.397, 1.1, -1.331], v),
        sum(46.5, 42, v),
      )
    } else if (t < 25.5) {
      const v = step(21.4, 25.5)
      frame = look(
        slide([1.776, 1.175, -1.048], [1.493, 1.183, -1.386], v),
        slide([1.492, 1.076, -2.394], [1.458, 1.026, -2.404], v),
        sum(43, 42, v),
      )
    } else if (t < 31.62) {
      const k = step(25.5, 31.62)
      frame = follow(k)
      const turn = smooth((k - 0.503) / 0.439)
      frame.turn = sum(sum(0.035, -0.18, smooth(k * 3.08)), 2.2738, turn)
      frame.down += 0.105 * Math.sin(Math.PI * turn)
      cast.gardenOpen = t > 26.84
      cast.gardenSwing = clamp((t - dt - 26.84) / 0.77)
    } else if (t < 34.5) {
      const k = step(31.62, 34.5)
      frame = look(
        slide([2.704, 0.718, -4.819], [2.429, 0.49, -4.841], k),
        slide([1.295, 0.396, -3.997], [1.623, 0.319, -3.974], k),
        sum(48, 41, k),
      )
      cast.gardenOpen = true
      cast.gardenSwing = 1
    } else if (t < 39) {
      const v = step(34.5, 39)
      frame = look(
        slide([2.835, 3.552, -2.615], [2.49, 3.596, -2.453], v),
        slide([0.156, 3.454, -2.612], [0.701, 3.442, -2.827], v),
        sum(43.75, 46.5, v),
      )
    } else if (t < 44.4) {
      const v = step(39, 44.4)
      frame = look(
        slide([1.257, 3.562, -2.663], [1.131, 3.536, -2.544], v),
        [0.482, 3.421, -2.599],
        sum(29.5, 32.6, v),
      )
      hour = 15.75 + 0.86 * ease(40.88, 44.4)
    } else if (t < 47.4) {
      const k = step(44.4, 47.4)
      hour = 16.61 + 1.796 * ease(44.4, 47.4)
      frame = look(
        slide([5.14, 5.113, 3.33], [4.084, 4.26, 2.968], k),
        slide([2.87, 3.631, -0.817], [2.066, 3.658, -0.803], k),
        sum(34, 40, k),
        0,
      )
    } else if (t < 51.9) {
      const v = step(47.4, 51.9)
      frame = d.streetFrame(
        street(sum(-0.98, -0.622, v), sum(0.247, 0.153, v), sum(2.576, 1.914, v), [3.916, 0.4, 2.735]),
      )
      hour = 18.406 + 0.692 * ease(47.4, 51.9)
    } else {
      const v = step(51.9, 59.55)
      // Follow the light from the rear porch and shutters to the front.
      // The centre, elevation and lens stay fixed as Sumi passes the camera.
      frame = d.streetFrame(street(sum(2.47, -0.81, smooth(v)), 0.251, 8.44))
      hour = 19.09 + 2.1 * ease(51.9, 58.1)
    }
    pose(frame, hour)
    if (paper && t < 10) {
      const strength = 1 - smooth((frame.inside - 0.33) / (0.962 - 0.33))
      uLo.value.lerp(paper[0], strength)
      uHi.value.lerp(paper[1], strength)
    }
    if (crosses(0.823)) pulse('sumi', 0.823, [3.6, 1.175, 2.4], 1.19)
    if (crosses(2.342)) {
      fx.blossom = 2.342
      pulse('cherry', 2.342)
    }
    if (crosses(14.72)) pulse('mochi', 14.72, [2.928, 1.116, -1.155], 0.929)
    if (crosses(18.774))
      pulse(plant.key, 18.774, [plant.anchor[0] + 0.052, plant.anchor[1] + 0.28, plant.anchor[2]], 0.974)
    if (crosses(21.917)) pulse('maneki', 21.917, [1.708, 1.209, -2.345], 0.83)
    if (crosses(23.324)) pulse('till', 23.324)
    if (crosses(32.645)) pulse('kinoko', 32.645, [1.826, 0.391, -3.996], 0.735)
    if (crosses(45.083)) pulse(barrel.key, 45.083, [0.932, 3.951, -0.79], 0.828)
    if (crosses(35.5)) {
      pulse('copper', 35.5)
      fx.pouring = 35.5
      pulse('pine', 36.919)
    }
    if (crosses(39.484)) {
      s.wheel.change({ shape: 1, finish: 0, motif: 0 })
      cast.turnWheel((2 * Math.PI) / 3)
    }
    if (crosses(40.666)) {
      s.wheel.change({ shape: 1, finish: 2, motif: 1 })
      cast.turnWheel((4 * Math.PI) / 3)
    }
    if (crosses(42.294)) {
      s.wheel.change({ shape: 1, finish: 5, motif: 0 })
      cast.turnWheel((2 * Math.PI) / 3)
    }
    if (crosses(47.4)) {
      s.flower.show(cast.get('clay'))
      d.souvenir = true
      fx.lure = true
      r.params.uKeepsake.value = 1
    }
    if (crosses(48.423)) pulse('sumi', 48.423, [3.612, 1.106, 2.4], 1.05)
    if (crosses(56.29)) {
      pulse('cherry', 56.29)
      fx.blossom = 56.29
    }
    if (t < 2.55 || (t > 56.29 && t < 58.19)) changed = t + 0.024
    paint(
      t,
      dt,
      t <= changed ||
        (t > 18.5 && t < 20.2) ||
        (t > 23.31 && t < 25.5) ||
        (t > 32.625 && t < 33.915) ||
        (t > 45 && t < 46.9) ||
        (t > 35.45 && t < 38.47) ||
        (t > 39.48 && t < 40.66) ||
        (t > 48.42 && t < 50.2),
    )
    last = t
  }
  window.still = ({
    street: out,
    eye,
    at,
    fov,
    hour = 15.75,
    inside = 1,
    t = 5,
    seed = null,
    open = false,
  }) => {
    cast.gardenOpen = open
    cast.gardenSwing = Number(open)
    cast.pulse.fill(-500)
    const lens = out ? d.streetFrame(street(...out)) : look(eye, at, fov, inside)
    pose(lens, hour)
    if (seed) seed.forEach(([id, age]) => pulse(id, t - age))
    paint(t, 0.016, true)
  }
  return {
    triangles: r.model.triangles,
    lampCount: r.model.lamps.length,
    hdr: r.info.hdr,
    baked: r.info.cache,
    plant: plant.name,
    anchor: plant.anchor,
  }
}

const stills = {
  Komorebi: { street: [-0.81, 0.2355, 8.48], t: 10.182 },
  'The cherry garden': { street: [-2.312, 0.238, 8.49], hour: 8.333, t: 5.9 },
  'The back door': { street: [2.335, 0.245, 8.63], hour: 15.85, t: 5.923 },
  'The side street': { street: [0.816, 0.237, 8.45], hour: 15.95, t: 5.11 },
  'The plant shop': { eye: [1.331, 1.21, -0.428], at: [1.688, 1.032, -2.47], fov: 76, t: 12.455 },
  'The pottery table': { eye: [1.529, 1.201, -1.166], at: [2.844, 0.943, -1.365], fov: 43.94, hour: 14.21 },
  'The workshop': { eye: [2.81, 3.544, -2.615], at: [0.144, 3.48, -2.596], fov: 44.6, hour: 16.31 },
  'The plant shelves': { eye: [1.786, 1.247, -1.552], at: [0.378, 1.114, -1.227], fov: 59.27, hour: 16.74 },
  'A little good luck': {
    eye: [1.988, 1.123, -1.392],
    at: [1.742, 1.03, -2.341],
    fov: 39.4,
    hour: 15.9,
    t: 2.936,
    seed: [['maneki', 0.491]],
  },
  'Lantern hour': { street: [-0.676, 0.222, 8.27], hour: 19.38, t: 4.254 },
  'On the balcony': {
    eye: [5.13, 5.36, 3.518],
    at: [2.77, 3.676, -0.773],
    fov: 29.74,
    hour: 16.233,
    inside: 0,
  },
  'Cherry blossom': { eye: [-10, 4, 2], at: [-0.876, 2.147, -4.018], fov: 18.74, hour: 15.75, inside: 0 },
  'Petal detail': { eye: [-2.209, 5.006, -5.271], at: [-1.436, 2.53, -4.38], fov: 34, hour: 15.82, inside: 0 },
  'Beneath the parasol': {
    eye: [1.599, 3.159, -0.929],
    at: [3.209, 3.794, -0.833],
    fov: 53,
    hour: 16.166,
    inside: 1,
  },
  'Pine by the till': {
    eye: [1.347, 1.524, -1.938],
    at: [0.829, 1.235, -3.071],
    fov: 34,
    hour: 13.83,
    inside: 1,
  },
  'Japanese maple': {
    eye: [6.101, 1.814, -7.87],
    at: [3.745, 0.777, -4.412],
    fov: 30.67,
    hour: 12.77,
    inside: 0,
  },
  'The garden bonsai': {
    eye: [3.207, 1.407, -6.292],
    at: [1.216, 0.994, -4.149],
    fov: 44.94,
    hour: 11.71,
    inside: 0,
  },
  'The cedar blinds': {
    eye: [7.78, 2.243, 0.154],
    at: [3.72, 1.29, -1.485],
    fov: 32.3,
    hour: 15.75,
    inside: 0,
  },
  'Garden door closed': { eye: [1.668, 1.381, -0.964], at: [2.167, 1.076, -2.731], fov: 67, hour: 15.75 },
  'Garden door open': {
    eye: [1.668, 1.381, -0.964],
    at: [2.167, 1.076, -2.731],
    fov: 67,
    hour: 15.75,
    open: true,
  },
  'Back garden': {
    eye: [3.014, 1.074, -4.923],
    at: [1.726, 0.857, -3.562],
    fov: 76.87,
    hour: 16.91,
    open: true,
  },
  'Porch light': {
    eye: [2.418, 1.148, -5.995],
    at: [1.994, 1.046, -3.359],
    fov: 56.9,
    hour: 19.79,
    open: true,
  },
  'Wax and blossom': { eye: [2.194, 3.944, -0.233], at: [0.763, 3.528, -0.776], fov: 44, hour: 12.11 },
  'The paper lantern': {
    eye: [-0.341, 1.76, 1.65],
    at: [0.354, 1.666, 0.272],
    fov: 41,
    hour: 16.31,
    inside: 0,
  },
  'At the corner': { eye: [5.566, 1.938, 2.155], at: [3.775, 0.832, 0.159], fov: 42, hour: 15.5, inside: 0 },
  'By the window': { eye: [2.091, 1.125, -0.545], at: [2.768, 1.012, -1.415], fov: 53, hour: 16.94 },
}
// Use the live palette, model and typeface. Keep the exact same pose and
// sun position in every tile so only the chosen background changes.
function getPalette() {
  const s = window.shop,
    original = s.state.paper
  const entries = Array.from(document.querySelectorAll('#papers .swatches button'), (button) => {
    button.click()
    return { name: button.title, paper: s.state.paper }
  })
  s.choosePaper(original)
  return entries
}
async function paperPrint(entries) {
  if (entries.length !== 6) throw new Error('Missing background choices')
  const width = 1024,
    height = 742
  const print = document.createElement('canvas')
  print.width = width * 3
  print.height = height * 2
  const ctx = print.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  await document.fonts.load('850 30px Nunito')
  ctx.font = '850 30px Nunito'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#203d34'
  const s = window.shop,
    r = s.renderer
  s.director.resize(width * 2, height * 2)
  r.resize(width * 2, height * 2)
  entries.forEach(({ name, paper }, i) => {
    r.paper = paper
    window.still({ street: [-0.81, 0.2355, 8.69], t: 10.182 })
    const x = width * (i % 3),
      y = height * Math.floor(i / 3)
    ctx.drawImage(s.canvas, x, y, width, height)
    ctx.fillText(name, x + 0.5 * width, y + height - 39)
  })
  return print.toDataURL('image/png').split(',')[1]
}
// A single outlier can fill a large square once the glow filter runs.
// Check the source before downsampling or display clipping hides its cause.
function checkLettering() {
  const r = window.shop.renderer
  const { width, height } = r.frame
  const samples = new Uint16Array(width * height * 4)
  let peak = 0
  for (const frame of [48, 356, 2705, 2741, 2753, 3284, 3310, 3311, 3349, 3391, 3474, 3504]) {
    window.shoot(frame / 60)
    r.gl.readRenderTargetPixels(r.frame, 0, 0, width, height, samples)
    if (r.gl.getContext().getError()) throw Error('Could not read the lit scene')
    let top = 0
    for (let i = 0; i < samples.length; i += 4) {
      top = Math.max(top, samples[i] & 0x7fff, samples[i + 1] & 0x7fff, samples[i + 2] & 0x7fff)
    }
    // Positive half floats sort by their unsigned bits. 0x5800 is 128,
    // well above the brightest lamp and below all infinities and NaNs.
    if (top === 0 || top >= 0x5800) throw Error('Invalid highlight in film frame ' + frame)
    peak = Math.max(peak, (1 + (top & 1023) / 1024) * 2 ** ((top >> 10) - 15))
  }
  return peak
}
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--disable-crashpad-for-testing',
    '--enable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const p = await browser.newPage({ viewport: { width, height } })
const errors = []
p.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text().slice(0, 600))
    errors.push(m.text())
  }
})
p.on('pageerror', (e) => {
  console.error(e.message)
  errors.push(e.message)
})
async function savePng(name, label) {
  const data = await p.evaluate(
    ([name, label]) => {
      if (typeof name === 'string') window.still(label)
      else window.shoot(name)
      return window.shop.canvas.toDataURL('image/png').split(',')[1]
    },
    [name, label],
  )
  writeFileSync(folder + '/' + String(name) + '.png', Buffer.from(data, 'base64'))
}
try {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await p.waitForFunction(() => window.ready)
  const colours = gallery || blush || checkSign ? await p.evaluate(getPalette) : []
  const opening = blush || checkSign ? colours.find((c) => c.name === 'Blush')?.paper : undefined
  if ((blush || checkSign) && !opening) throw Error('Blush is missing from the shop palette')
  const state = await p.evaluate(rig, { width, height, opening })
  console.log(state)
  if (!state.baked || !state.hdr) throw Error('High quality rendering is unavailable')
  if (movie || capture === 'sound') {
    const quietTrees = blush || (capture === 'sound' && process.argv[3] === 'blush')
    const audio = await soundtrack(p, duration, { treeSounds: !quietTrees })
    writeFileSync(folder + '/spring.f32', audio)
  }
  if (checkSign) {
    const peak = await p.evaluate(checkLettering)
    console.log('Opening, balcony and night turn passed. Peak half-float value', peak)
  } else if (capture === 'sound') console.log('Wrote stereo preview')
  else if (movie) {
    const stream = spawn(
      'ffmpeg',
      [
        '-nostdin',
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'mjpeg',
        '-framerate',
        String(fps),
        '-i',
        'pipe:0',
        '-f',
        'f32le',
        '-ar',
        '44100',
        '-ac',
        '2',
        '-i',
        folder + '/spring.f32',
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-af',
        'volume=8.2dB,alimiter=limit=0.89:level=0:latency=1,afade=t=out:st=58.1:d=1.9',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:v',
        'libx264',
        '-threads',
        '4',
        '-preset',
        'fast',
        '-crf',
        '15',
        '-movflags',
        '+faststart',
        folder + '/' + title + '.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const end = once(stream, 'close')
    for (let k = 0; k < Math.round(fps * duration); k++) {
      if (errors.length) throw Error(errors[0])
      const image = await p.evaluate((t) => {
        window.shoot(t)
        return window.shop.canvas.toDataURL('image/jpeg', 0.978).split(',')[1]
      }, k / fps)
      if (!stream.stdin.write(Buffer.from(image, 'base64'))) await once(stream.stdin, 'drain')
      if (k % (2 * fps) === 0) console.log('Rendered', k / fps, 'of', duration, 'seconds')
    }
    stream.stdin.end()
    const [status] = await end
    if (status !== 0) throw Error('Video encoding failed')
  } else if (gallery || capture === 'contact') {
    for (const [name, view] of Object.entries(stills)) {
      if (!process.env.ONLY || name === process.env.ONLY) await savePng(name, view)
    }
    if (gallery && (!process.env.ONLY || process.env.ONLY === 'Background colours')) {
      const sheet = await p.evaluate(paperPrint, colours)
      writeFileSync(folder + '/Background colours.png', Buffer.from(sheet, 'base64'))
    }
  } else {
    const preview = process.env.LIST
      ? JSON.parse(process.env.LIST)
      : [
          0, 1.4, 3.7, 5.41, 6.75, 7.5, 8.14, 8.85, 9.24, 9.64, 10.11, 12.4, 12.66, 14.91, 17.36, 17.52, 18.966,
          21.24, 21.51, 22.146, 23.656, 25.35, 25.6, 26.36, 26.82, 27.09, 27.25, 27.499, 28.26, 28.88, 29.2,
          29.6, 30.37, 31.35, 31.765, 32.85, 34.28, 34.61, 36.344, 38.85, 39.11, 40.23, 41.677, 44.252, 44.52,
          45.32, 46.7, 47.43, 48.78, 51.89, 52.18, 54.523, 56.581, 58, 59.95,
        ]
    for (const t of preview) await savePng(t)
  }
  if (errors.length) throw Error(errors[0])
} finally {
  await browser.close()
}
