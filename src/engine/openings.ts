import { Box3, Frustum, Matrix4, Vector3, type PerspectiveCamera } from 'three'
import { gardenDoor, gardenPane, rearZ } from '../world/plan'
// Project the bounding box of a display onto the plane of each real
// opening from the eye. The test is conservative even at a grazing angle.
class Opening {
  bounds: Box3
  constructor(
    readonly side: boolean,
    readonly sign: number,
    readonly plane: number,
    readonly low: number,
    readonly high: number,
    readonly sill: number,
    readonly lintel: number,
  ) {
    this.bounds = side
      ? new Box3(new Vector3(plane - 0.07, sill, low), new Vector3(plane + 0.07, lintel, high))
      : new Box3(new Vector3(low, sill, plane - 0.07), new Vector3(high, lintel, plane + 0.07))
  }
  through(e: Vector3, b: Box3): boolean {
    const axis = this.side ? 'x' : 'z',
      across = this.side ? 'z' : 'x'
    const depth = this.sign * (e[axis] - this.plane)
    // Room bounds start up to 0.102 m inside the opening planes. Overlap
    // both tests across the jamb so a crossing never hides the entire room.
    if (depth < -0.12) return false
    if (depth < 0.08) return true
    const front = this.sign * ((this.sign > 0 ? b.max : b.min)[axis] - this.plane)
    const back = this.sign * ((this.sign > 0 ? b.min : b.max)[axis] - this.plane)
    if (back >= 0) return true
    const a = depth / (depth - back),
      c = front < 0 ? depth / (depth - front) : 1
    const u = e[across],
      x = b.min[across] - u,
      xx = b.max[across] - u
    if (u + Math.min(a * x, c * x) > this.high || u + Math.max(a * xx, c * xx) < this.low) return false
    const y = b.min.y - e.y,
      yy = b.max.y - e.y
    return !(e.y + Math.min(a * y, c * y) > this.lintel || e.y + Math.max(a * yy, c * yy) < this.sill)
  }
}
const garden = [gardenPane, gardenDoor].map(
  ({ left, right, bottom, top }) =>
    new Opening(false, -1, rearZ + 0.078, left - 0.052, right + 0.052, bottom - 0.06, top + 0.06),
)
const downstairs = [
  ...garden,
  new Opening(false, 1, -0.08, 0.313, 3.066, -0.056, 2.24),
  new Opening(true, 1, 3.571, -1.976, -0.392, 0.712, 2.149),
]
const upstairs = [
  new Opening(false, 1, -1.854, 1.974, 3.119, 2.626, 4.26),
  new Opening(false, -1, -3.353, 1.69, 2.349, 3.318, 4.124),
  new Opening(true, 1, 3.571, -2.988, -2.318, 3.113, 3.93),
]
export class Openings {
  private frustum = new Frustum()
  private matrix = new Matrix4()
  private room = 0
  private eye = new Vector3()
  private seesGarden = false
  village = true
  update(cam: PerspectiveCamera) {
    const e = this.eye.copy(cam.position)
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const w = e.x > 0.17 && e.x < 3.48 && e.z > -3.25
    this.room = w && e.y < 2.31 && e.z < -0.165 ? 1 : w && e.y > 2.617 && e.y < 4.218 && e.z < -1.942 ? 2 : 0
    this.seesGarden = this.room === 1 && garden.some((o) => this.frustum.intersectsBox(o.bounds))
    this.village =
      this.room === 0 ||
      (this.room === 1 ? downstairs : upstairs).some((w) => this.frustum.intersectsBox(w.bounds))
  }
  visible(name: string, b: Box3) {
    const e = this.eye
    if (!this.frustum.intersectsBox(b)) return false
    switch (name) {
      case 'insideL':
      case 'insideR':
      case 'counter':
      case 'interior':
        return this.room === 1 || (this.room !== 2 && downstairs.some((o) => o.through(e, b)))
      case 'loft':
      case 'craft':
        return this.room === 2 || (this.room !== 1 && upstairs.some((o) => o.through(e, b)))
      case 'front':
      case 'right':
      case 'left':
        return this.room !== 2
      case 'case':
        return !this.room
      case 'rear':
      case 'wonders':
      case 'cherry':
        return this.room !== 1 || this.seesGarden
      case 'roof':
        return !this.room
      case 'terrace':
        return this.room !== 1
      case 'garden':
        return true
      default:
        return true
    }
  }
}
