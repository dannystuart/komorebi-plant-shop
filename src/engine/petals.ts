import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  SphereGeometry,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  ShaderMaterial,
  Shape,
  Vector3,
} from 'three'
import { Seed, PI, TAU, sin, cos, clamp, rot, lerp, V } from '../world/clay'
import { film } from './shading'
import { smooth } from './sky'
import type { Painter } from './renderer'

const vertexShader = `
 varying vec3 n,tint;
 varying vec3 pos;
 void main(){
   pos=(instanceMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   n=normalize(mat3(instanceMatrix)*normal);
   tint=instanceColor;
 }
`
const fragmentShader = `
 varying vec3 n,tint;
 varying vec3 pos;
 uniform vec3 uSunDir,uSun,uSky;
 uniform float uDay,uInside,uGlitter;
 #ifdef DRIFT
 uniform highp sampler2D stillDepth;
 uniform float uExposure,compensation;
 ${film}
 #endif
 void main(){
   vec3 normal=normalize(n);
   vec3 v=normalize(cameraPosition-pos);
   float sheen=pow(abs(dot(normal,normalize(uSunDir+v))),12.);
   vec3 base=tint*(.19+uSky*.76+.61*uSun*(.48+.52*abs(dot(normal,uSunDir))));
   base+=sheen*.104*uSun;
   vec3 ember=tint*(1.76+sheen*.75+.25*uDay)+.016;
   vec3 lit=mix(base,ember,uGlitter);
   #ifdef DRIFT
    // The cached scene is already in display colours. Test each floating
    // petal against its original depth, including the gap under the branches.
    if(gl_FragCoord.z>texelFetch(stillDepth,ivec2(gl_FragCoord.xy),0).x)discard;
    lit=film(lit*uExposure*compensation);
   #endif
   gl_FragColor=vec4(lit,1.);
 }
`
function petal() {
  const mesh = new BufferGeometry(),
    points: number[] = [],
    normals: number[] = [],
    idx: number[] = []
  const W = 7,
    H = 8
  for (let j = 0; j <= H; j++) {
    const v = j / H
    for (let i = 0; i <= W; i++) {
      const u = (i / W) * 2 - 1
      const x = 0.38 * u * (0.46 + 0.666 * v) * Math.sqrt(0.005 + sin(v * PI))
      const z = v - 0.5 - 0.087 * Math.exp(-u * u * 21) * v ** 5
      points.push(x, 0.23 * u * u * (0.23 + 0.52 * v) + 0.21 * z * z, z)
      normals.push(-u * 0.74, 1, -z * 0.58)
      const k = i + j * (W + 1)
      if (i && j) idx.push(k, k - W - 2, k - 1, k, k - W - 1, k - W - 2)
    }
  }
  mesh.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  mesh.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  mesh.setIndex(idx)
  return mesh
}
function charm(kind: string) {
  const s = new Shape()
  if (kind === 'heart') {
    s.moveTo(0, -0.462)
    s.bezierCurveTo(-0.18, -0.256, -0.514, -0.073, -0.465, 0.211)
    s.bezierCurveTo(-0.419, 0.482, -0.119, 0.51, 0, 0.318)
    s.bezierCurveTo(0.119, 0.51, 0.419, 0.482, 0.465, 0.211)
    s.bezierCurveTo(0.514, -0.073, 0.18, -0.256, 0, -0.462)
  } else {
    s.moveTo(0, 0.642)
    s.quadraticCurveTo(0.055, 0.083, 0.391, 0)
    s.quadraticCurveTo(0.055, -0.083, 0, -0.642)
    s.quadraticCurveTo(-0.055, -0.083, -0.391, 0)
    s.quadraticCurveTo(-0.055, 0.083, 0, 0.642)
  }
  return new ExtrudeGeometry(s, {
    depth: 0.067,
    steps: 1,
    curveSegments: 8,
    bevelThickness: 0.045,
    bevelSize: 0.034,
    bevelSegments: 2,
  })
}
interface Confetti {
  heart: boolean
  seed: number
  start: number
  span: number
  base: Vector3
  speed: Vector3
  size: number
  colour: Color
}
const matrix = new Matrix4(),
  point = new Vector3(),
  size = new Vector3()
