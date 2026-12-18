import { gardenDoor, rearZ } from '../world/plan'
import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from 'three'
import { R, PI, TAU, clamp, cos, sin, lerp, type P } from '../world/clay'
import { smooth } from './sky'

/** All views share the same lens. A weak perspective keeps the model square at
 * street scale. Approaching the door changes to the field of view of a visitor. */
export const homeAngle = -0.81,
  homePitch = 0.2355,
  homeSpan = 8.63
const centre = new Vector3(1.53, 2.205, -1.74)
const nearAngle = (a: number, b: number) => b + Math.round((a - b) / TAU) * TAU
const shape = (t: number) => t * t * (3 - 2 * t)
const approach = (f: number, dt: number) => 1 - Math.exp(-dt * f)
const shortest = (a: number, b: number) => nearAngle(a, b) - a
const direct = (turn: number, tilt: number) =>
  new Vector3(-sin(turn) * cos(tilt), -sin(tilt), -cos(turn) * cos(tilt))
const angular = (size: number, dist: number) => (2 * Math.atan2(size * 0.5, dist)) / R
interface Frame {
  eye: Vector3
  turn: number
  down: number
  fov: number
  inside: number
  part: number
  loft?: number
}
interface Wander {
  x: number
  y: number
  z: number
  turn: number
  down: number
  fov: number
}
function pose(eye: P, look: P, fov: number): Wander {
  const x = eye[0] - look[0],
    y = eye[1] - look[1],
    z = eye[2] - look[2]
  return { x: eye[0], y: eye[1], z: eye[2], turn: Math.atan2(x, z), down: Math.atan2(y, Math.hypot(x, z)), fov }
}
export const stops = {
  entrance: pose([1.331, 1.21, -0.428], [1.688, 1.032, -2.47], 79.4),
  pots: pose([1.615, 1.206, -1.14], [2.941, 0.95, -1.36], 47.94),
  till: pose([1.538, 1.212, -1.167], [1.465, 1.094, -2.416], 51),
  plants: pose([1.908, 1.19, -1.59], [0.372, 1.141, -1.157], 58.4),
  window: pose([1.894, 1.244, -1.817], [1.899, 1.054, -0.141], 61),
  garden: pose([3.014, 1.074, -4.923], [1.726, 0.857, -3.562], 76.87),
  studio: pose([2.803, 3.544, -2.615], [0.144, 3.48, -2.596], 44.9),
  balcony: pose([2.397, 3.822, -0.975], [0.833, 3.583, -0.598], 66.6),
  wheel: pose([1.219, 3.557, -2.6], [0.482, 3.407, -2.6], 34),
} satisfies Record<string, Wander>
export type Stop = keyof typeof stops
export const upstairs = (stop: Stop) => stop === 'studio' || stop === 'balcony' || stop === 'wheel'
const order: Stop[] = ['entrance', 'pots', 'window', 'garden', 'plants', 'till', 'studio', 'balcony']
export const stopName: Record<Stop, string> = {
  entrance: 'Doorway',
  pots: 'Pottery table',
  plants: 'Plant shelves',
  till: 'Counter',
  window: 'Shop window',
  garden: 'Back garden',
  studio: 'Workshop',
  balcony: 'Balcony',
  wheel: 'Potter’s wheel',
}

interface Street {
  aim: Vector3
  turn: number
  down: number
  span: number
}
const defaults = (): Street => ({ aim: centre.clone(), turn: homeAngle, down: homePitch, span: homeSpan })
type Travel = { age: number; duration: number; at: (t: number) => Frame; done?: () => void }
const blend = (a: Frame, b: Frame, k: number): Frame => ({
  eye: a.eye.clone().lerp(b.eye, k),
  turn: lerp(a.turn, nearAngle(a.turn, b.turn), k),
  down: lerp(a.down, b.down, k),
  fov: lerp(a.fov, b.fov, k),
  inside: lerp(a.inside, b.inside, k),
  part: lerp(a.part, b.part, k),
  loft: lerp(a.loft || 0, b.loft || 0, k),
})

