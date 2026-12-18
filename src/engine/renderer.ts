import { negative } from './negative'
import { Coverage } from './occlusion'
import { Openings } from './openings'
import { contactFrag } from './contact'
import {
  WebGLRenderer,
  Scene,
  Mesh,
  Box3,
  FrontSide,
  BufferGeometry,
  BufferAttribute,
  ShaderMaterial,
  TextureLoader,
  DataTexture,
  FloatType,
  RGBAFormat,
  Matrix4,
  Vector2,
  Vector3,
  Texture,
  NearestFilter,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  ClampToEdgeWrapping,
  WebGLRenderTarget,
  HalfFloatType,
  UnsignedIntType,
  DepthTexture,
  OrthographicCamera,
  PerspectiveCamera,
  DoubleSide,
  Color,
  UnsignedByteType,
  NoBlending,
  type IUniform,
} from 'three'
import { Street } from './street'
import { papers, solar, smooth } from './sky'
import {
  depthVertex,
  depthFrag,
  worldVertex,
  worldFrag,
  fullscreenVert,
  backdropFrag,
  reduceFrag,
  outputFrag,
} from './shading'
import type { Layout, Section } from '../world/pack'
import fieldsUrl from '../../assets/fields.png?url'
import artUrl from '../../assets/paper.png?url'
import lightUrl from '../../assets/glow.gz?url'

import doorUrl from '../../assets/garden.gz?url'

