import {
  Studio,
  P,
  Profile,
  Surface,
  raw,
  pt,
  paint,
  clay,
  glaze,
  pink,
  green,
  times,
  tone,
  sin,
  cos,
  max,
  pow,
  TAU,
  PI,
  sculpt,
  rot,
  origin,
  V,
  along,
  lerp,
} from './clay'
export const colors = {
  terra: '#c36948',
  brick: '#a8492e',
  seal: '#ba5142',
  caramel: '#da8c43',
  mustard: '#efa632',
  oat: '#ebd6af',
  salt: '#fff0d1',
  coal: '#484842',
  teal: '#508b80',
  celadon: '#9aba92',
  mint: '#8ac4b3',
  plum: '#957182',
  rose: '#e78a74',
  sea: '#427069',
  lilac: '#b8919c',
  ochre: '#c48541',
}
export type Kind =
  | 'lotus'
  | 'pearl'
  | 'jade'
  | 'flame'
  | 'gold'
  | 'barrel'
  | 'pillar'
  | 'prickle'
  | 'paddle'
  | 'bunny'
  | 'torch'
  | 'rubber'
  | 'agave'
  | 'hosta'
  | 'daisy'
  | 'cluster'
  | 'string'
  | 'berry'
  | 'bloom'
  | 'fern'
  | 'aloe'
  | 'buds'
  | 'sprout'
  | 'pearls'
  | 'crown'
export type Vessel =
  | 'planter'
  | 'lip'
  | 'cup'
  | 'round'
  | 'bowl'
  | 'vase'
  | 'foot'
  | 'orb'
  | 'rain'
  | 'jar'
  | 'pot'
  | 'ribbed'
  | 'tray'