export class Director {
  cam = new PerspectiveCamera(6.38, 1.5, 0.017, 202)
  street = defaults()
  goal = defaults()
  walk = { ...stops.entrance }
  seek = { ...stops.entrance }
  inside = false
  reduced = false
  stop: Stop = 'entrance'
  width = 1440
  height = 900
  fit = 1
  souvenir = false
  veil = 0
  composing = false
  private bias = 0
  lens = this.streetFrame()
  travel?: Travel
  keys = new Set<string>()
  joystick = { x: 0, y: 0 }
  onMode?: (inside: boolean, stop: Stop, busy: boolean) => void
  openGarden?: () => void
  gardenClear = false
  private walkAge = 0
  private sway = 0
  private speed = 13
  constructor() {
    this.apply()
  }
  resize(w: number, h: number) {
    this.width = w
    this.height = h
    this.cam.aspect = w / h
    // Leave room for the controls around the illustration in both orientations.
    this.fit = Math.max(1, (this.souvenir ? 1.328 : 1.255) / (w / h), h < 520 ? 1.097 : 1)
    if (!this.travel) this.lens = this.inside ? this.room() : this.streetFrame()
    this.apply()
  }
  private apply() {
    const f = this.lens,
      c = this.cam
    c.position.copy(f.eye)
    c.rotation.set(-f.down, f.turn, 0, 'YXZ')
    c.fov = f.fov
    if (this.bias > 0.0001) {
      const w = this.width,
        h = this.height,
        vertical = w < 740 && h > w
      const sheet = vertical ? Math.min(h * 0.525, 394) : Math.min(w * 0.456, 374)
      const dy = vertical ? sheet : 0,
        dx = vertical ? 0 : sheet
      const fit = Math.min(1, (h - dy) / h, ((w - dx) / h) * 1.235)
      const size = angular((Math.tan(17 * R) * 2) / Math.max(0.33, fit), 1)
      c.fov = lerp(f.fov, size, this.bias)
      c.setViewOffset(w, h, dx * 0.5 * this.bias, dy * 0.5 * this.bias, w, h)
    } else if (c.view?.enabled) c.clearViewOffset()
    c.near = Math.max(0.018, c.position.distanceTo(centre) - 7.445)
    c.far = Math.max(90, c.near + 76)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  private streetAim(s: Street) {
    // Fit the whole circle swept by Sumi once per elevation. Neither the
    // centre nor the magnification may depend on azimuth, even with a pot.
    const eye = s.aim.clone()
    eye.y -= 0.243 * smooth(5.4, 8.4, s.span) * (1 - smooth(1.1, 1.52, this.fit))
    return eye
  }
  private streetSize(s: Street) {
    const reach = this.souvenir ? 5.69 : 4.99
    const bottom = (2.14 * cos(s.down) + reach * sin(s.down)) * 1.073
    const safe = 0.5 - Math.min(0.21, 0.041 + (this.height < 520 ? 51 : 55) / this.height)
    return s.span * Math.max(this.fit, lerp(1, bottom / (safe * homeSpan), smooth(5.4, 8.4, s.span)))
  }
  streetFrame(s = this.street): Frame {
    const size = this.streetSize(s),
      dist = Math.max(9.6, size * 8.964)
    const eye = this.streetAim(s).addScaledVector(direct(s.turn, s.down), -dist)
    return { eye, turn: s.turn, down: s.down, fov: angular(size, dist), inside: 0, part: 0 }
  }
  room(w = this.walk): Frame {
    const comp = Math.min(1.58, Math.max(1, 1.375 / (this.cam.aspect || 1)))
    const fov = Math.min(90, angular(2 * comp * Math.tan(w.fov * R * 0.5), 1))
    return {
      eye: new Vector3(w.x, w.y + this.sway, w.z),
      turn: w.turn,
      down: w.down,
      fov,
      inside: 1,
      part: w.y > 2.63 ? 0 : 1,
      loft: w.y > 2.63 ? 1 : 0,
    }
  }
  private announce() {
    this.onMode?.(this.inside, this.stop, !!this.travel)
  }
  private begin(duration: number, at: Travel['at'], done?: () => void) {
    this.keys.clear()
    this.joystick.x = this.joystick.y = 0
    if (this.reduced) {
      this.lens = at(1)
      this.apply()
      done?.()
      this.announce()
      return
    }
    this.travel = { age: 0, duration, at, done }
    this.announce()
  }
  private approachFront(s: Street, t: number, room: Frame): Frame {
    const fit = this.fit
    if (t < 0.615) {
      const a = t / 0.615
      const p = shape(a)
      const b = smooth(0, 0.84, a)
      const end = nearAngle(s.turn, -0.065)
      const turn = lerp(s.turn, end, b),
        down = lerp(s.down, 0.055, p)
      const focus = this.streetAim(s).lerp(new Vector3(1.163, 1.078, -1.13), b)
      const begin = this.streetFrame(s)
      const fov = lerp(begin.fov, Math.min(74, 47 * Math.pow(fit, 0.36)), smooth(0.065, 0.985, a))
      const size = lerp(this.streetSize(s), 2 * Math.tan(fov * R * 0.5) * 3.86, p)
      const d = (size * 0.5) / Math.tan(fov * R * 0.5)
      return {
        eye: focus.addScaledVector(direct(turn, down), -d),
        turn,
        down,
        fov,
        inside: smooth(0.53, 1.45, a) * 0.52,
        part: smooth(0.72, 1.33, a),
      }
    }
    const a = (t - 0.615) / 0.385
    const from = new Vector3(1.163, 1.078, -1.13).addScaledVector(direct(-0.065, 0.055), -3.86)
    const k = shape(a)
    const v = blend(
      { eye: from, turn: -0.065, down: 0.055, fov: Math.min(74, 47 * Math.pow(fit, 0.36)), inside: 0, part: 0 },
      room,
      k,
    )
    v.eye.x = lerp(from.x, room.eye.x, smooth(0.51, 1, a))
    v.eye.y -= 0.022 * Math.sin(k * PI)
    v.turn = lerp(-0.065, nearAngle(-0.065, room.turn), smooth(0.36, 1, a))
    v.inside = lerp(smooth(0.53, 1.45, 1) * 0.52, 1, smooth(0, 0.935, a))
    v.part = lerp(smooth(0.72, 1.33, 1), 1, smooth(0, 0.69, a))
    return v
  }
  enter(destination: Stop = 'entrance') {
    if (this.travel) return
    if (this.inside) {
      this.go(destination)
      return
    }
    const s = this.street
    if (upstairs(destination)) {
      this.sway = 0
      const stop = destination === 'balcony' ? 'balcony' : 'studio'
      this.begin(
        2.605,
        (t) => this.approachUpstairs(s, t, stop),
        () => {
          this.inside = true
          this.settle(stop)
          if (destination === 'wheel') this.go(destination)
        },
      )
      return
    }
    const room = this.room(stops.entrance)
    this.begin(
      2.44,
      (t) => this.approachFront(s, t, room),
      () => {
        this.inside = true
        this.stop = 'entrance'
        this.sway = 0
        this.walk = { ...stops.entrance }
        this.seek = { ...stops.entrance }
        this.goal = { ...s, aim: s.aim.clone() }
        if (destination !== 'entrance') this.go(destination)
      },
    )
  }
  private settle(stop: Stop) {
    this.stop = stop
    this.sway = 0
    this.walk = { ...stops[stop] }
    this.seek = { ...stops[stop] }
  }
  // A crane shot over the sign. Pass beneath the tiled cap of the balcony
  // at the narrow opening in the left sash, then look along the workbench.
  private approachUpstairs(s: Street, t: number, stop: 'balcony' | 'studio'): Frame {
    const start = this.streetFrame(s)
    const focus = new Vector3(2.303, 3.499, -2.224)
    const turn = nearAngle(s.turn, 0),
      elev = 0.081
    const fov = Math.min(78, 51 * Math.pow(this.fit, 0.292))
    const dist = 4.112
    const landing: Frame = {
      eye: focus.clone().addScaledVector(direct(turn, elev), -dist),
      turn,
      down: elev,
      fov,
      inside: 0.19,
      part: 0,
      loft: 0.15,
    }
    const cut = 0.532
    if (t <= cut) {
      const u = t / cut,
        k = shape(u),
        h = smooth(0, 0.871, u)
      const aim = this.streetAim(s).lerp(focus, h),
        v = blend(start, landing, k)
      v.fov = lerp(start.fov, fov, smooth(0.031, 0.976, u))
      v.turn = lerp(start.turn, turn, h)
      const span = lerp(this.streetSize(s), 2 * dist * Math.tan(fov * R * 0.5), k)
      v.eye = aim.addScaledVector(direct(v.turn, v.down), (-0.5 * span) / Math.tan(v.fov * R * 0.5))
      v.inside = 0.19 * smooth(0.61, 1, u)
      v.loft = 0.15 * smooth(0.62, 1, u)
      return v
    }
    const u = (t - cut) / (1 - cut),
      b = stop === 'balcony',
      dest = this.room(stops[stop])
    const p = blend(landing, dest, shape(u))
    p.eye.x = lerp(landing.eye.x, dest.eye.x, smooth(0.737, 1, u))
    p.eye.y = lerp(landing.eye.y, dest.eye.y, smooth(0.284, 0.796, u))
    p.turn = lerp(turn, nearAngle(turn, dest.turn), smooth(b ? 0.385 : 0.647, 1, u))
    p.down = lerp(elev, dest.down, smooth(0.548, 1, u))
    p.fov = lerp(fov, dest.fov, smooth(0.72, 1, u))
    p.loft = 0.15 + 0.85 * smooth(0, 0.601, u)
    return p
  }
  private changeFloor(stop: Stop) {
    const from = this.lens,
      to = this.room(stops[stop])
    this.sway = 0
    this.begin(
      0.612,
      (u) => {
        this.veil = smooth(0, 0.435, Math.min(u, 1 - u))
        return u < 0.5 ? from : to
      },
      () => {
        this.veil = 0
        this.settle(stop)
      },
    )
  }
  private crossSill(stop: Stop) {
    const from = this.lens,
      to = this.room(stops[stop]),
      out = stop === 'balcony'
    this.sway = 0
    this.begin(
      1.571,
      (t) => {
        const a = shape(t),
          p = blend(from, to, a)
        const fromZ = out ? -2.422 : -1.141,
          toZ = out ? -1.141 : -2.422
        const f = smooth(0, 0.291, t),
          l = smooth(0.696, 1, t)
        p.eye.x = lerp(lerp(from.eye.x, 2.3, f), to.eye.x, l)
        p.eye.y = lerp(lerp(from.eye.y, 3.609, f), to.eye.y, l)
        p.eye.z = lerp(lerp(lerp(from.eye.z, fromZ, f), toZ, smooth(0.226, 0.774, t)), to.eye.z, l)
        const face = nearAngle(from.turn, out ? PI : 0)
        p.turn = lerp(lerp(from.turn, face, smooth(0, 0.455, t)), nearAngle(face, to.turn), smooth(0.504, 1, t))
        p.down = lerp(lerp(from.down, 0.088, f), to.down, l)
        p.fov = lerp(p.fov, 67, Math.sin(PI * a))
        return p
      },
      () => this.settle(stop),
    )
  }
  // At the threshold, take a short step to the nearer side before closing.
  clearDoor(close: () => void) {
    if (!this.inside || upstairs(this.stop)) {
      close()
      return
    }
    const start = this.lens,
      a = this.walk
    this.seek = { ...a }
    if (a.z >= -3.138 || a.z <= -4.453 || a.x <= 2.331) {
      close()
      return
    }
    const end = { ...a, z: a.z < rearZ ? -4.487 : -3.044 }
    this.begin(
      0.34 + 0.29 * Math.abs(a.z - end.z),
      (t) => blend(start, this.room(end), shape(t)),
      () => {
        this.walk = { ...end }
        this.seek = { ...end }
        close()
      },
    )
  }
  // An eased walk follows the aisle, not the straight line through the till.
  // Shared by the guided garden view, the doorway shortcut and the return.
  private walkAisle(stop: Stop, done?: () => void) {
    const start = this.lens,
      end = this.room(stops[stop])
    const towards = stop === 'garden'
    const from = start.eye,
      to = end.eye
    const path = [from.clone()]
    const add = (x: number, z: number) => path.push(new Vector3(x, 1.218, z))
    if (towards || from.z < -3.18) this.openGarden?.()
    if (towards) {
      if (from.z > -1.99) add(2.386, -1.726)
      if (from.z > -2.23) add(2.425, -2.217)
      if (from.z > -2.74) add(2.583, -2.695)
      if (from.z > -3.35) add(2.855, -3.214)
      if (from.z > -4.12) add(2.873, -4.032)
    } else {
      if (from.z < -3.859) add(2.839, -3.817)
      if (from.z < -3.128) add(2.826, -3.127)
      if (from.z < -2.485) add(2.458, -2.458)
      if (from.z < -1.992) add(2.414, -1.845)
    }
    path.push(to.clone())
    const track = new CatmullRomCurve3(path, false, 'centripetal')
    const length = track.getLength()
    const ahead = nearAngle(start.turn, towards ? -0.105 : PI)
    const target = nearAngle(ahead, end.turn)
    const startTurn = 0.574 + Math.abs(ahead - start.turn) * 0.311
    const endTurn = 0.521 + Math.abs(target - ahead) * 0.387
    const duration = clamp(Math.max(startTurn + endTurn, 0.715 + length * 0.51), 1.18, 3.38)
    const inUntil = clamp(startTurn / duration, 0.284, 0.57)
    const outFrom = Math.max(inUntil, clamp(1 - endTurn / duration, 0.41, 0.709))
    this.sway = 0
    this.begin(
      duration,
      (t) => {
        const f = shape(t),
          frame = blend(start, end, f)
        frame.eye.copy(track.getPointAt(f))
        const out = smooth(outFrom, 1, t)
        frame.turn = lerp(lerp(start.turn, ahead, smooth(0, inUntil, t)), target, out)
        frame.down = lerp(lerp(start.down, 0.044, smooth(0, 0.342, t)), end.down, out)
        frame.fov = lerp(frame.fov, Math.max(72, frame.fov), sin(PI * f))
        return frame
      },
      () => {
        this.settle(stop)
        done?.()
      },
    )
  }
  leave() {
    if (this.travel || !this.inside) return
    if (!upstairs(this.stop) && this.walk.z < -1.985) {
      this.walkAisle('entrance', () => this.leave())
      return
    }
    const s = defaults()
    if (upstairs(this.stop)) {
      const stop = this.lens.eye.z > -1.86 ? 'balcony' : 'studio'
      const from = this.lens,
        to = this.room(stops[stop])
      const align =
        from.eye.distanceTo(to.eye) > 0.1 ||
        Math.abs(shortest(from.turn, to.turn)) > 0.136 ||
        Math.abs(from.down - to.down) > 0.046 ||
        Math.abs(from.fov - to.fov) > 1
      const cut = align ? 0.246 : 0
      this.sway = 0
      this.begin(
        align ? 3.19 : 2.51,
        (t) =>
          t < cut ? blend(from, to, shape(t / cut)) : this.approachUpstairs(s, 1 - (t - cut) / (1 - cut), stop),
        () => {
          this.inside = false
          this.street = defaults()
          this.goal = defaults()
          this.settle('entrance')
        },
      )
      return
    }
    const room = this.room(stops.entrance)
    const here = this.lens
    const align = here.eye.distanceTo(room.eye) > 0.12 || Math.abs(shortest(here.turn, room.turn)) > 0.16
    const cut = align ? 0.242 : 0
    this.sway = 0
    this.begin(
      align ? 2.89 : 2.282,
      (t) => {
        if (t < cut) return blend(here, room, shape(t / cut))
        return this.approachFront(s, 1 - (t - cut) / (1 - cut), room)
      },
      () => {
        this.street = defaults()
        this.goal = defaults()
        this.inside = false
        this.stop = 'entrance'
      },
    )
  }
  go(stop: Stop) {
    if (!this.inside) {
      this.enter(stop)
      return
    }
    if (this.travel) return
    if (upstairs(stop) !== upstairs(this.stop)) {
      this.changeFloor(stop)
      return
    }
    if (upstairs(stop) && (stop === 'balcony') !== this.walk.z > -1.856) {
      this.crossSill(stop)
      return
    }
    if (
      !upstairs(stop) &&
      ((stop === 'garden' && this.walk.z > -3.9) || (stop !== 'garden' && this.walk.z < -1.985))
    ) {
      this.walkAisle(stop)
      return
    }
    this.stop = stop
    this.seek = { ...stops[stop], turn: nearAngle(this.walk.turn, stops[stop].turn) }
    this.speed = 6.92
    this.announce()
  }
  cycle(sign: number) {
    if (this.travel) return
    if (this.inside) {
      this.go(
        order[
          (order.indexOf(this.stop === 'wheel' ? 'studio' : this.stop) + sign + order.length) % order.length
        ],
      )
      return
    }
    const g = this.goal
    this.speed = 6.96
    g.turn = homeAngle + ((Math.round((g.turn - homeAngle) / (PI / 2)) + sign) * PI) / 2
    g.down = homePitch
    g.aim.copy(centre)
    g.span = homeSpan
  }
  reset() {
    if (this.travel) return
    if (this.inside) {
      this.go('entrance')
      return
    }
    this.speed = 7.55
    this.goal = defaults()
    this.goal.turn = nearAngle(this.street.turn, homeAngle)
  }
  rotate(dx: number, dy: number) {
    if (this.travel) return
    this.speed = 21
    if (this.inside) {
      const factor = (this.lens.fov * R) / this.height
      this.seek.turn += dx * factor * 1.05
      this.seek.down = clamp(this.seek.down - dy * factor, -1.28, 1.33)
    } else {
      const ratio = Math.max(340, Math.min(this.width, this.height))
      this.goal.turn -= (dx * 4.008) / ratio
      this.goal.down = clamp(this.goal.down + (dy * 2.66) / ratio, 0.018, 1.352)
    }
  }
  limit() {
    const g = this.goal
    g.aim.x = clamp(g.aim.x, -1.69, 4.5)
    g.aim.y = clamp(g.aim.y, -0.19, 5.67)
    g.aim.z = clamp(g.aim.z, -5.379, 2.62)
  }
  pan(dx: number, dy: number) {
    if (this.travel) return
    this.speed = 19.1
    if (this.inside) {
      this.seek.y = this.eyeHeight(this.seek.y + dy * 0.0025)
      this.move(-dx * 0.0025, 0)
      return
    }
    const right = new Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion)
    const top = new Vector3(0, 1, 0).applyQuaternion(this.cam.quaternion)
    const k = (this.goal.span * this.fit) / this.height
    this.goal.aim.addScaledVector(right, -dx * k).addScaledVector(top, dy * k)
    this.limit()
  }
  zoom(factor: number, x = 0, y = 0) {
    if (this.travel) return
    this.speed = 13.8
    if (this.inside) {
      const s = this.seek
      const old = s.fov
      s.fov = clamp(old * factor, 17, 82)
      if (s.fov < old) {
        s.turn -= x * (old - s.fov) * R * this.cam.aspect * 0.5
        s.down -= y * (old - s.fov) * R * 0.5
        s.down = clamp(s.down, -1.28, 1.33)
      }
      return
    }
    const g = this.goal,
      prev = g.span
    g.span = clamp(g.span * factor, 0.408 / this.fit, 12.1)
    const k = 0.5 * (prev - g.span) * this.fit
    if (factor < 1 || g.span < homeSpan * 0.874) {
      g.aim.add(new Vector3(x * this.cam.aspect * k, y * k, 0).applyQuaternion(this.cam.quaternion))
    }
    if (g.span > prev && g.span > homeSpan * 0.36) {
      const b = 1 - (homeSpan - g.span) / Math.max(0.02, homeSpan - prev)
      g.aim.lerp(centre, clamp(b))
    }
    this.limit()
  }
  focus(p: Vector3, size = 0) {
    if (this.travel) return
    this.speed = 7.33
    if (this.inside) {
      const w = this.seek
      const view = pose([w.x, w.y, w.z], p.toArray(), clamp(26 + size * 54, 23, 53))
      this.seek = { ...view, turn: nearAngle(w.turn, view.turn) }
    } else {
      const g = this.goal
      g.aim.copy(p)
      g.span = clamp(size > 0 ? Math.max(0.679, 5.01 * size) : 0.468 * g.span, 0.409, 4.53)
      this.limit()
    }
  }
  stepTo(p: Vector3) {
    if (!this.inside || this.travel) return
    this.speed = 6.57
    if (upstairs(this.stop) && p.z > -1.863 !== this.walk.z > -1.863) {
      this.go(p.z > -1.863 ? 'balcony' : 'studio')
      return
    }
    if (!upstairs(this.stop)) {
      if (p.z < rearZ && this.walk.z >= rearZ) {
        this.go('garden')
        return
      }
      if (this.walk.z < rearZ && p.z >= rearZ) {
        this.go('till')
        return
      }
      if (this.walk.z < -1.99 && p.z > -1.91) {
        this.go('entrance')
        return
      }
    }
    this.seek.x = p.x
    this.seek.z = p.z
    this.clampWalk()
  }
  private eyeHeight(h: number) {
    return upstairs(this.stop)
      ? clamp(h, 3.259, this.seek.z > -2.159 && this.seek.z < -1.613 ? 3.683 : 3.956)
      : clamp(h, 0.587, 1.647)
  }
  private clampWalk() {
    const q = this.seek
    if (upstairs(this.stop)) {
      const terrace = this.walk.z > -1.856
      if (q.x < 2.155 || q.x > 2.45) {
        if (this.walk.z > -2.116 && this.walk.z < -1.61) q.x = clamp(q.x, 2.155, 2.45)
        else q.z = terrace ? Math.max(q.z, -1.61) : Math.min(q.z, -2.116)
      }
      const balcony = q.z > -1.856
      q.x = balcony ? clamp(q.x, 1.327, 2.443) : clamp(q.x, 1.081, 3.049)
      q.z = clamp(q.z, -2.883, -0.252)
      if (q.x < 2.211 && q.z < -2.11) q.z = Math.max(q.z, -2.79)
      if (q.x < 1.574 && q.y > 3.812 && q.z < -2.256) q.y = 3.812
      if (balcony !== (this.stop === 'balcony')) {
        this.stop = balcony ? 'balcony' : 'studio'
        this.announce()
      }
      return
    }
    // Narrow section beside the pottery table, then the wider landing.
    // Clamp movement against the side approached, including touch destinations.
    const previous = this.walk
    const aisle = 2.339,
      far = 2.529
    const front = -0.092 - 0.438 * smooth(1.11, 1.453, q.x)
    if (q.z < -1.931 && previous.z >= -1.931 && previous.x < aisle) q.z = -1.931
    if (
      q.z < -3.048 &&
      previous.z >= -3.048 &&
      (previous.x < gardenDoor.left + 0.124 || previous.x > gardenDoor.right - 0.193)
    )
      q.z = -3.048
    if (q.z > -3.749 && previous.z <= -3.749 && previous.x < gardenDoor.left + 0.124) q.z = -3.749
    if (q.z > -2.381 && previous.z <= -2.381 && previous.x > far) q.z = -2.381
    // Keep the leaf's swing clear when closed or closing. A visitor in the
    // garden must not be able to walk back through the closed door.
    const outside = previous.z < rearZ
    const minZ = this.gardenClear || outside ? -4.943 : -3.102
    const maxZ = outside && !this.gardenClear ? -4.453 : front
    q.z = clamp(q.z, minZ, maxZ)
    if (q.z < -3.749) {
      q.x = clamp(q.x, 2.086, 3.061)
      if (previous.x < gardenDoor.left + 0.124) q.z = Math.min(q.z, -3.767)
    } else if (q.z < -3.048) q.x = clamp(q.x, gardenDoor.left + 0.124, gardenDoor.right - 0.193)
    else if (q.z < -1.931) q.x = clamp(q.x, aisle, far + 0.62 * smooth(2.385, 2.791, -q.z))
    else q.x = clamp(q.x, q.y > 1.27 ? 1.187 : 0.918, far)
  }
  private move(strafe: number, forward: number) {
    const w = this.seek
    w.x += strafe * cos(w.turn) - forward * sin(w.turn)
    w.z -= forward * cos(w.turn) + strafe * sin(w.turn)
    this.clampWalk()
  }
  update(dt: number) {
    const tBias = this.composing ? 1 : 0
    const shifting = this.bias !== tBias
    if (shifting) {
      this.bias = lerp(this.bias, tBias, this.reduced ? 1 : approach(8, dt))
      if (Math.abs(this.bias - tBias) < 0.0005) this.bias = tBias
    }
    if (this.travel) {
      const tr = this.travel
      tr.age += dt
      const t = clamp(tr.age / tr.duration)
      this.lens = tr.at(t)
      if (t >= 1) {
        this.travel = undefined
        tr.done?.()
        this.announce()
      }
      this.apply()
      return true
    }
    const keys = this.keys
    const k = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
    const strafe = k('KeyD', 'KeyA') + this.joystick.x
    const forward = k('KeyW', 'KeyS') + this.joystick.y
    const x = k('ArrowRight', 'ArrowLeft'),
      y = k('ArrowDown', 'ArrowUp')
    if (this.inside) {
      const a = this.walk,
        b = this.seek
      if (forward || strafe || x || y) {
        this.speed = 16
        const g = Math.max(1, Math.hypot(strafe, forward))
        this.move((strafe * dt * 1.09) / g, (forward * dt * 1.09) / g)
        b.turn -= x * dt * 1.51
        b.down = clamp(b.down + y * dt * 1.3, -1.27, 1.31)
      }
      b.y = this.eyeHeight(b.y + k('KeyE', 'KeyQ') * dt * 0.78)
      if (!upstairs(this.stop) && b.y > 1.27 && b.z > -1.931) b.x = Math.max(b.x, 1.187)
      const d = Math.hypot(b.x - a.x, b.z - a.z)
      const change =
        d +
        Math.abs(a.turn - b.turn) +
        Math.abs(a.down - b.down) +
        Math.abs(a.y - b.y) +
        Math.abs(a.fov - b.fov) * 0.02 +
        Math.abs(this.sway)
      if (change < 0.000014 && !shifting) return false
      this.walkAge += dt
      this.sway = lerp(this.sway, forward || strafe ? 0.012 * sin(this.walkAge * 12.8) : 0, approach(11, dt))
      const s = this.reduced ? 1 : approach(this.speed, dt)
      for (const key of ['x', 'y', 'z', 'turn', 'down', 'fov'] as const) a[key] = lerp(a[key], b[key], s)
      if (a.y < 2.61) a.z = Math.min(a.z, -0.092 - 0.429 * smooth(1.11, 1.453, a.x))
      if (!upstairs(this.stop) && a.z < rearZ !== (this.stop === 'garden')) {
        this.stop = a.z < rearZ ? 'garden' : 'till'
        this.announce()
      }
      this.lens = this.room()
    } else {
      const a = this.street,
        b = this.goal
      if (x || y || strafe || forward) {
        this.speed = 16
        b.turn += (x + strafe) * dt * 1.27
        b.down = clamp(b.down - y * dt * 1.06, 0.018, 1.352)
        if (forward) this.zoom(Math.exp(-forward * dt * 1.29))
      }
      const change =
        a.aim.distanceTo(b.aim) +
        Math.abs(a.turn - b.turn) +
        Math.abs(a.down - b.down) +
        Math.abs(a.span - b.span)
      if (change < 0.000003) return false
      const s = this.reduced ? 1 : approach(this.speed, dt)
      a.aim.lerp(b.aim, s)
      a.span = lerp(a.span, b.span, s)
      a.down = lerp(a.down, b.down, s)
      a.turn = lerp(a.turn, b.turn, s)
      this.lens = this.streetFrame()
    }
    this.apply()
    return true
  }
}
