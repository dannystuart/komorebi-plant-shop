import {
  Studio,
  Surface,
  type P,
  type Profile,
  paint,
  wood,
  glaze,
  clay,
  metal,
  brass,
  fabric,
  TAU,
  PI,
  times,
  origin,
  cos,
  sin,
  sculpt,
} from './clay'
import { cord, front, back, sill, amber, dark, brassDark, white, noren } from './trades'
import { leaf, vine, plant } from './botany'
import { label } from './art'
import { pendant, print, woven } from './interior'
import { thrown, clays } from './wheel'

const board = wood('#bd7e50'),
  walnut = wood('#864a2d'),
  deep = wood('#673420')
const darkClay = clay('#945634'),
  enamel = glaze('#ffe3b8')
const patina = paint('#816142', Surface.KilnIron)
const copper = paint('#dc8041', Surface.Copper)
const cotton = fabric('#385673')
const honey = paint('#ffe6a6')
const base: P = [0.15, 2.688, -2.6]

function rafters(g: Studio) {
  // Local Z runs from the bench to the end window, along the entire length.
  g.box([0, -0.069, 1.68], [1.408, 0.112, 3.38], deep, 0.009)
  times(10, (i) =>
    g.box(
      [-0.612 + i * 0.136, -0.017, 1.674],
      [0.1338, 0.034, 3.358],
      wood(g.rnd.hue('#b97244', 0.088)),
      0.003,
      origin,
      0.06,
    ),
  )
  times(16, (i) =>
    g.box(
      [0, 1.579, 0.109 + i * 0.211],
      [1.422, 0.044, 0.209],
      wood(g.rnd.hue('#a55b38', 0.087)),
      0.006,
      origin,
      0.075,
    ),
  )
  for (const sign of [-1, 1]) {
    for (const z of [0.034, 3.302]) g.box([sign * 0.635, 0.778, z], [0.083, 1.55, 0.092], deep, 0.009)
    g.box([sign * 0.639, 1.517, 1.664], [0.09, 0.1, 3.352], walnut, 0.008)
    g.box([sign * 0.58, 1.47, 0.108], [0.195, 0.079, 0.188], walnut, 0.009)
    g.box([sign * 0.614, 1.411, 0.097], [0.117, 0.084, 0.137], amber, 0.008)
  }
  for (const z of [0.072, 0.893, 1.784, 2.385, 3.281]) g.box([0, 1.513, z], [1.252, 0.108, 0.09], walnut, 0.008)
  function strips(w: number, h = 0.708) {
    const n = Math.round(w / 0.076)
    times(n, (i) =>
      g.box(
        [((i + 0.5) * w) / n, h / 2 - 0.009, 0.021],
        [w / n - 0.003, h - 0.027, 0.042],
        wood(g.rnd.hue('#995b39', 0.12)),
        0.004,
      ),
    )
    for (const y of [0.066, h - 0.031]) g.box([w / 2, y, 0.032], [w, 0.042, 0.061], sill, 0.004)
    g.box([w / 2, h, 0.038], [w, 0.027, 0.091], board, 0.004)
  }
  g.group([-0.665, 0, 0.003], origin, () => strips(1.327))
  g.group([-0.659, 0, 1.875], [0, PI / 2, 0], () => strips(1.887))
  g.group([-0.659, 0, 3.329], [0, PI / 2, 0], () => strips(0.382))
  g.group([0.668, 0, 0.012], [0, -PI / 2, 0], () => strips(3.331, 0.611))
  g.group([0.659, 0, 3.343], back, () => strips(1.317, 0.432))
  // Deep wooden reveals and interior sills.
  const windowFrame = (w: number, h: number) => {
    for (const sign of [-1, 1]) {
      g.box([sign * w * 0.5, 0, 0], [0.043, h + 0.078, 0.102], walnut, 0.005)
      g.box([0, sign * h * 0.5, 0.011], [w + 0.083, 0.055, 0.142], walnut, 0.006)
    }
    g.box([0, -h * 0.5 - 0.026, 0.036], [w + 0.112, 0.035, 0.196], board, 0.005)
  }
  g.group([0.678, 1.02, 1.87], [0, -PI / 2, 0], () => windowFrame(0.5, 0.668))
  // A framed washi light box on the blind wall. Paper keeps the light
  // diffuse while preserving the uninterrupted plaster on the balcony side.
  g.group([-0.657, 0.722, 1.196], [0, PI / 2, 0], () => {
    const paper = paint('#ffda98', Surface.Washi)
    g.box([0, 0.331, 0.021], [1.03, 0.67, 0.033], paper, 0.003)
    for (const s of [-1, 1]) g.box([s * 0.512, 0.333, 0.044], [0.044, 0.722, 0.084], walnut, 0.005)
    for (let i = 1; i <= 7; i++)
      g.box(
        [(i - 4) * 0.128, 0.333, 0.042],
        [i === 4 ? 0.026 : 0.009, 0.672, 0.024],
        i === 4 ? walnut : board,
        0.002,
      )
    for (let i = 0; i <= 5; i++)
      g.box(
        [0, i * 0.133, 0.048],
        [1.051, i === 0 || i === 5 ? 0.036 : 0.01, 0.035],
        i === 0 || i === 5 ? walnut : board,
        0.002,
      )
    g.box([0, 0.008, 0.067], [1.1, 0.018, 0.127], board, 0.003)
    noren(g, [0, 0.678, 0.099], 0.997, 0.158, '#96a060', 3)
    for (const x of [-0.319, 0.25]) g.lamp([x, 0.284, 0.073], 0.159, [1, 0.684, 0.319], 0.114, [0, 0, 1])
  })
  g.group([0.051, 0.846, 3.371], back, () => windowFrame(0.464, 0.69))
  g.group([-0.651, 0, 2.393], [0, PI / 2, 0], () => {
    for (const side of [-1, 1]) g.box([0.506 * side, 0.772, 0.01], [0.054, 1.514, 0.125], deep, 0.007)
    g.box([0, 0.029, 0.002], [1.049, 0.052, 0.146], sill, 0.008)
    g.box([0, 1.498, 0.024], [1.157, 0.067, 0.105], walnut, 0.009)
    noren(g, [0, 1.448, 0.084], 1.031, 0.284, '#879557', 3)
  })
  g.group([0.035, 0, 0], origin, () => pendant(g, [0, 1.318, 1.054], true))
}

