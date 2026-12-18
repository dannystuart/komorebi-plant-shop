import { parasol, sudare, tree } from './spring'
import {
  Studio,
  sculpt,
  Surface,
  paint,
  plaster,
  clay,
  glaze,
  wood,
  metal,
  fabric,
  Paint,
  origin,
  times,
  PI,
  TAU,
  sin,
  cos,
  brass,
} from './clay'
import {
  front,
  potStand,
  left,
  back,
  sill,
  dark,
  beam,
  amber,
  cord,
  bronze,
  brassDark,
  glass,
  noren,
  letter,
  lantern,
  windBell,
  eaves,
} from './trades'
import { label } from './art'
import { plant, colors as c, Kind, grass, vine } from './botany'

import { rearZ, rearPanels, gardenPane, gardenDoor, hinge } from './plan'
export const W = 3.65,
  D = -rearZ,
  deck = 2.65,
  roof = 4.65
const base = '#4b8b75',
  wall = plaster(base),
  band = paint('#69a18a', Surface.Stone)
const peach = plaster('#ed896f'),
  salmon = plaster('#ff9e7c'),
  pinkback = plaster('#d46656')
const ash = paint('#736b64', Surface.Stone)
export const insideWood = wood('#914e30')
export function paving(g: Studio) {
  g.region('garden', () => {
    const x0 = -1.18,
      z0 = -5.15,
      w = 5.58,
      d = 5.94
    g.box(
      [x0 + w / 2, -0.091, z0 + d / 2],
      [w - 0.03, 0.141, d - 0.03],
      paint('#796550', Surface.Stone),
      0.031,
      origin,
      0.22,
    )
    const nx = 9,
      nz = 8
    const shades = ['#ae937a', '#d3b593', '#c6b199', '#bfa68e', '#bea18a', '#ddc2a1', '#c9aa8d', '#bca289']
    for (let x = 0; x < nx; x++)
      for (let z = 0; z < nz; z++) {
        const a = x0 + ((x + 0.5) * w) / nx,
          b = z0 + ((z + 0.5) * d) / nz
        if (a > 0.39 && a < 3.34 && b < -0.4 && b > -3.11) continue
        const col = g.rnd.pick(shades)
        const outside = x < 1 || z < 1 || x >= nx - 1 || z >= nz - 1
        const h = 0.171 + g.rnd.num(-0.0023, 0)
        g.box(
          [a, h * 0.5 - 0.171, b],
          [w / nx - 0.006, h, d / nz - 0.006],
          paint(col, Surface.Stone),
          outside ? 0.021 : 0.013,
          origin,
          0.082,
          2,
        )
      }
    g.box([0.899, 0.008, 0.373], [1.16, 0.016, 0.512], fabric('#4a3831'), 0.012)
    g.box([0.899, 0.018, 0.373], [1.108, 0.014, 0.465], fabric('#bd553d'), 0.012)
    label(g, 'spray', [1.184, 0.0257, 0.371], 0.396, 0.395, [-PI * 0.5, 0, 0], '#ffe0c2')
    for (const [x, z, size] of [
      [-0.87, 0.473, 0.103],
      [-1.101, -0.47, 0.073],
      [-0.4, 0.709, 0.169],
      [0.152, 0.341, 0.109],
      [1.52, 0.321, 0.089],
      [2.485, 0.608, 0.14],
      [3.51, 0.341, 0.133],
      [4.291, -0.878, 0.107],
      [4.096, -1.73, 0.166],
      [4.032, -3.848, 0.144],
      [2.72, -4.894, 0.109],
      [-1.16, -1.582, 0.07],
      [-1.26, -3.99, 0.124],
    ]) {
      grass(g, [x, 0, z], size)
    }
  })
}
function skirt(g: Studio, w: number) {
  const n = Math.max(1, Math.floor(w / 0.42))
  times(n, (i) => {
    const x = ((i + 0.5) * w) / n
    g.box([x, 0.138, 0.012], [w / n - 0.003, 0.273, 0.049], ash, 0.014)
    g.box(
      [x, 0.4, 0.012],
      [w / n - 0.003, 0.249, 0.049],
      paint(g.rnd.hue('#776e6a', 0.043), Surface.Stone),
      0.014,
    )
  })
}
function trimBand(g: Studio) {
  g.box([W * 0.5, 2.485, -D * 0.5], [W + 0.03, 0.198, D + 0.036], plaster('#3d7864'), 0.014, origin, 0.13)
  for (const z of [0.008, -D - 0.008]) {
    times(6, (i) =>
      g.box(
        [((i + 0.5) * W) / 6, 2.513, z],
        [W / 6 - 0.003, 0.266, 0.161],
        paint(g.rnd.hue('#66a38a', 0.046), Surface.Stone),
        0.019,
      ),
    )
  }
  for (const x of [-0.005, W + 0.005]) {
    times(5, (i) =>
      g.box(
        [x, 2.513, -D + 0.089 + ((i + 0.5) * (D - 0.178)) / 5],
        [0.164, 0.266, (D - 0.178) / 5 - 0.004],
        paint(g.rnd.hue('#649d86', 0.046), Surface.Stone),
        0.019,
      ),
    )
  }
  g.box([W * 0.5, 2.62, -D * 0.5], [W + 0.03, 0.055, D + 0.039], band, 0.01)
}
function smallWindow(g: Studio, w: number, h: number, cap: boolean, lattice = 0) {
  const t = h / 2
  sudare(g, w + 0.061, t - 0.008, Math.round(h * (w < 0.65 ? 13 : w > 1 ? 10 : 8)))
  for (const s of [-1, 1]) {
    g.box([s * w * 0.5, 0, -0.019], [0.073, h + 0.093, 0.202], sill, 0.009)
    g.box([0, s * t, -0.018], [w + 0.082, 0.071, 0.207], sill, 0.008)
  }
  g.box([0, 0, -0.028], [w - 0.042, h - 0.042, 0.012], glass, 0.003)
  g.box([0, 0, -0.024], [w, 0.04, 0.06], beam, 0.005)
  if (lattice)
    times(lattice, (i) =>
      g.box([w * ((i + 1) / (lattice + 1) - 0.5), 0, -0.023], [0.034, h, 0.052], beam, 0.004),
    )
  g.box([0, -t - 0.039, cap ? 0.063 : 0.114], [w + 0.192, 0.09, cap ? 0.226 : 0.328], wood('#885837'), 0.009)
  if (cap) {
    g.group([0, t + 0.105, 0.111], [0.326, 0, 0], () => {
      times(3, (i) =>
        g.box([((i - 1) * (w + 0.33)) / 3, 0, 0], [(w + 0.33) / 3 - 0.004, 0.046, 0.308], eaves, 0.01),
      )
      g.box([0, 0.029, -0.125], [w + 0.354, 0.035, 0.045], eaves, 0.01)
      g.box([0, -0.023, 0.141], [w + 0.326, 0.026, 0.026], eaves, 0.006)
    })
  } else g.box([0, t + 0.076, 0.045], [w + 0.167, 0.069, 0.155], wood('#925837'), 0.006)
}
function backEntrance(g: Studio) {
  const { left: l, right: r, bottom, top } = gardenDoor
  const centre = (l + r) * 0.5,
    span = r - l,
    tall = top - bottom
  const cedar = wood('#985639'),
    warm = wood('#b16a41')
  const key = 'garden-door'
  // The post, the two faces of the threshold and the eaves stay put. Both
  // the visitor inside and the gardener outside can operate the same door.
  g.thing(
    'hint',
    'garden-frame',
    'Garden door',
    [centre, 1, rearZ],
    0.39,
    () => {
      for (const s of [-1, 1]) {
        const x = centre + s * (span * 0.5 + 0.025)
        g.box([x, top * 0.5, rearZ + 0.078], [0.072, top, 0.252], sill, 0.003)
        // A narrow rebate hides the strip of sky at the swinging edge.
        if (s > 0) g.box([r - 0.005, (top + bottom) / 2, rearZ - 0.048], [0.015, tall, 0.015], dark, 0.0015)
        g.box([x, top * 0.5, rearZ + 0.194], [0.093, top, 0.058], cedar, 0.007)
        g.box([x, top * 0.5, rearZ + 0.067], [0.125, top, 0.079], dark, 0.005)
        g.bar([x, top - 0.074, rearZ - 0.012], [x, top + 0.104, rearZ - 0.268], 0.046, 0.051, beam)
        g.box([x, top + 0.106, rearZ - 0.144], [0.066, 0.054, 0.313], beam, 0.006, [
          -Math.atan2(0.022, 0.131),
          0,
          0,
        ])
      }
      g.box([centre, top + 0.041, rearZ + 0.069], [span + 0.165, 0.097, 0.235], sill, 0.008)
      g.box([centre, top + 0.058, rearZ + 0.185], [span + 0.192, 0.116, 0.078], cedar, 0.007)
      g.box([centre, top - 0.008, rearZ + 0.052], [span, 0.051, 0.048], dark, 0.003)
      g.box([centre, 0.026, rearZ - 0.055], [span + 0.18, 0.052, 0.506], paint('#b1a18b', Surface.Stone), 0.011)
      g.box([centre, 0.038, rearZ + 0.115], [span, 0.042, 0.188], warm, 0.004)
      g.box([centre, 0.067, rearZ + 0.047], [span, 0.037, 0.031], brassDark, 0.003)
      // The worn edge is brass rather than a stripe on the stone.
      g.box([centre, 0.052, rearZ - 0.243], [span + 0.061, 0.003, 0.013], brassDark, 0.001)
      times(3, (i) =>
        g.box(
          [centre, top + 0.174 - i * 0.022, rearZ - 0.056 - i * 0.131],
          [span + 0.327, 0.039, 0.134],
          wood(g.rnd.hue('#996041')),
          0.005,
          [-Math.atan2(0.022, 0.131), 0, 0],
        ),
      )
      g.box([centre, top + 0.101, rearZ - 0.375], [span + 0.341, 0.049, 0.033], beam, 0.005)
      for (const y of [0.241, 1.694]) {
        g.cyl([hinge.x, y, hinge.z], 0.011, 0.127, bronze, 0.002)
        for (const s of [-1, 1]) g.cyl([hinge.x, y + s * 0.063, hinge.z], 0.013, 0.016, brassDark, 0.003)
        g.box([r + 0.018, y, rearZ - 0.031], [0.066, 0.084, 0.016], bronze, 0.002)
      }
    },
    key,
  )
  g.thing('gardenDoor', key, 'Garden door', [hinge.x, 1, hinge.z], 0.417, () => {
    g.group([centre, 0, rearZ - 0.006], origin, () => {
      const w = span - 0.028,
        outer = w / 2,
        inside = w - 0.154
      // Stiles, rails, a six-board panel and six clear panes with one lattice.
      for (const s of [-1, 1])
        g.box([s * (outer - 0.039), (bottom + top) * 0.5, 0], [0.078, tall - 0.034, 0.062], sill, 0.003)
      for (const [y, h] of [
        [0.132, 0.117],
        [1.047, 0.125],
        [1.919, 0.093],
      ]) {
        g.box([0, y, 0], [inside, h, 0.063], beam, 0.006)
        g.box([0, y + h * 0.5 - 0.012, -0.029], [inside - 0.008, 0.012, 0.012], cedar, 0.003)
      }
      g.box([0, 0.59, 0], [inside, 0.81, 0.017], dark, 0.004)
      times(6, (i) => {
        const x = ((i - 2.5) * inside) / 6
        g.box([x, 0.588, 0], [inside / 6 - 0.003, 0.801, 0.041], wood(g.rnd.hue('#955335', 0.057)), 0.004)
        for (const y of [0.211, 0.96]) g.ball([x, y, -0.021], [0.005, 0.005, 0.002], brassDark)
      })
      g.box([0, 1.49, 0], [inside, 0.771, 0.012], glass, 0.003)
      for (const s of [-1, 1]) {
        g.box([(s * inside) / 6, 1.49, 0], [0.026, 0.771, 0.032], warm, 0.003)
        g.box([s * (inside * 0.5 - 0.008), 1.49, 0], [0.021, 0.771, 0.042], cedar, 0.004)
        g.box([0, 1.49 + s * 0.37, 0], [inside, 0.027, 0.042], cedar, 0.004)
      }
      g.box([0, 1.49, 0], [inside, 0.032, 0.044], cedar, 0.004)
      for (const s of [-1, 1]) {
        const x = -outer + 0.102
        g.box([x, 1.037, 0.035 * s], [0.067, 0.099, 0.014], bronze, 0.005)
        g.cyl([x, 1.051, 0.055 * s], 0.02, 0.043, brassDark, 0.004, front)
        g.ball([x, 1.051, 0.08 * s], 0.022, brass)
        if (s === -1) g.torus([x, 1.011, -0.086], 0.044, 0.0085, brass, front, 26, 9)
        else g.box([x + 0.053, 1.051, 0.084], [0.124, 0.021, 0.028], brass, 0.008)
      }
      for (const y of [0.241, 1.694]) {
        g.box([outer - 0.032, y, -0.032], [0.079, 0.057, 0.01], bronze, 0.003)
        for (const x of [outer - 0.024, outer - 0.055]) g.ball([x, y, -0.036], 0.008, brassDark)
      }
    })
  })
}
function gardenPorch(g: Studio) {
  // A little enamel shade with a rolled lip, and a milk glass globe.
  // The wall bracket and cage are solid. Light can fall between the wires.
  g.group([2.052, 1.784, rearZ], back, () => {
    g.cyl([0, 0.109, 0.018], 0.082, 0.038, bronze, 0.006, front, 28)
    g.cyl([0, 0.109, 0.041], 0.063, 0.014, brassDark, 0.005, front, 28)
    for (const side of [-1, 1]) g.ball([side * 0.043, 0.109, 0.05], 0.007, brass)
    g.path(
      [
        [0, 0.109, 0.043],
        [0, 0.109, 0.149],
        [0, 0.096, 0.186],
        [0, 0.073, 0.195],
        [0, 0.032, 0.195],
      ],
      0.014,
      bronze,
      12,
      19,
    )
    g.cyl([0, 0.055, 0.195], 0.022, 0.029, brass, 0.002)
    g.lathe(
      [0, 0, 0.195],
      [
        [0, 0.008],
        [0.03, 0.008],
        [0.071, -0.004],
        [0.115, -0.03],
        [0.139, -0.059],
        [0.149, -0.063],
        [0.151, -0.061],
        [0.149, -0.052],
        [0.134, -0.046],
        [0.119, -0.023],
        [0.086, 0.004],
        [0.048, 0.018],
        [0.043, 0.026],
        [0.041, 0.046],
        [0.038, 0.049],
        [0, 0.049],
      ],
      paint('#316452', Surface.Jade),
      44,
    )
    g.torus([0, -0.061, 0.195], 0.148, 0.005, brassDark, origin, 44, 7)
    g.cyl([0, -0.015, 0.195], 0.043, 0.04, bronze, 0.004)
    g.ball([0, -0.09, 0.195], [0.066, 0.083, 0.066], paint('#ffbe6b', Surface.NightLight), origin, 24, 16)
    for (const y of [-0.053, -0.14]) g.torus([0, y, 0.195], 0.074, 0.003, brassDark, origin, 27, 6)
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      g.group([0, 0, 0.195], [0, a, 0], () => {
        g.path(
          [
            [0, -0.004, 0.074],
            [0, -0.125, 0.074],
            [0, -0.16, 0.06],
            [0, -0.181, 0.025],
            [0, -0.181, 0],
          ],
          0.003,
          brassDark,
          6,
          10,
        )
      })
    }
    g.cyl([0, -0.181, 0.195], 0.026, 0.011, brassDark, 0.003)
    g.ball([0, -0.191, 0.195], 0.011, brass)
    g.lamp([0, -0.095, 0.195], 0.102, [1, 0.395, 0.124], 0.242, [0, -1, -0.196], 'garden')
  })
  // The gardener's fork and scooped trowel hang by dyed cord loops.
  const steel = metal('#b9aba1')
  g.group([1.871, 1.284, rearZ], back, () => {
    g.box([0, 0, 0.022], [0.646, 0.112, 0.045], wood('#995532'), 0.012)
    for (const side of [-1, 1]) {
      g.ball([side * 0.278, 0, 0.046], [0.012, 0.012, 0.005], brassDark)
      g.group([side * 0.131, 0, 0.046], [0, 0, 0.064 * side], () => {
        g.cyl([0, 0, 0.031], 0.014, 0.071, brassDark, 0.004, front)
        g.ball([0, 0, 0.07], 0.022, brass)
        const loop = fabric(side > 0 ? '#c54835' : '#e6b24e')
        g.path(
          [
            [-0.006, -0.111, 0.056],
            [-0.024, -0.024, 0.048],
            [-0.012, 0.012, 0.048],
            [0.012, 0.012, 0.048],
            [0.024, -0.024, 0.048],
            [0.006, -0.111, 0.056],
          ],
          0.005,
          loop,
          6,
          19,
        )
        g.lathe(
          [0, 0, 0.055],
          [
            [0, -0.295],
            [0.019, -0.295],
            [0.022, -0.282],
            [0.021, -0.243],
            [0.027, -0.149],
            [0.031, -0.123],
            [0.027, -0.104],
            [0.019, -0.098],
            [0, -0.098],
          ],
          wood(side > 0 ? '#ce7542' : '#e5aa71'),
          24,
        )
        g.cyl([0, -0.292, 0.055], 0.024, 0.036, brass, 0.003)
        for (const y of [-0.12, -0.271])
          g.torus([0, y, 0.055], y === -0.12 ? 0.03 : 0.021, 0.002, bronze, origin, 18, 6)
        g.ball([0, -0.132, 0.084], 0.006, brass)
        g.cyl([0, -0.338, 0.055], 0.012, 0.065, steel, 0.003)
        if (side < 0) {
          g.bar([-0.068, -0.366, 0.055], [0.068, -0.366, 0.055], 0.021, 0.017, steel, 0.005)
          for (let j = -1; j <= 1; j++) {
            const x = j * 0.061
            g.path(
              [
                [x, -0.363, 0.055],
                [x, -0.41, 0.056],
                [x, -0.45, 0.069],
                [x, -0.486, 0.099],
              ],
              [0.01, 0.007, 0.0014],
              steel,
              9,
              11,
            )
          }
        } else {
          const scoop = sculpt(22, 18, (a, t) => {
            const width = 0.069 * Math.pow(Math.sin(Math.PI * t ** 1.526), 0.565)
            const x = sin(a)
            return [width * x, t * 0.192 - 0.547, 0.05 + width * 0.34 * x * x + 0.005 * cos(a)]
          })
          g.add(scoop, steel)
          g.ball([0, -0.364, 0.058], 0.011, brassDark)
        }
      })
    }
  })
}
function drain(g: Studio, x: number, z: number) {
  const pipe = metal('#514b43')
  g.path(
    [
      [x - 0.12, 2.824, z],
      [x + 0.032, 2.797, z],
      [x + 0.118, 2.723, z],
      [x + 0.118, 2.436, z],
      [x + 0.076, 2.301, z],
      [x + 0.076, 0.195, z],
      [x + 0.113, 0.131, z],
      [x + 0.188, 0.114, z],
    ],
    0.047,
    pipe,
    14,
    42,
  )
  for (const y of [0.27, 1.064, 2.186]) {
    g.cyl([x + 0.076, y, z], 0.057, 0.055, metal('#665943'), 0.005, origin, 20)
    g.box([x + 0.044, y, z], [0.068, 0.045, 0.148], bronze, 0.004)
  }
  g.cyl([x + 0.189, 0.114, z], 0.037, 0.013, '#221e1c', 0.002, left)
}
export function shell(g: Studio) {
  g.region('building', () => {
    g.box([0.175, 1.208, -0.09], [0.35, 2.416, 0.18], wall, 0.014)
    g.box([W - 0.32, 1.208, -0.09], [0.64, 2.416, 0.18], wall, 0.014)
    g.box([1.688, 2.296, -0.09], [2.718, 0.237, 0.18], wall, 0.008)
    g.box([0.078, 1.206, -1.748], [0.156, 2.413, D - 0.138], wall, 0.012)
    for (const [l, r, b, t] of rearPanels)
      g.box([(l + r) / 2, (b + t) / 2, rearZ + 0.078], [r - l, t - b, 0.156], wall, 0.002, origin, 0.062)
    // One actual opening through the side wall. Clear glass, mullions and deep reveals.
    for (const [a, b] of [
      [0, 0.46],
      [1.911, D - 0.082],
    ])
      g.box([W - 0.078, 1.206, -(a + b) * 0.5], [0.156, 2.412, b - a], wall, 0.008)
    g.box([W - 0.078, 0.39, -1.186], [0.156, 0.78, 1.46], wall, 0.005)
    g.box([W - 0.078, 2.235, -1.186], [0.156, 0.34, 1.46], wall, 0.008)
    g.box([W - 0.095, 1.201, -0.119], [0.216, 2.403, 0.279], wall, 0.014)
    trimBand(g)
    skirt(g, 0.35)
    g.group([3.02, 0, 0], origin, () => skirt(g, 0.63))
    g.group([0, 0, -D], [0, -PI / 2, 0], () => skirt(g, D))
    g.group([W, 0, -D], back, () => skirt(g, W - gardenDoor.right))
    g.group([gardenDoor.left, 0, -D], back, () => skirt(g, gardenDoor.left))
    g.group([W, 0, 0], [0, PI / 2, 0], () => skirt(g, D))
    g.box([1.52, 0.275, -0.076], [0.254, 0.55, 0.161], wall, 0.014)
    g.box([2.304, 0.249, -0.09], [1.484, 0.498, 0.181], wood('#9c543a'), 0.006)
    times(11, (i) =>
      g.box([1.519 + i * 0.144, 0.253, 0.001], [0.139, 0.458, 0.032], wood(g.rnd.hue('#994d32')), 0.006),
    )
  })
  g.region('right', () => {
    g.group([W, 1.422, -1.187], [0, PI * 0.5, 0], () => smallWindow(g, 1.426, 1.249, false, 2))
    drain(g, W, -3.246)
    const hose = paint('#35664d', Surface.Jade)
    g.group([W, 1.475, -2.612], [0, PI * 0.5, 0], () => {
      // Cast brass wall tap with a little red hand wheel and a wrapped hose.
      g.box([0, 0.101, 0.018], [0.214, 0.297, 0.045], sill, 0.012)
      g.cyl([0, 0.144, 0.054], 0.076, 0.034, bronze, 0.004, front)
      g.cyl([0, 0.144, 0.121], 0.034, 0.116, brassDark, 0.004, front)
      g.cyl([0, 0.19, 0.149], 0.017, 0.078, brassDark, 0.003)
      const knob = paint('#bf4c36', Surface.Jade)
      g.torus([0, 0.227, 0.149], 0.058, 0.009, knob)
      for (let i = 0; i < 3; i++)
        g.box([0, 0.227, 0.149], [0.114, 0.012, 0.011], knob, 0.003, [0, (i * PI) / 3, 0])
      g.cyl([0, 0.231, 0.149], 0.016, 0.013, brass, 0.003)
      g.path(
        [
          [0, 0.145, 0.133],
          [0, 0.145, 0.21],
          [0, 0.123, 0.258],
          [0, 0.079, 0.27],
        ],
        0.025,
        brass,
        12,
        14,
      )
      g.cyl([0, 0.082, 0.27], 0.03, 0.03, brassDark, 0.003)
      g.box([0, 0, 0.064], [0.212, 0.06, 0.161], sill, 0.007)
      times(4, (i) => g.torus([0, -0.196, 0.105 + i * 0.019], 0.238 - i * 0.011, 0.017, hose, front, 32, 7))
      g.path(
        [
          [0.174, -0.07, 0.143],
          [0.263, -0.199, 0.155],
          [0.241, -0.639, 0.114],
          [0.195, -0.728, 0.153],
        ],
        0.016,
        hose,
      )
      g.cyl([0.196, -0.75, 0.153], 0.021, 0.088, brassDark, 0.004)
      g.cyl([-0.14, -0.518, 0.142], 0.023, 0.103, brassDark, 0.004)
      g.path(
        [
          [-0.181, -0.28, 0.119],
          [-0.173, -0.368, 0.133],
          [-0.14, -0.482, 0.142],
        ],
        0.015,
        hose,
      )
    })
  })
  g.region('rear', () => {
    backEntrance(g)
    gardenPorch(g)
    const { left: l, right: r, bottom: b, top: t } = gardenPane
    g.group([(l + r) * 0.5, (b + t) * 0.5, rearZ], back, () => smallWindow(g, r - l, t - b, true, 1))
  })
}
function frontCanopy(g: Studio) {
  const w = W + 0.027,
    depth = 0.807
  const cA = '#fc994e',
    cB = '#ffe6b8'
  for (let i = 0; i < 9; i++) {
    const x = ((i + 0.5) * w) / 9 - 0.01,
      m = fabric(i % 2 === 0 ? cA : cB)
    g.box(
      [x, 2.392, depth * 0.5 + 0.04],
      [w / 9 + 0.0001, 0.037, depth + 0.022],
      m,
      0.004,
      [0.191, 0, 0],
      0.065,
    )
    const width = w / 18 - 0.011
    const shape: [number, number][] = [
      [-width, 0.003],
      [width, 0.003],
      [width, -0.188],
      [width - 0.017, -0.235],
      [width - 0.061, -0.257],
      [-width + 0.061, -0.257],
      [-width + 0.017, -0.235],
      [-width, -0.188],
    ]
    if (i === 2) shape.splice(3, 2, [width - 0.013, -0.201], [width - 0.16, -0.254], [width - 0.173, -0.257])
    if (i === 4) shape.splice(5, 0, [-0.048, -0.254], [-0.093, -0.182], [-0.11, -0.185], [-0.135, -0.25])
    g.relief([x, 2.295, 0.856], shape, 0.022, m, 0.008)
  }
  g.box([W * 0.5, 2.319, 0.864], [w + 0.086, 0.055, 0.092], paint('#ed6945', Surface.Satin), 0.009)
  g.box([W * 0.5, 2.458, 0.029], [w + 0.023, 0.068, 0.078], bronze, 0.008)
  for (const x of [0.116, W - 0.13]) {
    g.box([x, 2.278, 0.435], [0.033, 0.039, 0.826], bronze, 0.004)
    g.bar([x, 2.042, 0.021], [x, 2.278, 0.599], 0.035, 0.036, bronze)
    g.box([x, 2.174, 0.044], [0.07, 0.346, 0.052], bronze, 0.01)
    g.cyl([x, 2.263, 0.631], 0.034, 0.048, brassDark, 0.005, left)
  }
}
export function storefront(g: Studio) {
  g.region('front', () => {
    const post = wood('#3b3227')
    for (const x of [0.376, 1.414, 3.012]) g.box([x, 1.107, -0.008], [0.092, 2.211, 0.167], post, 0.008)
    g.box([1.694, 2.174, 0], [2.746, 0.081, 0.162], post, 0.007)
    g.box([2.214, 0.495, -0.005], [1.57, 0.083, 0.148], post, 0.008)
    g.box([0.902, 0.031, 0], [1.036, 0.062, 0.166], metal('#69533b'), 0.007)
    g.box([2.21, 1.34, 0.008], [1.52, 1.615, 0.014], glass, 0.003)
    g.box([2.214, 0.612, -0.003], [1.533, 0.04, 0.157], sill, 0.006)
    g.thing('shop', 'front', 'Enter shop', [0.868, 0.67, 0.02], 1, () => {
      noren(g, [0.892, 2.14, 0.013], 1.006, 0.548, '#b34343', 2, true)
      g.box([0.918, 0.047, 0.034], [0.856, 0.024, 0.166], sill, 0.008)
    })
    // The two window shelves are accessible from the shop floor.
    for (const [row, y] of [0.524, 1.158].entries()) {
      const height = row ? 0.028 : 0.047
      g.box([2.209, y - height * 0.5, -0.24], [1.55, height, 0.416], wood('#b36d43'), 0.006, origin, 0.035)
      for (const x of [1.596, 2.821]) {
        g.bar([x, y - 0.166, -0.022], [x, y - 0.018, -0.307], 0.019, 0.028, brassDark)
      }
      for (let i = 0; i < 4; i++) {
        const type: Kind = (row ? ['jade', 'lotus', 'pillar', 'sprout'] : ['lotus', 'flame', 'pearl', 'jade'])[
          i
        ] as Kind
        plant(
          g,
          [1.68 + i * 0.353, y, row ? -0.229 : -0.259],
          row ? 0.112 : 0.15,
          type,
          row ? c.terra : [c.oat, c.salt, c.oat, c.celadon][i],
          {
            profile: row ? 'lip' : 'bowl',
            precious: !row,
            space: 'case',
            size: type === 'pillar' ? 1.2 : 0.99,
            flower: type === 'pillar' ? '#ff9458' : undefined,
          },
        )
      }
    }
    g.box([2.823, 0.616, -0.036], [0.211, 0.171, 0.014], fabric('#fbd9b2'), 0.004)
    label(g, 'camellia', [2.823, 0.616, -0.026], 0.203, 0.166)
    g.lamp([1.017, 1.959, 0.469], 0.137, [1, 0.564, 0.268], 0.539, [0, -1, 0])
    g.lamp([2.736, 2.196, 0.552], 0.121, [1, 0.63, 0.259], 0.411, [0, -1, 0])
    g.lamp([2.199, 1.99, -0.241], 0.095, [1, 0.666, 0.32], 0.229, [0, -1, 0])
    g.lamp([2.282, 1.108, -0.236], 0.079, [1, 0.611, 0.268], 0.087, [0, -1, 0])
    frontCanopy(g)
    lantern(g, [0.18, 1.793, 0.332], 0.17, 'entrance-lamp', true, -0.23)
    g.box([0.181, 2.16, 0.018], [0.091, 0.113, 0.053], bronze, 0.009)
    g.bar([0.18, 2.161, 0.018], [0.18, 2.161, 0.365], 0.031, 0.031, bronze)
    g.cyl([0.18, 2.162, 0.364], 0.021, 0.018, brassDark, 0.004, front)
    g.bar([0.222, 1.405, -0.01], [0.222, 1.405, 0.101], 0.015, 0.02, bronze)
    g.group([0.222, 1.407, 0.1], [0, -0.08, 0.13], () => {
      g.line([-0.091, 0, 0], [0.091, 0, 0], 0.011, brass)
      g.box([0, -0.128, 0], [0.146, 0.236, 0.009], fabric('#d0a550'), 0.004)
      g.box([0, -0.325, 0], [0.439, 0.227, 0.016], fabric('#72aa93'), 0.008)
      label(g, 'map', [0, -0.325, 0.009], 0.263, 0.192)
    })
    g.group([3.347, 1.613, 0.076], [0, 0, 0.013], () => {
      g.ball([0, 0.295, 0], 0.026, brass)
      g.path(
        [
          [-0.22, 0.176, 0],
          [0, 0.295, 0],
          [0.22, 0.176, 0],
        ],
        0.006,
        cord,
        6,
        3,
      )
      g.box([0, 0, 0], [0.486, 0.381, 0.034], plaster('#ed7044'), 0.008)
      label(g, 'open', [0, 0.015, 0.019], 0.445, 0.26)
      label(g, 'time', [0, -0.114, 0.019], 0.365, 0.072)
    })
    windBell(g, [3.424, 2.262, 0.633], 'door-chime')
  })
}
export function sideCase(g: Studio) {
  g.region('case', () => {
    const w = 2.097
    g.group([-0.025, 0, -1.37], [0, -PI * 0.5, 0], () => {
      g.box([0, 1.007, 0.071], [w, 2.007, 0.116], wood('#633c2c'), 0.009)
      g.box([0, 0.105, 0.379], [w, 0.19, 0.616], plaster('#345246'), 0.009)
      for (const x of [-w * 0.5, w * 0.5]) {
        g.box([x, 0.967, 0.363], [0.094, 1.93, 0.674], wood('#9c5135'), 0.015)
        g.box([x, 0.984, 0.717], [0.064, 1.923, 0.054], wood('#874029'), 0.009)
      }
      for (const y of [0.057, 0.225, 0.972, 1.862]) {
        g.box(
          [0, y, 0.411],
          [w + 0.085, 0.061, 0.626],
          wood(y > 0.1 && y < 1.1 ? '#b67748' : '#83432a'),
          0.009,
          origin,
          0.043,
        )
      }
      g.box([0, 1.019, 0.69], [w - 0.055, 1.793, 0.009], glass, 0.003)
      const bottom: Kind[] = ['jade', 'lotus', 'barrel', 'cluster', 'paddle']
      const top: Kind[] = ['jade', 'cluster', 'pillar', 'pearl', 'torch']
      times(5, (i) => {
        plant(
          g,
          [-0.79 + i * 0.389, 0.256, 0.356 + g.rnd.num(-0.021, 0.026)],
          0.156,
          bottom[i],
          [c.celadon, c.rose, c.terra, c.brick, c.oat][i],
          {
            space: 'case',
            profile: i === 4 ? 'bowl' : i === 0 ? 'cup' : 'planter',
            size: i === 2 ? 1.205 : i === 3 ? 1.22 : 1.113,
            flower: i === 4 ? '#fb7995' : undefined,
          },
        )
        plant(
          g,
          [-0.798 + i * 0.398, 1.003, 0.353],
          0.129,
          top[i],
          [c.brick, c.terra, c.caramel, c.terra, c.mint][i],
          { space: 'case', profile: i === 2 ? 'tray' : 'lip', size: i === 2 ? 1.15 : i === 0 ? 1.55 : 1.37 },
        )
        if (i % 2 === 0) {
          g.lamp([-0.738 + i * 0.365, 1.779, 0.461], 0.071, [1, 0.754, 0.364], 0.565, [0, -1, 0])
          g.lamp([-0.738 + i * 0.365, 0.904, 0.452], 0.061, [1, 0.821, 0.403], 0.519, [0, -1, 0])
        }
      })
      plant(g, [-0.278, 0.256, 0.526], 0.073, 'sprout', c.mint, { profile: 'jar', size: 0.44 })
      plant(g, [0.158, 0.256, 0.529], 0.085, 'lotus', c.brick, { profile: 'round' })
      for (const y of [1.799, 0.938]) {
        g.box([0, y, 0.539], [1.917, 0.022, 0.027], paint('#ffb451', Surface.Light), 0.009)
        g.box([0, y, 0.591], [1.946, 0.043, 0.045], sill, 0.004)
      }
      g.box([0, 1.987, 0.121], [w + 0.213, 0.174, 0.172], eaves, 0.014)
      g.group([0, 1.986, 0.472], [0.168, 0, 0], () => {
        g.box([0, 0, 0], [w + 0.261, 0.094, 0.949], eaves, 0.014)
        for (let i = 0; i < 9; i++) {
          const x = (i - 4) * 0.287
          for (const s of [-1, 1])
            g.cyl(
              [x, 0.039, 0.231 * s],
              s === 1 ? 0.081 : 0.089,
              0.485,
              eaves,
              0.009,
              front,
              20,
              s === 1 ? 0.076 : 0.084,
            )
          g.cyl([x, 0.039, 0.475], 0.079, 0.018, eaves, 0.004, front)
          g.torus([x, 0.039, 0.491], 0.054, 0.009, paint('#326449', Surface.Jade), front, 18)
        }
      })
      g.group([w * 0.5 + 0.06, 1.675, 0.383], [0, PI * 0.5, 0], () => {
        g.line([-0.253, 0, 0.037], [0.253, 0, 0.037], 0.019, wood('#d29558'))
        for (const x of [-0.119, 0.119])
          g.path(
            [
              [x, 0, 0.05],
              [x * 0.8, -0.386, 0.074],
              [x * 1.4, -0.797, 0.083],
            ],
            0.005,
            cord,
          )
        times(4, (i) =>
          g.line([-0.169, -0.135 - 0.197 * i, 0.079], [0.169, -0.135 - 0.197 * i, 0.079], 0.011, amber),
        )
        vine(g, [-0.088, -0.132, 0.107], 0.273, 1, 0.042, '#80a857')
        vine(g, [0.117, -0.296, 0.116], 0.43, -0.1, 0.037, '#75a36b')
      })
    })
  })
}
export function terrace(g: Studio) {
  g.region('terrace', () => {
    g.group([0, deck, 0], origin, () => {
      const z = -1.772
      times(12, (i) =>
        g.box(
          [W * 0.5, 0.019, z + ((i + 0.5) * -z) / 12],
          [W - 0.016, 0.039, -z / 12 - 0.004],
          wood(g.rnd.hue('#965433', 0.103)),
          0.006,
        ),
      )
      // The workroom is a real, hollow storey. Narrow reveals around the sash
      // windows are kept flush so a change in viewpoint never opens a seam.
      function opening(width: number, u: number, hw: number, lo: number, hi: number, mat: Paint) {
        const add = (l: number, r: number, b: number, t: number) => {
          if (t > b) g.box([(l + r) * 0.5, (b + t) * 0.5, 0], [r - l, t - b, 0.156], mat, 0.005, origin, 0.073)
        }
        add(0, u - hw, 0, 1.692)
        add(u + hw, width, 0, 1.692)
        add(u - hw, u + hw, 0, lo)
        add(u - hw, u + hw, hi, 1.692)
      }
      g.group([0.078, 0, z - 0.082], origin, () => opening(W - 0.156, 2.468, 0.494, 0.053, 1.562, pinkback))
      g.group([0.078, 0, -D + 0.078], origin, () => opening(W - 0.156, 1.942, 0.252, 0.724, 1.392, peach))
      g.group([W - 0.078, 0, -1.771], [0, PI / 2, 0], () => opening(1.663, 0.88, 0.231, 0.542, 1.226, peach))
      g.box([0.071, 0.858, -2.617], [0.143, 1.71, 1.679], peach, 0.014)
      for (const x of [0.07, W - 0.07]) g.box([x, 1.671, -2.609], [0.147, 0.124, 1.704], salmon, 0.017)
      g.group([2.546, 0.822, z + 0.024], origin, () => {
        g.thing('upstairs', 'upper-door', 'Pottery workshop', origin, 0.52, () => {
          for (const sign of [-1, 1]) {
            g.box([sign * 0.51, 0, -0.077], [0.058, 1.571, 0.216], dark, 0.008)
            g.box([0, sign * 0.749, -0.068], [1.064, 0.063, 0.207], dark, 0.008)
          }
          for (const side of [-1, 1]) {
            g.thing('joint', side < 0 ? 'slide' : 'sash', '', origin, 0, () => {
              g.group([side * 0.239, 0, side < 0 ? 0.023 : -0.059], origin, () => {
                g.box([0, 0.18, -0.014], [0.442, 1.026, 0.018], glass, 0.005)
                g.box([0, -0.547, 0], [0.46, 0.361, 0.044], wood('#784c32'), 0.008)
                for (const edge of [-1, 1]) {
                  g.box([edge * 0.225, 0, 0], [0.039, 1.459, 0.062], sill, 0.005)
                  g.box([0, edge * 0.702, 0], [0.479, 0.054, 0.062], sill, 0.006)
                }
                g.box([0, -0.338, 0.002], [0.476, 0.062, 0.073], sill, 0.006)
                g.box([-0.178 * side, -0.333, 0.048], [0.032, 0.143, 0.022], brassDark, 0.008)
              })
            })
          }
        })
        g.group([0, 0.754, 0.204], [0.404, 0, 0], () => {
          times(7, (i) => g.box([(i - 3) * 0.184, 0, 0], [0.182, 0.042, 0.386], eaves, 0.007))
          g.box([0, 0.025, -0.146], [1.318, 0.029, 0.083], eaves, 0.004)
          g.box([0, -0.001, 0.181], [1.3, 0.051, 0.082], paint('#426a49', Surface.Jade), 0.005)
        })
      })
      // Paired cedar shutters and an indigo shop crest on the garden wall.
      g.group([2.02, 1.058, -D], back, () => {
        for (const side of [-1, 1]) {
          g.group([side * 0.487, -0.015, 0.049], origin, () => {
            g.box(origin, [0.291, 0.752, 0.056], wood('#75432c'), 0.009)
            times(6, (i) => g.box([(i - 2.5) * 0.043, 0, 0.034], [0.026, 0.662, 0.028], wood('#af633c'), 0.004))
            for (const h of [-0.323, 0.323]) g.box([0, h, 0.046], [0.312, 0.054, 0.041], wood('#91502e'), 0.007)
          })
        }
        g.group([-1.014, -0.175, 0.055], origin, () => {
          g.line([-0.26, 0.496, 0], [0.26, 0.496, 0], 0.022, beam)
          for (const x of [-0.159, 0.159]) g.box([x, 0.475, 0], [0.042, 0.077, 0.045], fabric('#e4c291'), 0.008)
          g.box(origin, [0.411, 0.896, 0.026], fabric('#30495a'), 0.009)
          label(g, 'crest', [0, 0.128, 0.015], 0.356, 0.356)
          for (const h of [-0.345, -0.39]) g.box([0, h, 0.014], [0.408, 0.014, 0.004], fabric('#f3cb94'), 0.001)
          for (const x of [-0.208, 0.208]) g.line([x, 0.496, -0.06], [x, 0.496, 0], 0.015, beam)
        })
      })
      g.group([2.02, 1.058, -D - 0.002], back, () => smallWindow(g, 0.516, 0.679, true, 1))
      g.group([W + 0.008, 0.884, -2.651], [0, PI * 0.5, 0], () => smallWindow(g, 0.47, 0.702, true, 1))
      g.group([-0.019, 0.838, -2.272], [0, -PI * 0.5, 0], () => {
        g.box([0, 0, 0], [0.594, 1.18, 0.099], wood('#917b56'), 0.013)
        g.box([0, 0, 0.058], [0.477, 1.061, 0.031], plaster('#eee1b7'), 0.008)
        label(g, 'nursery', [0, -0.042, 0.078], 0.416, 0.872)
        g.box([0, 0.576, 0.027], [0.696, 0.108, 0.177], wood('#b69e79'), 0.024)
        g.ball([0, 0.624, 0.044], [0.157, 0.099, 0.122], glaze('#d76677'))
        for (const side of [-1, 1])
          g.box([0.243 * side, 0.614, 0.081], [0.206, 0.111, 0.204], wood('#dec3a0'), 0.027)
      })
      g.group([-0.062, 0.68, -3.052], [0, -PI / 2, 0], () => {
        g.box([0, 0, 0], [0.317, 0.548, 0.15], metal('#352e23'), 0.029)
        g.box([0, 0.016, 0.078], [0.298, 0.544, 0.083], wood('#eac990'), 0.025)
        g.cyl([0, 0.267, 0.077], 0.15, 0.085, clay('#e3caa9'), 0.012, front)
        g.box([0, 0, 0.12], [0.241, 0.409, 0.01], wood('#583328'), 0.004)
        label(g, 'seal', [0, 0.236, 0.127], 0.209, 0.209)
        g.box([0, -0.198, 0.194], [0.251, 0.026, 0.179], wood('#c48853'), 0.006)
        for (const s of [-1, 1]) {
          g.bar([0.084 * s, -0.257, 0.101], [0.084 * s, -0.208, 0.234], 0.018, 0.02, brassDark, 0.002)
          g.ball([0.084 * s, -0.198, 0.283], 0.007, brass)
        }
        plant(g, [0, -0.185, 0.207], 0.061, 'lotus', c.mustard, { profile: 'bowl', space: 'shelf' })
      })
      // Balcony, dwarf citrus and berry branches behind the cedar name board.
      const rail = wood('#b95343')
      for (const x of [0.103, W - 0.101]) {
        for (const h of [0.286, 0.627]) g.box([x, h, -0.858], [0.071, 0.077, 1.696], rail, 0.009)
        for (const dz of [-1.734, -0.084]) g.box([x, 0.358, dz], [0.088, 0.679, 0.091], rail, 0.008)
      }
      plant(g, [0.444, 0.04, -1.298], 0.24, 'berry', '#625853', { profile: 'vase', size: 1.075, space: 'deck' })
      plant(g, [0.889, 0.039, -0.824], 0.194, 'pillar', c.terra, {
        size: 2.56,
        space: 'deck',
        flower: '#d56aa3',
        leaf: '#7f9e46',
      })
      plant(g, [0.319, 0.04, -0.728], 0.134, 'barrel', c.brick, {
        size: 1.352,
        space: 'deck',
        flower: '#eb924d',
      })
      plant(g, [0.464, 0.039, -0.414], 0.165, 'pillar', c.terra, {
        size: 2.541,
        space: 'deck',
        leaf: '#679a39',
      })
      parasol(g)
      potStand(g, [3.19, 0.04, -1.242], 0.563, 0.421, 0.364, '#925035')
      tree(g, [3.19, 0.404, -1.242], 0.642, -0.41, 'terrace-maple', true)
      g.group([1.367, 1.17, z + 0.029], [0, 0, 0.14], () => {
        g.box([0, 0, 0], [0.348, 0.388, 0.012], fabric('#d3994a'), 0.026)
        label(g, 'crest', [0, 0.016, 0.008], 0.281, 0.281)
        g.ball([0, 0.199, 0.012], 0.017, brass)
      })
      for (const x of [0.172, 1.884, W - 0.162]) g.box([x, 0.317, -0.083], [0.068, 0.586, 0.067], rail, 0.008)
      g.group([W * 0.5, 0.563, -0.016], origin, () => {
        const board = wood('#bf6741'),
          edge = wood('#b45c37')
        g.thing('upstairs', 'sign-letters', 'Pottery workshop', origin, 0.5, () => {
          g.box(origin, [W - 0.127, 0.841, 0.088], board, 0.014, origin, 0.036)
          for (const s of [-1, 1]) {
            g.box([0, 0.417 * s, 0.032], [W - 0.082, 0.053, 0.11], edge, 0.011)
            g.box([(W * 0.5 - 0.069) * s, 0, 0.036], [0.052, 0.847, 0.113], edge, 0.009)
          }
          // Twin low uplights wash the hand-cut sign after sundown.
          for (const x of [-0.9, 0.71]) {
            g.box([x, -0.441, 0.103], [0.129, 0.029, 0.168], bronze, 0.007)
            g.box([x, -0.424, 0.132], [0.099, 0.01, 0.071], paint('#ffc064', Surface.NightLight), 0.004)
            g.lamp([x, -0.386, 0.301], 0.227, [1, 0.678, 0.282], 0.416, [0, 0.74, -0.68], 'garden')
          }
          const name = '木漏れ日'
          for (let i = 0; i < name.length; i++)
            letter(g, name[i] as '木', [-1.285 + i * 0.465, 0.001, 0.051], 0.417, '#ffedc6')
        })
        label(g, 'spray', [1.041, -0.018, 0.046], 1.073, 0.582)
        g.group([W * 0.5 + 0.156, 0.035, -0.013], origin, () => {
          g.bar([-0.29, 0.116, 0], [0.008, 0.116, 0], 0.042, 0.043, bronze)
          for (const s of [-1, 1])
            g.box([s * 0.092, 0.169, 0], [0.243, 0.044, 0.246], paint('#48947c', Surface.Jade), 0.008, [
              0,
              0,
              -s * 0.56,
            ])
          g.box([0, 0.249, 0], [0.046, 0.044, 0.259], enamelPaint, 0.008)
          lantern(g, [0, -0.199, 0], 0.138, 'terrace-lamp', false, -0.14)
        })
      })
    })
  })
  g.region('roof', () => {
    g.lamp([2.457, 3.721, -1.43], 0.16, [1, 0.515, 0.213], 0.354, [0, 0, 1])
    g.lamp([1.081, 3.891, -0.715], 0.44, [1, 0.491, 0.244], 0.65, [0, 0.08, -1], 'garden')
    g.lamp([0.043, 1.843, 0.427], 0.285, [1, 0.51, 0.189], 0.84, [-0.294, -0.823, 0.4], 'garden')
    g.lamp([3.222, 2.061, 0.576], 0.47, [1, 0.664, 0.327], 1.121, [0.036, -0.942, 0.369], 'garden')
    g.box([W * 0.5, 4.367, -2.617], [W - 0.16, 0.148, 1.46], clay('#9e5840'), 0.024)
    for (const z of [-1.841, -3.36])
      g.box([W * 0.5, 4.476, z], [W + 0.027, 0.413, 0.194], salmon, 0.037, origin, 0.08, 1)
    for (const x of [0.071, W - 0.071])
      g.box([x, 4.476, -2.6005], [0.169, 0.413, 1.329], salmon, 0.031, origin, 0.086, 1)
    // A short cedar perch is fixed just below the parapet for Tori.
    g.box([0.53, 4.603, -3.177], [0.349, 0.044, 0.196], wood('#9e5a37'), 0.009)
    for (const x of [0.42, 0.64]) {
      g.bar([x, 4.477, -3.273], [x, 4.587, -3.122], 0.024, 0.032, bronze, 0.004)
      g.cyl([x, 4.626, -3.222], 0.009, 0.004, brassDark, 0.001)
    }
    g.group([0.613, 4.426, -2.617], origin, () => {
      const casing = paint('#cfb89c', Surface.Satin)
      g.box([0, 0.194, 0], [0.624, 0.435, 0.55], casing, 0.039, origin, 0.063, 3)
      for (const side of [-1, 1]) {
        g.group([0, 0.219, 0.274 * side], [0, side < 0 ? PI : 0, 0], () => {
          g.box(origin, [0.452, 0.276, 0.032], bronze, 0.018)
          times(6, (i) => g.box([0, (i - 2.5) * 0.04, 0.014], [0.403, 0.014, 0.034], metal('#978473'), 0.004))
          g.box([0, 0, 0.029], [0.017, 0.258, 0.019], metal('#988470'), 0.003)
        })
        g.box([side * 0.318, 0.205, 0], [0.027, 0.235, 0.378], metal('#877969'), 0.009)
        g.box([side * 0.335, 0.221, 0], [0.009, 0.173, 0.322], metal('#66574f'), 0.004)
      }
      g.thing('fan', 'roof-fan', 'Rooftop fan', [0, 0.418, 0], 0.23, () => {
        g.cyl([0, 0.417, 0], 0.221, 0.017, metal('#4a4841'), 0.005, origin, 40)
        times(7, (i) => {
          const a = (i * TAU) / 7
          g.ball(
            [sin(a) * 0.122, 0.431, cos(a) * 0.122],
            [0.063, 0.011, 0.091],
            metal('#958c7a'),
            [0, a + 0.152, 0],
            13,
            6,
          )
        })
      })
      times(4, (i) => g.torus([0, 0.443, 0], 0.064 + i * 0.047, 0.0049, metal('#c2b29f'), origin, 32, 5))
      g.cyl([0, 0.446, 0], 0.043, 0.022, metal('#655c50'), 0.006)
      times(4, (i) =>
        g.box([0, 0.448, 0], [0.449, 0.009, 0.009], metal('#ccbba8'), 0.002, [0, i * PI * 0.25, 0]),
      )
    })
  })
}
const enamelPaint = paint('#448875', Surface.Jade)
