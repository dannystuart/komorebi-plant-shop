import { thrown, wheelCentre, clays, fireflyGlaze, type Design } from '../world/wheel'
import { smooth } from './sky'
import type { Painter } from './renderer'
import type { Section } from '../world/pack'

function kilnShape(i: number) {
  const { v, n } = thrown(i)
  const position = new Float32Array(v.length),
    normal = new Int8Array(n.length)
  const [x, y, z] = wheelCentre
  for (let k = 0; k < v.length; k += 3) {
    position[k] = x + v[k + 2]
    position[k + 1] = y + v[k + 1]
    position[k + 2] = z - v[k]
    normal[k] = Math.round(127 * n[k + 2])
    normal[k + 1] = Math.round(127 * n[k + 1])
    normal[k + 2] = Math.round(-127 * n[k])
  }
  return { position, normal }
}

/** Reshape the real pot between two profiles, including its mouth and
 * the inside wall. Picking, the personal display and the shadow share it. */
export class Wheel {
  private shapes = [0, 1, 2].map(kilnShape)
  private target = 0
  private ratio = 3.62
  private lastOffset = 0
  private lighting: { bytes: Uint8Array; source: Uint8Array; dirty: () => void }[] = []
  private progress = 1
  private section: Section
  private last: Pick<Section, 'position' | 'normal'>
  private id: number
  constructor(readonly painter: Painter) {
    this.id = painter.model.sections.findIndex((s) => s.region === 'craft')
    this.section = painter.model.sections[this.id]
    const { position, normal } = this.section
    this.last = { position: position.slice(), normal: normal.slice() }
    const g = painter.meshes[this.id].geometry
    if (g.boundingSphere) g.boundingSphere.radius += 0.091
    if (g.boundingBox) g.boundingBox.expandByScalar(0.091)
    for (const key of [
      'aSky',
      'aFill',
      'aSun',
      'aWest',
      'aDome',
      'aBulb',
      'aGarden',
      'aDawn',
      'aDusk',
      'aGlobe',
    ]) {
      const attr = g.attributes[key],
        bytes = attr.array as Uint8Array
      this.lighting.push({
        bytes,
        source: bytes.slice(),
        dirty: () => {
          attr.needsUpdate = true
        },
      })
    }
  }
  change(d: Design, instant = false) {
    const p = this.painter.params
    p.uPotColor.value.set(clays[d.finish].color)
    p.uFirefly.value = Number(d.finish === fireflyGlaze)
    p.uPattern.value = d.motif
    if (d.shape !== this.target || (instant && this.progress < 1)) {
      this.last.position.set(this.section.position)
      this.last.normal.set(this.section.normal)
      this.ratio = p.uPotRatio.value
      this.target = d.shape
      this.progress = 0
      if (instant) this.update(1)
    }
  }
  // At a given height, a point passing under a stationary lamp sees the
  // irradiance previously received by its neighbour further around the ring.
  // Move the directional fields under the clay as it turns, with a wrapped seam.
  relight(radians: number) {
    const shift = ((((radians * 96) / (Math.PI * 2)) % 96) + 96) % 96
    if (Math.abs(shift - this.lastOffset) < 0.004) return
    this.lastOffset = shift
    const k = Math.floor(shift),
      t = shift - k
    for (const { source, bytes, dirty } of this.lighting) {
      for (let r = 0; r < bytes.length; r += 97 * 4) {
        let src = 4 * k
        for (let i = r; i < r + 97 * 4; i += 4) {
          const offset = r + src,
            next = src >= 95 * 4 ? r : offset + 4
          for (let j = 0; j < 4; j++) {
            const a = source[offset + j]
            bytes[i + j] = a + 0.5 + (source[next + j] - a) * t
          }
          if ((src += 4) === 96 * 4) src = 0
        }
      }
      dirty()
    }
  }
  update(dt: number) {
    if (this.progress >= 1) return
    const u = (this.progress = Math.min(1, this.progress + dt / 0.424))
    const k = smooth(0, 1, u)
    this.painter.params.uPotRatio.value = this.ratio + ([3.62, 2.51, 5.46][this.target] - this.ratio) * k
    const prev = this.last,
      end = this.shapes[this.target],
      s = this.section
    for (let i = 0; i < s.position.length; i++) {
      s.position[i] = prev.position[i] + (end.position[i] - prev.position[i]) * k
      s.normal[i] = Math.round(prev.normal[i] + (end.normal[i] - prev.normal[i]) * k)
    }
    const g = this.painter.meshes[this.id].geometry
    g.attributes.position.needsUpdate = true
    g.attributes.normal.needsUpdate = true
    if (u >= 1) this.painter.dirty = true
  }
}