function brushes(g: Studio, p: P, count: number, tin = false) {
  g.group(p, origin, () => {
    g.lathe(
      origin,
      [
        [0, 0],
        [0.058, 0],
        [0.066, 0.004],
        [0.069, 0.018],
        [0.068, 0.109],
        [0.066, 0.118],
        [0.062, 0.12],
        [0.059, 0.114],
        [0.057, 0.06],
        [0, 0.06],
      ],
      tin ? metal('#b0a486') : enamel,
      34,
    )
    if (tin) for (const y of [0.012, 0.104, 0.118]) g.torus([0, y, 0], 0.067, 0.003, honey, origin, 28, 6)
    else label(g, 'seal', [0, 0.071, 0.0695], 0.052, 0.052)
    times(count, (i, t) => {
      const tilt = (t - 0.5) * 0.98
      const len = 0.194 + g.rnd.num(0.009, 0.077)
      g.group([(t - 0.5) * 0.037, 0.074, g.rnd.num(-0.027, 0.023)], [g.rnd.num(-0.22, 0.164), 0, -tilt], () => {
        g.cyl(
          [0, len * 0.336, 0],
          0.0077,
          len * 0.829,
          wood(g.rnd.hue('#bb7336', 0.18)),
          0.001,
          origin,
          12,
          0.009,
        )
        g.cyl([0, len * 0.778, 0], 0.01, 0.051, i % 2 ? brass : metal('#ded2b1'), 0.002, origin, 14, 0.012)
        for (const y of [-0.018, -0.012, 0.019])
          g.torus([0, len * 0.778 + y, 0], 0.011, 0.0014, brassDark, origin, 14, 5)
        const v = len * 0.778 + 0.024
        const col = ['#c49758', '#eed28d', '#ba6238', '#ffd79e', '#754733'][i % 5]
        if (tin && i % 2) g.ball([0, v + 0.026, 0], [0.019, 0.044, 0.006], wood(col), origin, 14, 9)
        else
          g.lathe(
            [0, v, 0],
            [
              [0.011, 0],
              [0.019, 0.031],
              [0.018, 0.044],
              [0.012, 0.059],
              [0.005, 0.063],
              [0, 0.064],
            ],
            fabric(col),
            24,
            origin,
            8,
            0.043,
          )
      })
    })
  })
}
function sample(g: Studio, p: P, id: number, r = 0.059) {
  const c = ['#83a373', '#ffdfa6', '#bc6043', '#485e80', '#bf9d5a'][id % 5]
  const size = r / 0.1,
    scaled: P = [size, size, size]
  g.group(
    p,
    origin,
    () => {
      const ribbed = id === 1 || id === 6
      const shape: Profile = [
        [0, 0],
        [0.057, 0],
        [0.064, 0.01],
        [0.076, 0.018],
        [0.093, 0.044],
        [0.096, 0.069],
        [0.092, 0.094],
        [0.08, 0.131],
        [0.071, 0.138],
        [0.067, 0.138],
        [0.062, 0.136],
        [0.061, 0.129],
        [0.071, 0.086],
        [0, 0.065],
      ]
      g.lathe(
        origin,
        shape,
        paint(c, id === 0 || id === 4 ? Surface.Flow : Surface.Vessel),
        ribbed ? 48 : 32,
        origin,
        ribbed ? 10 : 0,
        ribbed ? 0.08 : 0,
        true,
      )
      if (id === 2 || id === 3 || id === 7) {
        for (let j = -1; j <= 1; j++) {
          const a = 0.633 * j
          g.group([0.096 * sin(a), 0.078 - 0.02 * Math.abs(j), 0.096 * cos(a)], [0, a, 0], () => {
            label(g, 'crest', [0, 0, 0.001], j === 0 ? 0.053 : 0.032, j === 0 ? 0.053 : 0.032)
          })
        }
      }
      if (id === 5) {
        const p: P = [0, 0.083, 0]
        g.cyl(p, 0.066, 0.021, paint('#725334', Surface.Soil), 0.005, origin, 21)
        g.line(p, [0, 0.184, 0], 0.005, '#638232')
        for (const s of [-1, 1])
          leaf(g, [0, 0.181, 0], 0.076, 0.03, 0.014, 0.029, PI * 0.5 * s, '#a6c443', 0.21, 1, 0.036, true)
      }
    },
    scaled,
  )
}
function shelf(g: Studio) {
  for (const [i, y] of [1.015, 1.217].entries()) {
    g.box([-0.089, y - 0.016, 0.126], [0.837, 0.032, 0.163], board, 0.006, origin, 0.041, 2)
    g.box([-0.089, y - 0.03, 0.194], [0.833, 0.021, 0.021], walnut, 0.004)
    for (const s of [-1, 1])
      g.bar(
        [-0.089 + s * 0.371, y - 0.109, 0.048],
        [-0.089 + s * 0.371, y - 0.017, 0.164],
        0.022,
        0.024,
        sill,
        0.004,
      )
    if (i === 0)
      for (let j = 0; j < 5; j++) sample(g, [-0.382 + j * 0.153, y, 0.129], [3, 1, 7, 5, 4][j], 0.063)
    else {
      plant(g, [-0.413, y, 0.144], 0.084, 'string', '#995331', {
        key: 'plant-213',
        profile: 'bowl',
        size: 1.02,
        leaf: '#789336',
        space: 'shelf',
        ornament: () => {
          g.path(
            [
              [0, 0.083, 0],
              [-0.071, 0.108, 0.025],
              [-0.092, 0.089, 0.131],
            ],
            0.003,
            clay('#668339'),
          )
          vine(g, [-0.092, 0.089, 0.131], 0.461, -0.24, 0.047, '#8aa033')
        },
      })
      for (let j = 0; j < 3; j++) sample(g, [-0.246 + j * 0.155, y, 0.133], [1, 0, 2][j], 0.065)
      g.group([0.229, y, 0.136], origin, () => brushes(g, origin, 7, true), [0.795, 0.802, 0.795])
    }
  }
  print(g, [0.454, 1.129, 0.037], 'blossomArt', 0.213, 0.341)
}
function workbench(g: Studio) {
  const w = 1.253,
    d = 0.451
  for (const s of [-1, 1]) {
    for (const y of [0.104, 0.464]) g.box([0, y, 0.291 + s * 0.163], [1.144, 0.048, 0.04], walnut, 0.006)
    for (const t of [-1, 1]) g.box([s * 0.554, 0.25, 0.291 + t * 0.171], [0.076, 0.503, 0.072], walnut, 0.007)
    g.box([s * 0.553, 0.112, 0.291], [0.053, 0.051, 0.375], amber, 0.006)
  }
  g.box([0, 0.128, 0.273], [1.073, 0.035, 0.394], wood('#a8683a'), 0.006)
  g.box([0, 0.491, 0.291], [w, 0.052, d], wood('#b17547'), 0.012, origin, 0.025, 2)
  g.box([0.409, 0.42, 0.308], [0.192, 0.084, 0.377], sill, 0.005)
  g.box([0.409, 0.42, 0.495], [0.179, 0.075, 0.021], amber, 0.004)
  g.ball([0.409, 0.415, 0.512], [0.035, 0.022, 0.016], brass)
  g.group([-0.435, 0.147, 0.299], origin, () => {
    g.lathe(
      origin,
      [
        [0, 0],
        [0.067, 0],
        [0.087, 0.025],
        [0.099, 0.061],
        [0.102, 0.131],
        [0.094, 0.201],
        [0.084, 0.217],
        [0, 0.218],
      ],
      paint('#dfc191', Surface.Flow),
      32,
    )
    g.cyl([0, 0.219, 0], 0.097, 0.024, wood('#b78141'), 0.006)
    g.cyl([0, 0.24, 0], 0.024, 0.023, sill, 0.006)
    g.torus([0, 0.189, 0], 0.098, 0.005, brass)
    g.box([0, 0.177, 0.099], [0.023, 0.047, 0.016], brass, 0.005)
  })
  g.box([-0.208, 0.225, 0.322], [0.21, 0.158, 0.236], wood('#aa663a'), 0.013)
  g.box([-0.208, 0.253, 0.441], [0.071, 0.019, 0.005], deep, 0.007)
  woven(g, [0.28, 0.146, 0.306], 0.128, 0.102, '#a96c37')
  for (let i = 0; i < 3; i++)
    g.ball(
      [0.234 + 0.064 * i, 0.225, 0.33 + 0.04 * (i % 2)],
      [0.062, 0.049, 0.057],
      fabric(i === 1 ? '#ad8251' : '#cfa369'),
    )
  // An iron wheel under the clay, including a flywheel, throw rings and dial.
  g.thing('wheel', 'kiln', 'Make a pot', [0, 0.6, 0.332], 0.24, () => {
    g.group([0, 0.517, 0.332], origin, () => {
      times(4, (i) => {
        const a = (i * PI) / 2 + 0.79
        g.cyl([sin(a) * 0.164, 0.012, cos(a) * 0.164], 0.022, 0.027, patina, 0.005, origin, 16)
      })
      g.lathe(
        origin,
        [
          [0, 0.011],
          [0.185, 0.011],
          [0.199, 0.017],
          [0.199, 0.025],
          [0.187, 0.063],
          [0.181, 0.072],
          [0.142, 0.076],
          [0, 0.076],
        ],
        patina,
        63,
      )
      g.cyl([0, 0.042, 0.194], 0.032, 0.03, brassDark, 0.005, front, 30)
      g.torus([0, 0.042, 0.209], 0.022, 0.003, brass, front, 24, 6)
      g.ball([0, 0.042, 0.221], [0.011, 0.011, 0.009], copper)
      g.thing('joint', 'spindle', '', [0, 0.101, 0], 0.2, () => {
        g.cyl([0, 0.079, 0], 0.086, 0.021, dark, 0.004)
        g.cyl([0, 0.096, 0], 0.183, 0.023, metal('#b5906f'), 0.004, origin, 64)
        for (let i = 0; i < 5; i++)
          g.torus([0, 0.107, 0], 0.078 + i * 0.021, 0.0017, i % 2 ? brass : brassDark, origin, 56, 6)
        for (let i = 0; i < 4; i++)
          g.ball([0.169 * sin((i * PI) / 2), 0.106, 0.169 * cos((i * PI) / 2)], 0.003, brass)
        g.cyl([0, 0.112, 0], 0.097, 0.004, wood('#a9774b'), 0.001)
      })
    })
  })
  // Separate geometry for the moving clay. This also supplies the garden copy.
  g.region('craft', () =>
    g.thing('wheel', 'clay', 'Make a pot', [0, 0.631, 0.332], 0.119, () => {
      g.add(thrown(0), paint(clays[0].color, Surface.Wheel), [0, 0.631, 0.332])
    }),
  )
  g.thing('glazes', 'paints', 'Choose a glaze', [-0.398, 0.541, 0.399], 0.171, () => {
    brushes(g, [-0.381, 0.517, 0.186], 6)
    for (let i = 0; i < 5; i++) {
      const u = i < 3 ? i : i - 2.64
      g.group([-0.483 + u * 0.112, 0.517, i < 3 ? 0.413 : 0.309], origin, () => {
        g.lathe(
          origin,
          [
            [0, 0],
            [0.026, 0],
            [0.046, 0.019],
            [0.05, 0.043],
            [0.048, 0.061],
            [0.044, 0.062],
            [0.041, 0.06],
            [0.039, 0.03],
            [0, 0.03],
          ],
          paint('#fbd7a2', Surface.Vessel),
          32,
        )
        const c = glaze(clays[[2, 3, 4, 1, 0][i]].color)
        g.torus([0, 0.058, 0], 0.045, 0.0042, c, origin, 25)
        g.cyl([0, 0.049, 0], 0.043, 0.007, c, 0.002, origin, 24)
        g.ball([0.014, 0.053, 0.045], [0.005, 0.012, 0.004], c, origin, 9, 6)
      })
    }
  })
  for (const s of [-1, 1]) {
    g.group([0.355 + 0.032 * s, 0.543, 0.23 + s * 0.07], [0.045, 0.416 * s, 0.202], () => {
      g.ball(origin, [0.101, 0.014, 0.041], board, origin, 23, 10)
      g.ball([0.029, 0.013, 0], [0.012, 0.002, 0.011], deep)
    })
  }
  g.group([0.461, 0.517, 0.433], [0, -0.24, 0], () => {
    for (let i = 0; i < 2; i++)
      g.box([0, i * 0.015 + 0.009, 0], [0.201, 0.016, 0.166], cotton, 0.007, origin, 0, 3)
    label(g, 'print', [0, 0.034, 0], 0.193, 0.157, [-PI / 2, 0, 0], white, Surface.Textile)
  })
  g.group([0, 0.001, 0.791], origin, () => {
    times(4, (i) => {
      const a = 0.8 + (i * TAU) / 4
      g.line(
        [sin(a) * 0.184, 0.0, cos(a) * 0.184],
        [sin(a) * 0.129, 0.283, cos(a) * 0.129],
        0.02,
        amber,
        0.025,
        13,
      )
    })
    for (const s of [-1, 1]) {
      g.line([0.114 * s, 0.109, -0.114], [0.114 * s, 0.109, 0.114], 0.012, board)
      g.line([-0.114, 0.132, 0.114 * s], [0.114, 0.132, 0.114 * s], 0.012, board)
    }
    g.cyl([0, 0.299, 0], 0.158, 0.046, amber, 0.009, origin, 40)
    g.lathe(
      [0, 0.319, 0],
      [
        [0, 0],
        [0.152, 0],
        [0.154, 0.014],
        [0.149, 0.03],
        [0.132, 0.044],
        [0.071, 0.051],
        [0, 0.054],
      ],
      cotton,
      44,
    )
    g.torus([0, 0.339, 0], 0.151, 0.003, cord, origin, 39)
    times(6, (i) =>
      label(g, 'crest', [sin((i * PI) / 3) * 0.077, 0.37, cos((i * PI) / 3) * 0.077], 0.043, 0.043, [
        -PI / 2,
        0,
        0,
      ]),
    )
    label(g, 'crest', [0, 0.3735, 0], 0.063, 0.063, [-PI / 2, 0, 0])
  })
}

