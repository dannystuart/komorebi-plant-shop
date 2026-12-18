import {
  BufferAttribute,
  BufferGeometry,
  HalfFloatType,
  LinearFilter,
  Mesh,
  ShaderMaterial,
  UnsignedByteType,
  WebGLRenderTarget,
  type IUniform,
  type WebGLRenderer,
  type PerspectiveCamera,
  type OrthographicCamera,
} from 'three'
import { Studio, type P, PI, sin, cos, times, paint, Surface, origin } from '../world/clay'
import { compile } from '../world/pack'
import { fullscreenVert } from './shading'

// The view beyond the windows is a second, deliberately soft model. A tiny
// focus buffer lets orbits inside the shop see parallax through every pane.
const skyFrag = `
uniform mat4 uCameraRay;
uniform vec3 uEye,uLo,uHi,uSunDir,uSun;
uniform float uDay;
varying vec2 vUV;
void main(){
  vec4 ray=uCameraRay*vec4(2.*vUV-1.,1.,1.);
  vec3 d=normalize(ray.xyz/ray.w-uEye);
  float altitude=d.y;
  float glow=pow(max(.0,dot(d,uSunDir)),5.);
  vec3 warm=mix(1.61*uLo,vec3(1.113,1.183,1.118),uDay);
  vec3 high=mix(uHi,vec3(.227,.634,1.251),uDay);
  vec3 sky=mix(warm,high,smoothstep(-.116,.581,altitude))+glow*uSun*.52;
  float phi=atan(d.z,d.x);
  float line=.129+sin(4.*phi-.3)*.076+sin(21.*phi+1.2)*.032+.009*cos(61.*phi);
  float m=abs(phi+.212);
  float peak=.352-.481*m-.09*smoothstep(.0,.249,m);
  float edge=max(line,peak);
  vec3 hill=mix(vec3(.041,.06,.113),vec3(.323,.616,.693),uDay);
  if(altitude<edge){
    if(altitude>.24+.009*sin(83.*phi)+.017*cos(157.*phi))hill=mix(warm,vec3(1.712),uDay);
    sky=mix(hill,warm,.23);
  }
  if(altitude<.05+.044*sin(phi*11.)+.011*cos(phi*48.))sky=mix(vec3(.03,.06,.082),vec3(.325,.626,.426),uDay);
  gl_FragColor=vec4(sky,1.);
}
`
const streetVert = `
attribute vec4 aTint;
uniform vec3 uSunDir,uSun,uSky;
uniform float uDay;
varying vec3 light;
void main(){
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  vec3 albedo=pow(aTint.rgb/255.,vec3(2.2));
  float direct=max(0.,dot(normal,uSunDir));
  vec3 shade=(.5+normal.y*.36)*uSky+uSun*(.074+.869*direct);
  vec3 base=albedo*(shade+vec3(.027));
  if(aTint.a==13.)base+=mix(vec3(2.465,1.029,.239),vec3(.295,.149,.058),uDay);
  // Shade the low garden beneath the trees. A warm pool forms on the moss
  // under the stone lantern at dusk. Only used beyond the diorama's edge.
  if(position.z<-5.08 && position.y<1.04){
    vec2 q=position.xz;
    float fleck=sin(4.7*q.x+1.8*q.y)+.52*cos(8.*q.y-2.5*q.x)+.32*sin(13.*q.x-17.*q.y);
    float cover=.26+.36*smoothstep(-.89,.85,fleck)+.17*smoothstep(-.25,.27,position.y);
    float mask=smoothstep(5.08,5.31,-q.y)*(1.-smoothstep(8.4,9.17,-q.y))*(1.-smoothstep(4.26,5.12,q.x))*(1.-smoothstep(.48,1.04,position.y));
    vec2 lamp=q-vec2(1.475,-6.33);
    base*=mix(1.,mix(.9,cover,uDay),mask);
    base+=vec3(.71,.33,.066)*(1.-uDay)*mask*exp(-2.14*dot(lamp,lamp));
  }
  float fog=1.-exp(-min(distance(cameraPosition,position),22.)*.031);
  light=mix(base,mix(vec3(.056,.076,.161),vec3(.868,.984,.956),uDay),fog);
}
`
function otherSide() {
  const g = new Studio(),
    r = g.rnd
  const bark = '#794733',
    dark = '#5c4336'
  function tree(p: P, s: number, pink: boolean) {
    g.group(
      p,
      origin,
      () => {
        g.path(
          [
            [0, 0, 0],
            [0.019, 0.808, -0.167],
            [0.168, 1.408, 0.063],
            [-0.125, 2.059, -0.022],
          ],
          [0.163, 0.154, 0.087, 0.051],
          bark,
          7,
          10,
        )
        for (let i = 0; i < 6; i++) {
          const a = i * 2.4,
            d = r.num(0.326, 0.96)
          const q: P = [d * sin(a), r.num(1.85, 2.737), d * cos(a)]
          g.line([0.036, 1.174, -0.052], q, 0.078, bark, 0.027, 6)
          const c = pink
            ? r.pick(['#ff98a4', '#ffb2af', '#e48c8f', '#ffc19c'])
            : r.pick(['#9eb555', '#5e9948', '#80a14f', '#9cb440'])
          g.ball(q, [0.847, 0.698, 0.782], c, origin, 9, 7)
          times(9, (j) => {
            const b = j * 2.41
            g.ball(
              [q[0] + sin(b) * 0.733, q[1] + r.num(-0.346, 0.429), q[2] + cos(b) * 0.715],
              r.num(0.166, 0.349),
              r.hue(c, 0.14),
              origin,
              6,
              5,
            )
          })
        }
      },
      [s, s, s],
    )
  }
  function cottage(x: number, z: number, top: number, width: number) {
    const roof = r.pick(['#36585a', '#34484b', '#86574b', '#2e5157'])
    const tone = r.pick(['#c59362', '#f6d59a', '#dc966e', '#f2d4b4', '#eea88b'])
    const n = Math.max(3, Math.round(width / 1.127))
    g.box([x, top * 0.5, z - 2.34], [width, top, 4.396], tone, 0, origin, 0)
    for (const side of [-1, 1]) {
      const angle = side * 0.412
      g.box(
        [x, top + 0.486, z - 2.32 + side * 1.41],
        [width + 0.728, 0.204, 3.226],
        roof,
        0.043,
        [angle, 0, 0],
        0,
      )
      g.box([x, top - 0.12, z - 2.32 + side * 2.815], [width + 0.802, 0.196, 0.249], dark, 0.016, origin, 0)
      g.box([x + side * (width * 0.5 - 0.053), top * 0.5, z - 0.112], [0.162, top, 0.211], bark, 0, origin, 0)
    }
    g.box([x, top + 1.09, z - 2.32], [width + 0.891, 0.234, 0.284], roof, 0.047, origin, 0)
    for (let i = 0; i < n; i++) {
      const xx = x + ((i + 0.5) / n - 0.5) * (width - 0.265),
        w = (width - 0.265) / n
      const pane = r.num() < 0.389 ? paint('#ffc175', Surface.Light) : '#485159'
      g.box([xx, top - 1.019, z - 0.073], [w - 0.138, 1.181, 0.124], pane, 0, origin, 0)
      g.box([xx, top - 1.633, z - 0.02], [w, 0.124, 0.19], dark, 0, origin, 0)
      for (let j = -1; j < 2; j++)
        g.box([xx + w * j * 0.291, top - 1.047, z + 0.009], [0.047, 1.23, 0.052], bark, 0, origin, 0)
      g.box([xx, top - 1.091, z + 0.029], [w, 0.067, 0.075], bark, 0, origin, 0)
      if (top > 3.9) {
        g.box([xx, 0.974, z - 0.073], [w - 0.233, 1.948, 0.219], dark, 0, origin, 0)
        g.box([xx, 2.069, z + 0.209], [w + 0.24, 0.168, 0.892], roof, 0.02, [0.3, 0, 0], 0)
        if (i % 2 === 0)
          g.ball([xx, 1.622, z + 0.396], [0.171, 0.264, 0.171], paint('#ff5133', Surface.Light), origin, 9, 7)
      }
    }
  }
  const grey = '#918271'
  g.box([0, -0.25, 0], [58, 0.151, 58], '#91866b', 0, origin, 2.51)
  for (const side of [false, true]) {
    g.group(side ? [8.844, 0, -1.73] : [1.93, 0, 6.529], [0, side ? -PI / 2 : PI, 0], () => {
      g.box([0, -0.154, 2.481], [36, 0.04, 4.71], '#8e8a7e', 0, origin, 1.74)
      g.box([0, -0.067, 0.125], [36, 0.128, 1.185], grey, 0, origin, 1.01)
      for (let i = -9; i <= 9; i++) {
        g.box([i * 1.67, -0.131, 0.866], [1.48, 0.008, 0.058], '#c8b897', 0, origin, 0)
        g.box([i * 1.67, -0.121, 4.64], [1.48, 0.013, 0.056], '#d1c4a9', 0, origin, 0)
      }
      for (let i = -4; i <= 4; i++) {
        if (i !== (side ? 0 : 1)) cottage(i * 5.19, -4.04 - r.num(0, 2.32), r.num(2.731, 5.603), 4.89)
      }
      for (let i = -36; i < 36; i++) {
        if (!side && i >= 6 && i <= 11) continue
        g.box([i * 0.392, 0.358, 0.013], [0.378, 0.87, 0.128], r.hue('#c0b094', 0.09), 0.017, origin, 0)
        g.box([i * 0.392, 0.788, 0.012], [0.39, 0.082, 0.214], grey, 0.017, origin, 0)
        const d = r.num(0.251, 0.694)
        g.ball([i * 0.392, 0.746, -0.45], [0.564, d, 0.598], r.hue('#78a058', 0.162), origin, 8, 6)
        if (i % 3 === 0)
          g.ball(
            [i * 0.392, 0.324, 0.235],
            [0.47, r.num(0.254, 0.751), 0.39],
            r.hue('#a4b34b', 0.11),
            origin,
            8,
            6,
          )
        if (i % 9 === 0) {
          const loc = i * 0.392 + (side ? 1.21 : 0.57)
          tree([loc, -0.04, -1.311], r.num(0.813, 1.354), i % 18 === 0)
        }
      }
      for (let i = -1; i <= 1; i++) {
        g.cyl([i * 12 - 4, 2.778, 0.333], 0.123, 5.67, '#766861', 0, origin, 8)
        g.box([i * 12 - 4, 5.231, 0.333], [0.146, 0.101, 1.681], dark, 0, origin, 0)
        for (let j = 0; j < 3; j++) {
          g.path(
            [
              [i * 12 - 4, 5.258, 0.402 + (j - 1) * 0.608],
              [i * 12 + 2, 4.441 - j * 0.327, 0.45 + (j - 1) * 0.514],
              [i * 12 + 8, 5.258, 0.402 + (j - 1) * 0.608],
            ],
            0.022,
            '#4a4d4a',
            4,
            9,
          )
        }
      }
    })
  }
  // The lane wraps behind the building. Keep its silhouettes and parallax
  // continuous from the rear window through the open workshop doorway.
  function hillside(p: P, turn: number) {
    g.group(p, [0, turn, 0], () => {
      for (let i = -1; i <= 1; i++) {
        cottage(i * 5.03, -2.854 - r.num(0, 1.7), r.num(3.67, 5.254), 4.934)
      }
      g.box([0, 0.25, 0], [18, 0.822, 0.237], '#c29775', 0.04, origin, 0)
      g.box([0, 0.654, 0], [18, 0.118, 0.374], '#537a69', 0.026, origin, 0)
      for (let i = -15; i <= 15; i++) {
        g.ball(
          [i * 0.652, 0.475, 0.119],
          [0.665, r.num(0.216, 0.872), 0.594],
          r.hue('#87aa49', 0.14),
          origin,
          7,
          6,
        )
      }
      for (let i = -2; i <= 2; i++) {
        tree(
          [i * 3.09 + 0.319, -0.032, i % 2 === 0 ? -0.27 : -1.33],
          r.num(1.148, 1.709),
          Math.abs(i) % 2 === 0,
        )
      }
    })
  }
  // A smaller building set well back at the bend in the road.
  g.group([1.93, 0, 6.529], [0, PI, 0], () => cottage(5.26, -9.452, 5.13, 5.98))
  hillside([1.72, 0, -9.146], 0)
  hillside([-7.023, 0, -1.082], PI / 2)
  // Layered eaves and a copper finial, seen over the cherry trees.
  function pagoda(p: P, turn: number) {
    const red = '#b93b20',
      eaves = '#254e4a',
      sun = paint('#feb45c', Surface.Light)
    g.group(p, [0, turn, 0], () => {
      g.box([0, 1.538, 0], [4.619, 3.196, 4.619], '#9c8c70', 0.06, origin, 0)
      for (let i = 0; i < 4; i++) {
        const scale = 1 - 0.112 * i
        g.group(
          [0, 3.132 + i * 1.675, 0],
          origin,
          () => {
            g.box([0, 0.608, 0], [2.738, 1.426, 2.738], '#c36042', 0, origin, 0)
            for (let j = 0; j < 4; j++)
              g.group(origin, [0, PI * j * 0.5, 0], () => {
                g.box([0, 0.425, 1.267], [2.761, 0.762, 0.23], sun, 0, origin, 0)
                for (let l = -2; l <= 2; l++)
                  g.box([l * 0.669, 0.601, 1.427], [0.121, 1.24, 0.126], red, 0, origin, 0)
                g.box([0, 0.146, 1.461], [3.214, 0.113, 0.301], dark, 0, origin, 0)
                g.box([0, 0.867, 1.467], [3.623, 0.164, 0.357], red, 0, origin, 0)
                g.box([0, 1.265, 1.621], [4.314, 0.162, 1.526], eaves, 0.038, [0.391, 0, 0], 0)
                g.box([0, 0.987, 2.219], [4.721, 0.099, 0.216], eaves, 0, origin, 0)
                for (const side of [-1, 1])
                  g.box([side * 2.201, 1.023, 2.22], [0.82, 0.127, 0.234], eaves, 0, [0, 0, 0.239 * side], 0)
              })
            g.box([0, 1.532, 0], [2.111, 0.513, 2.111], eaves, 0.029, origin, 0)
          },
          [scale, 1, scale],
        )
      }
      g.cyl([0, 10.825, 0], 0.131, 2.499, '#b18e4a', 0, origin, 8, 0.016)
      for (let i = 0; i < 7; i++)
        g.cyl([0, 9.982 + i * 0.184, 0], 0.299 - i * 0.017, 0.076, eaves, 0, origin, 9)
      g.ball([0, 12.073, 0], 0.107, '#d0a653', origin, 8, 6)
    })
  }
  pagoda([-17.81, 0, 4.694], -0.33)
  tree([-3.702, -0.08, 5.846], 1.793, true)
  tree([5.298, -0.09, -7.233], 1.509, true)
  // The garden is only seen through the shop's openings or from the step.
  // Stepping stones lead around the corner to the narrow lane.
  g.box([0.06, -0.197, -7.202], [8.546, 0.112, 4.068], '#70813c', 0.015, origin, 0.175)
  const flagstones: [number, number, number, number][] = [
    [2.846, -5.47, 0.472, 0.278],
    [2.717, -6.018, 0.407, 0.282],
    [2.984, -6.579, 0.428, 0.276],
    [3.472, -6.998, 0.376, 0.321],
    [4.029, -7.328, 0.321, 0.288],
  ]
  flagstones.forEach(([x, z, w, d], i) => {
    g.group(
      [x, -0.108, z],
      [0, 0.12 - 0.185 * i, 0],
      () => {
        g.cyl([0, -0.017, 0], 1.08, 0.037, '#465632', 0.011, origin, 9)
        g.cyl(origin, 1, 0.088, r.hue('#b39e80', 0.09), 0.03, origin, 9, 0.913)
      },
      [w, 1, d],
    )
  })
  // A squat yukimi lantern with a flared cap, wooden lattice and granite feet.
  const stone = '#737364'
  g.group([1.475, -0.143, -6.33], [0, 0.29, 0], () => {
    times(4, (i) =>
      g.group(origin, [0, PI * 0.5 * i, 0], () => {
        g.line([0.153, 0.014, 0.153], [0.119, 0.215, 0.119], 0.049, stone, 0.071, 7)
      }),
    )
    g.cyl([0, 0.213, 0], 0.242, 0.083, stone, 0.012, origin, 8, 0.291)
    g.cyl([0, 0.274, 0], 0.265, 0.05, '#8e8a74', 0.007, origin, 8)
    g.box([0, 0.432, 0], [0.296, 0.267, 0.296], paint('#ffd191', Surface.Light), 0.007, origin, 0)
    times(4, (i) =>
      g.group(origin, [0, PI * 0.5 * i, 0], () => {
        g.box([0.149, 0.432, 0.15], [0.047, 0.284, 0.045], stone, 0.007, origin, 0)
        g.box([0, 0.432, 0.15], [0.029, 0.284, 0.033], stone, 0.002, origin, 0)
        g.box([0, 0.432, 0.15], [0.286, 0.034, 0.032], stone, 0.003, origin, 0)
      }),
    )
    g.lathe(
      origin,
      [
        [0, 0.565],
        [0.204, 0.565],
        [0.35, 0.594],
        [0.368, 0.63],
        [0.346, 0.646],
        [0.252, 0.649],
        [0.127, 0.718],
        [0.08, 0.753],
        [0, 0.753],
      ],
      '#777965',
      12,
    )
    g.ball([0, 0.812, 0], [0.071, 0.079, 0.071], stone, origin, 9, 6)
  })
  // Split bamboo fence, cut ends, occasional dark lashings.
  for (let i = 0; i < 10; i++) {
    const x = -3.91 + i * 0.694
    g.cyl([x, 0.188, -7.79], 0.047, 0.684, '#ae8949', 0.005, origin, 7)
    g.cyl([x, 0.532, -7.79], 0.042, 0.011, '#695638', 0.003, origin, 7)
    for (const y of [0.103, 0.401]) {
      g.cyl([x, y, -7.788], 0.054, 0.059, '#453c30', 0.006, origin, 7)
      if (i < 9) g.line([x, y, -7.752], [x + 0.694, y, -7.752], 0.031, '#c79951', 0.031, 7)
    }
  }
  for (const [x, z, w, h] of [
    [-1.65, -5.58, 0.64, 0.356],
    [-0.712, -5.872, 0.449, 0.432],
    [-0.17, -5.828, 0.687, 0.262],
    [0.398, -6.444, 0.71, 0.487],
    [1.087, -6.871, 0.647, 0.49],
    [1.822, -7.26, 0.676, 0.352],
    [2.265, -7.758, 0.568, 0.239],
    [2.965, -8.125, 0.497, 0.281],
    [3.986, -5.456, 0.429, 0.238],
    [3.916, -6.046, 0.379, 0.172],
    [-2.079, -7.234, 1.247, 0.58],
    [-0.672, -7.125, 0.602, 0.314],
  ]) {
    const green = r.pick(['#658538', '#749641', '#42714b', '#4d732b'])
    g.ball([x, -0.138, z], [w, h, w * 0.813], green, origin, 10, 6)
    times(12, (i) => {
      const a = i * 2.401,
        d = r.num(0.094, 0.206)
      const p: P = [x + sin(a) * w * 0.78, -0.134 + r.num(0.05, 0.64) * h, z + cos(a) * w * 0.71]
      g.ball(p, [d * 1.342, d, d], r.hue(green, 0.242), origin, 7, 5)
      if (r.num() < 0.371)
        g.ball(
          [p[0], p[1] + d * 0.636, p[2] + d * 0.463],
          d * 0.436,
          r.pick(['#ff7362', '#ffb8aa', '#ffd990']),
          origin,
          6,
          4,
        )
    })
  }
  times(35, (i) => {
    const x = r.num(-1.85, 4.07),
      z = r.num(-7.61, -5.468),
      s = r.num(0.043, 0.217)
    if (flagstones.some(([a, b, w, d]) => Math.hypot((x - a) / (w + s), (z - b) / (d + s)) < 1.074)) return
    g.ball(
      [x, -0.148, z],
      [s, s * 0.677, s * 0.812],
      r.hue(i % 4 === 1 ? '#7f7d68' : '#667c39', 0.163),
      origin,
      7,
      5,
    )
  })
  const view = compile(g).sections[0]
  const b = new BufferGeometry()
  b.setAttribute('position', new BufferAttribute(view.position, 3))
  b.setAttribute('aTint', new BufferAttribute(view.color, 4))
  b.setAttribute('normal', new BufferAttribute(view.normal, 3, true))
  b.setIndex(new BufferAttribute(view.index, 1))
  return b
}
export class Street {
  readonly target: WebGLRenderTarget
  readonly sky: Mesh<BufferGeometry, ShaderMaterial>
  readonly shops: Mesh<BufferGeometry, ShaderMaterial>
  constructor(sheet: BufferGeometry, uniforms: Record<string, IUniform>, hdr: boolean) {
    this.target = new WebGLRenderTarget(672, 420, {
      type: hdr ? HalfFloatType : UnsignedByteType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    })
    this.sky = new Mesh(
      sheet,
      new ShaderMaterial({
        vertexShader: fullscreenVert,
        fragmentShader: skyFrag,
        uniforms,
        depthWrite: false,
        depthTest: false,
      }),
    )
    this.sky.frustumCulled = false
    this.shops = new Mesh(
      otherSide(),
      new ShaderMaterial({
        vertexShader: streetVert,
        fragmentShader: 'varying vec3 light;void main(){ gl_FragColor=vec4(light,1.);}',
        uniforms,
      }),
    )
  }
  draw(g: WebGLRenderer, c: PerspectiveCamera, lens: OrthographicCamera) {
    g.setRenderTarget(this.target)
    g.clear()
    g.render(this.sky, lens)
    g.render(this.shops, c)
  }
  dispose() {
    this.target.dispose()
    this.sky.material.dispose()
    this.shops.material.dispose()
    this.shops.geometry.dispose()
  }
}
