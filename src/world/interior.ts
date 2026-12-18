import {
  Studio,
  Surface,
  paint,
  plaster,
  glaze,
  wood,
  metal,
  brass,
  fabric,
  P,
  origin,
  PI,
  TAU,
  cos,
  sin,
  sqrt,
  times,
  lerp,
} from './clay'
import { plant, Kind, Vessel, colors as c, scatter, greenery } from './botany'
import { label, type Art } from './art'
import { rearPanels, gardenDoor, gardenPane, tillCentre } from './plan'
import { lucky } from './friends'
import { collectible, tableZ } from './pottery'
import { front, left, back, cord, brassDark, bronze, noren, sill, amber, beam, white } from './trades'
const chalk = plaster('#f1d1a5'),
  rail = wood('#784329'),
  teal = wood('#65846a')
const joist = wood('#844831')

function wainscot(g: Studio, width: number, h = 0.903) {
  const n = Math.max(2, Math.round(width / 0.137))
  for (let i = 0; i < n; i++) {
    g.box(
      [((i + 0.5) * width) / n, h * 0.5, 0.014],
      [width / n - 0.002, h, 0.024],
      wood(g.rnd.hue('#698672', 0.042)),
      0.005,
      origin,
      0.068,
    )
  }
  g.box([width * 0.5, h, 0.017], [width + 0.007, 0.063, 0.06], teal, 0.006)
  g.box([width * 0.5, 0.089, 0.029], [width, 0.133, 0.051], rail, 0.006)
  g.box([width * 0.5, h - 0.048, 0.026], [width, 0.019, 0.02], wood('#54755e'), 0.004)
}
export function print(g: Studio, p: P, key: Art, width = 0.356, height = 0.448) {
  g.group(p, origin, () => {
    const x = width * 0.5,
      y = height * 0.5
    g.box(origin, [width, height, 0.036], rail, 0.009)
    g.box([0, 0, 0.021], [width - 0.022, height - 0.026, 0.006], fabric('#fff1d6'), 0.001)
    label(g, key, [0, 0, 0.025], width - 0.047, height - 0.053)
    for (const s of [-1, 1]) {
      g.box([x * s, 0, 0.014], [0.02, height + 0.017, 0.028], beam, 0.004)
      g.box([0, y * s, 0.014], [width, 0.021, 0.028], beam, 0.004)
      g.line([x * s * 0.816, y, 0.001], [0, y + 0.107, 0.003], 0.0035, cord)
    }
    g.cyl([0, y + 0.101, 0.005], 0.014, 0.017, brass, 0.004, front, 14)
  })
}
function room(g: Studio) {
  // Seventeen floorboards, each with offset joints, and a thin cork underlay.
  g.box([1.826, 0.003, -1.719], [3.495, 0.043, 3.189], wood('#653a28'), 0.005, origin, 0.19)
  const x0 = 0.153,
    w = 3.343,
    n = 17
  times(n, (i) => {
    const x = x0 + ((i + 0.5) * w) / n
    const cut = 1.18 + ((i * 7) % 11) * 0.105
    for (const [a, b] of [
      [0.086, cut],
      [cut, 3.301],
    ])
      g.box(
        [x, 0.036, -(a + b) * 0.5],
        [w / n - 0.002, 0.034, b - a - 0.003],
        wood(g.rnd.hue('#a96541', 0.092)),
        0.004,
        origin,
        0.048,
      )
  })
  // The inside and outside are built around the very same clear openings.
  for (const [left, right, b, t] of rearPanels) {
    const l = Math.max(0.154, left),
      r = Math.min(3.494, right)
    g.box([(l + r) / 2, (b + t) / 2, -3.26], [r - l, t - b, 0.047], chalk, 0.001, origin, 0.05)
  }
  const { left: l, right: r, bottom: b, top: t } = gardenPane
  for (const x of [l, r]) g.box([x, (b + t) / 2, -3.259], [0.067, t - b + 0.075, 0.159], rail, 0.006)
  for (const y of [b, t]) g.box([(l + r) / 2, y, -3.257], [r - l + 0.101, 0.068, 0.168], beam, 0.006)
  g.box([(l + r) / 2, b - 0.034, -3.081], [r - l + 0.143, 0.07, 0.415], amber, 0.008)
  g.box([0.166, 1.158, -1.714], [0.027, 2.34, 3.189], chalk, 0.003)
  for (const [a, b] of [
    [0.18, 0.459],
    [1.919, 3.28],
  ])
    g.box([3.482, 1.202, -(a + b) * 0.5], [0.024, 2.309, b - a], chalk, 0.003)
  g.box([3.48, 0.403, -1.188], [0.029, 0.758, 1.464], chalk, 0.003)
  g.box([3.482, 2.189, -1.188], [0.026, 0.231, 1.464], chalk, 0.003)
  g.box([1.837, 2.279, -0.168], [3.34, 0.2, 0.061], chalk, 0.007)
  g.group([0.17, 0, -3.235], origin, () => wainscot(g, gardenDoor.left - 0.216))
  g.group([gardenDoor.right + 0.037, 0, -3.235], origin, () => wainscot(g, 0.153))
  g.group([0.181, 0, -0.172], [0, PI / 2, 0], () => wainscot(g, 3.061))
  g.group([3.468, 0, -3.242], [0, -PI / 2, 0], () => {
    wainscot(g, 1.331)
    g.group([1.331, 0, 0], origin, () => wainscot(g, 1.46, 0.738))
    g.group([2.791, 0, 0], origin, () => wainscot(g, 0.267))
  })
  for (const x of [0.208, 3.434])
    for (const z of [-0.179, -3.197]) g.box([x, 1.18, z], [0.106, 2.3, 0.104], joist, 0.009)
  for (const z of [-0.453, -1.924]) g.box([3.491, 1.425, z], [0.113, 1.339, 0.066], rail, 0.006)
  for (const y of [0.791, 2.062]) g.box([3.49, y, -1.189], [0.176, 0.075, 1.56], beam, 0.008)
  // Ceiling and exposed cedar beams.
  times(15, (i) =>
    g.box(
      [0.227 + i * 0.228, 2.346, -1.711],
      [0.226, 0.056, 3.297],
      wood(g.rnd.hue('#bb8356', 0.053)),
      0.004,
      origin,
      0.141,
    ),
  )
  for (const x of [0.268, 1.08, 1.893, 2.707, 3.414])
    g.box([x, 2.271, -1.714], [0.103, 0.13, 3.239], joist, 0.008, origin, 0.093)
  for (const z of [-0.284, -1.514, -3.134])
    g.box([1.829, 2.218, z], [3.326, 0.109, 0.111], beam, 0.008, origin, 0.094)
  for (const z of [-0.278, -1.494, -3.14])
    for (const x of [0.231, 3.413]) {
      g.box([x, 2.116, z], [0.133, 0.11, 0.153], rail, 0.008)
      g.box([x, 2.062, z], [0.113, 0.041, 0.124], amber, 0.008)
    }
  // Back of the threshold. No wall closes off the opening.
  g.box([0.919, 2.149, -0.144], [1.057, 0.079, 0.072], rail, 0.01)
  for (const x of [0.389, 1.423, 3.024]) g.box([x, 1.14, -0.126], [0.076, 2.126, 0.138], rail, 0.008)
  g.box([2.227, 0.283, -0.182], [1.547, 0.457, 0.037], beam, 0.005)
  times(12, (i) =>
    g.box([1.516 + i * 0.129, 0.281, -0.21], [0.123, 0.427, 0.038], wood(g.rnd.hue('#965638')), 0.006),
  )
  g.box([1.618, 0.061, -0.938], [1.401, 0.014, 1.089], fabric('#af452e'), 0.007, origin, 0.05)
  label(g, 'stitch', [1.618, 0.0689, -0.938], 1.396, 1.082, [-PI / 2, 0, 0], '#fff9da', Surface.Textile)
  for (const s of [-1, 1])
    times(41, (i) =>
      g.box(
        [0.937 + i * 0.034, 0.061, -0.938 + 0.56 * s],
        [0.018, 0.006, 0.042],
        fabric(g.rnd.hue('#edb67e')),
        0.002,
        [0, g.rnd.num(-0.16, 0.16), 0],
        0,
      ),
    )
  // The curtain is a workshop sign, with its own pole and hanging rail.
  // The only full-height door is the one at the end of the new aisle.
  g.thing('upstairs', 'behind-counter', 'Go upstairs', [1.794, 1.626, -3.162], 0.422, () => {
    noren(g, [1.794, 2.048, -3.157], 0.922, 0.697, '#84904f')
    // Tiny two-storey wayfinding plaque below the noren.
    g.box([1.794, 1.162, -3.207], [0.314, 0.137, 0.056], rail, 0.012)
    for (let i = 0; i < 3; i++) {
      const height = 0.024 * (i + 1)
      g.box([1.701 + 0.037 * i, 1.119 + height * 0.5, -3.175], [0.037, height, 0.009], brass, 0.003)
    }
    g.bar([1.814, 1.127, -3.176], [1.9, 1.202, -3.176], 0.012, 0.011, brass)
    for (let i = 0; i < 2; i++)
      g.bar([1.9, 1.202, -3.176], [1.9 - i * 0.044, 1.158 + i * 0.044, -3.176], 0.012, 0.011, brass)
  })
  for (const [i, key] of (['camellia', 'prickly'] as const).entries())
    g.group([3.45, 1.602, -2.779 + 0.482 * i], [0, -PI / 2, 0], () => print(g, origin, key, 0.363, 0.467))
  g.group([0.199, 1.593, -2.676], [0, PI / 2, 0], () => print(g, origin, 'map', 0.458, 0.548))
  g.group([3.29, 1.487, -0.215], back, () => print(g, origin, 'menu', 0.277, 0.433))
}
export function pendant(g: Studio, p: P, small = false) {
  g.group(
    p,
    origin,
    () => {
      const r = 0.218
      g.line([0, 0.16, 0], [0, 0.43, 0], 0.0093, bronze)
      g.cyl([0, 0.28, 0], 0.046, 0.06, brassDark, 0.007)
      g.thing('switch', small ? 'paper-sun' : 'globe', 'Change the lamplight', origin, 0.22, () => {
        g.ball(origin, [r, 0.169, r], paint('#ffcb72', Surface.Light), origin, 36, 24)
        for (const s of [-1, 1]) g.cyl([0, s * 0.162, 0], 0.068, 0.042, metal('#8e552b'), 0.007, origin, 26)
        times(7, (i) => {
          const y = (i - 3) * 0.043
          g.torus([0, y, 0], r * sqrt(1 - (y / 0.169) ** 2) + 0.0002, 0.0031, wood('#cb7538'), origin, 38, 6)
        })
        times(8, (i) => {
          const a = (i * TAU) / 8
          const pts: P[] = []
          times(19, (_, t) => {
            const b = (t - 0.5) * PI * 0.84
            pts.push([sin(a) * cos(b) * (r + 0.001), sin(b) * 0.17, cos(a) * cos(b) * (r + 0.001)])
          })
          g.path(pts, 0.0034, wood('#c87532'), 6, 24)
        })
        g.torus([0, -0.186, 0], 0.062, 0.006, brass)
      })
    },
    small ? [0.622, 0.6, 0.622] : [1, 1, 1],
  )
  g.lamp(p, small ? 0.16 : 0.242, [1, 0.748, 0.511], small ? 0.658 : 0.858, origin, 'globe')
}
export function woven(g: Studio, p: P, r: number, h: number, c: string) {
  g.group(p, origin, () => {
    g.lathe(
      origin,
      [
        [0, 0],
        [r * 0.549, 0],
        [r * 0.89, h * 0.285],
        [r, h * 0.899],
        [r, h],
        [r * 0.86, h],
        [r * 0.71, h * 0.79],
        [0, h * 0.786],
      ],
      wood(c),
      28,
    )
    // Willow strips pass in front and behind the uprights on alternate rows.
    const radius = (y: number) => r * (0.579 + 0.452 * Math.min(1, Math.sqrt(y * 1.309)))
    times(8, (j, t) => {
      const y = 0.178 + 0.75 * t,
        a = radius(y)
      const points: P[] = []
      times(57, (_, u) => {
        const roll = u * TAU,
          rad = a + 0.0073 * cos(roll * 7 + j * PI)
        points.push([rad * sin(roll), h * y + 0.0021 * sin(roll * 7), rad * cos(roll)])
      })
      g.path(points, h * 0.051, wood(g.rnd.hue('#c8884c', 0.126)), 6, 56)
    })
    times(14, (i) => {
      const a = (i * TAU) / 14
      const d = (y: number): P => [radius(y) * sin(a), y * h, radius(y) * cos(a)]
      g.path([d(0.038), d(0.298), d(0.61), d(0.994)], 0.0068, wood(i % 2 ? '#c6894a' : '#b97944'), 5, 11)
    })
    g.torus([0, h, 0], 1.031 * r, 0.011, wood('#c18c52'), origin, 34, 8)
  })
}
function basket(g: Studio, p: P, r: number, h: number, len: number, k: Kind, leaf: string) {
  const top: P = [p[0], p[1] + len, p[2]]
  g.cyl([top[0], 2.309, top[2]], 0.042, 0.024, bronze, 0.003)
  g.line([top[0], top[1] + 0.019, top[2]], [top[0], 2.309, top[2]], 0.0062, brass)
  g.thing(
    'plant',
    '',
    k === 'string' ? 'String of hearts' : 'String of pearls',
    top,
    r,
    () => {
      const points: P[] = []
      times(3, (i) => {
        const a = (i * TAU) / 3
        const t: P = [p[0] + sin(a) * r, p[1] + h, p[2] + cos(a) * r]
        points.push(t)
        g.line(t, top, 0.0058, cord)
        const weave: P[] = []
        times(49, (_, u) =>
          weave.push([
            lerp(t[0], top[0], u) + 0.0053 * cos(u * TAU * 8),
            lerp(t[1], top[1], u),
            lerp(t[2], top[2], u) + 0.0053 * sin(u * TAU * 8),
          ]),
        )
        g.path(weave, 0.0026, wood('#e3a961'), 4, 48)
        g.ball(t, 0.014, cord)
      })
      g.torus(top, 0.024, 0.005, brassDark, front, 16)
      woven(g, p, r, h, '#ac703d')
      scatter(g, [p[0], p[1] + h * 0.942, p[2]], r * 0.894, false, 9)
      g.thing('leaf', '', '', [p[0], p[1] + h, p[2]], r, () =>
        greenery(g, [p[0], p[1] + h, p[2]], r, k, { leaf }),
      )
    },
    'basket',
  )
}
function seedBox(g: Studio, p: P, w: number, d: number, h: number, c: string) {
  g.group(p, origin, () => {
    for (const s of [-1, 1]) g.box([s * (w * 0.5 - 0.015), 0, 0], [0.029, h, d], wood(c), 0.006)
    for (const s of [-1, 1]) g.box([0, 0, -s * (d * 0.5 - 0.015)], [w - 0.052, h, 0.024], wood(c), 0.006)
    g.box([0, 0.018, d * 0.5 + 0.002], [0.121, 0.037, 0.007], metal('#5e4730'), 0.003)
    g.box([0, 0.023, d * 0.5 + 0.009], [0.124, 0.009, 0.017], brassDark, 0.003)
    for (const s of [-1, 1]) g.cyl([0.073 * s, 0.02, d * 0.5 + 0.002], 0.005, 0.004, brass, 0.002, front, 8)
  })
}
function stake(g: Studio, p: P, key: Art) {
  g.cyl([p[0], p[1] - 0.006, p[2]], 0.022, 0.012, brassDark, 0.003)
  g.group(p, [0.061, 0, 0.057], () => {
    g.line(origin, [0, 0.254, 0], 0.0045, wood('#ca8c4c'))
    g.box([0, 0.24, 0.008], [0.093, 0.098, 0.008], fabric('#ffebcf'), 0.005)
    label(g, key, [0, 0.24, 0.013], 0.086, 0.091)
  })
}
function leftShelf(g: Studio) {
  // Work in a shopfitter's coordinate system, with local +Z towards the aisle.
  g.group([0.183, 0, -0.229], [0, PI / 2, 0], () => {
    const w = 1.996
    g.box([w * 0.5, 1.184, 0.022], [w, 2.04, 0.061], rail, 0.012)
    times(13, (i) =>
      g.box([0.079 + i * 0.153, 1.132, 0.06], [0.149, 1.986, 0.026], wood(g.rnd.hue('#8e5330', 0.061)), 0.004),
    )
    for (const x of [0.039, w - 0.039]) {
      g.box([x, 1.088, 0.239], [0.072, 2.058, 0.398], rail, 0.009)
      g.box([x, 1.102, 0.451], [0.078, 2.101, 0.076], amber, 0.008)
      for (const y of [0.419, 0.952, 1.508, 2.057])
        g.cyl([x, y, 0.494], 0.011, 0.009, brassDark, 0.002, front, 10)
    }
    const levels = [0.126, 0.49, 1.011, 1.526, 2.056]
    for (const height of levels) {
      g.box([w * 0.5, height - 0.028, 0.261], [w, 0.057, 0.438], wood('#b36536'), 0.009, origin, 0.034)
      g.box([w * 0.5, height - 0.045, 0.475], [w - 0.052, 0.069, 0.039], wood('#9c552c'), 0.009)
      if (height >= 1) {
        g.box([1, height - 0.068, 0.391], [1.756, 0.013, 0.023], paint('#ffa34b', Surface.Light), 0.005)
        g.box([1, height - 0.067, 0.422], [1.807, 0.026, 0.024], metal('#855436'), 0.005)
        for (let j = 0; j < 3; j++) g.lamp(gId(j, height), 0.083, [1, 0.763, 0.396], 0.112, [0, -1, 0])
      }
    }
    function gId(j: number, y: number): P {
      return [0.393 + 0.607 * j, y - 0.086, 0.383]
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.352 + i * 0.434
      if (i % 2 === 0) seedBox(g, [x, 0.262, 0.277], 0.413, 0.382, 0.28, i === 2 ? '#9e5735' : '#778253')
      else woven(g, [x, 0.122, 0.256], 0.176, 0.267, '#b97841')
    }
    const kinds: Kind[][] = [
      ['aloe', 'bloom', 'lotus', 'barrel', 'pearl', 'cluster'],
      ['paddle', 'crown', 'pearls', 'daisy', 'pillar', 'agave'],
      ['bloom', 'pearl', 'bunny', 'flame', 'gold', 'jade'],
    ]
    const forms: Vessel[][] = [
      ['round', 'lip', 'ribbed', 'rain', 'foot', 'bowl'],
      ['foot', 'rain', 'planter', 'round', 'cup', 'lip'],
      ['lip', 'foot', 'round', 'orb', 'tray', 'cup'],
    ]
    const pal = [c.terra, c.celadon, c.oat, c.plum, c.sea, c.rose, c.brick, c.mustard]
    kinds.forEach((row, j) => {
      row.forEach((k, i) => {
        const x = 0.227 + i * 0.306,
          y = levels[j + 1] + 0.001,
          z = k === 'pearls' ? 0.346 : i % 2 === 1 ? 0.251 : 0.239
        const c0 = pal[(i * 5 + j * 3) % pal.length]
        const r =
          k === 'pillar' || k === 'crown' || k === 'pearls'
            ? 0.107
            : k === 'bloom' || k === 'jade' || k === 'bunny' || i === 3
              ? 0.113
              : 0.119
        plant(g, [x, y, z], r, k, c0, {
          profile: forms[j][i],
          space: 'shelf',
          flower: i === 1 ? '#fd7678' : i === 4 ? '#f6b22e' : undefined,
          size:
            k === 'paddle'
              ? 0.907
              : k === 'pearls'
                ? 1.021
                : k === 'pillar'
                  ? 1.055
                  : k === 'bloom' || k === 'daisy'
                    ? 1.057
                    : k === 'bunny'
                      ? 0.86
                      : 1.198,
          precious: true,
          trim: j === 1 && i === 1 ? '#c28d5c' : undefined,
        })
        if ((i + j) % 3 === 0)
          stake(
            g,
            [x - (k === 'pearls' ? 0.233 : 0.086), y + 0.012, k === 'pearls' ? 0.45 : z + 0.124],
            (i + j) % 2 === 0 ? 'leafTag' : 'redTag',
          )
        if ((i === 2 || i === 4) && j < 2)
          plant(
            g,
            [x - (k === 'pearls' ? 0.17 : 0.127), y, 0.399],
            0.057,
            j === 0 ? 'lotus' : 'paddle',
            j === 0 ? c.rose : c.mint,
            {
              profile: 'bowl',
              size: 0.861,
              space: 'shelf',
            },
          )
      })
    })
    // Three kinds of seed in folded packets, held in place by a thin brass bar.
    g.box([0.345, 1.021, 0.449], [0.497, 0.029, 0.083], wood('#9d5739'), 0.005)
    g.box([0.345, 1.055, 0.484], [0.496, 0.012, 0.013], brass, 0.004)
    for (const sign of [-1, 1])
      g.box([0.345 + sign * 0.247, 1.041, 0.447], [0.013, 0.057, 0.082], wood('#945635'), 0.003)
    times(3, (i) => {
      const u = 0.181 + i * 0.164
      g.box([u, 1.107, 0.454], [0.111, 0.144, 0.012], fabric('#f3ca84'), 0.006, [-0.19, 0, 0])
      label(
        g,
        i === 1 ? 'yellowTag' : i === 2 ? 'blueTag' : 'seeds',
        [u, 1.108, 0.461],
        0.108,
        0.139,
        [-0.19, 0, 0],
      )
    })
  })
  basket(g, [0.923, 1.822, -0.719], 0.118, 0.112, 0.405, 'string', '#82ad3e')
  basket(g, [0.918, 1.811, -1.859], 0.117, 0.119, 0.417, 'string', '#80ae47')
  basket(g, [3.109, 1.759, -0.67], 0.138, 0.131, 0.469, 'string', '#84a842')
}
function table(g: Studio) {
  g.group([2.997, 0, -1.348], [0, -PI / 2, 0], () => {
    const w = 1.717,
      d = 0.658,
      h = 0.717
    for (const side of [-1, 1]) {
      for (const s of [-1, 1])
        g.box([side * (w * 0.5 - 0.067), 0.364, s * (d * 0.5 - 0.063)], [0.082, 0.654, 0.081], rail, 0.009)
      g.box([0, 0.609, side * (d * 0.5 - 0.066)], [w - 0.112, 0.092, 0.045], wood('#9e5437'), 0.006)
      g.box([side * (w * 0.5 - 0.054), 0.61, 0], [0.056, 0.087, d - 0.068], rail, 0.008)
    }
    times(3, (i) =>
      g.box(
        [0, 0.169, (i - 1) * d * 0.302],
        [w - 0.079, 0.039, 0.302 * d - 0.004],
        wood(g.rnd.hue('#a05c37', 0.04)),
        0.005,
      ),
    )
    g.box([0, h - 0.041, 0], [w, 0.082, d], wood('#bb713f'), 0.013, origin, 0.023, 3)
    g.box([0, h + 0.004, 0], [0.629, 0.008, d + 0.01], fabric('#c84c38'), 0.003)
    label(g, 'waves', [0, h + 0.0086, 0], 0.626, d, [-PI / 2, 0, 0], '#fff8e1', Surface.Textile)
    g.box([0, h - 0.073, 0.34], [0.63, 0.157, 0.013], fabric('#c75c37'), 0.007)
    label(g, 'waves', [0, h - 0.069, 0.347], 0.624, 0.148, origin, '#fff6e0', Surface.Textile)
    times(27, (i) =>
      g.box(
        [-0.3 + i * 0.0229, h - 0.16, 0.338],
        [0.012, 0.024, 0.009],
        fabric('#e59467'),
        0.002,
        [0, 0, g.rnd.num(-0.18, 0.18)],
        0,
      ),
    )
    seedBox(g, [-0.481, 0.333, 0.009], 0.491, 0.501, 0.269, '#af5938')
    woven(g, [0.061, 0.187, 0.012], 0.2, 0.233, '#b07842')
    plant(g, [0.547, 0.191, 0], 0.147, 'paddle', c.celadon, {
      key: 'plant-179',
      space: 'case',
      profile: 'bowl',
      flower: '#f4746a',
      size: 0.679,
    })
  })
  tableZ.forEach((z, i) => collectible(g, i, [2.928, i === 1 || i === 2 ? 0.726 : 0.718, z]))
  // This low cedar riser spans the woven runner. Its feet sit on the bare
  // wood either side and its pots form a second tier behind the ceramics.
  const ledge = 3.207
  for (const z of [-1.814, -0.808]) g.box([ledge, 0.737, z], [0.206, 0.04, 0.066], wood('#77412c'), 0.006)
  g.box([ledge, 0.777, -1.311], [1.207, 0.04, 0.256], wood('#b96c3c'), 0.007, [0, PI / 2, 0])
  for (let i = 0; i < 3; i++) {
    const z = -1.723 + i * 0.416
    plant(
      g,
      [ledge, 0.798, z],
      0.131,
      (['barrel', 'flame', 'pillar'] as Kind[])[i],
      [c.terra, c.teal, c.terra][i],
      {
        key: 'plant-' + (199 + i * 2),
        space: 'edge',
        profile: 'lip',
        size: i === 2 ? 1.65 : 1.21,
        precious: true,
        flower: i === 1 ? undefined : '#ea6a5e',
      },
    )
  }
}
function register(g: Studio) {
  const shell = paint('#fbd696', Surface.Milk),
    keys = glaze('#fff1ce')
  g.thing('drawer', 'till', 'Open the till', origin, 0.385, () => {
    g.box([0, 0.026, 0], [0.385, 0.052, 0.281], glaze('#c28c53'), 0.009)
    g.thing('joint', 'till-tray', '', [0, 0.056, 0], 0.1, () => {
      g.box([0, 0.057, 0.002], [0.369, 0.018, 0.28], bronze, 0.006)
      g.box([0, 0.068, 0.14], [0.373, 0.045, 0.018], shell, 0.008)
      g.box([0, 0.068, 0.158], [0.089, 0.018, 0.017], brass, 0.004)
      for (let i = 0; i < 4; i++) {
        g.box([-0.133 + i * 0.089, 0.068, 0.072], [0.005, 0.02, 0.118], bronze, 0.002)
        const gilt = paint('#ffbd41', Surface.GoldCoin)
        g.cyl([-0.101 + i * 0.071, 0.074, 0.084], 0.025, 0.011, gilt, 0.003, origin, 20)
        g.torus([-0.101 + i * 0.071, 0.0796, 0.084], 0.017, 0.0016, gilt, origin, 18, 5)
      }
    })
    g.box([0, 0.123, 0.0], [0.386, 0.079, 0.284], shell, 0.019, origin, 0.047, 3)
    g.box([0, 0.16, -0.059], [0.367, 0.147, 0.146], shell, 0.024, origin, 0.054, 3)
    g.group([0, 0.179, 0.065], [0.418, 0, 0], () => {
      g.box(origin, [0.377, 0.057, 0.169], shell, 0.013, origin, 0.059, 2)
      g.box([0, 0.028, 0.012], [0.296, 0.011, 0.103], metal('#876547'), 0.004)
      times(2, (j) =>
        times(5, (i) => {
          const pos: P = [(i - 2) * 0.056, 0.042, j * 0.047 - 0.012]
          g.box(
            pos,
            [0.046, 0.024, 0.037],
            i === 4 ? (j ? '#dc6541' : '#d5a445') : keys,
            0.007,
            origin,
            0.04,
            2,
          )
          g.box([pos[0], 0.055, pos[2]], [0.013, 0.002, 0.003], i === 4 ? white : '#a16943', 0.001)
        }),
      )
    })
    g.box([-0.035, 0.264, -0.073], [0.256, 0.099, 0.068], shell, 0.015, origin, 0.049, 3)
    g.box([-0.035, 0.266, -0.038], [0.212, 0.061, 0.014], metal('#554533'), 0.008)
    label(g, 'ticket', [-0.035, 0.265, -0.029], 0.148, 0.044)
    g.cyl([0.197, 0.135, 0.036], 0.045, 0.047, brassDark, 0.007, left)
    g.thing('joint', 'crank', '', [0.213, 0.142, 0.034], 0.26, () => {
      g.line([0.215, 0.14, 0.038], [0.231, 0.291, 0.028], 0.014, brass, 0.009)
      g.ball([0.231, 0.301, 0.025], 0.039, glaze('#da4f32'), origin, 19, 12)
    })
  })
}
function counter(g: Studio) {
  g.group([...tillCentre], origin, () => {
    g.box([0, 0.425, 0], [1.357, 0.717, 0.517], sill, 0.024)
    times(26, (i) => {
      g.box(
        [-0.644 + i * 0.0516, 0.437, 0.266],
        [0.047, 0.668, 0.041],
        wood(g.rnd.hue('#b66a39', 0.097)),
        0.008,
        origin,
        0.043,
        2,
      )
    })
    for (const s of [-1, 1]) {
      g.box([s * 0.678, 0.419, 0], [0.067, 0.711, 0.539], wood('#a66438'), 0.012)
      g.box([s * 0.69, 0.418, 0.268], [0.051, 0.684, 0.051], amber, 0.008)
    }
    g.box([0, 0.088, 0], [1.462, 0.074, 0.602], wood('#a86239'), 0.012)
    g.box([0, 0.794, 0], [1.493, 0.076, 0.612], wood('#bd7843'), 0.018, origin, 0.029, 2)
    g.group([-0.313, 0.835, 0.009], [0, -0.058, 0], () => register(g))
    lucky(g, [0.263, 0.834, 0.056], 1.03, -0.15)
    plant(g, [0.543, 0.834, -0.148], 0.094, 'berry', '#82a373', {
      key: 'plant-210',
      space: 'edge',
      profile: 'vase',
      size: 1.126,
      precious: true,
    })
    g.box([-0.019, 0.839, 0.19], [0.182, 0.009, 0.116], fabric('#ffefbb'), 0.004, [0, 0.18, 0])
    label(g, 'kiri', [-0.019, 0.844, 0.19], 0.133, 0.064, [-PI / 2, 0.18, 0], '#604331')
    g.box([0.313, 0.692, 0.304], [0.24, 0.14, 0.012], fabric('#b93e2b'), 0.005)
    label(g, 'plate', [0.313, 0.695, 0.311], 0.206, 0.123, origin, '#ffedc5')
  })
}
export function insideShop(g: Studio) {
  g.region('interior', () => {
    room(g)
    pendant(g, [1.598, 1.949, -1.749])
  })
  g.region('insideL', () => leftShelf(g))
  g.region('insideR', () => table(g))
  g.region('counter', () => counter(g))
}
