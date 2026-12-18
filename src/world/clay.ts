// A small metre-based modelling vocabulary. The same deterministic builders run in the
// light transport pass and the interactive viewer. All meshes are indexed and Y-up.
import {
  Matrix3,
  Matrix4,
  Quaternion,
  Euler,
  Vector3,
  CatmullRomCurve3,
  BufferGeometry,
  Shape,
  ExtrudeGeometry,
} from 'three'

export const PI = Math.PI,
  TAU = 2 * PI,
  R = PI / 180
export const { sin, cos, sqrt, min, max, pow, abs } = Math
export type P = [number, number, number]
export type Pair = [number, number]
export type Rotation = P | Quaternion
export const origin: P = [0, 0, 0],
  up: P = [0, 1, 0]
export const V = (p: P) => new Vector3(...p)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (n: number, a = 0, b = 1) => max(a, min(b, n))
export const rot = (r: Rotation) =>
  r instanceof Quaternion ? r : new Quaternion().setFromEuler(new Euler(r[0], r[1], r[2], 'YXZ'))
export const along = (end: P, start: P = origin, axis: P = up) =>
  new Quaternion().setFromUnitVectors(V(axis).normalize(), V(end).sub(V(start)).normalize())
export const times = (n: number, cb: (i: number, u: number) => void) => {
  for (let i = 0; i < n; i++) cb(i, i / max(1, n - 1))
}
export function rgb(color: string): P {
  const c = parseInt(color.replace('#', ''), 16)
  return [c >> 16, (c >> 8) & 255, c & 255]
}
export function mix(a: string, b: string, t: number) {
  const A = rgb(a),
    B = rgb(b)
  return (
    '#' +
    A.map((c, i) =>
      Math.round(clamp(lerp(c, B[i], t), 0, 255))
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  )
}
export function tone(a: string, t: number) {
  return mix(a, t < 0 ? '#1f110b' : '#fff4cf', abs(t))
}
export class Seed {
  private n: number
  constructor(n = 2741) {
    this.n = n
  }
  num(a = 0, b = 1) {
    this.n = (this.n * 1664525 + 1013904223) >>> 0
    return a + (b - a) * (this.n / 4294967296)
  }
  pick<T>(arr: readonly T[]) {
    return arr[Math.floor(this.num(0, arr.length))]
  }
  hue(c: string, t = 0.07) {
    return tone(c, this.num(-t, t))
  }
}

export enum Surface {
  Satin,
  Plaster,
  Cedar,
  Clay,
  Leaf,
  Glaze,
  Iron,
  Brass,
  Linen,
  Soil,
  Petal,
  Glass,
  Milk,
  Light,
  PaperLight,
  GlassDark,
  Stone,
  Bark,
  Print,
  Ink,
  GlazedArt,
  Textile,
  ShinyLeaf,
  Jade,
  Felt,
  Mat,
  Bulb,
  NightLight,
  GoldCoin,
  Frond,
  Vessel,
  Flow,
  Wheel,
  Copper,
  KilnIron,
  Washi,
  Cactus,
  PaintedLantern,
  CrestLantern,
}
export type Finish = { c: string; m: Surface; uv?: [number, number, number, number] }
export type Paint = Finish | string
export function paint(c: string, m = Surface.Satin): Finish {
  return { c, m }
}
export const wood = (c = '#a35c3c') => paint(c, Surface.Cedar)
export const plaster = (c: string) => paint(c, Surface.Plaster)
export const metal = (c = '#423831') => paint(c, Surface.Iron)
export const brass = paint('#d59a3e', Surface.Brass)
export const clay = (c: string) => paint(c, Surface.Clay)
export const glaze = (c: string) => paint(c, Surface.Glaze)
export const fabric = (c: string) => paint(c, Surface.Linen)
export const green = (c: string) => paint(c, Surface.Leaf)
export const pink = (c: string) => paint(c, Surface.Petal)

export type Region =
  | 'building'
  | 'terrace'
  | 'roof'
  | 'garden'
  | 'cherry'
  | 'left'
  | 'front'
  | 'right'
  | 'rear'
  | 'case'
  | 'interior'
  | 'insideL'
  | 'insideR'
  | 'counter'
  | 'mascot'
  | 'wonders'
  | 'glass'
  | 'loft'
  | 'craft'
export type Behavior =
  | 'plant'
  | 'blossom'
  | 'shop'
  | 'keeper'
  | 'lantern'
  | 'gardenDoor'
  | 'bell'
  | 'fan'
  | 'joint'
  | 'lucky'
  | 'special'
  | 'friend'
  | 'drawer'
  | 'switch'
  | 'curtain'
  | 'exit'
  | 'post'
  | 'leaf'
  | 'desk'
  | 'hint'
  | 'window'
  | 'watering'
  | 'upstairs'
  | 'wheel'
  | 'glazes'
  | 'bonsai'
export interface Thing {
  id: number
  key: string
  name: string
  kind: Behavior
  anchor: P
  size: number
  parent: number
  extra?: string
}
export type Lamp = { pos: P; r: number; color: P; dir: P; power: number; key?: string }
export type ShapeData = { v: number[]; n: number[]; uv: number[]; idx: number[]; t: number[] }
export type Piece = {
  shape: ShapeData
  mat: Finish
  transform: Matrix4
  id: number
  region: Region
  solid: boolean
  index: number
}
export const raw = (): ShapeData => ({ v: [], n: [], uv: [], idx: [], t: [] })
export function pt(s: ShapeData, p: P, n: P, u = 0, v = 0, t = 1) {
  const i = s.v.length / 3
  s.v.push(...p)
  s.n.push(...n)
  s.uv.push(u, v)
  s.t.push(t)
  return i
}
export function quad(s: ShapeData, a: number, b: number, c: number, d: number, reverse = false) {
  if (reverse) s.idx.push(a, d, b, b, d, c)
  else s.idx.push(a, b, d, b, c, d)
}
// Normalize analytic normals. For shaped grids compute true smooth normals from the surface.
function normals(s: ShapeData) {
  const v = s.v,
    n = s.n,
    I = s.idx
  n.fill(0)
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3,
      b = I[i + 1] * 3,
      c = I[i + 2] * 3
    const x = v[b] - v[a],
      y = v[b + 1] - v[a + 1],
      z = v[b + 2] - v[a + 2]
    const u = v[c] - v[a],
      w = v[c + 1] - v[a + 1],
      k = v[c + 2] - v[a + 2]
    const nx = y * k - z * w,
      ny = z * u - x * k,
      nz = x * w - y * u
    for (const j of [a, b, c]) {
      n[j] += nx
      n[j + 1] += ny
      n[j + 2] += nz
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
    n[i] /= len
    n[i + 1] /= len
    n[i + 2] /= len
  }
  return s
}
export function fromThree(g: BufferGeometry) {
  const s = raw(),
    p = g.getAttribute('position'),
    n = g.getAttribute('normal'),
    uv = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++)
    pt(s, [p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], uv?.getX(i), uv?.getY(i))
  if (g.index) s.idx = Array.from(g.index.array)
  else for (let i = 0; i < p.count; i++) s.idx.push(i)
  return s
}

