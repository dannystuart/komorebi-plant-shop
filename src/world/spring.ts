import {
  Studio,
  P,
  Surface,
  Seed,
  paint,
  wood,
  metal,
  glaze,
  green,
  fabric,
  brass,
  origin,
  times,
  sin,
  cos,
  PI,
  TAU,
  raw,
  pt,
  quad,
  V,
  along,
  rot,
  mix,
} from './clay'

// Sloping cedar slats leave thin glimpses of the shop between the cords.
export function sudare(g: Studio, w: number, top: number, rows: number) {
  const cane = wood('#985d3c'),
    thread = fabric('#453128'),
    edge = wood('#613627')
  const pitch = 0.048,
    length = rows * pitch
  g.group([0, top, 0.124], origin, () => {
    times(rows, (i) =>
      g.box(
        [0, -pitch * i - 0.025, 0],
        [w, 0.013, 0.061],
        wood(['#a97046', '#a5643f', '#965c3d', '#b4724c'][i % 4]),
        0.004,
        [0.408, 0, 0],
        0.21,
      ),
    )
    g.box([0, 0.014, 0], [w + 0.048, 0.048, 0.067], edge, 0.008)
    g.box([0, -length, 0], [w + 0.019, 0.029, 0.067], cane, 0.006)
    for (const x of [-0.343, 0.343]) {
      for (const s of [-1, 1])
        g.box([x * w, -length / 2, 0.034 * s], [0.019, length + 0.027, 0.008], thread, 0.002)
      g.box([x * w, -length, 0], [0.022, 0.034, 0.076], thread, 0.003)
      g.ball([x * w, -length, 0.04], 0.007, brass, origin, 9, 5)
    }
    g.line([w * 0.403, 0.02, 0.026], [w * 0.403, -length - 0.085, 0.049], 0.0035, thread)
    g.ball([w * 0.403, -length - 0.086, 0.049], [0.015, 0.019, 0.015], glaze('#ba3929'))
  })
}

// Pleats follow the ribs across the paper bands. Each panel has an
// underside so the view up through the stays is as finished as the top.
export function parasol(g: Studio) {
  const black = metal('#372831'),
    cane = wood('#c88743'),
    vermilion = fabric('#eb551e')
  g.group([3.236, 0.04, -0.664], origin, () => {
    g.cyl([0, 0.042, 0], 0.178, 0.084, black, 0.019, origin, 32, 0.152)
    g.cyl([0, 0.104, 0], 0.078, 0.071, brass, 0.008)
    g.cyl([0, 0.854, 0], 0.023, 1.701, cane, 0.004)
    for (const y of [0.152, 0.567, 1.088, 1.168, 1.576]) g.cyl([0, y, 0], 0.029, 0.025, black, 0.003)
    g.cyl([0, 1.127, 0], 0.047, 0.073, vermilion, 0.005)
    const N = 32,
      R = 0.777
    const bands = [0.025, 0.145, 0.169, 0.786, 0.799, 0.865, 0.901, 0.914, 0.985, 1]
    const mats = [
      black,
      brass,
      vermilion,
      fabric('#ffbc78'),
      vermilion,
      fabric('#ffd997'),
      vermilion,
      vermilion,
      black,
    ]
    const ribs = (a: number, t: number, dy = 0): P => [R * t * sin(a), 1.698 - 0.298 * t + dy, R * t * cos(a)]
    times(N, (i) => {
      const a = (i * TAU) / N
      g.line(ribs(a, 0.032, -0.01), ribs(a, 1.016, -0.01), 0.009, cane, 0.006, 6)
      g.line([0.04 * sin(a), 1.136, 0.04 * cos(a)], ribs(a, 0.594, -0.014), 0.006, cane, 0.006, 6)
      g.ball(ribs(a, 1.013, -0.008), 0.009, brass, origin, 7, 5)
      for (let k = 1; k < bands.length; k++) {
        const s = raw()
        for (const sign of [1, -1]) {
          const b = s.v.length / 3
          for (const t of [bands[k - 1], bands[k]])
            for (let j = 0; j < 3; j++) {
              const theta = a + (j * PI) / N
              const n = V([0.384 * sin(theta), 1, 0.384 * cos(theta)])
                .normalize()
                .multiplyScalar(sign)
                .toArray()
              pt(s, ribs(theta, t, sign * 0.005 - (j === 1 ? 0.009 * t : 0)), n, 0, 0, j === 1 ? 0.94 : 1)
            }
          for (let j = b; j < b + 2; j++) quad(s, j, j + 1, j + 4, j + 3, sign === 1)
        }
        if (k === bands.length - 1) {
          quad(s, 3, 4, 10, 9)
          quad(s, 4, 5, 11, 10)
        }
        g.add(s, k === 3 && i % 2 ? fabric('#f65f23') : mats[k - 1])
      }
    })
    g.line(ribs(0, 0, -0.023), [0, 1.765, 0], 0.067, black, 0.044, 24)
    g.cyl([0, 1.755, 0], 0.053, 0.021, brass, 0.005)
    g.ball([0, 1.779, 0], [0.035, 0.027, 0.035], black)
  })
}

