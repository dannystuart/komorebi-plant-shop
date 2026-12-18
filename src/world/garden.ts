import {
  Studio,
  P,
  Surface,
  Seed,
  paint,
  wood,
  metal,
  clay,
  glaze,
  tone,
  mix,
  PI,
  TAU,
  cos,
  sin,
  sqrt,
  max,
  min,
  times,
  origin,
  along,
  rot,
  V,
  sculpt,
  raw,
  pt,
  quad,
} from './clay'
import { plant, colors as c, broad, grass, bloom } from './botany'
import { potStand, front, cord } from './trades'
import { label } from './art'

// Flat pressed petals with a round shoulder and thin, rolled edge.
// A shallow bend lets each flower sit on the contour of its canopy.
function pressedPetal() {
  const s = raw(),
    N = 16
  const base = pt(s, [0, -0.077, 0.543], [0, -1, 0])
  const ring = (w: number, h: number, a: number, tilt: number) => {
    for (let i = 0; i < N; i++) {
      const phi = (i * TAU) / N,
        v = cos(phi)
      const x = w * 0.302 * sin(phi) * (1 + 0.379 * v),
        z = 0.532 + 0.544 * w * v
      const y = h - z * z * 0.103
      const n = V([a * sin(phi), tilt, a * (0.64 * v - 0.127) + z * 0.206 * tilt])
        .normalize()
        .toArray()
      pt(s, [x, y, z], n)
    }
  }
  ring(0.979, -0.047, 0.881, -0.52)
  ring(1, 0.008, 1, 0.23)
  ring(0.916, 0.066, 0.44, 0.82)
  ring(0.7, 0.091, 0.09, 1)
  const tip = pt(s, [0, 0.073, 0.54], [0, 0.994, 0.111])
  for (let i = 0; i < N; i++) {
    const left = i + 1,
      right = ((i + 1) % N) + 1
    s.idx.push(base, right, left)
    for (let j = 0; j < 3; j++) {
      const l = j * N + left,
        r = j * N + right
      quad(s, l, r, r + N, l + N)
    }
    s.idx.push(tip, left + 3 * N, right + 3 * N)
  }
  return s
}
const pet = pressedPetal()
// Small linked sprays, arranged in a phyllotactic spiral over irregular branch volumes.
function cloud(g: Studio, p: P, r: P, n: number, low: string, high: string) {
  const size = (r[0] + r[1] + r[2]) / 3
  const base = mix(low, high, 0.413)
  g.ball(p, [r[0] * 1.011, r[1] * 1.009, r[2] * 1.008], paint(tone(base, -0.025), Surface.Leaf), origin, 21, 13)
  n = Math.round(n * 0.863)
  const pick = new Seed(g.rnd.num() * 1e9)
  const offset = pick.num(0, TAU)
  const petal = paint(base, Surface.Leaf)
  for (let i = 0; i < n; i++) {
    const y = ((i + 0.5) * 2) / n - 1,
      side = sqrt(1 - y * y),
      turn = 2.399963 * i + offset
    const x = sin(turn) * side,
      z = cos(turn) * side
    const rr = pick.num(1.016, 1.132)
    const centre: P = [p[0] + x * r[0] * rr, p[1] + y * r[1] * rr, p[2] + z * r[2] * rr]
    const radius = ((2.394 * size) / sqrt(n)) * pick.num(0.776, 1.267)
    const a = pick.num(0, TAU)
    const label = pick.hue(mix(low, high, min(1, max(0, (y + 1) * 0.5 + pick.num(-0.223, 0.251)))), 0.056)
    const q = along([x / r[0], y / r[1], z / r[2]])
    const num = pick.num() < 0.72 ? 5 : 6
    const circle = V(centre)
    for (let j = 0; j < num; j++) {
      const yaw = a + (j * TAU) / num + pick.num(-0.064, 0.064)
      const reach = radius * 0.031 * pick.num(0.87, 1.13)
      const pitch = pick.num(-0.246, 0.039) - 0.084 * y - 0.197 * max(0, y) ** 2 - 0.144
      const rel = V([sin(yaw) * reach, 0, cos(yaw) * reach]).applyQuaternion(q)
      const point = rel.add(circle).toArray()
      const orient = q
        .clone()
        .multiply(rot([0, yaw, 0]))
        .multiply(rot([pitch, 0, pick.num(-0.08, 0.08)]))
      const scale: P = [
        radius * (num > 5 ? 0.941 : 1.042),
        radius * pick.num(0.874, 1.103),
        radius * pick.num(0.957, 1.061),
      ]
      g.add(pet, paint(pick.hue(label, 0.021), petal.m), point, orient, scale)
    }
    if (i % 3 === 1 || radius > 0.263) {
      const cap = V([0, 0.047 * radius, 0])
        .applyQuaternion(q)
        .add(circle)
      g.ball(cap.toArray(), radius * 0.116, paint(tone(label, 0.04), petal.m), origin, 10, 6)
    }
  }
}
// Five cupped, cleft petals. The folded rim catches light from either side,
// including on the underside of low boughs seen from the garden.
function cherryPetal() {
  // Three curved rings share two poles. The denser arc at the tip shapes
  // the notch without duplicating the centre of the flower at every seam.
  const s = raw(),
    N = 18
  const base = pt(s, [0, -0.074, 0.522], [0, -1, 0])
  for (const [r, h, w] of [
    [0.89, -0.037, -0.94],
    [1, 0, 0.03],
    [0.911, 0.049, 0.96],
  ]) {
    for (let i = 0; i < N; i++) {
      const phi = (i * TAU) / N,
        a = phi - 0.348 * sin(phi)
      const u = sin(a),
        v = cos(a)
      const x = 0.371 * u * r * (1 + 0.301 * v * r)
      const notch = 0.087 * Math.exp(-u * u * 42) * max(0, v) ** 4 * r ** 4
      const z = 0.523 + 0.536 * v * r - notch
      const y = h + 0.32 * x * x + 0.082 * z * z - 0.033 * z
      const d = sqrt(1 - w * w)
      const norm = V([d * u - 0.6 * x * w, w, d * (v - 0.18 * u * u) - w * (0.164 * z - 0.033)]).normalize()
      pt(s, [x, y, z], norm.toArray(), 0, 0, 0.925 + 0.075 * v * r)
    }
  }
  const tip = pt(s, [0, 0.08, 0.522], [0, 0.999, -0.05])
  times(N, (i) => {
    const j = 1 + i,
      k = 1 + ((i + 1) % N)
    s.idx.push(base, k, j)
    quad(s, j, k, k + N, j + N)
    quad(s, j + N, k + N, k + 2 * N, j + 2 * N)
    s.idx.push(tip, j + 2 * N, k + 2 * N)
  })
  return s
}
const sakura = cherryPetal()
const tufts: [P, P, number, string, string][] = [
  [[-0.805, 2.926, -3.99], [0.802, 0.579, 0.75], 77, '#e75b54', '#ff9459'],
  [[-0.653, 2.578, -4.784], [0.82, 0.552, 0.71], 73, '#d64e62', '#ff8672'],
  [[-1.323, 2.398, -4.975], [0.676, 0.526, 0.687], 68, '#dc526e', '#ff9c91'],
  [[0.087, 2.367, -4.546], [0.584, 0.484, 0.66], 73, '#ce425f', '#fe917c'],
  [[-0.854, 2.622, -3.51], [0.637, 0.462, 0.608], 65, '#be454e', '#ff8978'],
  [[-1.228, 1.885, -3.427], [0.547, 0.232, 0.535], 86, '#cc4f65', '#ffadb0'],
  [[-1.477, 1.448, -4.83], [0.524, 0.223, 0.486], 77, '#c84f63', '#ffb8b1'],
  [[-0.148, 1.867, -5.014], [0.444, 0.244, 0.446], 53, '#d34e6d', '#ffa99d'],
]
function spray(g: Studio, p: P, r: P, n: number, low: string, high: string) {
  const rng = new Seed(g.rnd.num() * 1e9)
  const scale = Math.sqrt((r[0] * r[1] + r[1] * r[2] + r[0] * r[2]) / 3 / n)
  const phase = rng.num(0, TAU)
  // Each tuft has a different silhouette, and a few flowers stand proud
  // of the smaller overlapping buds to break up the edge of the crown.
  const ripple = (x: number, y: number, z: number) =>
    1 + 0.076 * sin(x * 4 + phase) * cos(4 * z - 3 * y) + 0.044 * sin(6 * y + 3 * z + phase)
  g.add(
    sculpt(
      25,
      15,
      (a, t) => {
        const x = sin(a) * sin(t * PI),
          z = cos(a) * sin(t * PI),
          y = -cos(t * PI)
        const k = ripple(x, y, z) * 0.976
        return [x * k, y * k, z * k]
      },
      (_, t) => 0.79 + 0.22 * t,
    ),
    paint(mix(low, high, 0.4), Surface.Petal),
    p,
    origin,
    r,
  )
  for (let i = 0; i < n; i++) {
    const y = (2 * (i + 0.5)) / n - 1,
      side = sqrt(1 - y * y),
      angle = phase + i * 2.39996 + rng.num(-0.072, 0.072)
    const x = sin(angle) * side,
      z = cos(angle) * side
    const q = along([x / r[0], y / r[1] + 0.3, z / r[2]])
    const k = ripple(x, y, z)
    const centre = V([p[0] + x * k * r[0], p[1] + y * k * r[1], p[2] + z * k * r[2]])
    const big = i % 7 === 3,
      radius = scale * (big ? 3.35 : 2.44) * rng.num(0.86, 1.13)
    const colour = rng.hue(mix(low, high, min(1, max(0, 0.46 + 0.53 * y + rng.num(-0.16, 0.18)))), 0.035)
    const yaw = rng.num(0, TAU)
    // Neighbouring crowns overlap. Skip buried clusters and the small
    // stamens that would otherwise be sealed inside the adjoining bough.
    const hidden = tufts.some(([o, axes]) => {
      if (o === p) return false
      const margin = radius * 0.87
      const distance = Math.hypot(
        (centre.x - o[0]) / axes[0],
        (centre.y - o[1]) / axes[1],
        (centre.z - o[2]) / axes[2],
      )
      return distance + margin / min(...axes) < 0.94
    })
    if (hidden) {
      if (!big) rng.num()
      times(25, () => rng.num())
      continue
    }
    g.group(
      centre.toArray(),
      q,
      () => {
        const lift = (big ? 0.132 : rng.num(-0.062, 0.096)) - 0.073 * max(0, y) ** 4
        if (lift > 0)
          g.ball(
            [0, lift * 0.5 - 0.073, 0],
            [0.173, 0.137 + lift * 0.5, 0.173],
            paint(tone(colour, -0.1), Surface.Petal),
            origin,
            7,
            4,
          )
        for (let j = 0; j < 5; j++) {
          const a = yaw + (j * TAU) / 5 + rng.num(-0.068, 0.068)
          const bend = rng.num(-0.27, 0.08) - 0.129 * max(y, 0)
          const orient = rot([0, a, 0]).multiply(rot([bend, 0, 0.136 + rng.num(-0.08, 0.08)]))
          g.add(sakura, paint(rng.hue(colour, 0.028), Surface.Petal), [0, lift, 0], orient, [
            1,
            1,
            rng.num(0.88, 1.08),
          ])
        }
        g.ball(
          [0, lift + 0.05, 0],
          [0.143, 0.092, 0.143],
          paint(tone(colour, -0.122), Surface.Petal),
          origin,
          10,
          6,
        )
        if (big || i % 4 === 0)
          times(5, (j) => {
            const a = yaw + (j * TAU) / 5
            g.ball(
              [sin(a) * 0.106, lift + 0.114, cos(a) * 0.106],
              0.043,
              paint('#ffce80', Surface.Petal),
              origin,
              7,
              4,
            )
          })
      },
      [radius, radius, radius],
    )
  }
}
function fence(g: Studio, w: number) {
  const rails = wood('#7b9a4b'),
    lime = wood('#99ab57'),
    bamboo = wood('#bd8845')
  const h = 0.856
  g.box([0, 0.104, 0], [w, 0.201, 0.167], rails, 0.018)
  g.box([0, h, 0], [w + 0.062, 0.077, 0.192], lime, 0.011)
  for (const s of [-1, 1]) g.box([s * (w * 0.5 - 0.054), 0.517, 0], [0.109, 0.65, 0.133], rails, 0.009)
  const width = w * 0.5 - 0.097
  for (const m of [-1, 1]) {
    for (let i = -3; i < 4; i++) {
      const x = i * 0.41
      const lo = max(-width, x - 0.335),
        hi = min(width, x + 0.335)
      if (hi - lo < 0.115) continue
      g.bar(
        [lo, 0.506 + (lo - x) * m, m * 0.027],
        [hi, 0.506 + (hi - x) * m, m * 0.027],
        0.094,
        0.062,
        bamboo,
        0.019,
      )
    }
  }
}
export function cherry(g: Studio) {
  g.region('garden', () => {
    g.box([-0.19, 0.066, -4.121], [1.82, 0.149, 1.858], paint('#626132', Surface.Soil), 0.073)
    g.group([-1.116, -0.131, -4.171], [0, -PI / 2, 0], () => fence(g, 1.896))
    g.group([-0.236, -0.12, -5.064], [0, PI, 0], () => fence(g, 1.877))
    times(18, () => {
      const x = g.rnd.num(-1.04, 0.63),
        z = g.rnd.num(-5, -3.496)
      g.ball(
        [x, 0.191, z],
        [g.rnd.num(0.123, 0.246), 0.112, g.rnd.num(0.119, 0.21)],
        paint(g.rnd.pick(['#646537', '#7a783f', '#887244', '#57562e']), Surface.Soil),
        [0, g.rnd.num(-2, 2), 0],
        9,
        6,
      )
    })
    for (const [x, z] of [
      [-0.706, -4.45],
      [-0.636, -3.754],
      [0.028, -4.733],
      [0.372, -3.84],
      [-0.532, -4.534],
    ]) {
      broad(g, [x, 0.232, z], 0.513, 'hosta', g.rnd.pick(['#558442', '#608933', '#55853a']), true)
    }
    times(10, (i, t) => {
      grass(g, [-1.193, -0.027, -5.051 + t * 1.554], g.rnd.num(0.08, 0.236))
      grass(g, [0.361 - 1.39 * t, 0.119, -5.095], g.rnd.num(0.11, 0.273))
    })
  })
  g.region('cherry', () => {
    // Paper garden lights in the crook of the tree.
    for (const [x, y, z] of [
      [-0.911, 0.831, -3.955],
      [-0.346, 0.915, -4.809],
    ]) {
      g.cyl([x, y - 0.12, z], 0.125, 0.059, metal('#574033'), 0.019)
      g.cyl([x, y, z], 0.111, 0.196, paint('#ffe090', Surface.NightLight), 0.029)
      g.cyl([x, y + 0.113, z], 0.134, 0.044, metal('#67503d'), 0.013)
      g.cyl([x, y - 0.324, z], 0.026, 0.404, metal('#473326'), 0.006)
      for (let k = 0; k < 5; k++)
        g.torus([x, y + 0.033 * (k - 2), z], 0.112, 0.0036, clay('#ac6942'), origin, 22, 5)
      g.lamp([x - 0.126, y + 0.168, z], 0.294, [1, 0.558, 0.301], 0.698, [-0.19, 0.916, 0.084], 'garden')
      g.lamp([x, y, z], 0.161, [1, 0.541, 0.159], 0.177, origin, 'garden')
    }
    const bark = paint('#754126', Surface.Bark)
    g.thing('blossom', 'cherry', 'Shake the cherry tree', [-0.424, 0.114, -4.053], 1.36, () => {
      const p: P = [-0.37, 0.073, -3.943],
        fork: P = [-0.498, 1.146, -4.108]
      g.path(
        [
          p,
          [-0.435, 0.545, -3.846],
          [-0.327, 0.854, -3.891],
          fork,
          [-0.487, 1.665, -4.349],
          [-0.32, 2.11, -4.188],
          [-0.483, 2.882, -4.16],
        ],
        [0.302, 0.212, 0.216, 0.239, 0.171, 0.149, 0.064],
        bark,
        18,
        42,
        0.064,
      )
      g.path(
        [
          [-0.396, 0.947, -4.008],
          [-0.756, 1.319, -4.25],
          [-1.173, 1.392, -4.414],
          [-1.367, 1.456, -4.713],
        ],
        [0.157, 0.133, 0.084, 0.034],
        bark,
        14,
        18,
        0.052,
      )
      g.path(
        [
          [-0.782, 1.328, -4.313],
          [-1.088, 1.793, -4.44],
          [-1.17, 2.304, -4.68],
        ],
        [0.112, 0.083, 0.016],
        bark,
        12,
        13,
      )
      g.path(
        [
          [-0.44, 0.882, -3.914],
          [-0.792, 1.331, -3.807],
          [-0.908, 1.679, -3.57],
          [-1.182, 1.91, -3.398],
        ],
        [0.172, 0.13, 0.095, 0.045],
        bark,
        14,
        18,
        0.041,
      )
      g.path(
        [fork, [-0.195, 1.414, -4.336], [0.231, 1.586, -4.547], [0.284, 2.303, -4.574]],
        [0.164, 0.124, 0.091, 0.026],
        bark,
        14,
        21,
      )
      g.path(
        [
          [-0.362, 1.514, -4.318],
          [-0.236, 1.707, -4.571],
          [-0.603, 2.193, -4.971],
          [-0.374, 2.658, -5.079],
        ],
        [0.146, 0.129, 0.082, 0.016],
        bark,
        12,
        16,
      )
      times(6, (i) => {
        const a = i * 2.407
        g.path(
          [
            [-0.42, 0.514, -3.89],
            [-0.42 + 0.296 * sin(a), 0.204, -3.89 + 0.251 * cos(a)],
            [-0.42 + 0.613 * sin(a), 0.144, -3.89 + 0.587 * cos(a)],
          ],
          [0.093, 0.085, 0.006],
          bark,
          9,
          9,
        )
      })
      g.path(
        [
          [-0.52, 1.54, -4.33],
          [-0.46, 1.95, -4.167],
          [-0.74, 2.12, -3.899],
          [-0.79, 2.88, -3.88],
        ],
        [0.169, 0.14, 0.093, 0.048],
        bark,
        14,
        19,
        0.067,
      )
      g.path(
        [
          [-1.15, 1.39, -4.41],
          [-1.46, 1.48, -4.55],
          [-1.636, 1.511, -4.82],
        ],
        [0.082, 0.048, 0.012],
        bark,
        11,
        12,
      )
      g.path(
        [
          [-0.88, 1.61, -3.62],
          [-1.28, 1.68, -3.65],
          [-1.45, 1.855, -3.57],
        ],
        [0.071, 0.053, 0.018],
        bark,
        11,
        12,
      )
      for (const tuft of tufts) spray(g, ...tuft)
    })
  })
}
export function hedge(g: Studio) {
  g.region('roof', () => {
    g.thing('plant', 'rooftop', 'Flowering roof garden', [2.39, 4.418, -2.58], 0.52, () => {
      // Flatten the root ball into the tray. Keep the foliage clear of the
      // workroom rafters even at the lowest point of the bounce.
      g.group(
        [0, 0.857, 0],
        origin,
        () => {
          cloud(g, [1.753, 4.772, -2.512], [0.563, 0.335, 0.496], 58, '#70773c', '#b4af5d')
          cloud(g, [2.47, 4.868, -2.523], [0.61, 0.528, 0.573], 61, '#717834', '#c0bb65')
          cloud(g, [2.893, 4.691, -2.635], [0.432, 0.319, 0.561], 51, '#787b39', '#babb64')
          const points: P[] = [
            [2.124, 5.154, -2.003],
            [2.296, 4.847, -1.898],
            [2.741, 4.956, -1.963],
            [3.133, 4.853, -2.379],
            [1.623, 4.913, -2.965],
            [2.336, 5.239, -2.935],
            [2.772, 5.137, -2.91],
            [2.95, 4.997, -2.884],
          ]
          points.forEach((p, i) => {
            const dir: P = [(p[0] - 2.298) * 0.7, p[1] - 4.646, p[2] + 2.574]
            bloom(g, p, 0.151, i === 2 || i === 4 ? '#f8ad55' : '#f34741', dir, 5, '#f8b332', 0.33)
          })
        },
        [1, 0.84, 1],
      )
    })
  })
}
export function pavementPlants(g: Studio) {
  g.region('left', () => {
    // Orchid pedestal and a flowering cactus with a tiny swing tag.
    g.lathe(
      [-0.504, 0, 0.052],
      [
        [0, 0],
        [0.203, 0],
        [0.226, 0.032],
        [0.253, 0.113],
        [0.254, 0.19],
        [0.196, 0.274],
        [0.169, 0.302],
        [0.207, 0.341],
        [0.302, 0.36],
        [0.312, 0.39],
        [0.298, 0.422],
        [0, 0.424],
      ],
      glaze('#996e89'),
      40,
    )
    plant(g, [-0.504, 0.424, 0.052], 0.238, 'agave', '#d5914f', {
      space: 'edge',
      height: 0.289,
      profile: 'planter',
      size: 1.02,
      precious: true,
    })
    plant(g, [-0.958, 0, -0.341], 0.183, 'prickle', '#beb185', {
      height: 0.311,
      profile: 'planter',
      size: 1.513,
      leaf: '#3c6643',
      flower: '#d76088',
      space: 'edge',
      ornament: () =>
        g.group([-0.099, 0.553, 0.141], [0, -0.707, -0.073], () => {
          g.path(
            [
              [0.042, 0.183, -0.019],
              [0, 0.145, 0.016],
              [0, 0.083, 0.012],
            ],
            0.003,
            cord,
          )
          g.cyl(origin, 0.07, 0.023, glaze('#cc4983'), 0.006, front, 24)
          g.torus([0, 0, 0.013], 0.055, 0.004, glaze('#f6aab7'), front, 20, 6)
          label(g, 'hana', [0, 0, 0.014], 0.065, 0.065)
        }),
    })
    plant(g, [-0.117, 0, 0.439], 0.183, 'prickle', '#5b5845', {
      profile: 'cup',
      height: 0.304,
      size: 1.95,
      leaf: '#a39437',
      space: 'edge',
      ornament: () => {
        for (const dir of [-1, 1])
          g.ball([dir * 0.161, 0.783, dir * 0.076], [0.074, 0.082, 0.067], glaze('#f7a437'), origin, 18)
      },
    })
    plant(g, [-0.536, 0, 0.548], 0.112, 'gold', '#efd9ac', { height: 0.19, profile: 'lip', size: 1.21 })
    grass(g, [-0.799, 0.002, 0.17], 0.157)
    grass(g, [-1.122, 0.002, -1.858], 0.087)
  })
  g.region('front', () => {
    potStand(g, [2.594, 0, 0.337], 1.231, 0.464, 0.123, '#ad6645')
    plant(g, [1.718, 0.001, 0.267], 0.161, 'torch', '#e7a128', {
      profile: 'planter',
      height: 0.229,
      size: 1.39,
      leaf: '#379779',
    })
    plant(g, [1.88, 0.001, 0.583], 0.099, 'pillar', '#e6a255', {
      profile: 'lip',
      height: 0.123,
      size: 1.98,
      leaf: '#66943a',
    })
    plant(g, [2.177, 0.123, 0.345], 0.186, 'pillar', '#ba5334', {
      profile: 'lip',
      height: 0.274,
      size: 1.437,
      space: 'edge',
      leaf: '#80a137',
      flower: '#e5455c',
    })
    plant(g, [2.591, 0.123, 0.364], 0.209, 'crown', '#534937', {
      profile: 'lip',
      height: 0.293,
      trim: '#b2763f',
      size: 1.087,
      space: 'edge',
      leaf: '#80ae42',
      flower: '#dc4e89',
    })
    plant(g, [2.998, 0.123, 0.324], 0.178, 'barrel', '#984038', {
      profile: 'lip',
      height: 0.279,
      trim: '#d37a45',
      size: 1.246,
      space: 'edge',
      leaf: '#538634',
      flower: '#ea5860',
    })
    plant(g, [3.984, 0, 0.402], 0.373, 'hosta', '#b96340', {
      profile: 'orb',
      height: 0.641,
      space: 'corner',
      leaf: '#a7ac48',
      size: 1.105,
    })
    grass(g, [4.274, 0, 0.631], 0.172)
  })
  g.region('right', () => {
    potStand(g, [4.065, 0.001, -1.225], 0.462, 1.649, 0.154)
    plant(g, [4.092, 0.155, -0.638], 0.181, 'lotus', c.terra, { size: 1.131, space: 'edge' })
    plant(g, [4.073, 0.155, -1.028], 0.162, 'barrel', c.rose, { profile: 'round', flower: '#ef6f7c' })
    plant(g, [4.088, 0.155, -1.393], 0.156, 'jade', c.sea, { profile: 'bowl', size: 1.122, space: 'edge' })
    plant(g, [4.163, 0.155, -1.782], 0.168, 'paddle', c.oat, { profile: 'bowl', size: 1.055, space: 'edge' })
    plant(g, [4.156, 0.001, -3.224], 0.183, 'prickle', c.oat, { size: 1.331, flower: '#bb6081', space: 'edge' })
    plant(g, [4.134, 0.001, -3.602], 0.115, 'gold', c.mustard, { size: 1.266 })
    plant(g, [3.946, 0.001, -0.161], 0.132, 'sprout', c.teal, { profile: 'jar' })
  })
  g.region('rear', () => {
    plant(g, [1.176, 0, -3.817], 0.195, 'daisy', c.terra, {
      flower: '#f05951',
      profile: 'lip',
      size: 1.304,
      space: 'edge',
    })
    plant(g, [1.583, 0, -3.782], 0.162, 'jade', c.terra, { profile: 'lip', size: 1.24 })
    plant(g, [1.338, 0, -4.174], 0.138, 'flame', c.sea, { profile: 'tray' })
    plant(g, [4.098, 0, -2.59], 0.209, 'fern', '#c98846', { profile: 'foot', size: 1.028, space: 'edge' })
    grass(g, [2.286, 0, -3.686], 0.196)
    grass(g, [1.033, 0, -4.441], 0.172)
  })
}