const cache = new Map<string, ShapeData>()
function memo(key: string, fn: () => ShapeData) {
  let entry = cache.get(key)
  if (!entry) {
    entry = fn()
    cache.set(key, entry)
  }
  return entry
}
export function smoothBox(size: P, r: number, step: number, seg: number): ShapeData {
  return memo('b' + [...size, r, step, seg].join(), () => {
    const s = raw(),
      half = size.map((x) => x * 0.5) as P,
      rad = max(0, min(...half, r) * 0.999)
    // Central faces are divided at regular intervals to receive the indirect light field.
    // Edges are arcs, with shared analytic normals across all 6 patches.
    function positions(h: number) {
      const mid = h - rad,
        arr: number[] = []
      const slices = step <= 0 ? 1 : Math.max(1, Math.ceil((2 * mid) / step))
      if (rad > 0) for (let i = 0; i < seg; i++) arr.push(-mid - rad * Math.tan(((seg - i) * PI) / (4 * seg)))
      for (let i = 0; i <= slices; i++) arr.push(mid * ((2 * i) / slices - 1))
      if (rad > 0) for (let i = 1; i <= seg; i++) arr.push(mid + rad * Math.tan((i * PI) / (4 * seg)))
      return arr
    }
    const coords = half.map(positions)
    const major = half.indexOf(max(...half))
    for (let a = 0; a < 3; a++)
      for (let face = -1; face <= 1; face += 2) {
        const b = (a + 1) % 3,
          c = (a + 2) % 3,
          U = coords[b],
          W = coords[c],
          start = s.t.length
        for (let j = 0; j < W.length; j++)
          for (let i = 0; i < U.length; i++) {
            const p: P = [0, 0, 0],
              n: P = [0, 0, 0]
            p[a] = face * half[a]
            p[b] = U[i]
            p[c] = W[j]
            if (rad > 0) {
              for (let k = 0; k < 3; k++) n[k] = p[k] - clamp(p[k], rad - half[k], half[k] - rad)
              const l = Math.hypot(...n)
              for (let k = 0; k < 3; k++) {
                p[k] += n[k] * (rad / l - 1)
                n[k] /= l
              }
            } else n[a] = face
            let u = major === a ? p[b] : p[major],
              v = major === c ? p[b] : p[c]
            // The grain on a board follows its long axis even after it has been turned.
            if (major === a) {
              u = p[b] * 0.45
              v = p[c]
            }
            const id = pt(s, p, n, u, v)
            if (i > 0 && j > 0) quad(s, id - U.length - 1, id - U.length, id, id - 1, face < 0)
          }
        if (start === s.t.length) throw Error('Empty face')
      }
    return s
  })
}
export function ellipsoid(count: number, parallels: number) {
  return memo('s' + count + ',' + parallels, () => {
    const s = raw()
    for (let j = 0; j <= parallels; j++) {
      const a = (j / parallels - 0.5) * PI
      for (let i = 0; i < count; i++) {
        const b = (i * TAU) / count,
          x = sin(b) * cos(a),
          z = cos(b) * cos(a)
        const p: P = [x, sin(a), z]
        pt(s, p, p, i / count, j / parallels)
        if (j > 0) {
          const l = (j - 1) * count + i,
            r = (j - 1) * count + ((i + 1) % count)
          if (j > 1) s.idx.push(l, r, l + count)
          if (j < parallels) s.idx.push(r, r + count, l + count)
        }
      }
    }
    return s
  })
}
export type Profile = [number, number, number?][]
export function turned(prof: Profile, count = 32, ribs = 0, depth = 0, hasUV = false) {
  const s = raw(),
    end = prof.length - 1,
    N = hasUV ? count + 1 : count,
    height = max(0.00001, ...prof.map((p) => p[1]))
  for (let j = 0; j < prof.length; j++) {
    const [r, y, t = 1] = prof[j],
      u = prof[max(0, j - 1)],
      w = prof[min(end, j + 1)]
    const a = Math.atan2(y - u[1], r - u[0]),
      b = Math.atan2(w[1] - y, w[0] - r)
    const n1 = (j ? sin(a) : 0) + (j < end ? sin(b) : 0),
      n2 = (j ? -cos(a) : 0) + (j < end ? -cos(b) : 0)
    for (let i = 0; i < N; i++) {
      const f = (i * TAU) / count - (hasUV ? PI : 0),
        F = 1 + depth * cos(ribs * f),
        slope = (depth * ribs * sin(ribs * f)) / F
      const n: P = [n1 * (sin(f) + slope * cos(f)), n2 * F, n1 * (cos(f) - slope * sin(f))]
      const length = Math.hypot(...n) || 1
      pt(
        s,
        [r * F * sin(f), y, r * F * cos(f)],
        n.map((v) => v / length) as P,
        i / count,
        (y - prof[0][1]) / height,
        t,
      )
      if (j > 0 && i < count) {
        const l = (j - 1) * N + i,
          h = (j - 1) * N + ((i + 1) % N)
        if (abs(u[0]) > 0.0000001) s.idx.push(l, h, l + N)
        if (abs(r) > 0.0000001) s.idx.push(h, h + N, l + N)
      }
    }
  }
  return s
}
export function swept(points: P[], radii: number[], count: number, steps: number, flute = 0) {
  const s = raw(),
    curve = new CatmullRomCurve3(points.map(V))
  const frames = curve.computeFrenetFrames(steps, false)
  for (let j = 0; j <= steps; j++) {
    const f = j / steps,
      p = curve.getPointAt(f),
      rAt = curve.getUtoTmapping(f, 0) * (radii.length - 1),
      a = Math.floor(rAt)
    const radius = lerp(radii[a], radii[min(a + 1, radii.length - 1)], rAt - a)
    for (let i = 0; i < count; i++) {
      const theta = (TAU * i) / count
      const n = frames.normals[j]
        .clone()
        .multiplyScalar(cos(theta))
        .addScaledVector(frames.binormals[j], sin(theta))
      const pos = p.clone().addScaledVector(n, radius * (1 + flute * sin(theta * 5 + f * 2)))
      pt(s, pos.toArray(), n.toArray(), f * curve.getLength(), (i / count) * TAU * radius)
      if (j > 0) {
        const l = (j - 1) * count + i,
          h = (j - 1) * count + ((i + 1) % count)
        quad(s, l, h, h + count, l + count)
      }
    }
  }
  for (const e of [0, steps]) {
    const id = pt(
      s,
      points[e === 0 ? 0 : points.length - 1],
      frames.tangents[e]
        .clone()
        .multiplyScalar(e === 0 ? -1 : 1)
        .toArray(),
    )
    for (let i = 0; i < count; i++) {
      const l = e * count + i,
        h = e * count + ((i + 1) % count)
      s.idx.push(id, e === 0 ? h : l, e === 0 ? l : h)
    }
  }
  return s
}
export function sculpt(
  count: number,
  rows: number,
  fn: (a: number, t: number) => P,
  tint?: (a: number, t: number) => number,
  flip = false,
) {
  const s = raw()
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU,
        t = j / rows
      pt(s, fn(a, t), origin, i / count, t, tint?.(a, t))
      if (j > 0) {
        const l = (j - 1) * count + i,
          h = (j - 1) * count + ((i + 1) % count)
        quad(s, l, h, h + count, l + count, flip)
      }
    }
  return normals(s)
}
const identity = new Quaternion()
const defaultScale: P = [1, 1, 1]
export class Studio {
  parts: Piece[] = []
  things: Thing[] = [{ id: 0, name: '', key: '', kind: 'joint', anchor: origin, size: 0, parent: 0 }]
  lamps: Lamp[] = []
  rnd = new Seed()
  private m = new Matrix4()
  private id = 0
  private section: Region = 'building'
  private responds = true
  transform(p: P, rotation: Rotation = identity, scale: P = defaultScale) {
    return new Matrix4().compose(V(p), rot(rotation), V(scale)).premultiply(this.m)
  }
  world(p: P) {
    return V(p).applyMatrix4(this.m).toArray()
  }
  group(p: P, rotation: Rotation, fn: () => void, scale: P = defaultScale) {
    const save = this.m
    this.m = this.transform(p, rotation, scale)
    fn()
    this.m = save
  }
  region(r: Region, fn: () => void) {
    const old = this.section
    this.section = r
    fn()
    this.section = old
  }
  decoration(fn: () => void) {
    const old = this.responds
    this.responds = false
    fn()
    this.responds = old
  }
  thing(kind: Behavior, key: string, name: string, pos: P, size: number, fn: () => void, extra?: string) {
    const old = this.id
    this.id = this.things.length
    this.things.push({
      id: this.id,
      kind,
      key: key || kind + '-' + this.id,
      name,
      anchor: this.world(pos),
      size,
      parent: old,
      extra,
    })
    fn()
    const id = this.id
    this.id = old
    return id
  }
  lamp(p: P, r: number, color: P, power: number, dir: P = origin, key?: string) {
    const d = V(dir).transformDirection(this.m)
    this.lamps.push({ pos: this.world(p), r, color, power, dir: d.toArray(), key })
  }
  add(shape: ShapeData, mat: Paint, p: P = origin, rotation: Rotation = identity, scale: P = defaultScale) {
    const m = typeof mat === 'string' ? paint(mat) : mat
    const glass = m.m === Surface.Glass
    this.parts.push({
      shape,
      mat: m,
      transform: this.transform(p, rotation, scale),
      id: this.id,
      region: glass ? 'glass' : this.section,
      solid: this.responds && !glass,
      index: this.parts.length,
    })
  }
  box(p: P, size: P, mat: Paint, r = 0.012, q: Rotation = identity, step = 0.085, bevels = 1) {
    this.add(smoothBox(size, r, step, bevels), mat, p, q)
  }
  ball(
    p: P,
    r: number | P,
    mat: Paint,
    q: Rotation = identity,
    count = 12,
    rows = Math.max(6, Math.round(count * 0.65)),
  ) {
    this.add(ellipsoid(count, rows), mat, p, q, typeof r === 'number' ? [r, r, r] : r)
  }
  lathe(p: P, prof: Profile, mat: Paint, count = 32, q: Rotation = identity, ribs = 0, depth = 0, uv = false) {
    this.add(turned(prof, count, ribs, depth, uv), mat, p, q)
  }
  cyl(p: P, r: number, h: number, mat: Paint, round = 0.003, q: Rotation = identity, count = 20, top = r) {
    const y = h * 0.5,
      s = min(round, y * 0.95, min(r, top) * 0.8)
    let profile: Profile
    if (s <= 0)
      profile = [
        [0, -y],
        [r, -y],
        [r, -y + 0.00001],
        [top, y - 0.00001],
        [top, y],
        [0, y],
      ]
    else
      profile = [
        [0, -y],
        [r - s, -y],
        [r - s * 0.268, -y + 0.268 * s],
        [r, -y + s],
        [top, y - s],
        [top - s * 0.268, y - 0.268 * s],
        [top - s, y],
        [0, y],
      ]
    this.add(
      memo('c' + [r, h, count, top, s].join(), () => turned(profile, count)),
      mat,
      p,
      q,
    )
  }
  torus(p: P, r: number, minor: number, mat: Paint, q: Rotation = identity, count = 28, sides = 7) {
    this.add(
      memo('o' + [r, minor, count, sides].join(), () => {
        const prof: Profile = []
        for (let i = 0; i <= sides; i++) {
          const a = TAU * (i / sides - 0.5)
          prof.push([r + minor * cos(a), minor * sin(a)])
        }
        return turned(prof, count)
      }),
      mat,
      p,
      q,
    )
  }
  line(a: P, b: P, r: number, mat: Paint, top = r, count = 8) {
    const p = V(a),
      v = V(b).sub(p),
      h = v.length()
    if (h < 1e-6) return
    this.add(
      memo('l' + [count, top / r].join(), () =>
        turned(
          [
            [0, -0.5],
            [1, -0.5],
            [1, -0.4999],
            [top / r, 0.4999],
            [top / r, 0.5],
            [0, 0.5],
          ],
          count,
        ),
      ),
      mat,
      p.addScaledVector(v, 0.5).toArray(),
      along(b, a),
      [r, h, r],
    )
  }
  bar(a: P, b: P, w: number, depth: number, mat: Paint, r = 0.004) {
    const p = V(a),
      v = V(b).sub(p)
    this.box(p.addScaledVector(v, 0.5).toArray(), [w, v.length(), depth], mat, r, along(b, a))
  }
  path(points: P[], r: number | number[], mat: Paint, count = 8, steps = (points.length - 1) * 4, flute = 0) {
    this.add(swept(points, typeof r === 'number' ? [r, r] : r, count, steps, flute), mat)
  }
  relief(p: P, path: Pair[], thick: number, mat: Paint, bevel: number, q: Rotation = identity) {
    const sh = new Shape()
    path.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)))
    sh.closePath()
    const g = new ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 5,
    })
    g.translate(0, 0, -thick / 2)
    this.add(fromThree(g), mat, p, q)
  }
}
export { Matrix3, Vector3, Quaternion, Matrix4 }
