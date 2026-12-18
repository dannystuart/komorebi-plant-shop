import { Matrix3, Vector3, type P, type Region, type Studio, type Piece, clamp, rgb } from './clay'
export interface Section {
  region: Region
  position: Float32Array
  normal: Int8Array
  color: Uint8Array
  uv: Int16Array
  action: Uint16Array
  index: Uint32Array
  begin: number
  ranges: Range[]
  solid: Uint32Array
  n: number
}
export interface Range {
  start: number
  end: number
  first: number
  last: number
  id: number
  min: P
  max: P
  solid: boolean
}
// Extruded type can leave three collinear points on the cap of a stroke.
// A collapsed face can still hit a pixel during a pan. Its interpolated
// lighting can overflow and spread through the glow pass. Match the cutoff
// in transport.cpp using the final positions, after rounding to Float32.
// Compact only the draw list. Keep the light solver's input byte-for-byte.
function compactSignFaces(position: Float32Array, index: Uint32Array, start: number, end: number) {
  const a = new Vector3(),
    ab = new Vector3(),
    ac = new Vector3()
  let write = start
  for (let read = start; read < end; read += 3) {
    const i = index[read],
      j = index[read + 1],
      k = index[read + 2]
    a.fromArray(position, 3 * i)
    ab.fromArray(position, 3 * j).sub(a)
    ac.fromArray(position, 3 * k).sub(a)
    if (ab.cross(ac).lengthSq() < 2e-9 ** 2) continue
    index[write++] = i
    index[write++] = j
    index[write++] = k
  }
  return write
}
export function compile(scene: Studio, transport = false) {
  const sections: Section[] = []
  let total = 0,
    triangles = 0
  const parts = new Map<Region, Piece[]>()
  for (const p of scene.parts) {
    if (!parts.has(p.region)) parts.set(p.region, [])
    parts.get(p.region)!.push(p)
  }
  const point = new Vector3(),
    N = new Vector3(),
    nm = new Matrix3()
  for (const [region, list] of parts) {
    const n = list.reduce((s, p) => s + p.shape.t.length, 0),
      m = list.reduce((s, p) => s + p.shape.idx.length, 0)
    const position = new Float32Array(3 * n),
      normal = new Int8Array(3 * n),
      uv = new Int16Array(2 * n),
      action = new Uint16Array(n),
      color = new Uint8Array(4 * n),
      index = new Uint32Array(m)
    const solid = new Uint32Array(
        transport ? list.reduce((s, p) => s + (p.solid ? p.shape.idx.length : 0), 0) : 0,
      ),
      ranges: Range[] = []
    let i = 0,
      k = 0,
      write = 0
    for (const part of list) {
      const { shape, mat, transform, id } = part
      const { v, n: nn, uv: tex, t, idx } = shape
      const pColor = rgb(mat.c)
      nm.getNormalMatrix(transform)
      const min: P = [Infinity, Infinity, Infinity],
        max: P = [-Infinity, -Infinity, -Infinity]
      const first = i,
        start = k
      const shift = mat.uv || mat.m >= 29 ? [0, 0] : [(part.index * 0.731) % 1, (part.index * 0.4167) % 1]
      const end = i + t.length
      for (let j = 0; i < end; i++, j++) {
        point.fromArray(v, 3 * j).applyMatrix4(transform)
        N.fromArray(nn, 3 * j).applyNormalMatrix(nm)
        const b = i * 3
        position[b] = point.x
        position[b + 1] = point.y
        position[b + 2] = point.z
        normal[b] = Math.round(N.x * 127)
        normal[b + 1] = Math.round(N.y * 127)
        normal[b + 2] = Math.round(N.z * 127)
        for (let x = 0; x < 3; x++) {
          if (position[b + x] < min[x]) min[x] = position[b + x]
          if (position[b + x] > max[x]) max[x] = position[b + x]
          color[4 * i + x] = clamp(Math.round(pColor[x] * t[j]), 0, 255)
        }
        color[4 * i + 3] = mat.m
        action[i] = id
        for (let x = 0; x < 2; x++) {
          const raw = tex[j * 2 + x]
          const val = mat.uv ? mat.uv[x] + raw * mat.uv[2 + x] : shift[x] + raw
          uv[2 * i + x] = clamp(Math.round(val * (mat.uv ? 30000 : 6144)), -32767, 32767)
        }
      }
      for (let j = 0; j < idx.length; j++) {
        const a = idx[j] + first
        index[k++] = a
        if (transport && part.solid) solid[write++] = a + total
      }
      if (scene.things[id].key === 'sign-letters') k = compactSignFaces(position, index, start, k)
      ranges.push({ id, min, max, start, end: k, first, last: i, solid: part.solid })
    }
    sections.push({
      region,
      n,
      begin: total,
      position,
      normal,
      color,
      action,
      uv,
      index: index.subarray(0, k),
      ranges,
      solid,
    })
    total += n
    triangles += k / 3
  }
  return { sections, total, triangles, lamps: scene.lamps, things: scene.things }
}
export type Layout = ReturnType<typeof compile>
export function report(model: Layout) {
  return [
    model.total +
      ' vertices · ' +
      model.triangles +
      ' triangles · ' +
      model.things.length +
      ' things · ' +
      model.lamps.length +
      ' lamps',
    ...model.sections.map((s) => [s.region, s.n, s.index.length / 3].join(' ')),
  ].join('\n')
}
export function transportMesh(scene: Layout) {
  const n = scene.total,
    ni = scene.sections.reduce((a, b) => a + b.solid.length, 0)
  const vb = new Float32Array(n * 10),
    idx = new Uint32Array(ni)
  let ib = 0
  for (const s of scene.sections) {
    for (let i = 0; i < s.n; i++) {
      const t = (s.begin + i) * 10
      for (let k = 0; k < 3; k++) {
        vb[t + k] = s.position[i * 3 + k]
        vb[t + 3 + k] = s.normal[i * 3 + k] / 127
        const c = s.color[i * 4 + k] / 255
        vb[t + 6 + k] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
      }
      vb[t + 9] = s.color[i * 4 + 3]
    }
    idx.set(s.solid, ib)
    ib += s.solid.length
  }
  const lamps = new Float32Array(
    scene.lamps.flatMap((l) => [
      ...l.pos,
      l.r,
      ...l.color,
      l.power,
      ...l.dir,
      l.key === 'garden' ? 1 : l.key === 'globe' ? 2 : 0,
    ]),
  )
  const header = new Uint32Array([n, ni / 3, lamps.length / 12, 3])
  return [header, vb, idx, lamps]
}
