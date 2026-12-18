import { PerspectiveCamera, Vector3 } from 'three'
import { type Thing, clamp, cos, lerp, sin, PI, V } from '../world/clay'
import type { Painter } from './renderer'

export class Showcase {
  camera = new PerspectiveCamera(32, 1, 0.019, 60)
  yaw = -PI / 2
  pitch = 0.252
  scale = 1
  turn = -PI / 2
  tilt = 0.252
  zoom = 1
  item?: Thing
  claimed = false
  solo = false
  constructor(readonly painter: Painter) {}
  show(item: Thing) {
    this.item = item
    const r = this.painter
    this.turn = -PI * 0.494
    this.yaw = -PI * 0.564
    this.tilt = 0.253
    this.pitch = 0.31
    this.zoom = this.scale = 1
    r.solo = true
    r.params.uIsolated.value = 1
    r.params.uPortrait.value = 1
    r.params.uProduct.value.fromArray(item.anchor)
    // Share the actual world vertex buffers with the turntable. No proxy.
    r.meshes.forEach((m, i) => {
      const s = r.model.sections[i]
      m.visible = false
      if (s.region !== 'insideR') return
      let first = Infinity,
        last = 0
      for (const a of s.ranges) {
        if (a.id === item.id || r.model.things[a.id].parent === item.id) {
          first = Math.min(first, a.start)
          last = Math.max(last, a.end)
        }
      }
      if (first < last) {
        m.geometry.setDrawRange(first, last - first)
        m.visible = true
      }
    })
    r.setSun(14.65, 0.15)
    r.params.uSunDir.value.set(-0.64, 0.716, 0.478).normalize()
    r.params.uSun.value.setRGB(0.85, 0.776, 0.649)
    r.params.uLo.value.setRGB(0.669, 0.738, 0.519)
    r.params.uHi.value.setRGB(0.882, 0.825, 0.603)
  }
  hide() {
    if (!this.item) return
    this.item = undefined
    const r = this.painter
    r.solo = false
    for (const m of r.meshes) {
      m.visible = true
      m.geometry.setDrawRange(0, Infinity)
    }
    r.params.uIsolated.value = 0
    r.params.uPortrait.value = 0
    r.sunHour = -1
    r.dirty = true
  }
  spin(dx: number, dy: number) {
    this.turn -= dx * 0.0102
    this.tilt = clamp(this.tilt + dy * 0.008, -0.092, 1.31)
  }
  magnify(factor: number) {
    this.zoom = clamp(this.zoom * factor, 0.623, 1.412)
  }
  update(dt: number, w: number, h: number, plain = false) {
    if (!this.item) return
    const c = this.camera
    const at = V(this.item.anchor)
    at.y += this.item.key === 'fuji' ? 0.174 : 0.217
    const d = 1 - Math.exp(-dt * 12.94)
    this.yaw = lerp(this.yaw, this.turn, d)
    this.pitch = lerp(this.pitch, this.tilt, d)
    this.scale = lerp(this.scale, this.zoom, d)
    const small = (w < 723 && h > 540) || w / h < 0.918
    const margin = plain ? 0 : Math.min(w * 0.405, 405)
    const height = plain ? h : small ? Math.max(212, h - 320) : h
    const width = plain ? w : small ? w : w - margin
    const radius = (plain ? 0.543 : 0.751) * this.scale * Math.max(h / height, h / (width * 1.074))
    const distance = radius / (2 * Math.tan((15 * PI) / 180))
    c.aspect = w / h
    c.fov = 30
    c.position
      .copy(at)
      .addScaledVector(
        new Vector3(sin(this.yaw) * cos(this.pitch), sin(this.pitch), cos(this.yaw) * cos(this.pitch)),
        distance,
      )
    c.lookAt(at)
    c.setViewOffset(w, h, plain || small ? 0 : margin * 0.49, plain || !small ? 0 : (h - height) * 0.49, w, h)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}
