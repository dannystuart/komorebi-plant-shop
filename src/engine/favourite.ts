import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Matrix4,
  Mesh,
  Raycaster,
  ShaderMaterial,
  Vector2,
  type PerspectiveCamera,
} from 'three'
import { worldFrag, worldVertex, depthFrag, depthVertex } from './shading'
import type { Painter } from './renderer'
import type { Thing } from '../world/clay'

// The souvenir is a second instance of the real product at Sumi's feet.
export class Favourite {
  mesh: Mesh<BufferGeometry, ShaderMaterial>
  cast: Mesh<BufferGeometry, ShaderMaterial>
  aim = new Matrix4()
  ray = new Raycaster()
  current?: Thing
  muted = false
  constructor(readonly painter: Painter) {
    const geo = new BufferGeometry()
    const params = { ...painter.params, uDisplay: { value: this.aim } }
    const mat = new ShaderMaterial({
      uniforms: params,
      vertexShader: worldVertex,
      fragmentShader: worldFrag,
      defines: { FAVOURITE: 1 },
      side: DoubleSide,
    })
    const shadow = new ShaderMaterial({
      uniforms: params,
      vertexShader: depthVertex,
      fragmentShader: depthFrag,
      defines: { FAVOURITE: 1 },
      side: DoubleSide,
      colorWrite: false,
    })
    this.mesh = new Mesh(geo, mat)
    this.cast = new Mesh(geo, shadow)
    this.mesh.visible = this.cast.visible = false
    this.mesh.frustumCulled = this.cast.frustumCulled = false
    painter.world.add(this.mesh)
    painter.shade.add(this.cast)
  }
  show(thing?: Thing) {
    this.current = thing
    const r = this.painter
    this.mesh.visible = this.cast.visible = !!thing
    r.params.uFavourite.value = thing ? 1 : 0
    r.dirty = true
    if (!thing) return
    const personal = thing.key === 'clay'
    const index = r.model.sections.findIndex((s) => s.region === (personal ? 'craft' : 'insideR'))
    const source = r.meshes[index].geometry
    const idx: number[] = []
    const table = r.model.sections[index]
    for (const range of table.ranges)
      if (range.id === thing.id || r.model.things[range.id].parent === thing.id) {
        for (let i = range.start; i < range.end; i++) idx.push(table.index[i])
      }
    // Shared attributes stay owned by the shop. Reuse just the selected indices.
    const geo = this.mesh.geometry
    for (const key in source.attributes) geo.setAttribute(key, source.attributes[key])
    geo.boundingBox = null
    geo.boundingSphere = null
    if (!geo.index) geo.setIndex(new BufferAttribute(new Uint32Array(180000), 1))
    geo.index!.array.set(idx)
    geo.index!.needsUpdate = true
    geo.setDrawRange(0, idx.length)
    const scale = personal ? 2.813 : 1.726
    const [x, y, z] = thing.anchor
    this.aim
      .makeTranslation(4.119, -0.171, 2.931)
      .multiply(new Matrix4().makeRotationY(personal ? -0.286 : 0.733))
      .multiply(new Matrix4().makeScale(scale, scale, scale))
      .multiply(new Matrix4().makeTranslation(-x, -y, -z))
  }
  pick(cam: PerspectiveCamera, x: number, y: number) {
    if (!this.current || this.muted) return
    this.ray.setFromCamera(new Vector2(x, y), cam)
    const ray = this.ray.ray,
      inv = this.aim.clone().invert()
    const p = ray.origin.clone(),
      q = ray.direction.clone()
    ray.applyMatrix4(inv)
    const hit = this.ray.intersectObject(this.mesh, false)[0]
    ray.origin.copy(p)
    ray.direction.copy(q)
    if (hit) {
      const point = hit.point.applyMatrix4(this.aim)
      return { point, thing: this.current, distance: point.distanceTo(cam.position) }
    }
  }
  dispose() {
    this.mesh.material.dispose()
    this.cast.material.dispose()
    this.mesh.geometry.dispose()
  }
}