function apron(g: Studio) {
  // Apron hanging from the hooks on the wall to the right of the workbench.
  g.group([0.64, 0, 0.451], [0, -PI / 2, 0], () => {
    g.box([0, 1.349, 0], [0.544, 0.059, 0.054], board, 0.011)
    for (const x of [-0.177, 0, 0.177]) {
      g.cyl([x, 1.35, 0.032], 0.023, 0.016, brass, 0.003, front, 18)
      g.path(
        [
          [x, 1.356, 0.037],
          [x, 1.316, 0.065],
          [x, 1.334, 0.09],
        ],
        0.007,
        brassDark,
        8,
        8,
      )
      g.ball([x, 1.338, 0.09], 0.012, brass)
    }
    const denim = fabric('#304665')
    const s = sculpt(36, 22, (a, t) => {
      const w = 0.156 - 0.063 * Math.min(1, t ** 3)
      const x = sin(a) * w
      return [
        x,
        0.676 + 0.466 * t + 0.009 * cos(a * 2),
        0.073 + 0.008 * cos(t * 4) + 0.008 * sin(x * 46 + t * 5) + 0.018 * cos(a),
      ]
    })
    g.add(s, denim)
    for (const sign of [-1, 1]) {
      g.path(
        [
          [sign * 0.073, 1.12, 0.083],
          [sign * 0.034, 1.287, 0.081],
          [0, 1.35, 0.072],
        ],
        0.0084,
        denim,
        7,
        10,
      )
      g.path(
        [
          [0, 0.902, 0.121],
          [sign * 0.061, 0.933, 0.122],
          [sign * 0.089, 0.914, 0.113],
          [0, 0.901, 0.123],
          [sign * 0.049, 0.837, 0.132],
        ],
        0.0061,
        cord,
        7,
        17,
      )
    }
    g.box([0.023, 0.797, 0.112], [0.179, 0.132, 0.015], cotton, 0.007)
    for (const y of [0.741, 0.852]) g.box([0.023, y, 0.121], [0.169, 0.003, 0.002], fabric('#d4ab70'), 0.001)
    label(g, 'crest', [0, 1.03, 0.117], 0.093, 0.093, origin, white, Surface.Textile)
  })
}
function bonsai(g: Studio, p: P) {
  g.group(p, origin, () => {
    g.thing('bonsai', 'pine', 'Tiny jade bonsai', origin, 0.153, () => {
      const vase = paint('#80965e', Surface.Flow)
      for (const s of [-1, 1])
        for (const t of [-1, 1]) g.ball([s * 0.069, 0.013, t * 0.049], [0.016, 0.013, 0.013], darkClay)
      g.lathe(
        [0, 0.017, 0],
        [
          [0, 0],
          [0.093, 0],
          [0.111, 0.005],
          [0.122, 0.018],
          [0.127, 0.043],
          [0.123, 0.071],
          [0.116, 0.079],
          [0.11, 0.079],
          [0.103, 0.066],
          [0, 0.066],
        ],
        vase,
        52,
      )
      g.ball([0, 0.089, 0], [0.108, 0.029, 0.109], paint('#90a841', Surface.Soil), origin, 24, 13)
      times(62, (i, t) => {
        const a = 2.4 * i,
          d = 0.094 * Math.sqrt(t)
        g.ball(
          [sin(a) * d, 0.118 - 0.019 * t, cos(a) * d],
          g.rnd.num(0.005, 0.013),
          paint(g.rnd.pick(['#719538', '#9aab35', '#a2ba3f']), Surface.Leaf),
          origin,
          6,
          4,
        )
      })
      const bark = paint('#794820', Surface.Bark)
      g.path(
        [
          [0, 0.112, 0],
          [-0.022, 0.151, 0],
          [0.034, 0.204, -0.009],
          [0.04, 0.242, 0],
          [-0.022, 0.288, 0.032],
          [-0.032, 0.353, 0.022],
        ],
        [0.031, 0.025, 0.019, 0.021, 0.011, 0.006],
        bark,
        13,
        22,
        0.07,
      )
      const tips: P[] = [
        [-0.121, 0.206, 0.046],
        [0.144, 0.231, 0.026],
        [0.077, 0.299, -0.046],
        [-0.07, 0.324, -0.06],
        [-0.034, 0.359, 0.026],
        [0.04, 0.292, 0.091],
      ]
      for (const q of tips) {
        const a: P = q[1] > 0.28 ? [0.026, 0.249, 0] : [0.006, 0.18, 0.004]
        g.path([a, [q[0] * 0.862, q[1] - 0.041, q[2] * 0.8], q], [0.011, 0.009, 0.005], bark, 8, 9)
        times(18, (i, t) => {
          const d = i * 2.3999 + 0.52,
            w = 0.057 * Math.sqrt(1 - t)
          const k: P = [q[0] + sin(d) * w * 0.78, q[1] + t * 0.049, q[2] + cos(d) * w * 0.78]
          leaf(
            g,
            k,
            0.052 * (1 - 0.55 * t),
            0.022 + t * 0.024,
            0.007,
            0.023,
            d,
            g.rnd.hue('#8aaa36', 0.16),
            0.506,
            1,
          )
        })
      }
    })
  })
}
function water(g: Studio, p: P) {
  g.group(p, [0, -0.08, 0], () => {
    g.thing('watering', 'copper', 'Water the bonsai', origin, 0.105, () => {
      g.lathe(
        origin,
        [
          [0, 0],
          [0.082, 0],
          [0.089, 0.008],
          [0.09, 0.022],
          [0.077, 0.107],
          [0.071, 0.128],
          [0.065, 0.132],
          [0.061, 0.129],
          [0.06, 0.117],
          [0.068, 0.101],
          [0, 0.097],
        ],
        copper,
        42,
      )
      g.cyl([0, 0.107, 0], 0.068, 0.004, glaze('#457271'), 0.002)
      for (const [r, y] of [
        [0.09, 0.013],
        [0.069, 0.129],
      ])
        g.torus([0, y, 0], r, 0.0045, copper, origin, 29)
      g.path(
        [
          [-0.06, 0.033, 0],
          [-0.097, 0.064, 0],
          [-0.138, 0.127, 0],
          [-0.179, 0.167, 0],
          [-0.193, 0.17, 0],
        ],
        [0.026, 0.022, 0.014, 0.01, 0.011],
        copper,
        12,
        22,
      )
      g.cyl([-0.192, 0.171, 0], 0.015, 0.012, copper, 0.004, [0, 0, 0.996])
      g.path(
        [
          [0.041, 0.068, -0.068],
          [0.042, 0.162, -0.1],
          [0.033, 0.221, -0.062],
          [0.028, 0.232, 0],
          [0.036, 0.211, 0.065],
          [0.042, 0.14, 0.102],
          [0.042, 0.069, 0.068],
        ],
        0.009,
        copper,
        11,
        31,
      )
      for (const s of [-1, 1]) g.ball([0.042, 0.069, 0.068 * s], 0.015, brass)
    })
  })
}
function sideboard(g: Studio) {
  g.group([0.646, 0, 1.394], [0, -PI / 2, 0], () => {
    const w = 1.048
    g.box([0, 0.261, 0.115], [w, 0.511, 0.225], sill, 0.007)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 0.103 + i * 0.155
        g.box([sign * 0.259, y, 0.239], [0.504, 0.148, 0.029], wood(g.rnd.hue('#ac613c')), 0.007)
        g.cyl([sign * 0.259, y, 0.264], 0.016, 0.026, brassDark, 0.002, front)
        g.ball([sign * 0.259, y, 0.278], [0.038, 0.021, 0.016], brass, origin, 18)
      }
    }
    g.box([0, 0.498, 0.14], [w + 0.047, 0.052, 0.366], board, 0.011, origin, 0.031, 2)
    bonsai(g, [-0.287, 0.524, 0.201])
    water(g, [0.11, 0.524, 0.217])
    sample(g, [0.368, 0.524, 0.144], 4, 0.076)
  })
}

