import {
  Studio,
  Surface,
  paint,
  glaze,
  clay,
  wood,
  brass,
  P,
  Paint,
  Profile,
  origin,
  PI,
  cos,
  sin,
  abs,
  TAU,
  times,
} from './clay'
import { scatter, flowersPlant, rosette, leaf } from './botany'
import { ink, label, type Art } from './art'
import { grin, dazed, curvedEar } from './friends'
import { front } from './trades'
export const pots = [
  {
    key: 'ame',
    name: 'Ame',
    title: 'Rain frog',
    cost: 20,
    c: '#86a967',
    plant: 'Pink kalanchoe',
    note: 'A little celadon frog who sings when it rains.',
  },
  {
    key: 'mikan',
    name: 'Mikan',
    title: 'Lucky calico',
    cost: 25,
    c: '#eba95e',
    plant: 'Golden buttercups',
    note: 'Her bell rings whenever someone finds good luck.',
  },
  {
    key: 'mochi',
    name: 'Mochi',
    title: 'Blossom bunny',
    cost: 15,
    c: '#e68e97',
    plant: 'Wild pinks',
    note: 'Two long ears to listen for the first sounds of spring.',
  },
  {
    key: 'fuji',
    name: 'Fuji',
    title: 'Mountain bowl',
    cost: 20,
    c: '#527d91',
    plant: 'Red-edged echeveria',
    note: 'A snow-capped peak and a tiny rising sun in cobalt glaze.',
  },
] as const
export const tableZ = [-1.942, -1.55, -1.156, -0.758]
function potBase(g: Studio, i: number) {
  const prof: Profile = [
    [0, 0.003],
    [0.079, 0.003],
    [0.092, 0.004],
    [0.099, 0.01],
    [0.1, 0.021],
    [0.115, 0.033],
    [0.134, 0.056],
    [0.146, 0.086],
    [0.15, 0.111],
    [0.149, 0.139],
    [0.142, 0.171],
    [0.131, 0.198],
    [0.126, 0.209],
    [0.121, 0.215],
    [0.116, 0.217],
    [0.112, 0.214],
    [0.109, 0.208],
    [0.116, 0.178],
    [0.114, 0.158],
    [0, 0.158],
  ]
  const base: Paint =
    i === 0
      ? glaze('#8cb28a')
      : ink(i === 1 ? 'cat' : i === 2 ? 'rabbit' : 'mount', '#ffffff', Surface.GlazedArt)
  g.lathe(origin, prof, base, 76, origin, 0, 0, i !== 0)
  g.cyl([0, 0.006, 0], 0.091, 0.012, clay('#ae7756'), 0.003, origin, 40)
  g.torus([0, 0.211, 0], 0.118, 0.004, glaze(i === 0 ? '#a0bf86' : i === 2 ? '#ffbbb2' : '#fff1d2'), origin, 48)
  scatter(g, [0, 0.202, 0], 0.115, true, 32, '#e2b98a')
}
function frog(g: Studio) {
  const body = glaze('#8eb682'),
    pale = glaze('#dece86')
  for (const s of [-1, 1]) {
    g.ball([s * 0.087, 0.201, 0.077], [0.045, 0.047, 0.043], body, origin, 22, 14)
    g.group([s * 0.091, 0.204, 0.108], [0, 0.226 * s, 0], () => {
      g.ball(origin, [0.033, 0.034, 0.016], glaze('#f2dc99'), origin, 19)
      g.ball([0, 0.001, 0.009], [0.026, 0.025, 0.016], glaze('#55331c'), origin, 18)
      g.ball([0, 0.001, 0.016], [0.019, 0.019, 0.012], glaze('#2b211a'), origin, 16)
      g.ball([-0.008, 0.01, 0.025], 0.0055, '#fff7db', origin, 10)
    })
    g.ball([0.099 * s, 0.064, 0.092], [0.032, 0.053, 0.031], body, [0, 0, 0.297 * s], 20, 14)
    g.ball([0.126 * s, 0.052, -0.031], [0.049, 0.048, 0.067], body, [0, -s * 0.253, 0], 18)
    times(3, (j) => {
      g.ball(
        [(0.097 + 0.013 * (j - 1)) * s, 0.022, 0.127 - abs(j - 1) * 0.004],
        [0.009, 0.012, 0.016],
        body,
        [0.12, s * (j - 1) * 0.17, 0],
        12,
        7,
      )
    })
    g.ball([0.013 * s, 0.163, 0.144], [0.004, 0.003, 0.004], clay('#845329'))
    g.ball([0.082 * s, 0.137, 0.124], [0.015, 0.006, 0.004], glaze('#e59d72'), [0, s * 0.477, 0])
  }
  g.path(
    [
      [-0.046, 0.145, 0.141],
      [-0.033, 0.135, 0.147],
      [0, 0.131, 0.1505],
      [0.033, 0.135, 0.147],
      [0.046, 0.145, 0.141],
    ],
    0.0026,
    clay('#834631'),
    8,
    20,
  )
  g.ball([0, 0.082, 0.142], [0.058, 0.042, 0.01], pale, [0.082, 0, 0], 22, 12)
}
function calico(g: Studio) {
  const white = glaze('#fff1ce'),
    amber = glaze('#e77d3e'),
    ink = '#723321'
  for (const s of [-1, 1]) {
    curvedEar(g, [s * 0.093, 0.168, 0.051], [0.046, 0.108, 0.037], white, s)
    curvedEar(g, [s * 0.093, 0.197, 0.07], [0.028, 0.062, 0.016], glaze('#ed7857'), s)
    g.group([s * 0.055, 0.142, 0.139], [0, s * 0.356, 0], () => {
      dazed(g, origin, 0.017, s, true)
    })
    g.ball([s * 0.076, 0.093, 0.131], [0.017, 0.008, 0.005], glaze('#f08e77'), [0, 0.452 * s, 0])
    for (let i = 0; i < 3; i++) {
      const y = 0.114 + 0.011 * i
      g.path(
        [
          [s * 0.076, y, 0.13],
          [s * 0.088, y + (i - 1) * 0.004, 0.122],
          [s * 0.101, y + (i - 1) * 0.008, 0.11],
        ],
        0.0017,
        clay('#b85137'),
        6,
        4,
      )
    }
    g.ball([s * 0.094, 0.039, 0.093], [0.02, 0.028, 0.023], s < 0 ? amber : white, origin, 14)
  }
  g.ball([0, 0.123, 0.151], [0.01, 0.007, 0.006], glaze('#cb5441'))
  g.line([0, 0.108, 0.151], [0, 0.118, 0.151], 0.0018, ink)
  grin(g, [0, 0.109, 0.151], 0.024, ink)
  g.torus([0, 0.065, 0], 0.141, 0.0093, glaze('#c21c19'), origin, 48, 9)
  times(66, (i) => {
    const a = (i * TAU) / 66
    g.ball([sin(a) * 0.141, 0.065, cos(a) * 0.141], [0.006, 0.01, 0.01], glaze('#d8321e'), [0, a, 0.526], 7, 5)
  })
  g.torus([0, 0.062, 0.149], 0.009, 0.003, brass, front, 14)
  g.ball([0, 0.043, 0.151], 0.022, brass, origin, 21, 13)
  g.torus([0, 0.044, 0.151], 0.0216, 0.0014, clay('#8c5520'), origin, 20)
  g.ball([0, 0.038, 0.172], 0.0037, ink)
  g.line([0, 0.027, 0.167], [0, 0.036, 0.173], 0.0013, ink)
}
function rabbit(g: Studio) {
  const pink = glaze('#ffa5a0')
  for (const s of [-1, 1]) {
    g.group([s * 0.093, 0.21, -0.039], [0.067, 0, -s * 0.146], () => {
      g.ball([0, 0.093, 0], [0.041, 0.133, 0.028], pink, origin, 24, 18)
      g.ball([0, 0.096, 0.012], [0.025, 0.098, 0.018], glaze('#ffe9d0'), origin, 21, 15)
    })
    dazed(g, [s * 0.045, 0.123, 0.144], 0.014, s, false)
    g.ball([s * 0.081, 0.102, 0.126], [0.019, 0.01, 0.003], glaze('#d36a71'), [0, s * 0.555, 0], 14)
    g.ball([s * 0.064, 0.025, 0.088], [0.026, 0.022, 0.026], pink, origin, 18, 12)
  }
  g.ball([0, 0.107, 0.152], [0.008, 0.0055, 0.0035], glaze('#9b403c'))
  grin(g, [0, 0.101, 0.152], 0.017)
  g.ball([0, 0.074, -0.148], 0.029, glaze('#ffe6ca'), origin, 16)
}
function fuji(g: Studio) {
  g.torus([0, 0.027, 0], 0.107, 0.0034, brass, origin, 48)
  g.torus([0, 0.205, 0], 0.126, 0.0028, brass, origin, 48)
  for (const s of [-1, 1]) g.ball([0.14 * s, 0.14, 0], [0.019, 0.019, 0.025], glaze('#355b77'))
}
// Each planter, its flower and its illustrated handwritten card share a product id.
export function collectible(g: Studio, i: number, p: P, q: P = [0, -PI * 0.5, 0]) {
  const item = pots[i]
  g.group(p, q, () => {
    g.cyl([0, 0.013, 0], 0.166, 0.026, wood('#965637'), 0.006, origin, 44)
    g.torus([0, 0.025, 0], 0.14, 0.0025, brass, origin, 40)
    g.thing('special', item.key, item.name, [0, 0.026, 0], 0.16, () => {
      g.group([0, 0.026, 0], origin, () => {
        potBase(g, i)
        if (i === 0) frog(g)
        if (i === 1) calico(g)
        if (i === 2) rabbit(g)
        if (i === 3) fuji(g)
        g.thing('leaf', '', '', [0, 0.203, 0], 0.13, () => {
          if (i === 3) {
            rosette(g, [0, 0.211, 0], 0.149, 'pearl', '#90ac6e', 18, true)
            times(4, (j) => {
              const a = j * 2.48
              leaf(g, [0, 0.268, 0], 0.074, 0.079, 0.021, 0.027, a, '#d97460', 0.46, 1)
            })
          } else {
            flowersPlant(
              g,
              [0, 0.209, 0],
              i === 2 ? 0.109 : 0.127,
              i === 0 ? '#f48288' : i === 1 ? '#ffb72f' : '#e5607b',
              i === 1 ? 'daisy' : 'bloom',
              true,
            )
          }
        })
      })
    })
    g.thing(
      'hint',
      item.key + '-sign',
      item.name,
      [0, 0.057, 0.199],
      0.12,
      () => {
        g.box([0, 0.012, 0.215], [0.076, 0.024, 0.044], wood('#a76a3c'), 0.005)
        g.box([0, 0.059, 0.196], [0.128, 0.095, 0.007], paint('#ffedcc', Surface.Linen), 0.003, [-0.34, 0, 0])
        label(g, ('price' + i) as Art, [0, 0.061, 0.201], 0.123, 0.091, [-0.34, 0, 0])
      },
      item.key,
    )
  })
}