export const names: Record<Kind, string> = {
  lotus: 'Moonstone rose',
  pearl: 'Snowball',
  jade: 'Jade plant',
  flame: 'Campfire',
  gold: 'Golden barrel',
  barrel: 'Pincushion',
  pillar: 'Star cactus',
  prickle: 'Golden torch',
  paddle: 'Prickly pear',
  bunny: 'Bunny ears',
  torch: 'Blue torch',
  rubber: 'Rubber tree',
  agave: 'Agave',
  hosta: 'Plantain lily',
  daisy: 'Little daisies',
  cluster: 'Copper sedum',
  string: 'String of hearts',
  berry: 'Winter berries',
  bloom: 'Wax begonia',
  fern: 'Bird’s nest fern',
  aloe: 'Aloe',
  buds: 'Pink buds',
  sprout: 'Lucky sprout',
  pearls: 'String of pearls',
  crown: 'Crown cactus',
}
export interface PlantOptions {
  height?: number
  profile?: Vessel
  key?: string
  name?: string
  flower?: string
  accent?: string
  size?: number
  leaf?: string
  trim?: string
  soil?: string
  kind?: Kind
  precious?: boolean
  plain?: boolean
  detail?: number
  space?: 'shelf' | 'case' | 'edge' | 'deck' | 'corner'
  ornament?: () => void
}
const foliage = ['#4a8437', '#709739', '#93b948', '#46804c', '#53924b', '#629c66']
const flowers = ['#f58481', '#ffb044', '#f585a7', '#ef5552', '#e57591', '#ffc04f']
const stone = ['#f4d9a2', '#d8ab81', '#cc9560', '#ead7ad', '#fce9c6', '#bf936e']
export const spines = ['#689444', '#548446', '#609435', '#90ac3d', '#527342', '#408552']
export function scatter(g: Studio, p: P, r: number, bright: boolean, n: number, base?: string) {
  const count = n || 13
  g.cyl(
    p,
    r,
    0.011,
    paint(base || (bright ? '#c69765' : '#553529'), Surface.Soil),
    0.001,
    origin,
    r > 0.18 ? 32 : 20,
  )
  for (let j = 0; j < count; j++) {
    const a = 2.39996 * j,
      d = r * (0.25 + 0.63 * Math.sqrt((j + g.rnd.num()) / count)),
      s = r * g.rnd.num(0.07, 0.153)
    g.ball(
      [p[0] + d * sin(a), p[1] + 0.004 + s * 0.2, p[2] + d * cos(a)],
      [1.2 * s, 0.61 * s, s * 0.87],
      clay(bright ? g.rnd.pick(stone) : g.rnd.pick(['#815a41', '#524036', '#462819', '#b1855b'])),
      [0.2, a, 0.13],
      6,
      4,
    )
  }
}
const ridge = (r: number, y: number, s: number): Profile => [
  [r - s, y - s],
  [r - 0.24 * s, y - s * 0.71],
  [r, y],
  [r - 0.24 * s, y + 0.71 * s],
  [r - s, y + s],
]
export function vessel(
  g: Studio,
  r: number,
  h: number,
  c: string,
  style: Vessel = 'lip',
  o: PlantOptions = {},
) {
  const seg = r >= 0.23 ? 56 : r >= 0.14 ? 40 : 32
  const lip = style === 'planter' || style === 'lip',
    round = style === 'round' || style === 'bowl' || style === 'orb' || style === 'tray',
    vase = style === 'vase' || style === 'jar'
  const dipped = style === 'rain' || style === 'ribbed' || style === 'foot' || style === 'jar'
  const finish = lip || style === 'pot' || o.plain ? clay(c) : paint(c, dipped ? Surface.Flow : Surface.Vessel)
  const base =
    style === 'cup' ? 0.68 : lip ? 0.64 : vase ? 0.6 : style === 'foot' ? 0.67 : style === 'pot' ? 0.73 : 0.53
  const foot = style === 'foot' ? 0.136 : style === 'ribbed' ? 0.056 : 0.001
  let shape: Profile = [
    [0, foot],
    [base - 0.052, foot],
    [base - 0.013, foot + 0.011],
    [base + 0.016, foot + 0.048],
  ]
  let rim = 0.995
  if (lip) {
    shape.push([0.774, 0.47], [0.861, 0.77], [0.872, 0.883])
    rim = 0.977
  } else if (round || vase) {
    if (vase || style === 'orb') {
      rim = vase ? 0.58 : 0.78
      shape.push(
        [0.78, 0.151],
        [0.917, 0.32],
        [0.99, 0.49],
        [0.996, 0.61],
        [0.944, 0.745],
        [0.842, 0.847],
        [rim + 0.024, 0.929],
        [rim, 0.964],
      )
    } else {
      shape.push([0.717, 0.164], [0.82, 0.313], [0.918, 0.55], [0.965, 0.735], [0.987, 0.88])
    }
  } else if (style === 'rain') {
    rim = 0.9
    shape.push([0.78, 0.113], [0.95, 0.32], [0.98, 0.53], [0.945, 0.827], [0.9, 0.923])
  } else if (style === 'foot') {
    shape.push([0.833, 0.38], [0.945, 0.705], [1, 0.954])
  } else {
    rim = 0.983
    shape.push([0.81, 0.43], [0.929, 0.815], [rim, 0.953])
  }
  if (lip) {
    shape.push([0.887, 0.933], [0.85, 0.95], [0.805, 0.93], [0.783, 0.88], [0.742, 0.715], [0, 0.715])
  } else {
    shape.push(
      [rim, 0.967],
      [rim - 0.012, 0.989],
      [rim - 0.044, 1],
      [rim - 0.076, 0.99],
      [rim - 0.092, 0.971],
      [rim - 0.1, 0.914],
      [rim - 0.115, 0.74],
      [0, 0.74],
    )
  }
  const scale = (v: Profile): Profile => v.map(([x, y, t]) => [r * x, h * y, t])
  const striped = style === 'ribbed'
  if (round || vase || style === 'rain') {
    const f: Profile = [shape[0]]
    for (let i = 0; i < shape.length - 1; i++) {
      const a = shape[i],
        b = shape[i + 1]
      if (i <= 2 || i >= shape.length - 7) f.push(b)
      else {
        f.push(
          [lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)],
          [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)],
        )
      }
    }
    shape = f
  }
  g.lathe(origin, scale(shape), finish, striped ? 72 : seg, origin, striped ? 18 : 0, striped ? 0.024 : 0)
  if (lip) {
    const top = style === 'planter' ? 0.163 : 0.243
    const band: Profile = [
      [0.838, 1 - top],
      [0.954, 1 - top],
      [0.981, 1 - top + 0.011],
      [0.996, 1 - top + 0.041],
      [1, 0.958],
      [0.992, 0.982],
      [0.97, 0.997],
      [0.9, 1],
      [0.87, 0.992],
      [0.85, 0.974],
      [0.836, 0.948],
      [0.838, 0.853],
    ]
    g.lathe(origin, scale(band), o.trim ? glaze(o.trim) : clay(tone(c, 0.06)), seg)
  }
  if (style === 'rain' || style === 'cup' || style === 'foot' || style === 'ribbed') {
    const edge = style === 'rain' ? 0.8 : style === 'cup' ? 0.77 : 0.716
    g.lathe(
      origin,
      scale([
        [0, 0.006],
        [edge - 0.063, 0.006],
        [edge - 0.03, 0.016],
        [edge, 0.09],
        [edge, 0.18],
        [edge - 0.03, 0.2],
        [0, 0.2],
      ]),
      clay(o.trim || '#a06a44'),
      seg,
    )
  }
  if (style === 'tray' || style === 'foot') {
    times(3, (i) => {
      const a = ((i + 0.5) * TAU) / 3
      g.ball(
        [sin(a) * r * 0.63, r * 0.091, cos(a) * r * 0.63],
        [0.151 * r, 0.098 * r, 0.151 * r],
        clay(o.trim || c),
      )
    })
  }
  if (style === 'vase' || style === 'jar')
    g.lathe(origin, scale(ridge(rim + 0.067, 0.96, 0.053)), glaze(o.trim || tone(c, 0.15)), seg)
  if (o.trim && !lip && (round || style === 'rain')) {
    g.torus([0, h * 0.935, 0], r * rim * 0.996, r * 0.023, glaze(o.trim), origin, seg)
  }
  const rad = lip ? 0.805 : rim - 0.093
  const level = lip ? 0.89 : 0.91
  scatter(
    g,
    [0, h * level, 0],
    r * rad,
    o.precious || !!o.soil || style === 'rain' || style === 'foot',
    r > 0.15 ? 19 : r > 0.09 ? 12 : 8,
    o.soil,
  )
  return h * level
}
// A fleshy leaf has a curved, folded midrib and an elliptical cross-section. Width,
// thickness and colour taper independently along the arc.
export function leaf(
  g: Studio,
  p: P,
  len: number,
  rise: number,
  arch: number,
  w: number,
  yaw: number,
  c: string,
  thick = 0.26,
  style = 0,
  twist = 0,
  hi = false,
) {
  const large = hi && (style === 4 || style === 0)
  const rows = large ? 27 : hi ? 15 : style === 1 ? 11 : 10,
    count = large ? 24 : hi ? 16 : style === 1 ? 10 : 8
  const mesh = sculpt(
    count,
    rows,
    (a, t) => {
      t = 0.5 - 0.5 * cos(PI * t)
      const f = max(0.00001, sin(PI * t)),
        b = pow(f, style === 1 ? 0.58 : style === 2 ? 0.84 : style === 3 ? 0.738 : style === 4 ? 0.705 : 0.594)
      const section =
        w *
        b *
        (style === 1
          ? 0.52 + 1.15 * t
          : style === 2
            ? 1.34 - 0.86 * t
            : style === 3
              ? 0.512 + 0.866 * t
              : style === 4
                ? 0.704 + 0.614 * t
                : 0.81 + 0.421 * t)
      const alpha = Math.atan2(rise + arch * PI * cos(t * PI), len)
      const u = sin(a),
        v = cos(a)
      const x = section * u
      const z =
        section *
        (v * thick +
          (style === 0 || style === 3 ? 0.18 : style === 4 ? 0.276 : 0.05) * (u * u - 0.3) +
          twist * (t - 0.2) * u)
      return [x, rise * t + arch * f + z * cos(alpha), len * t - z * sin(alpha)]
    },
    (a, t) => 0.73 + 0.42 * t + 0.046 * cos(2 * a),
    true,
  )
  // Tangent coordinates for the raised central vein and the much finer ribs.
  for (let i = 0; i < mesh.uv.length; i += 2) {
    mesh.uv[i] = Math.abs(sin(TAU * mesh.uv[i]))
    mesh.uv[i + 1] = 0.5 - 0.5 * cos(PI * mesh.uv[i + 1])
  }
  g.add(mesh, paint(c, Surface.Frond), p, [0, yaw, 0])
}
export function rosette(g: Studio, p: P, r: number, kind: Kind, c?: string, count = 15, high = false) {
  const pal =
    kind === 'flame'
      ? ['#c5573f', '#d67052', '#e78858', '#e29855', '#ea9861']
      : kind === 'pearl'
        ? ['#77ae91', '#98b998', '#accb96', '#d6dca7']
        : kind === 'agave'
          ? ['#6c7248', '#838953', '#a0a96d', '#c1bb84']
          : kind === 'aloe'
            ? ['#3a7953', '#4a9763', '#779c5a', '#a4be72']
            : ['#3d772c', '#548932', '#77a637', '#a5bf48']
  const start = g.rnd.num(0, TAU)
  times(count, (i, t) => {
    const a = start + i * 2.399963 + g.rnd.num(-0.095, 0.095),
      deep = kind === 'agave' || kind === 'aloe'
    const length = r * (0.95 - 0.86 * t ** 1.5) * g.rnd.num(0.9, 1.12),
      rise = r * (0.37 + 0.51 * t + (deep ? 0.29 : 0)) * g.rnd.num(0.77, 1.12)
    const col = c ? tone(c, t * 0.22 - 0.11) : pal[Math.min(pal.length - 1, Math.floor(t * pal.length))]
    leaf(
      g,
      [p[0] + 0.06 * r * sin(a), p[1] + r * (0.24 * t - 0.083), p[2] + 0.06 * r * cos(a)],
      length,
      rise,
      r * (0.115 + 0.02 * t),
      r * (0.231 - 0.078 * t) * (deep ? 0.95 : 1.035),
      a,
      g.rnd.hue(col),
      deep ? 0.35 : 0.51,
      deep ? 2 : 1,
      g.rnd.num(-0.3, 0.3),
      high && i < 11,
    )
  })
}
export function broad(g: Studio, p: P, r: number, kind: Kind, c?: string, high = false, corner = false) {
  const wide = kind === 'hosta',
    sky = kind === 'rubber',
    thin = kind === 'fern',
    count = thin ? 17 : sky ? 12 : 10
  const base = c || g.rnd.pick(foliage)
  if (!sky) g.line(p, [p[0], p[1] + r * (thin ? 0.348 : 0.542), p[2]], r * 0.041, green('#57752b'), r * 0.031)
  if (wide) {
    // New leaves at the crown are still folded. They wrap the growing tip
    // between the longer, open leaves rather than ending in a cut stalk.
    const crown: P = [p[0], p[1] + 0.474 * r, p[2]]
    leaf(g, crown, 0.217 * r, 0.453 * r, 0.049 * r, 0.089 * r, 0.838, tone(base, 0.143), 0.362, 4, 0.448, true)
    leaf(g, crown, 0.112 * r, 0.358 * r, 0.019 * r, 0.058 * r, 2.962, tone(base, 0.229), 0.43, 4, -0.427, true)
  }
  times(count, (i, t) => {
    const a = i * 2.3999 + (wide ? -0.303 : 0.32)
    const y = sky ? t * r * 1.84 : thin ? t * r * 0.35 : t * r * 0.548
    const u = t ** 4,
      near = r * (sky ? 0.12 : 0.032)
    const bend = r * (thin ? 0.62 : sky ? 0.31 : 0.348) * g.rnd.num(0.88, 1.16)
    const length =
      r *
      (sky && r > 0.44 ? 0.758 : 1) *
      (wide ? 1.147 + 0.08 * t - u * 0.487 : 1.05 - u * 0.434) *
      g.rnd.num(0.86, 1.06)
    const rise =
      r *
      (thin ? 0.35 + t * 0.84 : sky ? 0.097 + 0.77 * u : -0.051 + t * 0.357 + u * 0.281) *
      g.rnd.num(0.86, 1.26)
    const width = r * (thin ? 0.119 : sky ? 0.279 : 0.314) * g.rnd.num(0.9, 1.1)
    // At the corner, let the rear leaves grow upward towards daylight,
    // keeping the full arch and length of the leaves facing the pavement.
    let inward = 0
    if (corner) {
      const base = g.world(p),
        tip = g.world([p[0] + sin(a), p[1], p[2] + cos(a)])
      inward = max(0, (base[0] + base[2] - tip[0] - tip[2]) * Math.SQRT1_2)
    }
    if (sky && i === count - 1) g.line(p, [p[0], p[1] + y, p[2]], r * 0.054, green('#506132'), r * 0.034)
    if (sky)
      g.line(
        [p[0], p[1] + y, p[2]],
        [p[0] + near * sin(a), p[1] + y + 0.048 * r, p[2] + near * cos(a)],
        r * 0.032,
        green('#556632'),
      )
    leaf(
      g,
      [p[0] + near * sin(a), p[1] + y + (sky ? 0.048 * r : 0), p[2] + near * cos(a)],
      length * Math.sqrt(1 - 0.858 * inward * inward),
      rise + 0.56 * r * inward ** 1.5,
      bend,
      width * (1 - 0.11 * inward),
      a,
      tone(base, g.rnd.num(-0.18, 0.095) + t * 0.13),
      thin ? 0.2 : wide ? 0.333 : 0.26,
      sky ? 3 : wide ? 4 : 0,
      g.rnd.num(-0.36, 0.32),
      high,
    )
  })
}
export function bloom(
  g: Studio,
  p: P,
  r: number,
  c: string,
  normal: P = [0, 1, 0],
  petals = 6,
  core = '#ffc14d',
  cup = 0.24,
  rich = false,
) {
  const q = along(normal)
  g.group(p, q, () => {
    times(petals, (i) => {
      const a = (i * TAU) / petals
      const roll = rot([0, a, 0]).multiply(rot([-Math.atan(cup), 0, 0.066]))
      g.ball(
        [0.49 * r * sin(a), r * cup * 0.45, 0.49 * r * cos(a)],
        [r * (petals < 6 ? 0.363 : 0.298), r * 0.185, r * 0.54],
        pink(g.rnd.hue(c, 0.053)),
        roll,
        rich ? 17 : r > 0.068 ? 12 : 9,
        rich ? 11 : r > 0.068 ? 8 : 6,
      )
    })
    g.ball(
      [0, r * 0.185, 0],
      [r * 0.286, r * 0.246, r * 0.286],
      paint(core, Surface.Satin),
      origin,
      rich ? 16 : 10,
      rich ? 11 : 6,
    )
    if (r > 0.061)
      times(5, (i) => {
        const a = (TAU * i) / 5
        g.ball([sin(a) * r * 0.208, r * 0.348, cos(a) * r * 0.208], r * 0.052, paint('#ffe29a'), origin, 5, 3)
      })
  })
}
function bud(g: Studio, p: P, r: number, c: string) {
  times(9, (i, t) => {
    const a = i * 2.4
    g.ball(
      [
        p[0] + sin(a) * r * (0.63 - 0.47 * t),
        p[1] + r * (0.22 + 0.43 * t),
        p[2] + cos(a) * r * (0.63 - 0.47 * t),
      ],
      [0.304 * r, 0.54 * r, 0.313 * r],
      pink(tone(c, t * 0.17)),
      rot([0, a, 0]).multiply(rot([0.91 - 0.67 * t, 0, 0])),
      9,
      5,
    )
  })
}
export function berries(g: Studio, p: P, r: number) {
  const bark = clay('#893932')
  const bead = (x: number, y: number, z: number) => {
    const s = r * g.rnd.num(0.081, 0.169)
    g.ball([x, y, z], s, glaze(g.rnd.pick(['#c7332e', '#ac302d', '#da3d2e', '#cf493a'])), origin, 12, 8)
    g.ball([x, y + s * 0.78, z + s * 0.53], s * 0.224, bark, origin, 6, 4)
  }
  times(6, (i) => {
    const end: P = [
      p[0] + r * [-2.027, -1.55, 0.446, 0.931, 1.873, -0.71][i],
      p[1] + r * [2.028, 3.315, 3.342, 4.152, 2.623, 2.314][i],
      p[2] + r * g.rnd.num(-0.68, 0.76),
    ]
    const mid: P = [
      lerp(p[0], end[0], 0.45) + r * g.rnd.num(-0.22, 0.22),
      lerp(p[1], end[1], 0.55),
      lerp(p[2], end[2], 0.33),
    ]
    g.path([p, mid, end], [r * 0.033, r * 0.019, r * 0.011], bark, 7, 5)
    times(6, (_, t) => {
      const a = V(mid).lerp(V(end), t),
        b = a
          .clone()
          .add(V([r * g.rnd.num(-0.46, 0.52), r * g.rnd.num(0.04, 0.361), r * g.rnd.num(-0.25, 0.17)]))
      g.line(a.toArray(), b.toArray(), r * 0.014, bark, r * 0.01, 5)
      bead(b.x, b.y, b.z)
      if (g.rnd.num() < 0.58) bead(a.x, a.y, a.z)
    })
  })
}
function cactusBody(
  g: Studio,
  r: number,
  h: number,
  c: string,
  n: number,
  spots: number,
  spiky: boolean,
  round = false,
) {
  const depth = round ? 0.079 : 0.071
  // The ribs taper into closed caps. Derive the surface normal from the
  // radius function so even raking light rolls smoothly over each lobe.
  const skin = raw()
  const detail = r >= 0.11 ? 2 : r >= 0.059 ? 1 : 0
  const steps = [22, 30, 42][detail],
    count = n * [7, 10, 14][detail]
  function at(t: number) {
    const z = 2 * t - 1
    const w = round ? Math.sqrt(max(0, 1 - z * z)) * (1 - 0.16 * z * z) : max(0, 1 - z ** 4) ** 0.364
    return r * w
  }
  const ribs = (t: number) => depth * (1 - (2 * t - 1) ** 6)
  for (let j = 0; j <= steps; j++) {
    const t = 0.5 - 0.5 * cos((PI * j) / steps)
    const eps = 0.00001,
      w = at(t),
      d = ribs(t)
    const dw = (at(t + eps) - at(t - eps)) / (2 * eps * h)
    const dd = (ribs(t + eps) - ribs(t - eps)) / (2 * eps * h)
    for (let i = 0; i <= count; i++) {
      const a = (TAU * i) / count,
        bend = cos(n * a),
        factor = 1 + d * bend
      const slope = (d * n * sin(n * a)) / factor
      const x = sin(a) + slope * cos(a),
        z = cos(a) - slope * sin(a)
      const y = -(dw * factor + w * dd * bend)
      const norm = Math.hypot(x, y, z)
      const normal: P = j === 0 || j === steps ? [0, j ? 1 : -1, 0] : [x / norm, y / norm, z / norm]
      pt(
        skin,
        [w * factor * sin(a), t * h, w * factor * cos(a)],
        normal,
        (i / count - 0.5) * n * 0.5,
        t,
        0.75 + t * 0.39,
      )
      if (i && j) {
        const k = (j - 1) * (count + 1) + i - 1,
          l = k + count + 1
        if (j > 1) skin.idx.push(k, k + 1, l)
        if (j < steps) skin.idx.push(k + 1, l + 1, l)
      }
    }
  }
  g.add(skin, paint(c, Surface.Cactus))
  const tip = spiky ? '#f1d99c' : '#f4cc6c'
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    for (let j = 0; j < spots; j++) {
      const t = 0.16 + (0.76 * (j + (i % 2) * 0.37)) / (spots - 0.38)
      const y = h * t,
        d = at(t) * (1 + ribs(t))
      const p: P = [sin(a) * d, y, cos(a) * d]
      const s = (spiky ? 0.046 : 0.079) * r
      const sides = spiky ? 7 : [10, 12, 16][detail]
      g.ball(p, [s, 0.99 * s, s], paint(tip), origin, sides, Math.round(sides * 0.61))
      if (spiky) {
        const slope = 2 * pow(2 * t - 1, 3)
        for (let k = 0; k < (r > 0.1 && j % 2 === 0 ? 2 : 1); k++) {
          const b = a + k * 0.29
          g.line(
            p,
            [p[0] + sin(b) * s * 2.69, y + (slope + 0.52 - k * 1.6) * s * 2.29, p[2] + cos(b) * s * 2.69],
            s * 0.54,
            tip,
            0.00014,
            5,
          )
        }
      }
    }
  }
}
export function cactus(g: Studio, p: P, r: number, k: Kind, o: PlantOptions = {}) {
  const barrel = k === 'gold' || k === 'barrel' || k === 'crown',
    spiky = k === 'gold' || k === 'prickle'
  const small = k === 'torch'
  const c =
    o.leaf || (k === 'gold' ? '#b29f43' : small ? '#338571' : k === 'prickle' ? '#486644' : g.rnd.pick(spines))
  const h = r * (barrel ? 2.03 : small ? 3.06 : 3.81)
  g.group([p[0], p[1] - 0.13 * r, p[2]], origin, () => {
    cactusBody(g, r, h, c, barrel ? 11 : 9, barrel ? 4 : 6, spiky, barrel)
    if (!barrel && g.rnd.num() > 0.23)
      times(k === 'prickle' || small ? 2 : 1, (i) => {
        const a = i * 3.51 + 0.88,
          pos: P = [0.79 * r * sin(a), r * (small ? 0.41 : i ? 0.15 : 0.87), 0.79 * r * cos(a)]
        const armH = r * (small ? 1.66 : i ? 2.29 : 1.62)
        const scale = small ? 0.62 : 0.48
        g.group(pos, rot([0, a, 0]).multiply(rot([small ? 0.71 : 0.35, 0, 0])), () => {
          cactusBody(g, r * scale, armH, tone(c, 0.05), 7, 3, spiky)
          if (o.flower && i) bud(g, [0, armH, 0], 0.32 * r, o.flower)
        })
      })
    if (o.flower || k === 'barrel' || k === 'crown') {
      const col = o.flower || g.rnd.pick(flowers)
      bud(g, [0, h - 0.035 * r, 0], r * 0.451, col)
      if (k === 'crown')
        times(4, (i) =>
          bud(
            g,
            [sin(i * TAU * 0.25) * r * 0.53, h - r * 0.17, cos(i * TAU * 0.25) * r * 0.53],
            0.291 * r,
            g.rnd.pick(flowers),
          ),
        )
    }
  })
}
function pear(g: Studio, p: P, r: number, c: string, col: string, bunny: boolean) {
  function pad(pos: P, s: number, angle: number, flower: boolean) {
    g.group(pos, [0, 0.12, angle], () => {
      g.ball([0, r * s * 0.84, 0], [0.594 * r * s, 0.947 * r * s, 0.329 * r * s], green(c), origin, 15, 10)
      times(7, (i) => {
        const u = sin(2.4 * i) * 0.46,
          w = cos(2.4 * i) * 0.69
        const x = u * r * s,
          y = (w + 0.849) * r * s,
          z = 0.323 * r * s * Math.sqrt(max(0.04, 1 - (u / 0.594) ** 2 - (w / 0.947) ** 2))
        g.ball([x, y, z], s * r * 0.046, '#ecdf9d', origin, 5, 4)
        g.ball([x, y, -z], s * r * 0.046, '#ecdf9d', origin, 5, 4)
      })
      if (flower) bud(g, [0, 1.71 * r * s, 0], r * s * 0.412, col)
    })
  }
  pad(p, 1, 0.061, false)
  pad([p[0] - 0.19 * r, p[1] + r * 1.16, p[2]], 0.72, bunny ? 0.37 : 0.72, true)
  pad([p[0] + 0.27 * r, p[1] + r * 1.25, p[2]], bunny ? 0.72 : 0.84, bunny ? -0.36 : -0.52, !bunny)
}
export function vine(
  g: Studio,
  p: P,
  length: number,
  a: number,
  r: number,
  c: string,
  pearls = false,
  drape = false,
) {
  const arr: P[] = [],
    count = Math.ceil((length / r) * 0.77)
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      d = 0.34 * r * sin(8 * t) + 0.21 * r * sin(t * 4),
      u = 0.76 * r * Math.sin(t * 3.1) * sin(a)
    const point: P = [p[0] + sin(a) * d + u, p[1] - t * length, p[2] + cos(a) * d + 0.22 * r * t]
    if (drape) {
      // Unequal lengths, arching stems and little leaves on alternating
      // sides keep the strings from lining up in parallel rows.
      point[0] += r * (0.47 * sin(t * 6.1 + 2 * a) + 0.61 * sin(3 * a)) * sin(t * 2.23)
      point[1] += r * 0.126 * sin(a * 4 + i * 1.62)
      point[2] += r * 0.56 * sin(9 * t + a * 4)
    }
    arr.push(point)
    const b = a + i * 2.97,
      s = r * (1 - 0.44 * t) * g.rnd.num(0.84, 1.07)
    if (pearls)
      g.ball(
        [point[0] + sin(b) * s * (drape ? 0.4 : 0.15), point[1], point[2] + cos(b) * s * (drape ? 0.45 : 0.15)],
        drape ? [s * 0.678, s * 0.773, s * 0.659] : s * 0.799,
        green(g.rnd.hue(c, drape ? 0.157 : 0.07)),
        drape ? [0.13 * cos(b), 0.4 * a, 0.46 * sin(b)] : origin,
        drape ? 14 : 8,
        drape ? 9 : 6,
      )
    else
      g.ball(
        [point[0] + sin(b) * s * 0.41, point[1] - s * 0.52, point[2] + cos(b) * s * 0.41],
        [s * 0.82, s * 0.995, s * 0.313],
        paint(g.rnd.hue(c, 0.132), Surface.ShinyLeaf),
        [0.41, b * 0.26, 0.62 * sin(b)],
        9,
        6,
      )
  }
  g.path(arr, [r * 0.115, r * 0.063], green('#687538'), 5, count * 2)
}
export function trailing(g: Studio, p: P, r: number, c: string, pearls = false, shelf = false) {
  times(8, (i) => {
    // The hanging baskets have room all round. On a plank the strands
    // fan out across the front lip, then hang clear of the timber.
    const drape = shelf && pearls
    const a = shelf ? (i - 3.5) * 0.311 + 0.06 * sin(i * 4.3) : (TAU * i) / 8 + 0.16
    const x = shelf ? (i - 3.5) * 0.278 * r : 1.21 * r * sin(a)
    const z = shelf ? r * ((pearls ? 1.984 : 1.64) + 0.188 * sin(i * 2.32)) : 1.21 * r * cos(a)
    const point: P = [p[0] + x, p[1] + (drape ? 0.174 * sin(i * 4.86) - 0.07 : -0.04) * r, p[2] + z]
    const mid: P = [p[0] + 0.7 * x, p[1] + (0.36 + 0.1 * sin(i * 2)) * r, p[2] + (shelf ? 0.54 : 0.71) * z]
    const top: P = [p[0] + 0.96 * x, p[1] + r * (0.202 + 0.152 * cos(i * 3.45)), p[2] + 0.892 * z]
    if (drape) {
      g.ball(mid, r * 0.118, green(tone(c, 0.112 * sin(i))), origin, 13, 8)
      g.ball(top, r * 0.124, green(tone(c, 0.112 * cos(i))), origin, 13, 8)
    }
    g.path(drape ? [p, mid, top, point] : [p, mid, point], (drape ? 0.018 : 0.034) * r, green('#597444'), 5, 6)
    const scale = drape ? [0.55, 0.843, 0.484, 0.772, 0.614, 0.924, 0.61, 0.764][i] : 1
    vine(
      g,
      point,
      r * scale * g.rnd.num(0.98, 3.49),
      a,
      r * scale * (pearls ? 0.236 : 0.298),
      g.rnd.hue(c, 0.1),
      pearls,
      drape,
    )
  })
  rosette(g, p, 1.18 * r, 'lotus', c, 9, false)
}
export function flowersPlant(g: Studio, p: P, r: number, c: string, k: Kind, rich = false) {
  rosette(g, p, r * 1.034, 'lotus', k === 'daisy' ? '#6f982f' : '#558038', 11, rich)
  times(k === 'buds' ? 4 : 6, (i) => {
    const a = i * 2.4,
      b = (i * 0.087 + 0.11) * r,
      y = r * g.rnd.num(1.16, 1.73)
    const apex: P = [p[0] + b * sin(a), p[1] + y, p[2] + b * cos(a)]
    g.line(p, apex, r * 0.026, green('#789337'), r * 0.022, 6)
    const mid = V(p).lerp(V(apex), 0.46).toArray()
    leaf(g, mid, r * 0.486, r * 0.223, r * 0.106, r * 0.166, a + 0.64, g.rnd.pick(foliage), 0.37, 1, 0, rich)
    if (k === 'buds') bud(g, apex, 0.237 * r, c)
    else
      bloom(
        g,
        apex,
        r * g.rnd.num(0.253, 0.327),
        c,
        [sin(a) * 0.66, 0.69, cos(a) * 0.636 + 0.381],
        k === 'daisy' ? 7 : 5,
        '#ffc14d',
        0.24,
        rich,
      )
  })
}
export function greenery(g: Studio, p: P, r: number, k: Kind, o: PlantOptions) {
  const a = r * (o.size || 1),
    c = o.leaf
  const high = (o.detail ?? (r > 0.155 ? 1 : 0)) > 0
  switch (k) {
    case 'barrel':
    case 'pillar':
    case 'gold':
    case 'prickle':
    case 'torch':
    case 'crown':
      cactus(g, p, a * (k === 'gold' || k === 'barrel' || k === 'crown' ? 0.69 : 0.49), k, o)
      break
    case 'bunny':
    case 'paddle':
      pear(g, p, a * 0.84, c || '#72a341', o.flower || '#e77286', k === 'bunny')
      break
    case 'jade':
    case 'cluster':
    case 'sprout': {
      const col = c || g.rnd.pick(foliage)
      const count = k === 'sprout' ? 4 : 11
      const h = k === 'sprout' ? 1.93 : k === 'jade' ? 1.04 : 0.48
      g.line(p, [p[0], p[1] + a * h, p[2]], a * 0.056, green('#5b632b'), a * 0.031)
      times(count, (i, t) => {
        const u = i * 2.4
        leaf(
          g,
          [p[0], p[1] + a * t * h, p[2]],
          a * (0.977 - 0.525 * t),
          a * (0.19 + 0.42 * t),
          a * 0.212,
          a * (0.31 - 0.099 * t),
          u,
          tone(col, t * 0.17),
          0.39,
          1,
          0,
          r > 0.152,
        )
      })
      break
    }
    case 'fern':
    case 'hosta':
    case 'rubber':
      broad(g, p, a * (k === 'fern' ? 1.36 : 1.52), k, c, high, o.space === 'corner')
      break
    case 'berry':
      berries(g, p, a)
      break
    case 'bloom':
    case 'daisy':
    case 'buds':
      flowersPlant(g, p, a, o.flower || g.rnd.pick(flowers), k)
      break
    case 'pearls':
    case 'string':
      trailing(g, p, a, c || '#80a945', k === 'pearls', o.space === 'shelf')
      break
    default:
      rosette(g, p, a * 1.023, k, c, k === 'lotus' || k === 'pearl' ? 16 : 14, high)
  }
}
export function plant(g: Studio, p: P, r: number, k: Kind, c: string = colors.terra, o: PlantOptions = {}) {
  const style = o.profile || 'lip'
  const h =
    o.height ??
    r *
      {
        lip: 1.65,
        planter: 1.46,
        bowl: 1.07,
        foot: 1.193,
        jar: 2.65,
        round: 1.41,
        cup: 1.67,
        vase: 2.03,
        rain: 1.68,
        orb: 1.82,
        ribbed: 1.29,
        pot: 1.72,
        tray: 0.98,
      }[style]
  const turn = g.rnd.num(-0.41, 0.41)
  const yaw = o.space === 'shelf' && (k === 'string' || k === 'pearls') ? 0 : turn
  g.group(p, [0, yaw, 0], () => {
    g.thing(
      'plant',
      o.key || '',
      o.name || names[k],
      origin,
      r,
      () => {
        const soil = vessel(g, r, h, c, style, o)
        g.thing('leaf', '', '', [0, soil, 0], r, () => {
          greenery(g, [0, soil, 0], r, k, o)
          if (o.ornament) g.group(origin, [0, -yaw, 0], o.ornament)
        })
      },
      o.space,
    )
  })
  return h
}
export function grass(g: Studio, p: P, s: number, c = '#649743') {
  const n = 4
  times(n, (i) => {
    const a = i * 2.4
    leaf(
      g,
      p,
      s * g.rnd.num(0.22, 0.77),
      s * g.rnd.num(0.35, 1.16),
      s * 0.157,
      s * 0.17,
      a,
      g.rnd.hue(c, 0.16),
      0.31,
      2,
    )
  })
}