export function pottingRoom(g: Studio) {
  g.region('loft', () =>
    g.group(base, [0, PI / 2, 0], () => {
      rafters(g)
      shelf(g)
      workbench(g)
      apron(g)
      sideboard(g)
      // Paper screen, pads for parcels, and a little stack of storage jars
      // at the far end, behind the visitor.
      g.group([0.347, 0.003, 3.209], back, () => {
        g.box([0.063, 0.224, 0], [0.433, 0.443, 0.224], walnut, 0.013)
        for (const y of [0.129, 0.325]) {
          g.box([0.062, y, 0.119], [0.409, 0.183, 0.025], board, 0.009)
          g.cyl([0.063, y, 0.135], 0.021, 0.012, brassDark, 0.003, front, 22)
        }
        g.box([0.061, 0.448, 0], [0.46, 0.037, 0.284], board, 0.007)
        sample(g, [0.132, 0.469, 0.036], 2, 0.073)
        sample(g, [-0.033, 0.469, -0.011], 3, 0.079)
      })
      g.group([-0.343, 0.001, 3.033], back, () =>
        plant(g, origin, 0.116, 'rubber', '#a25c36', {
          key: 'plant-221',
          profile: 'lip',
          size: 1.098,
          space: 'edge',
        }),
      )
      g.lamp([-0.246, 1.39, 0.437], 0.089, [1, 0.716, 0.413], 0.121, [0.04, -0.77, -0.64])
      g.lamp([0.314, 1.371, 0.382], 0.082, [1, 0.734, 0.39], 0.119, [0.0, -0.76, -0.64])
    }),
  )
}
