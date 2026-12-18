import { Box3, Euler, Matrix4, Quaternion, Ray, Vector3, type PerspectiveCamera } from 'three'
import { type Thing, PI, TAU, clamp, V, sin } from '../world/clay'
import type { Layout } from '../world/pack'
import { hinge, rearZ } from '../world/plan'
import { smooth } from './sky'
import type { Painter } from './renderer'

const black = new Matrix4()
const spare = new Matrix4(),
  tilt = new Quaternion(),
  rotor = new Euler(),
  scaling = new Vector3()
const drift = new Vector3()
const arc = (a: number) => sin(PI * clamp(a))
const thump = (t: number) => (t > 1.3 ? 0 : Math.exp(-t * 3.27) * sin(t * 17.1))
const wave = (t: number) => (t > 2 ? 0 : smooth(0, 0.21, t) * (1 - smooth(1.15, 1.74, t)))

export interface Touch {
  point: Vector3
  thing?: Thing
  distance: number
  floor?: boolean
}
type Target = { range: number; box: Box3 }
interface Bundle {
  part: number
  bounds: Box3
  pieces: Target[]
}
const aligned = new Matrix4().makeRotationY(-0.814)
const undo = aligned.clone().invert()
function boundsFor(scene: Layout) {
  const groups: Bundle[][] = scene.things.map(() => [])
  scene.sections.forEach(({ region, ranges }, part) => {
    const map = new Map<number, Bundle>()
    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i]
      if (!r.solid && !(region === 'glass' && scene.things[r.id].kind === 'gardenDoor')) continue
      const box = new Box3(V(r.min), V(r.max))
      if (region === 'craft') box.expandByScalar(0.067)
      const bundle = map.get(r.id) || { bounds: new Box3(), pieces: [] as Target[], part }
      if (!map.has(r.id)) {
        groups[r.id].push(bundle)
        map.set(r.id, bundle)
      }
      bundle.bounds.union(box)
      bundle.pieces.push({ range: i, box })
    }
  })
  return groups
}

