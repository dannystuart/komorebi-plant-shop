import { fireflyGlaze } from '../world/wheel'
import { Vector3 } from 'three'
import { rearZ } from '../world/plan'
import { pots } from '../world/pottery'
import { clamp, V } from '../world/clay'
import { Director, type Stop } from './camera'
import { Reactions, type Touch } from './motion'
import { GardenSounds } from './garden-sounds'
import { Showcase } from './showcase'
import { Breeze } from './petals'
import { Favourite } from './favourite'
import { friends, Journal, type Panel, type PotKey } from './journal'
import { Painter } from './renderer'
import { Controls } from './controls'
import { firstPot, validDesign, type Design } from '../world/wheel'
import { Wheel } from './throw'

const twilight = (h: number) => h < 6.4 || h > 18.6
export class Shop extends Journal {
  director = new Director()
  breeze: Breeze
  sound = new GardenSounds()
  booth: Showcase
  flower: Favourite
  wheel: Wheel
  private waitingForWheel = false
  private unveil = false
  cast: Reactions
  renderer: Painter
  input: Controls
  canvas: HTMLCanvasElement
  running = false
  frame = 0
  last = 0
  time = 0
  modeBefore: Panel = null
  private cycle = 15.75
  private lamps = 1
  private width = 1
  private height = 1
  private scale = 1
  private quiet = false
  private slow = 0
  private trial = 0
  private cap = 2073600
  private seatTime = -10
  private lightStamp = 0
  private catchMotion = 0
  private accelerated = false
  private lastShade = 0
  private lastTouch = -1
  private shot = false
  private still = false
  private freshUntil = 1.55
  private driftAt = 0
  private previousHover = 0
  private previousView = this.state
  private lastSound = 0
  onError?: (e: unknown) => void
  constructor(canvas: HTMLCanvasElement, renderer: Painter) {
    super()
    this.canvas = canvas
    this.renderer = renderer
    this.cast = new Reactions(renderer)
    this.breeze = new Breeze(renderer)
    this.booth = new Showcase(renderer)
    this.flower = new Favourite(renderer)
    this.wheel = new Wheel(renderer)
    this.wheel.change(this.state.made || firstPot, true)
    this.director.onMode = (inside, stop, busy) => {
      // Reduced motion can land on a new view without a travel frame.
      this.wake()
      this.set({ inside, stop, busy })
      this.input.hide()
    }
    this.director.openGarden = () => {
      if (!this.cast.gardenOpen) {
        this.cast.gardenOpen = true
        this.sound.play('door')
      }
    }
    this.input = new Controls(this)
    this.quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.director.reduced = this.cast.reduced = this.breeze.reduced = this.quiet
    this.flower.show(this.state.displayed ? this.cast.get(this.state.displayed) : undefined)
    this.cap = window.matchMedia('(pointer:coarse)').matches ? 1470000 : 2073600
    this.resize()
    this.cycle = this.state.hour
    this.computeSun(true)
  }
  start() {
    if (this.running) return
    this.input.bind()
    this.running = true
    this.draw(1 / 60)
    if (!document.hidden) this.frame = requestAnimationFrame(this.loop)
    this.set({ ready: true })
  }
  visibility() {
    cancelAnimationFrame(this.frame)
    this.last = 0
    this.sound.pause(document.hidden)
    if (this.running && !document.hidden) {
      this.wake()
      this.frame = requestAnimationFrame(this.loop)
    }
  }
  private wake() {
    this.still = false
    this.freshUntil = this.time + 1.45
  }
  private loop = (stamp: number) => {
    if (!this.running) return
    try {
      const raw = this.last ? (stamp - this.last) / 1000 : 1 / 60
      this.last = stamp
      if (document.hidden) return
      if (!this.still) this.budget(raw)
      this.draw(clamp(raw, 0.00011, 0.059))
      this.frame = requestAnimationFrame(this.loop)
    } catch (e) {
      this.running = false
      this.onError?.(e)
    }
  }
  private budget(dt: number) {
    // Adjust pixel density only under sustained pressure. Never swap the
    // models or move the camera to a lower-detail replacement.
    if (
      this.state.quality !== 'auto' ||
      this.booth.item ||
      this.trial >= 3 ||
      this.time < this.seatTime + 1.34 ||
      this.time < 1.6 ||
      dt > 0.103
    )
      return
    // A mix of short and long frames can average 42–48 fps without
    // tripping a long-frame counter. Integrate the excess time instead.
    // Ignore isolated stalls and recover on a string of good frames.
    this.slow = Math.max(0, this.slow + Math.min(dt, 0.045) - 1 / 52)
    const { width, height, samples } = this.renderer.frame
    const pixels = width * height
    const canScale = this.scale > 0.85 && pixels > 1100000
    if (this.slow > 0.155 && (canScale || samples > 2)) {
      this.slow = 0
      this.trial++
      // Prefer two samples at a crisp resolution to repeatedly shrinking
      // the scene. The photo path always uses full sampling.
      if (canScale) this.cap = Math.max(1080000, Math.min(1360000, pixels * 0.82))
      this.seatTime = this.time
      this.resize()
    }
  }
  resize = () => {
    this.wake()
    const w = (this.width = Math.max(1, window.innerWidth)),
      h = (this.height = Math.max(1, window.innerHeight))
    this.set({ narrow: w < 740, fullscreen: !!document.fullscreenElement })
    const budget = this.state.quality === 'full' ? 5650000 : this.state.quality === 'light' ? 1130000 : this.cap
    this.scale = Math.min(
      window.devicePixelRatio || 1,
      Math.sqrt(budget / (w * h)),
      this.renderer.gl.capabilities.maxTextureSize / Math.max(w, h),
    )
    this.director.souvenir = !!this.state.displayed
    this.director.resize(w, h)
    const fast = this.state.quality === 'light' || (this.state.quality === 'auto' && this.trial > 0)
    this.renderer.resize(w, h, this.scale, fast ? 2 : 4)
    this.input?.hide()
  }
  quality(value: 'auto' | 'full' | 'light') {
    this.set({ quality: value })
    if (value === 'auto') {
      this.trial = this.slow = 0
      this.cap = window.matchMedia('(pointer:coarse)').matches ? 1470000 : 2073600
    }
    this.resize()
  }
  get cam() {
    return this.booth.item ? this.booth.camera : this.director.cam
  }
  get locked() {
    return this.state.busy || !this.running
  }
  get browsing() {
    return !this.state.panel || this.state.panel === 'photo' || this.state.panel === 'compare'
  }
  private computeSun(force = false) {
    if (this.booth.item) return
    const r = this.renderer,
      inside = this.director.lens.inside
    if (
      force ||
      r.paper !== this.state.paper ||
      Math.abs(r.hour - this.cycle) > 0.0001 ||
      Math.abs(r.inside - inside) > 0.0001
    ) {
      r.paper = this.state.paper
      r.setSun(this.cycle, inside)
      this.lamps = r.params.uLamps.value
    }
    r.params.uLampLevel.value = this.cast.lightLevel
    r.params.uLamps.value = this.lamps * (0.4 + 0.6 * this.cast.lightLevel)
    const comparing = this.state.panel === 'compare'
    r.params.uBounce.value = comparing || this.state.bounce ? 1 : 0
    r.params.uDivide.value = comparing ? r.frame.width * this.state.split : -1
    r.mix.material.uniforms.compensation.value = 2 ** (this.state.brightness / 100)
  }
  setHour(v: number, manual = true) {
    const hour = clamp(v, 0, 23 + 59 / 60)
    this.cycle = hour
    this.set(manual ? { hour, playing: false } : { hour })
  }
  compareLight() {
    this.set({ bounce: !this.state.bounce })
    this.computeSun()
    if (!this.state.panel)
      this.message(this.state.bounce ? 'Bounced light on' : 'Bounced light off', 'sun', 1400)
  }
  playDay() {
    const enabled = !this.state.playing
    this.set({ playing: enabled })
    if (enabled) this.message('A day in three minutes', 'sun', 2000)
  }
  // Keep the complete model while moving. Once settled, hold its lit colours
  // and depth, then draw only the breeze. Check the controls on every display
  // tick so the first pixel of a drag never waits for the slower breeze clock.
  private atRest(moved: boolean) {
    const s = this.state,
      last = this.previousView,
      r = this.renderer,
      b = this.booth,
      c = this.cast
    this.previousView = s
    const viewingPot =
      b.item &&
      (c.time - c.pulse[b.item.id] < 1.33 ||
        Math.abs(b.turn - b.yaw) + Math.abs(b.tilt - b.pitch) + Math.abs(b.zoom - b.scale) > 0.00005)
    const changes =
      moved ||
      viewingPot ||
      s.busy ||
      (s.playing && !b.item) ||
      (r.dirty && !b.item) ||
      this.catchMotion > 0 ||
      c.hover !== this.previousHover ||
      Math.abs(c.spinGoal - c.spindle) > 0.0001 ||
      s.panel !== last.panel ||
      s.item !== last.item ||
      s.paper !== last.paper ||
      s.hour !== last.hour ||
      s.brightness !== last.brightness ||
      s.split !== last.split ||
      s.bounce !== last.bounce ||
      s.draft !== last.draft ||
      s.coins !== last.coins ||
      s.displayed !== last.displayed ||
      s.mutedLight !== last.mutedLight ||
      Math.abs(Number(c.gardenOpen) - c.gardenSwing) > 0.0001
    this.previousHover = c.hover
    if (changes) this.wake()
    // Finish a blink before holding this pose.
    return this.time >= this.freshUntil && (this.quiet || Math.abs(Math.sin((c.time + 1.29) * 0.914)) > 0.14)
  }
  private drift() {
    const r = this.renderer,
      inside = this.director.lens.inside,
      day = r.params.uDay.value
    if (this.time - this.lastSound > 0.2) {
      this.sound.update(inside, day)
      this.lastSound = this.time
    }
    if (this.quiet || this.booth.item || (inside > 0.991 && day <= 0.243) || this.time < this.driftAt - 0.002)
      return
    this.driftAt = Math.max(this.time, this.driftAt + 1 / 30)
    this.breeze.update(this.time, this.cam, inside, day)
    this.breeze.driftOver(r, this.cam)
  }
  draw(dt: number) {
    this.time += dt
    this.breeze.time = this.time
    if (this.state.playing && !this.booth.item) {
      this.cycle = (this.cycle + dt * (24 / 180)) % 24
      if (Math.abs(this.state.hour - this.cycle) > 0.0166) this.set({ hour: this.cycle })
    }
    this.director.gardenClear = this.cast.gardenOpen && this.cast.gardenSwing > 0.956
    const moved = this.director.update(dt)
    if (!this.locked && this.waitingForWheel) {
      this.waitingForWheel = false
      this.openCraft()
    }
    if (!this.locked && this.unveil) {
      this.unveil = false
      this.message('Your pot is beside Sumi', 'heart', 2600)
      this.breeze.celebrate(new Vector3(4.119, 0.296, 2.931), this.cam, 1.285, true, true)
      this.sound.play('buy')
    }
    if (moved) this.input.hide()
    this.input.checkHover()
    const rest = this.atRest(moved)
    if (rest && this.still) {
      this.drift()
      return
    }
    this.wheel.update(dt)
    const inside = this.director.lens.inside
    if (this.booth.item) this.booth.update(dt, this.width, this.height)
    this.cast.update(dt, this.director.lens.part, this.director.lens.loft)
    this.renderer.mix.material.uniforms.veil.value = this.director.veil
    this.wheel.relight(this.cast.spindle)
    this.computeSun()
    const r = this.renderer,
      s = r.params.uDay.value
    this.breeze.lure =
      this.state.displayed === 'clay' && this.state.made?.finish === fireflyGlaze && !this.booth.item
    r.params.uKeepsake.value = this.breeze.lure ? 1 : 0
    this.breeze.update(this.time, this.cam, inside, s)
    if (this.booth.item) this.breeze.falling.visible = false
    this.sound.update(inside, s)
    if (!this.booth.item && this.catchMotion > this.time && this.time - this.lastShade > 0.056) {
      r.dirty = true
      this.lastShade = this.time
    }
    if (this.catchMotion > 0 && this.catchMotion <= this.time) {
      r.dirty = true
      this.catchMotion = 0
    }
    this.still = rest
    if (rest && !this.quiet && !this.booth.item && (inside < 0.992 || s > 0.243)) {
      this.breeze.capture(r, this.cam, this.time)
      this.breeze.driftOver(r, this.cam)
      this.driftAt = this.time + 1 / 30
    } else r.render(this.cam, this.time)
  }
  pick(x: number, y: number) {
    const c = this.director
    const result = this.cast.pick(c.cam, x, y, c.inside)
    const pot = this.flower.pick(c.cam, x, y)
    if (pot && (!result || pot.distance < result.distance)) return pot
    return result
  }
  describe(hit: Touch | null) {
    if (hit?.floor) {
      if (this.director.cam.position.z < rearZ && hit.point.z >= rearZ) return 'Back to shop'
      if (this.director.cam.position.z >= rearZ && hit.point.z < rearZ) return 'Back garden'
      return 'Walk here'
    }
    if (!hit?.thing) return ''
    const t = hit.thing
    if (t.kind === 'gardenDoor') return this.cast.gardenOpen ? 'Close garden door' : 'Open garden door'
    if (t.kind === 'shop') return this.state.inside ? 'Step outside' : 'Enter shop'
    if (t.key === 'clay' && !this.state.inside) return 'Your pot · Edit'
    if (t.kind === 'upstairs')
      return this.state.stop === 'studio' || this.state.stop === 'wheel'
        ? 'Step onto balcony'
        : 'Visit workshop'
    if (t.kind === 'special') return t.name + ' · View pot'
    if (t.kind === 'friend' && !this.state.found.includes(t.key)) return 'Who’s there?'
    return t.name
  }
  focus(hit: Touch | null) {
    if (!hit) return
    const t = hit.thing
    if (t?.kind === 'shop') return
    this.director.focus(
      hit.point,
      t?.kind === 'plant' || t?.kind === 'bonsai' || t?.kind === 'friend' ? t.size : 0,
    )
  }
  touch(hit: Touch | null, x: number) {
    if (!hit || this.locked) return
    this.wake()
    if (this.state.panel === 'photo' || this.state.panel === 'compare') {
      this.focus(hit)
      return
    }
    if (hit.floor) {
      this.director.stepTo(hit.point)
      this.sound.play('step')
      return
    }
    const t = hit.thing
    if (!t) return
    const p = hit.point.clone(),
      b = this.breeze,
      c = this.cam
    if (t.kind === 'wheel' || t.kind === 'glazes') {
      this.openCraft()
      return
    }
    if (t.kind === 'upstairs') {
      this.go(
        this.director.lens.eye.y > 2.65 && this.director.inside && this.director.lens.eye.z < -1.856
          ? 'balcony'
          : 'studio',
      )
      return
    }
    if (t.kind === 'shop') {
      this.changeRoom()
      return
    }
    if (t.kind === 'special') {
      this.openPot(t.key as PotKey)
      return
    }
    if (t.kind === 'gardenDoor') {
      const move = () => {
        this.cast.trigger(t)
        this.sound.play('door', x)
        this.input.hide()
      }
      if (this.cast.gardenOpen) this.director.clearDoor(move)
      else move()
      return
    }
    this.cast.trigger(t)
    this.catchMotion = this.time + 1.331
    const award = (amount: number, friend = false) => this.reward(t.key, amount, friend)
    const note = (
      label: string,
      value: number,
      emote: 'heart' | 'bell' | 'lamp' | 'flower' | 'coin' = 'flower',
    ) => {
      const text = value ? label + '   +' + value : label
      this.message(text, value ? 'coin' : emote, value ? 2070 : 1520)
    }
    if (t.kind === 'watering') {
      this.breeze.pouring = this.time
      this.cast.pulse[this.cast.get('pine').id] = this.cast.time + 1.419
      this.catchMotion = this.time + 2.654
      this.sound.play('water', x)
      note('A drink for the jade', award(4), 'heart')
    } else if (t.kind === 'plant' || t.kind === 'bonsai') {
      const value = award(3)
      b.celebrate(p, c, 0.956, true)
      this.sound.play('touch', x)
      if (value || this.state.narrow) note(t.name, value, 'heart')
    } else if (t.kind === 'blossom') {
      this.sound.play('shake', x)
      b.shake()
      note('Cherry blossom', award(5))
    } else if (t.kind === 'keeper') {
      this.sound.play('sumi', x)
      b.celebrate(V(t.anchor).add(new Vector3(0, 1.423, 0)), c, 1.13)
      const n = award(5)
      if (n) note('Sumi says hello', n, 'heart')
      else
        this.message(
          [
            twilight(this.cycle) ? 'Sumi is watching the lanterns' : 'Sumi loves the sunshine',
            'Psst… listen for a rooftop chirp',
            'Sumi is on garden duty',
            'Where did that little snail go?',
          ][Math.floor(this.time) % 4],
          'heart',
          2140,
        )
    } else if (t.kind === 'friend') {
      const v = award(10, true),
        entry = friends.find((f) => f.key === t.key)!
      this.sound.play('friend', x)
      b.celebrate(p, c, 1.29, true, true)
      if (v && this.state.found.length === 3) {
        this.message('Firefly glaze unlocked!   +10', 'coin', 3400)
      } else note((v ? 'Found ' : 'Hello, ') + entry.label, v, 'heart')
    } else if (t.kind === 'lucky') {
      const v = award(6)
      this.sound.play('bell')
      b.celebrate(p, c, 1.14, true)
      note('A little good luck', v, 'heart')
    } else if (t.kind === 'drawer') {
      this.sound.play('till', x)
      b.celebrate(this.cast.place(t).add(new Vector3(0.018, 0.092, 0.257)), c, 0.953, false)
      this.catchMotion = this.time + 1.921
      note('Ching! Spare change', award(5), 'bell')
    } else if (t.kind === 'switch') {
      this.sound.play('lamp')
      this.set({ mutedLight: this.cast.dim < 0.5 })
      this.message(this.state.mutedLight ? 'Soft lamplight' : 'Bright lamplight', 'lamp')
    } else if (t.kind === 'lantern') {
      this.sound.play('bell', x)
      const night = twilight(this.cycle)
      this.setHour(night ? 15.75 : 19.668)
      this.message(night ? 'Afternoon sun' : 'Lantern hour', 'lamp')
      b.celebrate(p, c, 1, false)
    } else if (t.kind === 'fan') {
      this.sound.play('fan', x)
      b.shake()
      const bird = this.cast.get('tori')
      this.cast.trigger(bird)
      this.message(this.state.found.includes('tori') ? 'Chibi felt that!' : 'Was that a chirp?', 'flower')
    } else if (t.kind === 'bell') {
      this.sound.play('bell', x)
      b.celebrate(p, c, 0.991, false)
      if (t.key === 'door-chime') note('Summer wind chime', award(3), 'bell')
      else {
        this.cast.trigger(this.cast.get('sumi'))
        note('Sumi heard the bell', award(3), 'bell')
      }
    }
  }
  show(panel: Panel) {
    if (this.locked) return
    const previous = this.state.panel
    if (this.booth.item && panel !== 'item') this.closePot()
    if (previous === 'craft') {
      this.wheel.change(this.state.made || firstPot, true)
      this.director.composing = false
      this.cast.spinGoal = 0
      this.flower.mesh.visible = this.flower.cast.visible = !!this.state.displayed
      this.renderer.dirty = true
      this.director.go('studio')
    }
    this.input.cancel()
    this.clear()
    this.set({ panel: panel === previous ? null : panel, split: 0.5 })
  }
  close() {
    if (this.state.panel === 'item') {
      this.closePot()
      return
    }
    this.show(null)
  }
  changeRoom() {
    if (this.locked) return
    this.show(null)
    this.sound.play('door')
    if (this.director.inside) this.director.leave()
    else this.director.enter()
  }
  cycleView(which: number) {
    if (this.locked) return
    this.input.hide()
    this.director.cycle(which)
  }
  go(stop: Stop) {
    if (this.locked) return
    this.show(null)
    this.sound.play(this.director.inside ? 'step' : 'door')
    this.director.go(stop)
  }
  openCraft() {
    if (this.locked) return
    if (!this.director.inside || this.director.walk.z > -1.856 || this.director.walk.y < 2.69) {
      this.waitingForWheel = true
      this.go('studio')
      return
    }
    this.show(null)
    const draft = this.state.made || firstPot
    this.set({ panel: 'craft', draft })
    this.director.composing = true
    this.director.go('wheel')
    this.wheel.change(draft, true)
    this.flower.mesh.visible = this.flower.cast.visible = false
    this.sound.play('wheel')
    this.cast.turnWheel(this.quiet ? 0 : (2 * Math.PI) / 3)
  }
  editPot(patch: Partial<Design>) {
    if (this.state.panel !== 'craft') return
    const draft = { ...this.state.draft, ...patch }
    if (!validDesign(draft) || (draft.finish === fireflyGlaze && this.state.found.length !== 3)) return
    this.wheel.change(draft, this.quiet)
    this.set({ draft })
    if (patch.shape !== undefined || patch.motif !== undefined) {
      if (!this.quiet) this.cast.turnWheel((2 * Math.PI) / 3)
      this.sound.play('wheel')
    } else this.sound.play('tap')
  }
  finishPot(outdoor = false) {
    if (this.state.panel !== 'craft') return
    const { draft, displayed } = this.state
    this.remember({ made: draft, displayed: outdoor ? 'clay' : displayed === 'clay' ? null : displayed })
    this.show(null)
    this.flower.show(this.state.displayed ? this.cast.get(this.state.displayed) : undefined)
    this.resize()
    if (outdoor) {
      this.unveil = true
      this.director.leave()
    } else {
      this.sound.play('buy')
      this.breeze.celebrate(new Vector3(0.524, 3.516, -2.6), this.cam, 1.35, true, true)
      this.message('Your pot is on the wheel', 'heart', 2200)
    }
  }
  displayClay() {
    if (!this.state.made || this.locked) return
    const display = this.state.displayed !== 'clay'
    this.remember({ displayed: display ? 'clay' : null })
    this.flower.show(display ? this.cast.get('clay') : undefined)
    this.resize()
    this.show(null)
    this.sound.play('lamp')
    if (display) {
      this.unveil = true
      if (this.director.inside) this.director.leave()
      else this.director.reset()
    } else this.message('Your pot is on the wheel', 'heart')
  }
  openPot(key: PotKey) {
    if (this.locked) return
    this.modeBefore = this.state.panel === 'bag' ? 'bag' : null
    this.input.cancel()
    this.clear()
    this.sound.play('touch')
    this.flower.mesh.visible = false
    this.flower.muted = true
    this.breeze.bursts.length = 0
    this.booth.show(this.cast.get(key))
    this.renderer.mix.material.uniforms.compensation.value = 1
    this.set({ panel: 'item', item: key })
  }
  changePot(step: number) {
    const i = pots.findIndex((p) => p.key === this.state.item)
    if (i === -1) return
    const next = pots[(i + pots.length + step) % pots.length]
    this.booth.show(this.cast.get(next.key))
    this.set({ item: next.key })
    this.breeze.bursts.length = 0
    this.clear()
    this.sound.play('tap')
  }
  closePot() {
    this.booth.hide()
    this.breeze.bursts.length = 0
    this.input.cancel()
    this.set({ panel: this.modeBefore, item: null })
    this.resize()
    this.flower.muted = false
    this.flower.mesh.visible = !!this.state.displayed
    this.computeSun(true)
  }
  buy() {
    const { item, coins, owned } = this.state
    const p = pots.find((o) => o.key === item)
    if (!p || owned.includes(p.key) || p.cost > coins) return
    this.remember({ coins: coins - p.cost, owned: [...owned, p.key], displayed: p.key })
    this.flower.show(this.cast.get(p.key))
    this.flower.mesh.visible = false
    this.sound.play('buy')
    this.cast.trigger(this.cast.get(p.key))
    this.breeze.celebrate(
      V(this.cast.get(p.key).anchor).add(new Vector3(0, 0.236, 0)),
      this.cam,
      2.025,
      true,
      true,
    )
    this.message(owned.length === 3 ? 'You collected all four pots!' : p.name + ' is yours', 'bag', 2500)
  }
  display() {
    const { item, displayed, owned } = this.state
    if (!item || !owned.includes(item)) return
    const key = displayed === item ? null : item
    this.remember({ displayed: key })
    this.flower.show(key ? this.cast.get(key) : undefined)
    this.flower.mesh.visible = false
    this.sound.play('lamp')
    this.message(key ? 'On display beside Sumi' : 'Tucked into your bag', 'bag')
  }
  revealFavourite() {
    this.closePot()
    this.show(null)
    if (this.director.inside) this.director.leave()
    else this.director.reset()
  }
  toggleSound() {
    try {
      this.set({ sound: this.sound.toggle() })
    } catch {
      this.message('Sound is unavailable in this browser', 'bell')
    }
  }
  async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      this.set({ fullscreen: !!document.fullscreenElement })
    } catch {
      this.message('Full screen is unavailable in this browser', 'cam')
    }
  }
  photograph(hdr = false) {
    if (this.shot || this.locked) return
    this.computeSun()
    this.wake()
    this.shot = true
    this.sound.play('camera')
    const r = this.renderer
    const samples = r.frame.samples
    const maxDim = clamp(
      r.gl.capabilities.maxTextureSize,
      1024,
      Math.min(3072, Math.sqrt(6610000 * Math.max(this.width / this.height, this.height / this.width))),
    )
    const s = maxDim / Math.max(this.width, this.height)
    const title =
      'Komorebi – ' +
      (this.booth.item?.name ||
        (this.state.inside ? (this.director.walk.y > 2.65 ? 'Workshop' : 'Shop') : 'Garden'))
    try {
      r.resize(this.width, this.height, s)
      r.render(this.cam, this.time)
      const save = (blob: Blob | null) => {
        if (!blob) {
          this.message('The camera couldn’t save this view', 'cam')
          return
        }
        const link = document.createElement('a')
        link.download = title + (hdr ? '.exr' : '.png')
        link.href = URL.createObjectURL(blob)
        document.body.append(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
        this.message(hdr ? 'HDR photo saved' : 'Photo taken', 'cam', 1740)
      }
      if (hdr) save(r.linearPhoto())
      else this.canvas.toBlob(save, 'image/png')
    } catch (error) {
      console.warn(error)
      this.message('The camera couldn’t save this view', 'cam')
    } finally {
      r.resize(this.width, this.height, this.scale, samples)
      r.render(this.cam, this.time)
      this.shot = false
    }
  }
  destroy() {
    this.running = false
    cancelAnimationFrame(this.frame)
    this.input.dispose()
    this.sound.dispose()
    this.breeze.dispose()
    this.flower.dispose()
    this.renderer.dispose()
  }
}