export async function irradiance(url = lightUrl) {
  const response = await fetch(url)
  if (!response.ok) throw Error('Light table could not be read')
  const data = await response.arrayBuffer()
  if (new Uint8Array(data)[0] !== 31) return new Uint8Array(data)
  const d = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(d).arrayBuffer())
}
export async function resources() {
  const loader = new TextureLoader()
  const [fields, art, light, garden] = await Promise.all([
    loader.loadAsync(fieldsUrl),
    loader.loadAsync(artUrl),
    irradiance(),
    irradiance(doorUrl),
  ])
  fields.wrapS = fields.wrapT = RepeatWrapping
  art.wrapS = art.wrapT = ClampToEdgeWrapping
  fields.minFilter = art.minFilter = LinearMipmapLinearFilter
  art.anisotropy = 4
  fields.anisotropy = 2
  return { fields, art, light, garden }
}
type Library = Awaited<ReturnType<typeof resources>>
const unif = <T>(value: T) => ({ value })
const identity = new Matrix4()
function fullTriangle() {
  const tri = new BufferGeometry()
  tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  return tri
}
// Sparse open-door transport. Each active point stores the same ten RGBA
// fields as the main light table. The joint index shares the vertex stream
// with the table coordinates to stay within WebGL 2's attribute limit.
function gardenLight(scene: Layout, lib: Library, valid: boolean) {
  const n = scene.total
  const patch = lib.garden
  const view = new DataView(patch.buffer, patch.byteOffset, patch.byteLength)
  const count = valid && view.getUint32(0, true) === n ? view.getUint32(4, true) : 0
  const height = Math.max(1, Math.ceil(count / 128))
  const texels = new Uint8Array(1280 * 4 * height)
  const joints = new Uint16Array(3 * n)
  for (const s of scene.sections) for (let i = 0; i < s.n; i++) joints[3 * (s.begin + i)] = s.action[i]
  for (let j = 0; j < count; j++) {
    const i = view.getUint32(8 + 4 * j, true)
    joints[3 * i + 1] = (j % 128) * 10
    joints[3 * i + 2] = 1 + Math.floor(j / 128)
    for (let k = 0; k < 40; k++) texels[j * 40 + k] = lib.light[k * n + i] + patch[8 + (4 + k) * count + j]
  }
  const texture = new DataTexture(texels, 1280, height, RGBAFormat, UnsignedByteType)
  texture.needsUpdate = true
  lib.garden = new Uint8Array()
  return { texture, joints }
}
function geometry(s: Section, light: Uint8Array, total: number, valid: boolean, joints: Uint16Array) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(s.position, 3))
  g.setAttribute('normal', new BufferAttribute(s.normal, 3, true))
  g.setAttribute('uv', new BufferAttribute(s.uv, 2))
  g.setAttribute('aJoint', new BufferAttribute(joints.subarray(3 * s.begin, 3 * (s.begin + s.n)), 3))
  g.setAttribute('aBase', new BufferAttribute(s.color, 4))
  const attrs = ['aSky', 'aFill', 'aSun', 'aWest', 'aDome', 'aBulb', 'aGarden', 'aDawn', 'aDusk', 'aGlobe']
  for (let k = 0; k < attrs.length; k++) {
    const values = new Uint8Array(4 * s.n)
    if (valid) {
      for (let ch = 0; ch < 4; ch++) {
        const offset = (4 * k + ch) * total + s.begin
        for (let j = 0; j < s.n; j++) values[4 * j + ch] = light[offset + j]
      }
    }
    g.setAttribute(attrs[k], new BufferAttribute(values, 4, true))
  }
  g.setIndex(new BufferAttribute(s.index, 1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}
function layer(geo: BufferGeometry, fragmentShader: string, uniforms: Record<string, IUniform>) {
  const mat = new ShaderMaterial({
    vertexShader: fullscreenVert,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  })
  const mesh = new Mesh(geo, mat)
  mesh.frustumCulled = false
  return mesh
}
export class Painter {
  gl: WebGLRenderer
  street: Street
  world = new Scene()
  shade = new Scene()
  frame: WebGLRenderTarget
  contact: WebGLRenderTarget
  occlusion: Mesh<BufferGeometry, ShaderMaterial>
  aoEnabled = true
  outline = 1.92
  depthLens = new Vector3()
  levels: WebGLRenderTarget[] = []
  depth: WebGLRenderTarget
  sunCamera = new OrthographicCamera(-5.65, 5.65, 5.65, -5.65, 1.5, 16.5)
  lens = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  pose: DataTexture
  private shadowPose: DataTexture
  private garden: DataTexture
  private transforms: Float32Array
  model: Layout
  meshes: Mesh[] = []
  cast: Mesh[] = []
  sheet = fullTriangle()
  private still = new WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  })
  private copy = layer(
    this.sheet,
    `
    uniform sampler2D still;
    void main(){gl_FragColor=texelFetch(still,ivec2(gl_FragCoord.xy),0);}
  `,
    { still: unif(this.still.texture) },
  )
  bg: Mesh<BufferGeometry, ShaderMaterial>
  mix: Mesh<BufferGeometry, ShaderMaterial>
  blur: Mesh<BufferGeometry, ShaderMaterial>
  openings = new Openings()
  bounds: Box3[] = []
  coverage: (Coverage | null)[] = []
  loft: ShaderMaterial
  pot: ShaderMaterial
  opaque: ShaderMaterial
  glass: ShaderMaterial
  shadow: ShaderMaterial
  info = { draws: 0, triangles: 0, hdr: true, cache: true }
  params = {
    uDoorLight: unif(0),
    uGardenLight: unif<Texture | null>(null),
    uPose: unif<Texture | null>(null),
    uShadowPose: unif<Texture | null>(null),
    uPaper: unif<Texture | null>(null),
    uFields: unif<Texture | null>(null),
    uOccluders: unif<Texture | null>(null),
    uSunMatrix: unif(new Matrix4()),
    uSunDir: unif(new Vector3()),
    uSun: unif(new Color()),
    uSky: unif(new Color()),
    uPotColor: unif(new Color('#97b079')),
    uPattern: unif(0),
    uPotRatio: unif(3.62),
    uWeights: unif(new Vector3()),
    uHorizon: unif(new Vector3()),
    uLamps: unif(1),
    uPaperLight: unif(new Color()),
    uShelf: unif(1),
    uLampLevel: unif(1),
    uDay: unif(1),
    uInside: unif(0),
    uTime: unif(0),
    uLo: unif(new Color()),
    uHi: unif(new Color()),
    uExposure: unif(1),
    uShadowSize: unif(new Vector2(1 / 11.3, 1 / 15)),
    uCameraRay: unif(new Matrix4()),
    uEye: unif(new Vector3()),
    uDimensions: unif(new Vector2()),
    uLightCache: unif(1),
    uBounce: unif(1),
    uDivide: unif(-1),
    uShadows: unif(1),
    uPortrait: unif(0),
    uIsolated: unif(0),
    uFavourite: unif(0),
    uFirefly: unif(0),
    uKeepsake: unif(0),
    uProduct: unif(new Vector3()),
  }
  solo = false
  sunHour = -1
  private lastSun = new Vector3()
  dirty = true
  paper: string = papers[0].low
  hour = 14.6
  inside = 0
  scale = 1
  library: Library
  constructor(canvas: HTMLCanvasElement, model: Layout, lib: Library) {
    this.model = model
    const gl = (this.gl = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'default',
      stencil: false,
      depth: true,
    }))
    gl.autoClear = false
    gl.info.autoReset = false
    this.library = lib
    const p = this.params
    p.uPaper.value = lib.art
    p.uFields.value = lib.fields
    this.info.cache = lib.light.length === model.total * 40
    if (!this.info.cache)
      console.warn('Preview lighting — rebuild the light table', model.total, lib.light.length / 40)
    p.uLightCache.value = this.info.cache ? 1 : 0
    const data = (this.transforms = new Float32Array(16 * model.things.length))
    for (let i = 0; i < model.things.length; i++) identity.toArray(data, 16 * i)
    this.pose = new DataTexture(data, 4, model.things.length, RGBAFormat, FloatType)
    this.pose.needsUpdate = true
    p.uPose.value = this.pose
    // Retain the exact joint transforms used by the current depth image. A
    // swaying leaf must not move through the shadow it cast a moment ago.
    this.shadowPose = new DataTexture(data.slice(), 4, model.things.length, RGBAFormat, FloatType)
    p.uShadowPose.value = this.shadowPose
    this.opaque = new ShaderMaterial({
      vertexShader: worldVertex,
      fragmentShader: worldFrag,
      uniforms: p,
      side: FrontSide,
    })
    this.loft = new ShaderMaterial({
      vertexShader: worldVertex,
      fragmentShader: worldFrag,
      defines: { LOFT: 1 },
      uniforms: p,
      side: FrontSide,
    })
    this.pot = new ShaderMaterial({
      vertexShader: worldVertex,
      fragmentShader: worldFrag,
      defines: { CRAFT: 1 },
      uniforms: p,
      side: FrontSide,
    })
    this.glass = new ShaderMaterial({
      vertexShader: worldVertex,
      fragmentShader: worldFrag,
      uniforms: p,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    this.glass.forceSinglePass = true
    this.shadow = new ShaderMaterial({
      vertexShader: depthVertex,
      fragmentShader: depthFrag,
      uniforms: p,
      side: DoubleSide,
      colorWrite: false,
    })
    const { texture, joints } = gardenLight(model, lib, this.info.cache)
    this.garden = texture
    p.uGardenLight.value = texture
    for (const s of model.sections) {
      const g = geometry(s, lib.light, model.total, this.info.cache, joints)
      const mesh: Mesh = new Mesh(
        g,
        s.region === 'glass'
          ? this.glass
          : s.region === 'craft'
            ? this.pot
            : s.region === 'loft'
              ? this.loft
              : this.opaque,
      )
      this.bounds.push(
        g
          .boundingBox!.clone()
          .expandByScalar(
            s.region === 'rear' || s.region === 'glass'
              ? 0.93
              : s.region === 'cherry' || s.region === 'roof' || s.region === 'mascot'
                ? 0.48
                : 0.265,
          ),
      )
      mesh.name = s.region
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      this.world.add(mesh)
      this.meshes.push(mesh)
      const split = s.index.length > 100000 && s.region !== 'glass'
      this.coverage.push(split ? new Coverage(s) : null)
      if (split && !Array.isArray(mesh.material)) mesh.material = [mesh.material]
      if (s.region !== 'glass') {
        const caster = new Mesh(g, this.shadow)
        caster.matrixAutoUpdate = false
        caster.name = s.region
        this.shade.add(caster)
        this.cast.push(caster)
      }
    }
    // Once each section has its light fields the contiguous file is redundant.
    lib.light = new Uint8Array()
    const size = 3072
    this.depth = new WebGLRenderTarget(size, size, {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthBuffer: true,
      depthTexture: new DepthTexture(size, size, UnsignedIntType),
    })
    p.uOccluders.value = this.depth.depthTexture
    this.info.hdr =
      gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float')
    const type = this.info.hdr ? HalfFloatType : UnsignedByteType
    this.frame = new WebGLRenderTarget(1, 1, {
      type,
      samples: Math.min(4, gl.capabilities.maxSamples),
      magFilter: LinearFilter,
      minFilter: LinearFilter,
      depthBuffer: true,
      depthTexture: new DepthTexture(1, 1, UnsignedIntType),
    })
    this.contact = new WebGLRenderTarget(1, 1, {
      type,
      magFilter: NearestFilter,
      minFilter: NearestFilter,
      depthBuffer: false,
    })
    this.aoEnabled = this.info.hdr
    for (let i = 0; i < 5; i++)
      this.levels.push(
        new WebGLRenderTarget(1, 1, {
          type,
          depthBuffer: false,
          magFilter: LinearFilter,
          minFilter: LinearFilter,
        }),
      )
    this.street = new Street(this.sheet, p, this.info.hdr)
    this.bg = layer(this.sheet, backdropFrag, { ...p, uVillage: unif(this.street.target.texture) })
    // Draw the seamless background last among opaque objects. The hardware
    // can reject hidden pixels before doing the ground and sky math.
    this.bg.material.vertexShader = fullscreenVert.replace('position.xy,0.,1.', 'position.xy,1.,1.')
    this.bg.material.depthTest = true
    this.bg.renderOrder = 2000
    this.world.add(this.bg)
    this.blur = layer(this.sheet, reduceFrag, {
      src: unif(this.frame.texture),
      texel: unif(new Vector2()),
      first: unif(1),
    })
    const visibility = {
      texel: unif(new Vector2()),
      lens: unif(this.depthLens),
      zBuffer: unif(this.frame.depthTexture),
    }
    this.occlusion = layer(this.sheet, contactFrag, { ...visibility, reach: unif(0.137) })
    this.mix = layer(this.sheet, outputFrag, {
      src: unif(this.frame.texture),
      ...visibility,
      aoField: unif(this.contact.texture),
      contactPower: unif(0),
      exposure: p.uExposure,
      compensation: unif(1),
      veil: unif(0),
      bloom: unif(0.092),
      small: unif(this.levels[1].texture),
      mediumBlur: unif(this.levels[3].texture),
      wide: unif(this.levels[4].texture),
    })
    this.setSun(this.hour)
  }
  setSun(hour: number, inside = 0) {
    this.hour = hour
    this.inside = inside
    const next = solar(hour, inside, this.paper),
      p = this.params
    p.uLamps.value = next.bulbs
    p.uSky.value.copy(next.sky)
    p.uSunDir.value.copy(next.direction)
    p.uSun.value.copy(next.sunlight)
    p.uLo.value.copy(next.low)
    p.uHi.value.copy(next.high)
    p.uDay.value = next.day
    p.uExposure.value = next.exposure
    p.uInside.value = inside
    p.uWeights.value.copy(next.weights)
    p.uHorizon.value.copy(next.horizon)
    p.uPaperLight.value.copy(next.paper)
    p.uShelf.value = next.strip
    if (
      (this.sunHour < 0 || next.direction.distanceToSquared(this.lastSun) > 0.000000097) &&
      next.sunlight.r > 0.0001
    )
      this.dirty = true
  }
  drawShadows() {
    const light = this.sunCamera,
      origin = new Vector3(1.48, 2.2, -1.62)
    light.position.copy(origin).addScaledVector(this.params.uSunDir.value, 9.5)
    light.lookAt(origin)
    light.updateMatrixWorld()
    this.params.uSunMatrix.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    this.gl.setRenderTarget(this.depth)
    this.gl.clear()
    this.gl.render(this.shade, light)
    this.shadowPose.image.data.set(this.transforms)
    this.shadowPose.needsUpdate = true
    this.sunHour = this.hour
    this.lastSun.copy(this.params.uSunDir.value)
    this.dirty = false
  }
  resize(w: number, h: number, scale = 1, samples = 4) {
    this.scale = scale
    w = Math.max(1, Math.round(w * scale))
    h = Math.max(1, Math.round(h * scale))
    const count = Math.min(samples, this.gl.capabilities.maxSamples)
    const changed = this.frame.samples !== count
    this.frame.samples = count
    if (w === this.frame.width && h === this.frame.height) {
      if (changed) this.frame.dispose()
      return
    }
    this.gl.setSize(w, h, false)
    this.frame.setSize(w, h)
    this.contact.setSize(Math.ceil(w * 0.5), Math.ceil(h * 0.5))
    this.params.uDimensions.value.set(w, h)
    this.mix.material.uniforms.texel.value.set(1 / w, 1 / h)
    for (const level of this.levels) {
      w = Math.max(1, Math.floor(w * 0.5))
      h = Math.max(1, Math.floor(h * 0.5))
      level.setSize(w, h)
    }
  }
  captureStill(camera: PerspectiveCamera, time: number) {
    this.still.setSize(this.frame.width, this.frame.height)
    this.render(camera, time, this.still)
  }
  showStill() {
    this.gl.info.reset()
    this.gl.setRenderTarget(null)
    this.gl.clearDepth()
    this.gl.render(this.copy, this.lens)
  }
  render(camera: PerspectiveCamera, time: number, output: WebGLRenderTarget | null = null) {
    const gl = this.gl,
      p = this.params
    gl.info.reset()
    if (this.dirty && !this.solo) this.drawShadows()
    camera.updateMatrixWorld()
    if (this.inside > 0.1 && !this.solo) {
      const onTerrace = smooth(2.65, 3.22, camera.position.y) * smooth(-2.33, -1.422, camera.position.z)
      const day = p.uDay.value
      p.uExposure.value = 1.022 + this.inside * (0.124 + 0.283 * day) * (1 - onTerrace) + (1 - day) * 0.137
    }
    p.uCameraRay.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    p.uEye.value.copy(camera.position)
    p.uTime.value = time
    this.openings.update(camera)
    if (this.inside > 0.298 && this.openings.village) this.street.draw(gl, camera, this.lens)
    gl.setRenderTarget(this.frame)
    gl.clear()
    this.meshes.forEach((m, i) => {
      const ranges = this.coverage[i]
      if (this.solo) {
        ranges?.restore(m.geometry)
        return
      }
      m.visible = this.openings.visible(m.name, this.bounds[i])
      if (m.visible && ranges)
        m.visible = ranges.combine(m.geometry, camera.position, this.openings, m.name, this.transforms)
    })
    gl.render(this.world, camera)
    this.info.triangles = gl.info.render.triangles
    this.mix.material.uniforms.contactPower.value = this.aoEnabled ? this.outline : 0
    if (this.aoEnabled) {
      this.depthLens.set(camera.near, camera.far, 2 / (camera.projectionMatrix.elements[5] * this.frame.height))
      this.occlusion.material.uniforms.reach.value = this.solo ? 0.058 : 0.168 - 0.067 * this.inside
      gl.setRenderTarget(this.contact)
      gl.render(this.occlusion, this.lens)
    }
    const blur = this.blur.material.uniforms
    let value = this.frame
    for (const level of this.levels) {
      blur.src.value = value.texture
      blur.texel.value.set(1 / value.width, 1 / value.height)
      blur.first.value = value === this.frame ? 1 : 0
      gl.setRenderTarget(level)
      gl.render(this.blur, this.lens)
      value = level
    }
    gl.setRenderTarget(output)
    gl.render(this.mix, this.lens)
    this.info.draws = gl.info.render.calls
  }
  linearPhoto() {
    if (!this.info.hdr) throw Error('HDR is unavailable')
    const { width: w, height: h } = this.frame
    const pair = unif(0)
    const surface = new WebGLRenderTarget(w, h, {
      type: UnsignedByteType,
      depthBuffer: false,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    })
    const pass = layer(this.sheet, '#define NEGATIVE\n' + outputFrag, {
      ...this.mix.material.uniforms,
      bluePair: pair,
    })
    try {
      this.gl.setRenderTarget(surface)
      return negative(w, h, (blue, pixels) => {
        pair.value = Number(blue)
        this.gl.render(pass, this.lens)
        this.gl.readRenderTargetPixels(surface, 0, 0, w, h, pixels)
      })
    } finally {
      this.gl.setRenderTarget(null)
      pass.material.dispose()
      surface.dispose()
    }
  }
  dispose() {
    for (const m of this.meshes) m.geometry.dispose()
    for (const m of [
      this.opaque,
      this.glass,
      this.shadow,
      this.loft,
      this.pot,
      this.occlusion.material,
      this.mix.material,
      this.bg.material,
      this.copy.material,
      this.blur.material,
    ])
      m.dispose()
    for (const t of [
      this.frame,
      this.still,
      this.contact,
      ...this.levels,
      this.depth,
      this.pose,
      this.shadowPose,
      this.garden,
      this.sheet,
      this.library.art,
      this.library.fields,
    ])
      t.dispose()
    this.street.dispose()
    this.gl.dispose()
  }
}