// A folded palmate leaf, with a vein along each of the seven fingers.
function momiji() {
  const s = raw()
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.586,
      l = 1 - 0.056 * i * i
    const point = (x: number, z: number, y: number): P => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)]
    for (const sign of [1, -1]) {
      const b = s.v.length / 3
      for (const [x, z, h] of [
        [0, 0, 0],
        [-0.136, 0.493, 0.037],
        [0, 1, -0.112],
        [0.136, 0.493, 0.037],
        [0, 0.57, 0.124],
      ]) {
        const n = V([x * 3, 1, z * 0.27])
          .normalize()
          .multiplyScalar(sign)
        pt(s, point(x * l, z * l, h * l + 0.012 * sign), n.toArray(), 0, 0, x < 0 ? 0.84 : 1)
      }
      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4
        s.idx.push(b + 4, b + (sign > 0 ? j : next), b + (sign > 0 ? next : j))
      }
    }
  }
  return s
}
const mapleLeaf = momiji()
export function tree(g: Studio, p: P, size: number, yaw: number, key: string, maple = false) {
  const rng = new Seed(maple ? 48761 : 937)
  const bark = paint('#67402a', Surface.Bark),
    enamel = glaze(maple ? '#344e5c' : '#427879')
  g.group(
    p,
    [0, yaw, 0],
    () => {
      g.thing(
        'bonsai',
        key,
        maple ? 'Japanese red maple' : 'Black pine bonsai',
        origin,
        size * 0.31,
        () => {
          g.group(
            origin,
            origin,
            () => {
              for (const x of [-0.218, 0.218]) g.box([x, 0.021, 0], [0.061, 0.042, 0.219], enamel, 0.013)
              g.cyl([0, 0.099, 0], 0.282, 0.129, enamel, 0.014, origin, 36, 0.346)
              g.torus([0, 0.161, 0], 0.341, 0.018, enamel, origin, 36)
              g.torus([0, 0.131, 0], 0.332, 0.006, brass, origin, 36, 5)
              g.ball([0, 0.159, 0], [0.327, 0.061, 0.33], green('#717333'), origin, 20)
              times(12, (i) =>
                g.ball(
                  [sin(i * 2.4) * 0.231, 0.19, cos(i * 2.4) * 0.232],
                  [0.067, 0.044, 0.056],
                  green(rng.hue('#84943c', 0.14)),
                  origin,
                  8,
                  5,
                ),
              )
            },
            [1, 1, 0.688],
          )
          g.thing('leaf', '', '', [0, 0.196, 0], size * 0.21, () => {
            g.path(
              [
                [-0.12, 0.182, 0],
                [-0.033, 0.311, 0.01],
                [0.071, 0.408, 0],
                [-0.055, 0.59, 0],
                [-0.016, 0.709, 0.048],
                [0.092, 0.85, 0],
                [0.026, 0.943, 0],
              ],
              [0.097, 0.074, 0.064, 0.055, 0.038, 0.024, 0.011],
              bark,
              12,
              28,
              0.095,
            )
            for (const [i, end] of (
              [
                [0.299, 0.472, 0.027],
                [-0.291, 0.583, -0.008],
                [0.111, 0.641, -0.211],
                [0.259, 0.752, 0.041],
                [-0.153, 0.806, 0.022],
                [0.048, 0.949, 0.013],
              ] as P[]
            ).entries()) {
              const [x, y, z] = end
              const start: P = i < 2 ? [0.065, 0.406, 0] : i < 5 ? [-0.046, 0.609, 0.013] : [0.092, 0.85, 0]
              g.path([start, [x * 0.55, y - 0.095, z * 0.52], end], [0.038, 0.022, 0.009], bark, 8, 9)
              if (maple) {
                times(8, (j) => {
                  const a = j * 2.4 + i,
                    h = rng.num(-0.033, 0.12)
                  const node: P = [x + 0.147 * sin(a), y + h, z + 0.126 * cos(a)]
                  g.line(end, node, 0.009, bark, 0.004, 5)
                  times(4, (k) => {
                    const dir = a + k * 1.593
                    const q = along([sin(a) * 0.49, 1, cos(a) * 0.49])
                      .multiply(rot([0, dir, 0]))
                      .multiply(rot([rng.num(-0.6, 0.59), 0, 0.25]))
                    const r = rng.num(0.099, 0.153)
                    const colour = mix('#a31c31', '#ff5927', rng.num(0, 0.65) + h * 2)
                    g.add(mapleLeaf, paint(colour, Surface.Petal), node, q, [r, r, r])
                  })
                })
              } else {
                const colour = i < 3 ? '#426639' : '#629039'
                g.ball(end, [0.205, 0.085, 0.155], green(colour), origin, 13, 8)
                times(23, (j) => {
                  const a = j * 2.4,
                    u = Math.sqrt(j / 23)
                  g.ball(
                    [x + 0.187 * u * sin(a), y + 0.069 * (1 - u * u), z + 0.14 * u * cos(a)],
                    [0.072, 0.057, 0.061],
                    green(rng.hue(colour, 0.126)),
                    [0, a, 0.18],
                    8,
                    5,
                  )
                })
              }
            }
          })
        },
        'deck',
      )
    },
    [size, size, size],
  )
}
