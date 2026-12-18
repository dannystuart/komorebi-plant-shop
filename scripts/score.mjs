// The preview plays the shop's own responses. The accompanying miniature is
// scored separately so the interactive version can be as quiet as you like.
export async function soundtrack(page, duration, { treeSounds = true } = {}) {
  const mix = { seconds: duration, treeSounds }
  const pcm = await page.evaluate(async ({ seconds, treeSounds }) => {
    const rate = 44100,
      n = seconds * rate
    const ctx = new OfflineAudioContext(2, n, rate)
    let at = 0,
      seed = 193
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const clock = new Proxy(ctx, {
      get(target, p) {
        if (p === 'currentTime') return at
        const value = Reflect.get(target, p, target)
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
    const s = window.shop.sound
    const master = ctx.createGain(),
      hall = ctx.createConvolver(),
      wet = ctx.createGain()
    master.gain.value = 1.47
    const ir = ctx.createBuffer(2, Math.round(rate * 1.79), rate)
    for (let k = 0; k < 2; k++) {
      const data = ir.getChannelData(k)
      for (let i = 0; i < data.length; i++)
        data[i] = (random() - 0.5) * Math.min(1, i / 1200) * Math.exp((-i / rate) * 4.95)
    }
    hall.buffer = ir
    wet.gain.value = 0.198
    master.connect(hall).connect(wet).connect(ctx.destination)
    master.connect(ctx.destination)
    s.audio = clock
    s.out = ctx.createGain()
    s.out.connect(master)
    s.out.gain.value = 0.62
    const wind = (s.rustle = ctx.createBuffer(2, rate * 4, rate))
    for (let k = 0; k < 2; k++) {
      const data = wind.getChannelData(k)
      let a = 0
      for (let i = 0; i < data.length; i++) {
        a = a * 0.971 + (random() - 0.5) * 0.167
        data[i] = a * Math.min(1, i / 1080, (data.length - i - 1) / 1080)
      }
    }
    const air = ctx.createBufferSource(),
      volume = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    air.buffer = wind
    air.loop = true
    filter.type = 'lowpass'
    volume.gain.value = 0
    for (const [t, f, g] of [
      [0, 535, 0],
      [1.71, 921, 0.054],
      [6.32, 774, 0.042],
      [9.73, 482, 0.014],
      [21, 551, 0.019],
      [30, 687, 0.013],
      [35.08, 595, 0.013],
      [36.2, 875, 0.042],
      [41, 635, 0.044],
      [46.6, 702, 0.038],
      [47.92, 695, 0],
    ]) {
      volume.gain.linearRampToValueAtTime(g, t)
      filter.frequency.linearRampToValueAtTime(f, t)
    }
    air.connect(filter).connect(volume).connect(master)
    air.start(0)
    s.on = true
    for (const [time, which, pos] of [
      [0.823, 'sumi', 0.51],
      [2.342, 'shake', -0.39],
      [8.66, 'door', -0.177],
      [14.72, 'touch', 0.27],
      [18.774, 'touch', -0.023],
      [21.917, 'bell', 0.201],
      [23.324, 'till', -0.27],
      [26.84, 'door', 0.18],
      [32.645, 'touch', -0.216],
      [35.5, 'water', 0.416],
      [39.484, 'wheel', -0.105],
      [40.666, 'wheel', 0.064],
      [42.294, 'lamp', 0.137],
      [45.083, 'touch', 0.17],
      [48.423, 'sumi', 0.15],
      [56.29, 'shake', -0.31],
    ]) {
      // Leave the melody and the steady breeze exposed on both Blush tree shots.
      if (which === 'shake' && !treeSounds) continue
      at = time
      s.play(which, pos)
    }
    at = 0
    // Tea at four, 20 bars at 80 bpm. A low open fifth and a soft, slightly
    // sharp attack give the melody the sound of a thumb leaving a string.
    function pluck(t, pitch, amplitude, pan, len) {
      const f = 261.625565 * 2 ** (pitch / 12)
      s.string(f, t, len, amplitude, pan, 1.008, 0.014)
      s.string(f * 1.003, t + 0.007, len * 1.062, amplitude * 0.288, pan - 0.196, 1.003, 0.037)
      s.string(f * 2.0015, t + 0.002, len * 0.666, amplitude * 0.305, pan + 0.153, 1.01, 0.008)
      s.string(f * 3.007, t + 0.001, len * 0.493, amplitude * 0.162, pan, 1.016, 0.012)
      s.string(f * 5.027, t, len * 0.21, amplitude * 0.059, pan - 0.061, 1.01, 0.005)
    }
    const melody = [
      [
        [0, 7],
        [2.5, 9],
        [3, 12],
      ],
      [
        [1.5, 16],
        [2.5, 14],
        [3, 12],
      ],
      [
        [0, 9],
        [0.5, 12],
        [1, 7],
        [2, 2],
      ],
      [
        [1, 4],
        [1.5, 7],
        [2.5, 9],
      ],
      [
        [0, 12],
        [1, 16],
        [1.5, 19],
        [2.5, 14],
      ],
      [
        [1.25, 12],
        [2, 9],
        [3.5, 7],
      ],
      [
        [0, 4],
        [0.5, 7],
        [2, 12],
        [3, 9],
      ],
      [
        [0, 7],
        [3.5, 2],
      ],
      [
        [0, 4],
        [0.5, 7],
        [1.5, 9],
        [3, 16],
      ],
      [
        [1.5, 14],
        [2, 12],
        [2.5, 9],
        [3.5, 4],
      ],
      [
        [0, 7],
        [1, 9],
        [2.5, 7],
        [3.5, 4],
      ],
      [
        [1.5, 2],
        [2.5, 7],
        [3, 9],
      ],
      [
        [0, 12],
        [2, 16],
        [2.5, 19],
        [3, 21],
      ],
      [
        [0, 19],
        [1.5, 14],
        [2.5, 12],
        [3, 9],
      ],
      [
        [0, 7],
        [0.5, 9],
        [1, 4],
        [1.75, 2],
      ],
      [
        [0, 0],
        [0.375, 7],
        [0.75, 12],
        [1.5, 16],
      ],
    ]
    const bass = [-12, -15, -19, -17, -12, -15, -20, -19, -12, -15, -17, -19, -12, -15, -19, -12]
    // Pause on an open fifth at the door and answer a little higher on the balcony.
    melody.splice(
      9,
      0,
      [
        [0.5, 12],
        [2, 7],
        [3.5, 4],
      ],
      [
        [0, 2],
        [1.5, 4],
        [2, 7],
        [3, 9],
      ],
      [
        [0, 14],
        [1.5, 12],
        [3, 16],
      ],
    )
    bass.splice(9, 0, -12, -17, -15)
    melody.splice(15, 0, [
      [0.5, 14],
      [1.25, 19],
      [2, 21],
      [3, 16],
    ])
    bass.splice(15, 0, -12)
    for (let bar = 0; bar < melody.length; bar++) {
      const first = 0.106 + bar * 3
      const root = bass[bar]
      pluck(first, root, 0.128, -0.125, 3.296)
      pluck(first + 0.069, root + 7, 0.059, 0.152, 2.452)
      if (bar < melody.length - 1) {
        pluck(first + 1.509, root + 12, 0.061, -0.316, 2.098)
        if (bar % 2 === 0) pluck(first + 2.263, root + 7, 0.043, 0.208, 1.753)
      }
      for (const [beat, note] of melody[bar]) {
        const timing = first + 0.031 + beat * 0.75 + 0.015 * (random() - 0.5)
        const amp = (0.086 + random() * 0.014) * (note > 14 ? 0.76 : 1) * (beat % 1 ? 0.81 : 1)
        pluck(timing, note, amp, 0.15 + random() * 0.164, bar === melody.length - 1 ? 3.279 : 2.379)
      }
    }
    const result = await ctx.startRendering()
    const out = new Float32Array(n * 2)
    for (let k = 0; k < 2; k++) {
      const data = result.getChannelData(k)
      for (let i = 0; i < data.length; i++) out[i * 2 + k] = data[i]
    }
    const bytes = new Uint8Array(out.buffer)
    let text = ''
    for (let i = 0; i < bytes.length; i += 16384) text += String.fromCharCode(...bytes.subarray(i, i + 16384))
    return btoa(text)
  }, mix)
  return Buffer.from(pcm, 'base64')
}
