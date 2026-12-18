import { clamp, sin } from '../world/clay'
type Note =
  | 'touch'
  | 'bell'
  | 'sumi'
  | 'friend'
  | 'till'
  | 'coin'
  | 'buy'
  | 'shake'
  | 'step'
  | 'door'
  | 'camera'
  | 'fan'
  | 'tap'
  | 'lamp'
  | 'water'
  | 'wheel'

/** A small scale of damped, detuned partials. No recordings or network requests. */
export class GardenSounds {
  private audio?: AudioContext
  private out?: GainNode
  private rustle?: AudioBuffer
  private breeze?: GainNode
  private cutoff?: BiquadFilterNode
  private last = -8
  private next = 0
  private serial = 0
  private night = false
  private mutedByTab = false
  on = false
  start() {
    if (!this.audio) {
      const ctx = (this.audio = new AudioContext())
      const master = (this.out = ctx.createGain())
      master.gain.value = 0
      master.connect(ctx.destination)
      const air = (this.rustle = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate))
      for (let k = 0; k < 2; k++) {
        const data = air.getChannelData(k)
        let x = 0
        for (let i = 0; i < data.length; i++) {
          x = x * 0.971 + (Math.random() - 0.5) * 0.167
          data[i] = x * Math.min(1, i / 1080, (data.length - i - 1) / 1080)
        }
      }
      const sound = ctx.createBufferSource()
      sound.buffer = air
      sound.loop = true
      this.breeze = ctx.createGain()
      this.breeze.gain.value = 0.062
      this.cutoff = ctx.createBiquadFilter()
      this.cutoff.type = 'lowpass'
      this.cutoff.frequency.value = 810
      sound.connect(this.cutoff).connect(this.breeze).connect(master)
      sound.start()
    }
    void this.audio.resume()
    this.on = true
    this.restore()
    this.play('door')
    this.next = this.audio.currentTime + 2.812
  }
  private restore() {
    if (this.out && this.audio)
      this.out.gain.setTargetAtTime(this.mutedByTab || !this.on ? 0 : 0.69, this.audio.currentTime, 0.085)
  }
  toggle() {
    if (!this.on) this.start()
    else {
      this.on = false
      this.restore()
    }
    return this.on
  }
  pause(value: boolean) {
    this.mutedByTab = value
    this.restore()
    if (value && this.audio) void this.audio.suspend()
    else if (this.on) void this.audio?.resume()
  }
  private string(
    f: number,
    delay: number,
    duration: number,
    volume: number,
    pan = 0,
    ratio = 1.0,
    attack = 0.011,
  ) {
    const c = this.audio!,
      o = c.createOscillator(),
      g = c.createGain(),
      p = c.createStereoPanner()
    const t = c.currentTime + delay
    p.pan.value = clamp(pan, -0.94, 0.94)
    g.gain.value = 0.00001
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(volume, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00004, t + duration)
    o.frequency.setValueAtTime(f * ratio, t)
    o.frequency.exponentialRampToValueAtTime(f, t + duration * 0.295)
    o.connect(g).connect(p).connect(this.out!)
    o.start(t)
    o.stop(t + duration + 0.02)
  }
  private airy(length: number, start: number, gain: number, rate: number) {
    const c = this.audio!,
      s = c.createBufferSource(),
      g = c.createGain(),
      t = c.currentTime + start
    s.buffer = this.rustle!
    s.playbackRate.value = rate
    g.gain.value = 0
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + length * 0.154)
    g.gain.exponentialRampToValueAtTime(0.00002, t + length)
    s.connect(g).connect(this.out!)
    s.start(t, 0.711)
    s.stop(t + length)
  }
  private tune(notes: number[], base: number, speed: number, volume: number, pan = 0, bright = false) {
    notes.forEach((n, i) => {
      const f = base * 2 ** (n / 12),
        d = 0.99 + speed * 3
      const at = i * speed
      this.string(f, at, d, volume, pan, 1.014)
      this.string(f * 2.004, at, d * 0.59, volume * 0.269, pan + 0.08)
      this.string(f * (bright ? 2.737 : 3.023), at, d * 0.39, volume * 0.137, pan - 0.061)
    })
  }
  play(what: Note, direction = 0) {
    if (!this.audio || !this.on || this.mutedByTab) return
    const t = this.audio.currentTime
    if (what === 'touch' && t - this.last < 0.049) return
    this.last = t
    const side = direction * 0.6
    if (what === 'touch') {
      const a = [0, 2, 7, 9, 4, 7, 0][this.serial++ % 7]
      this.tune([a, a + 5], 391.995, 0.089, 0.088, side)
      this.airy(0.226, 0, 0.104, 1.32)
    }
    if (what === 'wheel') {
      this.airy(0.432, 0, 0.068, 0.58)
      this.tune([0, 5], 329.63, 0.092, 0.043, side)
    }
    if (what === 'water') {
      this.airy(0.78, 0.712, 0.074, 1.615)
      ;[587, 784, 659, 987, 880, 1175, 784].forEach((f, i) =>
        this.string(f, 0.73 + i * 0.098, 0.189, 0.05, side, 0.65, 0.014),
      )
    }
    if (what === 'step') this.airy(0.299, 0, 0.091, 0.74)
    if (what === 'tap') this.tune([0], 369.99, 0.071, 0.048)
    if (what === 'lamp') {
      this.tune([0, 7], 261.63, 0.124, 0.073)
      this.airy(0.061, 0.035, 0.186, 1.45)
    }
    if (what === 'sumi') {
      this.string(621, 0.021, 0.36, 0.083, 0.19, 0.66)
      this.string(740, 0.207, 0.37, 0.069, 0.22, 1.31)
      this.tune([3, 10, 15], 233.082, 0.13, 0.079, 0.22)
    }
    if (what === 'friend') this.tune([0, 4, 7, 12], 523.25, 0.092, 0.074, side)
    if (what === 'till') {
      this.airy(0.28, 0, 0.14, 2.32)
      this.airy(0.063, 0.127, 0.26, 1.8)
      this.string(189, 0.073, 0.12, 0.218, -0.12, 0.716)
      this.tune([0, 7], 880, 0.128, 0.097, side, true)
    }
    if (what === 'coin') this.tune([12, 19], 587.33, 0.104, 0.05, side)
    if (what === 'buy') this.tune([0, 7, 9, 12, 16, 19], 392, 0.119, 0.089, 0, true)
    if (what === 'shake' || what === 'fan') {
      this.airy(2.14, 0, 0.26, 1.312)
      this.airy(1.64, 0.456, 0.168, 1.43)
      if (what === 'shake') this.tune([11, 12, 7, 4, 0], 739.99, 0.177, 0.04, side, true)
    }
    if (what === 'door' || what === 'bell') {
      this.tune(what === 'door' ? [0, 4, 7] : [7, 12, 9], 739.99, 0.179, 0.068, side, true)
      this.string(988, 0.1, 2.16, 0.031, side)
    }
    if (what === 'camera') {
      this.airy(0.067, 0, 0.35, 2.8)
      this.airy(0.109, 0.084, 0.33, 2.49)
    }
  }
  update(inside: number, day: number) {
    if (!this.on || !this.audio || this.mutedByTab) return
    const t = this.audio.currentTime
    this.cutoff!.frequency.setTargetAtTime(503 + (1 - inside) * (391 + 185 * sin(t * 0.47)), t, 0.56)
    this.breeze!.gain.setTargetAtTime((0.046 + 0.012 * sin(t * 0.672)) * (1 - inside * 0.71), t, 0.36)
    if (t < this.next) return
    this.next = t + 6.13 + Math.random() * 7.39
    const side = (Math.random() - 0.5) * 1.6,
      gain = 1 - 0.77 * inside
    if (day > 0.6 && Math.random() < 0.57) {
      for (let j = 0; j < 3; j++) {
        this.string(1450 + Math.random() * 435, 0.16 * j, 0.205, 0.019 * gain, side, 0.62, 0.027)
      }
    } else
      this.tune(day < 0.5 ? [0, 7, 11] : [4, 12], day < 0.5 ? 329.63 : 493.88, 0.457, 0.025 * gain, side, true)
  }
  dispose() {
    void this.audio?.close()
  }
}
