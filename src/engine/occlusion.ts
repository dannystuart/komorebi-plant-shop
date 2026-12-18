import { Box3, Matrix4, Vector3, type BufferGeometry } from 'three'
import type { Section } from '../world/pack'
import type { Openings } from './openings'

import { rearPanels, rearZ } from '../world/plan'

type Axis = 'x' | 'y' | 'z'
// Opaque rectangles set just inside the actual masonry, not the panes, timber
// or curtains. A projected bound must be completely covered by ONE rectangle.
// Partial overlap costs us a draw, never a missing pixel.
class Panel {
  readonly a: Axis
  readonly b: Axis
  constructor(
    readonly axis: Axis,
    readonly plane: number,
    readonly lo: number,
    readonly hi: number,
    readonly bottom: number,
    readonly top: number,
  ) {
    this.a = axis === 'x' ? 'z' : 'x'
    this.b = axis === 'y' ? 'z' : 'y'
  }
  hides(eye: Vector3, box: Box3) {
    const k = this.axis,
      front = eye[k] - this.plane
    if (front > 0 ? box.max[k] >= this.plane : box.min[k] <= this.plane) return false
    if (Math.abs(front) < 0.009) return false
    const n = front / (eye[k] - box.min[k]),
      m = front / (eye[k] - box.max[k])
    const x = eye[this.a],
      l = box.min[this.a] - x,
      r = box.max[this.a] - x
    if (x + Math.min(n * l, m * l) < this.lo || x + Math.max(n * r, m * r) > this.hi) return false
    const y = eye[this.b],
      b = box.min[this.b] - y,
      t = box.max[this.b] - y
    return y + Math.min(n * b, m * b) > this.bottom && y + Math.max(n * t, m * t) < this.top
  }
}
const walls = [
  new Panel('y', 2.489, 0.003, 3.647, -3.422, -0.008),
  new Panel('x', 0.079, -3.336, -0.182, 0.016, 2.384),
  ...rearPanels.map(
    ([l, r, bottom, top]) => new Panel('z', rearZ + 0.078, l + 0.013, r - 0.013, bottom + 0.016, top - 0.016),
  ),
  new Panel('x', 3.57, -3.327, -1.93, 0.014, 2.383),
  new Panel('x', 3.57, -3.327, -0.029, 0.016, 0.76),
  new Panel('z', -0.08, 1.6, 3.622, 0.022, 0.461),
  new Panel('x', 0.071, -3.422, -1.805, 2.67, 4.343),
  new Panel('z', -1.85, 0.097, 2.028, 2.666, 4.324),
  new Panel('z', -3.351, 0.098, 1.741, 2.669, 4.322),
  new Panel('z', -3.351, 0.098, 3.544, 2.669, 3.351),
  new Panel('y', 4.37, 0.099, 3.552, -3.322, -1.907),
]
interface Span {
  start: number
  end: number
  bounds: Box3
  id: number
}
const matrix = new Matrix4(),
  current = new Box3(),
  low = new Vector3(),
  high = new Vector3()
// Subdivide an index stream at object boundaries. Compact adjacent visible
// spans back into one draw. The lighting/shadow pass uses the original stream.
export class Coverage {
  private runs: Span[] = []
  private batched = false
  constructor(section: Section) {
    for (const item of section.ranges) {
      const previous = this.runs.at(-1)
      low.fromArray(item.min)
      high.fromArray(item.max)
      if (previous && previous.id === item.id && item.end - previous.start < 17946) {
        previous.bounds.expandByPoint(low).expandByPoint(high)
        previous.end = item.end
      } else {
        this.runs.push({
          start: item.start,
          end: item.end,
          bounds: new Box3(low.clone(), high.clone()),
          id: item.id,
        })
      }
    }
  }
  combine(g: BufferGeometry, eye: Vector3, openings: Openings, name: string, poses: ArrayLike<number>) {
    let last = -100000,
      used = 0
    const groups = g.groups
    for (const entry of this.runs) {
      current.copy(entry.bounds)
      if (entry.id) current.applyMatrix4(matrix.fromArray(poses, 16 * entry.id))
      if (!openings.visible(name, current)) continue
      let hidden = false
      for (const wall of walls)
        if (wall.hides(eye, current)) {
          hidden = true
          break
        }
      if (hidden) continue
      if (entry.start - last < 1503) {
        const group = groups[used - 1]
        group.count = entry.end - group.start
      } else {
        const old = groups[used]
        if (!old) g.addGroup(entry.start, entry.end - entry.start, 0)
        else {
          old.start = entry.start
          old.count = entry.end - entry.start
        }
        ++used
      }
      last = entry.end
    }
    groups.length = used
    this.batched = true
    return used > 0
  }
  restore(g: BufferGeometry) {
    if (!this.batched && g.groups.length === 1) return
    g.clearGroups()
    g.addGroup(0, g.index!.count, 0)
    this.batched = false
  }
}