export class Reactions {
  time = 0
  reduced = false
  pulse: number[] = []
  lightLevel = 1
  dim = 1
  hover = 0
  stage = 0
  spindle = 0
  spinGoal = 0
  private lastSash = 0
  gardenOpen = false
  gardenSwing = 0
  turnWheel(radians: number) {
    this.spinGoal += radians
  }
  ids: Map<string, Thing>
  matrices: Matrix4[]
  groups: Bundle[][]
  model: Layout
  painter: Painter
  private previous: number[] = []
  private lastPart = 0
  private worldRay = new Ray()
  private ray = new Ray()
  private a = new Vector3()
  private b = new Vector3()
  private c = new Vector3()
  private tmp = new Vector3()
  private scratch = new Matrix4()
  constructor(painter: Painter) {
    this.model = painter.model
    this.painter = painter
    const things = this.model.things
    this.ids = new Map(things.map((t) => [t.key, t]))
    this.groups = boundsFor(this.model)
    this.matrices = things.map(() => new Matrix4())
    this.pulse = things.map(() => -500)
    this.previous = things.map(() => 0)
  }
  trigger(t: Thing) {
    this.pulse[t.id] = this.time
    if (t.kind === 'gardenDoor') this.gardenOpen = !this.gardenOpen
    if (t.kind === 'switch') this.dim = this.dim > 0.66 ? 0.338 : 1
  }
  get(key: string) {
    return this.ids.get(key)!
  }
  private root(id: number): Thing {
    const objects = this.model.things
    while (objects[id].parent) id = objects[id].parent
    return objects[id]
  }
  place(t: Thing) {
    return V(t.anchor).applyMatrix4(this.matrices[t.id])
  }
  update(dt: number, part: number, loft = 0) {
    this.time += dt
    const time = this.time,
      calm = this.reduced
    if (Math.abs(loft - this.lastSash) > 0.001 || (loft !== this.lastSash && (loft === 0 || loft === 1))) {
      this.painter.dirty = true
      this.lastSash = loft
    }
    this.spindle += (this.spinGoal - this.spindle) * (calm ? 1 : 1 - Math.exp(-dt * 8.15))
    const data = this.painter.pose.image.data
    this.lightLevel += (this.dim - this.lightLevel) * (1 - Math.exp(-8 * dt))
    const poses = this.matrices
    const things = this.model.things
    const isWaking = Math.abs(part - this.lastPart) > 0.001
    if (isWaking || (part !== this.lastPart && Math.abs(1 - part) < 0.0001)) {
      this.lastPart = part
      this.painter.dirty = true
    }
    const sumiT = time - this.pulse[this.get('sumi').id],
      raise = wave(sumiT)
    const manekiT = time - this.pulse[this.get('maneki').id]
    const drawerT = time - this.pulse[this.get('till').id]
    const wind = calm ? 0 : sin(time * 1.147) + 0.5 * sin(time * 1.81)
    const blink = calm ? 0 : Math.exp(-((sin((time + 1.29) * 0.914) * 22) ** 2))
    for (let i = 1; i < poses.length; i++) {
      const t = things[i],
        m = poses[i]
      const n = t.kind,
        key = t.key
      const a = t.anchor
      const age = Math.max(0, time - this.pulse[t.parent || i])
      const h = (this.previous[i] += ((this.hover === i ? 1 : 0) - this.previous[i]) * (1 - Math.exp(-18 * dt)))
      let x = 0,
        y = 0,
        yaw = 0,
        rx = 0,
        rz = 0,
        z = 0,
        sx = 1,
        sy = 1,
        sz = 1,
        localAxis = false
      const kick = age < 1.55 ? thump(age) * (calm ? 0.27 : 1) : 0
      switch (n) {
        case 'gardenDoor': {
          const current = this.gardenSwing
          this.gardenSwing = calm
            ? Number(this.gardenOpen)
            : clamp(current + (dt * (this.gardenOpen ? 1 : -1)) / 0.77)
          yaw = hinge.swing * smooth(0, 1, this.gardenSwing)
          if (this.painter.params) this.painter.params.uDoorLight.value = Math.sin(-yaw)
          if (current !== this.gardenSwing) this.painter.dirty = true
          break
        }
        case 'plant':
        case 'bonsai':
        case 'special': {
          const roof = key === 'rooftop',
            basket = t.extra === 'basket'
          const free =
            t.extra === 'shelf'
              ? 0.14
              : t.extra === 'case'
                ? 0.35
                : t.extra === 'deck'
                  ? 0.33
                  : t.extra === 'corner' || t.extra === 'edge'
                    ? 0.42
                    : 1
          const bounce = arc((age - 0.065) / 0.433) + 0.32 * arc((age - 0.497) / 0.244)
          if (!basket) {
            rz = kick * (roof ? 0.045 : 0.131 * free)
            rx = 0.07 * kick * free
            // Keep the lowest edge above the shelf while the pot tips.
            y =
              t.size *
              ((roof ? 0.153 : 0.59 * free) * bounce * (calm ? 0.08 : 1) +
                (roof ? 0 : 0.92 * Math.hypot(rx, rz)))
            sy += (-0.114 * kick + h * 0.023) * free
            sx += (0.09 * kick + h * 0.01) * free
            sz = sx
          } else {
            rz = 0.074 * kick + 0.012 * wind
            rx = 0.013 * wind
          }
          break
        }
        case 'leaf': {
          const gust = sin(0.939 * time + i * 11.1) * 0.016 + wind * 0.0071
          const outdoor = a[2] > 0 || a[0] < 0.09 || a[0] > 3.631 || a[1] > 2.6 || a[2] < -3.4
          const w = calm ? 0 : gust * (outdoor ? 1 : 0.312)
          const wobble = kick * 1.44 + thump(age * 0.82) * (calm ? 0 : 0.48)
          const grow = arc(age / 0.679)
          const space = things[t.parent].extra
          const free =
            space === 'shelf'
              ? 0.22
              : space === 'case'
                ? 0.32
                : space === 'deck'
                  ? 0.24
                  : space === 'corner'
                    ? 0.26
                    : space === 'basket'
                      ? 0.34
                      : space === 'edge'
                        ? 0.44
                        : 1
          rz = w + 0.191 * wobble * free
          rx = 0.66 * w + 0.117 * wobble * free
          yaw = (space === 'shelf' ? 0.316 : 0.23 * free) * kick
          sx = sz = 1 + 0.117 * grow * free
          sy = 1 + (0.276 * grow + 0.14 * wobble) * free
          break
        }
        case 'wheel':
          if (key === 'clay') yaw = this.spindle
          break
        case 'watering': {
          const lift = smooth(0, 0.57, age) * (1 - smooth(1.51, 2.15, age))
          x = -0.14 * lift
          y = 0.472 * lift
          z = 0.238 * lift
          yaw = -0.96 * lift
          rz = 0.839 * smooth(0.301, 0.743, age) * (1 - smooth(1.379, 1.873, age))
          break
        }
        case 'curtain':
          sx = 1 - 0.699 * part
          yaw = -t.size * 0.883 * part
          rx = 0.007 * wind * (1 - 0.82 * part)
          break
        case 'keeper':
          y = arc(sumiT / 0.482) * (calm ? 0.023 : 0.27)
          yaw = raise * 0.215
          sy = 1 + 0.111 * kick
          sx = sz = 1 - 0.044 * kick
          break
        case 'blossom':
          yaw = 0.074 * kick
          rx = 0.019 * kick
          rz = 0.035 * kick + 0.0028 * wind
          break
        case 'joint':
          if (key === 'slide') x = 0.472 * loft
          if (key === 'spindle') yaw = this.spindle
          if (key.startsWith('sumi-')) {
            localAxis = true
            if (key === 'sumi-paw') {
              rz = (1.882 + 0.36 * sin(17.68 * sumiT)) * raise
              rx = 0.089 * raise
            }
            if (key === 'sumi-left') rz = -0.56 * raise - 0.092 * wind
            if (key === 'sumi-head') {
              yaw = 0.068 * wind + raise * -0.157
              rz = 0.038 * wind + raise * 0.147
              rx = 0.05 * wind - 0.114 * raise + h * 0.024
              y = 0.0086 * wind
            }
            if (key.startsWith('sumi-eye-')) sy = 1 - 0.93 * blink
          }
          if (key === 'beckon')
            rx = 0.132 + 0.088 * wind + wave(manekiT) * (0.361 + 0.647 * sin(13.74 * manekiT))
          if (key === 'till-tray') z = 0.157 * wave(drawerT)
          if (key === 'crank') rx = 1.07 * arc(drawerT / 0.477)
          break
        case 'friend':
        case 'lucky':
          y = (n === 'friend' ? 0.133 : 0.049) * arc(age / 0.527) * (calm ? 0.17 : 1)
          yaw = 0.58 * kick
          rz = 0.154 * kick + 0.019 * h * wind
          sy = 1 + 0.146 * kick + 0.026 * h
          sx = sz = 1 - 0.115 * kick
          break
        case 'switch':
          rz = 0.176 * kick
          break
        case 'lantern':
        case 'bell':
          if (n === 'lantern' || key === 'door-chime') {
            rz =
              n === 'lantern' && key === 'terrace-lamp'
                ? 0.018 * wind + 0.067 * kick
                : 0.049 * wind + 0.51 * kick
            rx = 0.024 * wind + 0.067 * kick
            yaw = 0.082 * wind + 0.311 * kick
          } else {
            rz = 0.24 * kick
            sy = 1 + 0.14 * kick
          }
          break
        case 'fan':
          yaw = calm ? 0 : time * 1.694 + TAU * 4 * (1 - Math.exp(-age * 1.831))
          break
      }
      if (rx || rz || yaw || sx !== 1 || sy !== 1 || sz !== 1 || x || y || z) {
        tilt.setFromEuler(rotor.set(rx, yaw, rz, 'YXZ'))
        m.compose(drift.set(x, y, z), tilt, scaling.set(sx, sy, sz))
        if (localAxis) m.premultiply(aligned).multiply(undo)
        m.multiply(spare.makeTranslation(-a[0], -a[1], -a[2]))
        m.premultiply(spare.makeTranslation(a[0], a[1], a[2]))
      } else m.identity()
      if (t.parent) m.premultiply(poses[t.parent])
      m.toArray(data, 16 * i)
    }
    this.painter.pose.needsUpdate = true
  }
  // Only exact triangles choose a hit. An inverse transform first sends the
  // picking ray to each moving object's rest pose, including all of its joints.
  pick(cam: PerspectiveCamera, x: number, y: number, inside: boolean): Touch | null {
    const { a, b, c, tmp, worldRay: world, ray } = this
    world.origin.copy(cam.position)
    world.direction.set(x, y, 0.48).unproject(cam).sub(cam.position).normalize()
    const where = new Vector3()
    let closest = Infinity,
      best = -1
    for (let id = 0; id < this.groups.length; id++) {
      const objects = this.groups[id]
      if (!objects.length) continue
      const M = this.matrices[id]
      ray.copy(world)
      if (id && !M.equals(black)) ray.applyMatrix4(this.scratch.copy(M).invert())
      for (const group of objects) {
        if (!this.painter.meshes[group.part].visible || !ray.intersectsBox(group.bounds)) continue
        const chunk = this.model.sections[group.part],
          idx = chunk.index,
          pos = chunk.position
        for (const o of group.pieces) {
          if (!ray.intersectsBox(o.box)) continue
          const { start, end } = chunk.ranges[o.range]
          for (let j = start; j < end; j += 3) {
            a.fromArray(pos, idx[j] * 3)
            b.fromArray(pos, idx[j + 1] * 3)
            c.fromArray(pos, idx[j + 2] * 3)
            if (!ray.intersectTriangle(a, b, c, false, tmp)) continue
            tmp.applyMatrix4(M)
            const distance = tmp.distanceTo(cam.position)
            if (distance < closest && distance > cam.near) {
              closest = distance
              where.copy(tmp)
              best = id
            }
          }
        }
      }
    }
    const door = -world.origin.z / world.direction.z
    if (door > 0.0 && door < closest + 0.02) {
      world.at(door, tmp)
      if (tmp.x > 0.42 && tmp.x < 1.366 && tmp.y > 0.053 && tmp.y < 2.12) {
        return { point: tmp.clone(), distance: door, thing: this.get('front') }
      }
    }
    const balcony = (-1.78 - world.origin.z) / world.direction.z
    if (balcony > 0 && balcony < closest + 0.041 && (!inside || world.origin.y > 2.65)) {
      world.at(balcony, tmp)
      if (tmp.x > 2.07 && tmp.x < 3.029 && tmp.y > 2.711 && tmp.y < 4.191)
        return { point: tmp.clone(), distance: balcony, thing: this.get('upper-door') }
    }
    if (best < 0) return null
    let thing = best ? this.root(best) : undefined
    if (inside && thing?.key === 'garden-frame' && where.y < 0.1 && this.gardenOpen) {
      // A click on the stone step walks through. The frame and handle
      // remain available to swing the door shut from either side.
      where.z = rearZ + (world.origin.z < rearZ ? 0.19 : -0.29)
      return { point: where, distance: closest, floor: true }
    }
    if (thing?.kind === 'hint') thing = this.get(thing.extra!)
    const mat = where.y < 0.068 && where.x > 0.46 && where.x < 1.39 && where.z > -0.03 && where.z < 0.721
    if (mat) thing = this.get('front')
    const floor =
      !thing && inside && (where.y < 0.105 || (where.y >= 2.673 && where.y < 2.724)) && where.z < -0.018
    return { point: where, thing, distance: closest, floor }
  }
}