const palette = ['#ff8d82', '#f77c8c', '#fe8d84', '#ffc3a8', '#fe8c78', '#ffc4a8']
const golden = ['#ffb93e', '#ffdc69', '#ffaf33', '#ffeca4']
const random = new Seed(1593)
const instance = (r: Painter, g: BufferGeometry, n: number, glitter: boolean) => {
  const m = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { ...r.params, uGlitter: { value: glitter ? 1 : 0 } },
    side: DoubleSide,
  })
  const mesh = new InstancedMesh(g, m, n)
  mesh.frustumCulled = false
  mesh.setColorAt(0, new Color(1, 1, 1))
  mesh.count = 0
  mesh.name = 'Petals'
  r.world.add(mesh)
  return mesh
}
function put(m: InstancedMesh, p: Vector3, q: Quaternion, r: number, c: Color) {
  const i = m.count
  if (i >= m.instanceMatrix.count) return
  matrix.compose(p, q, size.setScalar(r))
  m.setMatrixAt(i, matrix)
  m.setColorAt(i, c)
  m.count++
}
export class Breeze {
  falling: InstancedMesh
  hearts: InstancedMesh
  flashes: InstancedMesh
  drops: InstancedMesh
  lure = false
  pouring = -20
  bursts: Confetti[] = []
  seed: number[] = []
  colours: Color[] = []
  time = 0
  blossom = -50
  reduced = false
  private drift: ShaderMaterial[]
  private particles: InstancedMesh[]
  constructor(r: Painter) {
    this.falling = instance(r, petal(), 90, false)
    this.hearts = instance(r, charm('heart'), 46, true)
    this.flashes = instance(r, charm('spark'), 155, true)
    this.drops = instance(r, new SphereGeometry(1, 12, 9), 28, false)
    this.particles = [this.falling, this.flashes, this.hearts, this.drops]
    this.drift = this.particles.map(
      (m) =>
        new ShaderMaterial({
          vertexShader,
          fragmentShader,
          side: DoubleSide,
          defines: { DRIFT: 1 },
          uniforms: {
            ...(m.material as ShaderMaterial).uniforms,
            stillDepth: { value: r.frame.depthTexture },
            compensation: r.mix.material.uniforms.compensation,
          },
        }),
    )
    for (let i = 0; i < 90; i++) {
      this.seed.push(random.num())
      this.colours.push(new Color(random.pick(palette)))
    }
  }
  shake() {
    this.blossom = this.time
  }
  celebrate(pos: Vector3, cam: PerspectiveCamera, scale = 1, hearts = true, big = false) {
    const d = pos.distanceTo(cam.position)
    const visible = 2 * Math.tan((cam.fov * PI) / 360) * d
    const s = clamp(visible * 0.138, 0.112, 1.02) * scale
    const n = this.reduced ? 2 : big ? 26 : hearts ? 9 : 8
    const base = pos.clone().addScaledVector(cam.getWorldDirection(new Vector3()), -0.12 * s)
    for (let i = 0; i < n; i++) {
      const heart = (i % 4 === 0 || (big && i % 7 === 0)) && hearts
      const speed = V([random.num(-0.508, 0.508), random.num(0.48, 1.167), random.num(0.056, 0.148)])
        .multiplyScalar(s * (big ? 1.524 : 1))
        .applyQuaternion(cam.quaternion)
      this.bursts.push({
        heart,
        start: this.time + random.num(0, 0.181),
        seed: random.num(0, TAU),
        span: random.num(0.735, 1.143),
        speed,
        base,
        size: (heart ? 0.143 : 0.082) * s * random.num(0.781, 1.172),
        colour: new Color(random.pick(heart ? ['#fc5273', '#fb5662', '#fe8888'] : golden)),
      })
    }
  }
  update(time: number, camera: PerspectiveCamera, inside: number, day: number) {
    this.time = time
    const { falling: f, hearts, flashes, drops } = this
    f.count = hearts.count = flashes.count = drops.count = 0
    if (time - this.pouring < 2.26)
      for (let i = 0; i < 21; i++) {
        const u = (time - this.pouring - 0.721 - i * 0.029) / 0.332
        if (u <= 0 || u >= 1) continue
        const a = i * 2.39
        point.set(
          1.389 - u * (0.133 + 0.023 * cos(a)),
          3.655 - 0.052 * u - 0.246 * u * u,
          -3.056 - u * (0.043 + 0.034 * sin(a)),
        )
        const r = 0.0118 * (1 + 0.079 * sin(a)) * Math.sin(PI * u) ** 0.41
        size.set(r, r * 1.632, r)
        matrix.compose(point, rot([0, 0, -0.43 + 0.42 * u]), size)
        drops.setMatrixAt(drops.count, matrix)
        drops.setColorAt(drops.count++, new Color(0.331, 0.833, 0.983))
      }
    const t = this.reduced ? 0 : time
    if (inside < 0.992) {
      for (let i = 0; i < 90; i++) {
        const q = this.seed[i],
          d = i > 36
        const phase = i * 2.39996
        const age = d
          ? (t - this.blossom - q * 0.358) / (2.7 + 0.814 * q)
          : (t * (0.113 + 0.057 * q) + i * 0.618034) % 1
        if (age < 0 || age > 1 || (d && this.reduced)) continue
        const u = Math.min(0.819, age) / 0.819
        const swing = sin(phase + q * 1.735 + t * 0.597)
        const x =
          -0.777 +
          cos(phase) * 0.961 -
          u * (0.645 + q * 0.733) +
          swing * u * 0.435 +
          0.117 * sin(t * 2.86 + phase)
        const z = -4.138 + sin(phase) * 0.903 + u * (1.872 * q - 0.565) + u * 0.483 * sin(t * 0.899 + phase * 4)
        const ground = x < -1.174 || z < -5.119 ? -0.165 : x < 0.82 && z < -3.214 ? 0.262 : 0.007
        const y = lerp(2.2 + q * 1.215, ground, u) + sin(PI * u) * (0.041 * sin(phase + time * 2.4) + 0.149)
        point.set(x, y, z)
        const radius =
          (0.051 + 0.058 * q) *
          smooth(0, 0.064, age) *
          (1 - smooth(0.893, 1, age)) *
          (1 - smooth(0.682, 0.946, inside))
        const fall = 1 - smooth(0.92, 1, u)
        const rotq = rot([
          fall * (0.68 + sin(t * 2.62 + phase) * 1.41),
          q * 3.759 + sin(phase + t * 0.891),
          fall * 0.684 * sin(t * 2.353 + phase),
        ])
        put(f, point, rotq, radius, this.colours[i])
      }
    }
    this.bursts = this.bursts.filter((e) => {
      const u = (time - e.start) / e.span
      if (u < 0) return true
      if (u > 1) return false
      const k = 0.063 + u * (1.72 - 0.812 * u)
      point.copy(e.base).addScaledVector(e.speed, k)
      point.x += Math.sin(e.seed + u * TAU) * 0.257 * e.size
      point.y -= u * u * e.size * (e.heart ? 0.827 : 2.37)
      const spin = rot([
        0.126 * sn(u, e.seed),
        0.22 * sn(2 * u, e.seed),
        e.heart ? 0.211 * sn(u, e.seed) : 2.015 * u + e.seed,
      ])
      spin.premultiply(camera.quaternion)
      const r =
        e.size * Math.pow(Math.max(0.0001, sin(PI * u)), 0.61) * (e.heart ? 1 : 0.8 + sn(u, e.seed) * 0.238)
      put(e.heart ? hearts : flashes, point, spin, r, e.colour)
      return true
    })
    if (!this.reduced) {
      const factor = 1 - smooth(0.01, 0.67, day)
      if (factor > 0.015 && inside < 0.991)
        for (let i = 0; i < 29; i++) {
          const v = this.seed[i],
            a = i * 2.39996 + 0.21 * sin(t * 0.715 + i)
          const r = 2.79 + v * 1.194
          const k = clamp(0.343 + 0.663 * sin(t * 1.597 + i * 3.81))
          point.set(1.416 + r * cos(a), 0.371 + v * 1.815 + 0.295 * sin(a + t * 0.618), -1.65 + r * sin(a))
          put(
            flashes,
            point,
            camera.quaternion,
            0.039 * k * factor * (1 - inside),
            new Color(1.942, 1.002, 0.196),
          )
        }
      if (this.lure && factor > 0.01 && inside < 0.99) {
        for (let i = 0; i < 12; i++) {
          const a = i * 2.39996 + time * (0.416 + 0.847 * this.seed[i])
          const orbit = 0.238 + 0.196 * (1 + sin(t * 0.686 + a * 0.7)) * 0.5
          const pulse = 0.5 + 0.5 * sin(time * 2.737 + a * 3)
          point.set(
            4.119 + orbit * cos(a),
            0.337 + 0.469 * this.seed[i] + 0.173 * sin(a * 1.4 + t * 0.663),
            2.931 + orbit * sin(a),
          )
          put(
            flashes,
            point,
            camera.quaternion,
            0.042 * (0.3 + 0.7 * pulse) * factor * (1 - inside),
            new Color(2.48, 1.932, 0.339),
          )
        }
      }
      if (inside > 0.126 && day > 0.243)
        for (let i = 0; i < 61; i++) {
          const v = this.seed[i],
            a = i * 2.39996
          point.set(
            1.278 + 1.558 * v + 0.091 * cos(t * 0.541 + a),
            0.55 + 1.274 * ((i * 0.614134 + t * 0.0381) % 1),
            -1.526 - 0.824 * sin(a + t * 0.073),
          )
          const intensity = clamp(0.27 + 0.73 * sin(t * 1.618 + a))
          put(
            flashes,
            point,
            camera.quaternion,
            0.0084 * intensity * day * (inside - 0.1),
            new Color(0.848, 0.629, 0.309),
          )
        }
    }
    for (const mesh of [f, hearts, flashes, drops]) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor!.needsUpdate = true
      }
    }
  }
  // Only the moving particles need to be submitted again at rest.
  capture(r: Painter, camera: PerspectiveCamera, time: number) {
    for (const mesh of this.particles) mesh.visible = false
    r.captureStill(camera, time)
    for (const mesh of this.particles) mesh.visible = mesh.count > 0
  }
  driftOver(r: Painter, camera: PerspectiveCamera) {
    r.showStill()
    for (let i = 0; i < this.particles.length; i++) {
      const mesh = this.particles[i]
      if (!mesh.visible) continue
      const material = mesh.material
      mesh.material = this.drift[i]
      r.gl.render(mesh, camera)
      mesh.material = material
    }
  }
  dispose() {
    for (const material of this.drift) material.dispose()
    for (const mesh of [this.falling, this.hearts, this.flashes, this.drops]) {
      mesh.geometry.dispose()
      ;(mesh.material as ShaderMaterial).dispose()
      mesh.dispose()
    }
  }
}
const sn = (u: number, t: number) => Math.sin(TAU * u + t)
