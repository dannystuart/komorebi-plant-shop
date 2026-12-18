import type { Shop } from './shop'

type Point = {
  x: number
  y: number
  startX: number
  startY: number
  at: number
  pan: boolean
  skip: boolean
  level: number
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const bound = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const moveKeys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'ArrowRight',
  'ArrowLeft',
  'ArrowUp',
  'ArrowDown',
])
export class Controls {
  private controls = new AbortController()
  private points = new Map<number, Point>()
  private lastX = 0
  private lastY = 0
  private hoverAt = -1
  private hoverCheck = false
  private lastCheck = 0
  private focused = false
  private lastTouch = { x: 0, y: 0, at: -1, id: 0 }
  private hover?: HTMLElement | null
  private dragging = false
  constructor(readonly shop: Shop) {}
  bind() {
    const { canvas: c } = this.shop
    const opt = { signal: this.controls.signal }
    c.addEventListener('pointerdown', this.down, opt)
    c.addEventListener('pointermove', this.move, opt)
    c.addEventListener('pointerup', this.up, opt)
    c.addEventListener('pointercancel', this.remove, opt)
    c.addEventListener('pointerleave', this.leave, opt)
    c.addEventListener('lostpointercapture', this.remove, opt)
    c.addEventListener('wheel', this.wheel, { ...opt, passive: false })
    c.addEventListener('contextmenu', (e) => e.preventDefault(), opt)
    c.addEventListener('dragstart', (e) => e.preventDefault(), opt)
    window.addEventListener('keydown', this.key, opt)
    window.addEventListener('keyup', (e) => this.shop.director.keys.delete(e.code), opt)
    window.addEventListener('blur', this.cancel, opt)
    window.addEventListener('resize', this.shop.resize, opt)
    document.addEventListener('fullscreenchange', this.shop.resize, opt)
    document.addEventListener(
      'visibilitychange',
      () => {
        this.shop.visibility()
        if (document.hidden) this.cancel()
      },
      opt,
    )
  }
  get available() {
    return !this.shop.locked && (this.shop.browsing || !!this.shop.booth.item)
  }
  private position(x: number, y: number): [number, number] {
    return [(2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight]
  }
  private tap(x: number, y: number) {
    const s = this.shop
    if (s.booth.item) {
      s.cast.trigger(s.booth.item)
      s.sound.play('touch')
      return
    }
    const [u, v] = this.position(x, y)
    const hit = s.pick(u, v)
    const last = this.lastTouch
    if (
      (!hit?.thing || ['plant', 'bonsai', 'blossom', 'keeper', 'friend'].includes(hit.thing.kind)) &&
      s.time - last.at < 0.345 &&
      Math.hypot(x - last.x, y - last.y) < 16 &&
      (last.id === hit?.thing?.id || !hit?.thing) &&
      s.state.panel !== 'photo'
    ) {
      this.lastTouch.at = -1
      s.focus(hit)
    } else {
      this.lastTouch = { at: s.time, x, y, id: hit?.thing?.id ?? 0 }
      s.touch(hit, u)
    }
  }
  private down = (e: PointerEvent) => {
    const s = this.shop
    if (!this.available) {
      if (!s.locked && s.state.panel) s.close()
      return
    }
    this.hide()
    const c = s.canvas
    c.setPointerCapture(e.pointerId)
    c.focus({ preventScroll: true })
    const x = e.clientX,
      y = e.clientY
    this.points.set(e.pointerId, {
      x,
      y,
      startX: x,
      startY: y,
      at: performance.now(),
      pan: e.shiftKey || e.button === 1 || e.button === 2,
      skip: false,
      level: 0,
    })
    if (this.points.size > 1)
      for (const p of this.points.values()) {
        p.skip = true
        p.level = 0
      }
    c.style.cursor = 'grabbing'
  }
  private move = (e: PointerEvent) => {
    if (!this.available) return
    const { director: d, booth: b } = this.shop
    const p = this.points.get(e.pointerId),
      x = e.clientX,
      y = e.clientY
    if (!p) {
      if (e.pointerType === 'mouse' && this.points.size === 0 && !b.item) {
        this.lastX = x
        this.lastY = y
        this.hoverCheck = true
        this.hoverAt = this.shop.time + 0.39
        this.lift()
      }
      return
    }
    const dx = x - p.x,
      dy = y - p.y
    if (this.points.size === 2) {
      const [a, c] = Array.from(this.points.values())
      const first = distance(a, c)
      p.x = x
      p.y = y
      const second = distance(a, c)
      if (first > 5 && second > 5) {
        const ratio = bound(first / second, 0.687, 1.544)
        if (b.item) b.magnify(ratio)
        else {
          d.zoom(ratio, ...this.position((a.x + c.x) * 0.5, (a.y + c.y) * 0.5))
          d.pan(dx * 0.5, dy * 0.5)
        }
      }
      return
    }
    const tolerance = e.pointerType === 'mouse' ? 4 : 8
    if (!p.skip && Math.hypot(dx, dy) > tolerance) {
      p.skip = true
      // Absorb a few pixels of hand movement on a horizontal street turn.
      // Measure from the start so a deliberate tilt still works at any speed.
      if (!d.inside && Math.abs(dx) > 2 * Math.abs(dy)) p.level = tolerance
    }
    if (p.skip) {
      if (b.item) b.spin(dx, dy)
      else if (p.pan) d.pan(dx, dy)
      else if (p.level) {
        const tilt = (v: number) => v - bound(v, p.startY - p.level, p.startY + p.level)
        d.rotate(dx, tilt(y) - tilt(p.y))
      } else d.rotate(dx, dy)
      p.x = x
      p.y = y
    }
  }
  private up = (e: PointerEvent) => {
    const p = this.points.get(e.pointerId)
    this.remove(e)
    if (!p || p.skip || p.pan || this.points.size || !this.available) return
    this.tap(e.clientX, e.clientY)
  }
  private remove = (e: PointerEvent) => {
    this.points.delete(e.pointerId)
    if (!this.points.size) this.shop.canvas.style.cursor = this.shop.booth.item ? 'grab' : ''
  }
  private leave = () => {
    if (!this.points.size) this.hide()
  }
  private wheel = (e: WheelEvent) => {
    e.preventDefault()
    if (!this.available) return
    this.hide()
    const d = bound(e.deltaY * (e.deltaMode === 1 ? 17 : e.deltaMode === 2 ? 130 : 1), -168, 168)
    const factor = Math.exp(d * (e.ctrlKey ? 0.0128 : 0.00157))
    if (this.shop.booth.item) this.shop.booth.magnify(factor)
    else this.shop.director.zoom(factor, ...this.position(e.clientX, e.clientY))
  }
  private key = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    const s = this.shop
    if (e.code === 'Escape') {
      if (!s.locked && s.state.panel) s.close()
      return
    }
    if (
      e.target instanceof HTMLInputElement &&
      ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Space'].includes(e.code)
    )
      return
    if (e.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(e.code)) return
    if (s.locked) return
    if (s.state.panel === 'craft') {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        s.cast.turnWheel(e.code === 'ArrowLeft' ? -0.24 : 0.24)
        e.preventDefault()
      }
      return
    }
    if (!e.repeat) {
      if (e.code === 'KeyM') {
        s.toggleSound()
        return
      }
      if (
        e.code === 'KeyC' &&
        (!s.state.panel ||
          s.state.panel === 'compare' ||
          s.state.panel === 'lighting' ||
          s.state.panel === 'photo')
      ) {
        s.show('compare')
        return
      }
      if (e.code === 'KeyL' && (!s.state.panel || s.state.panel === 'lighting' || s.state.panel === 'photo')) {
        s.compareLight()
        return
      }
      if (e.code === 'KeyB') {
        s.show('bag')
        return
      }
      if (e.code === 'KeyH' || e.key === '?') {
        s.show('help')
        return
      }
      if (e.code === 'KeyP') {
        s.show('photo')
        return
      }
    }
    if (s.booth.item) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        s.booth.spin(e.code === 'ArrowLeft' ? -23 : 23, 0)
        e.preventDefault()
      }
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        s.booth.spin(0, e.code === 'ArrowDown' ? -18 : 18)
        e.preventDefault()
      }
      return
    }
    if (!s.browsing) return
    if (moveKeys.has(e.code)) {
      e.preventDefault()
      s.director.keys.add(e.code)
      return
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      if (!e.repeat) {
        if (s.state.panel === 'photo') s.photograph()
        else if (s.state.panel === 'compare') s.close()
        else s.changeRoom()
      }
      return
    }
    if (e.code === 'Minus' || e.code === 'NumpadSubtract') s.director.zoom(1.169)
    if (e.code === 'Equal' || e.code === 'NumpadAdd') s.director.zoom(0.866)
    if (e.repeat) return
    if (e.code === 'Home' || e.code === 'KeyR' || e.code === 'Digit0') s.director.reset()
    if (e.code === 'BracketLeft' || e.code === 'BracketRight') s.cycleView(e.code === 'BracketLeft' ? -1 : 1)
    if (e.code === 'KeyT') s.playDay()
    if (e.code === 'Digit1') s.go('entrance')
    if (e.code === 'Digit2') s.go('pots')
    if (e.code === 'Digit3') s.go('till')
    if (e.code === 'Digit4') s.go('plants')
    if (e.code === 'Digit5') s.go('studio')
    if (e.code === 'Digit6') s.go('balcony')
    if (e.code === 'Digit7') s.go('garden')
    if (e.code === 'Digit8') s.go('window')
  }
  private lift() {
    if (this.hover) this.hover.hidden = true
  }
  checkHover() {
    const s = this.shop
    if (this.hoverAt < 0 || !this.available || s.state.panel || this.points.size) return
    if (this.lastCheck > s.time) return
    if (!this.hoverCheck && s.time < this.hoverAt) return
    this.lastCheck = s.time + 0.038
    this.hoverCheck = false
    const p = s.pick(...this.position(this.lastX, this.lastY))
    const name = s.describe(p)
    s.cast.hover = p?.thing?.id || 0
    s.canvas.style.cursor = name ? 'pointer' : 'grab'
    if (this.hoverAt <= s.time) {
      this.hoverAt = -1
      this.hover = document.getElementById('tip')
      if (!this.hover || !name) return
      this.hover.hidden = false
      this.hover.textContent = name
      const x = bound(this.lastX, 100, innerWidth - 100),
        y = this.lastY < 78 ? this.lastY + 36 : this.lastY - 39
      this.hover.style.left = x + 'px'
      this.hover.style.top = y + 'px'
    }
  }
  hide() {
    this.hoverAt = -1
    this.hoverCheck = false
    this.lift()
    this.shop.cast.hover = 0
    if (!this.points.size) this.shop.canvas.style.cursor = ''
  }
  cancel = () => {
    this.points.clear()
    this.shop.director.keys.clear()
    this.hide()
    this.shop.director.joystick.x = this.shop.director.joystick.y = 0
  }
  dispose() {
    this.controls.abort()
    this.cancel()
  }
}
