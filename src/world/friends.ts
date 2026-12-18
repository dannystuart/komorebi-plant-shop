import {
  Studio,
  Surface,
  Paint,
  P,
  Rotation,
  PI,
  TAU,
  cos,
  sin,
  sqrt,
  abs,
  pow,
  max,
  origin,
  sculpt,
  paint,
  metal,
  brass,
  glaze,
  clay,
} from './clay'
import { bloom, leaf } from './botany'
import { front } from './trades'
import { label } from './art'

const black = paint('#383a30', Surface.Felt)
const lining = paint('#171c1b', Surface.Satin)
const bright = '#ffe8be'
const skin = paint('#ffb17e', Surface.Satin)
const tea = paint('#767a55', Surface.Felt)
const sash = paint('#384c37', Surface.Felt)
const petal = paint('#ffe5b5', Surface.Milk)
export const Sumi: P = [3.6, -0.17, 2.4]
const signpow = (v: number, p: number) => Math.sign(v) * pow(abs(v), p)
function pillow(g: Studio, p: P, r: P, m: Paint, shape = 0.59, q: Rotation = origin, n = 40, rows = 21) {
  const s = sculpt(n, rows, (a, t) => {
    const b = (t - 0.5) * PI
    const h = signpow(cos(b), shape)
    return [signpow(sin(a), shape) * h, signpow(sin(b), shape), signpow(cos(a), shape) * h]
  })
  g.add(s, m, p, q, r)
}
export function curvedEar(g: Studio, p: P, r: P, m: Paint, side: number, tuft = false) {
  const s = sculpt(18, 12, (a, t) => {
    t = 1 - (1 - t) ** 1.8
    const h = sqrt(max(0.0002, 1 - t ** 1.36)) * (1 - 0.08 * t)
    return [sin(a) * h + 0.28 * t * side, t, cos(a) * h - 0.176 * t]
  })
  g.add(s, m, p, [0, 0, tuft ? -side * 0.22 : 0], r)
}
export function mascot(g: Studio) {
  g.region('mascot', () => {
    g.group(Sumi, [0, -0.814, 0], () => {
      g.thing('keeper', 'sumi', 'Say hello to Sumi', origin, 0.749, () => {
        for (const side of [-1, 1]) {
          g.cyl([0.143 * side, 0.102, 0], 0.093, 0.172, clay('#a9513a'), 0.029)
          g.cyl([0.142 * side, 0.233, 0], 0.138, 0.222, black, 0.022, origin, 28, 0.151)
          g.ball([0.143 * side, 0.047, 0.023], [0.106, 0.049, 0.13], lining, origin, 21, 11)
          g.ball([0.143 * side, 0.068, 0.038], [0.084, 0.025, 0.114], metal('#452e25'), origin, 19, 9)
        }
        g.lathe(
          origin,
          [
            [0, 0.289],
            [0.227, 0.289],
            [0.271, 0.304],
            [0.289, 0.323],
            [0.297, 0.472],
            [0.284, 0.548],
            [0.254, 0.615],
            [0.214, 0.669],
            [0.178, 0.702],
            [0, 0.702],
          ],
          tea,
          44,
        )
        const band = sculpt(8, 16, (a, t) => {
          const phi = -0.41 + 0.98 * t
          const x = 0.054 * sin(a),
            z = 0.012 * cos(a)
          const r = 0.291 - 0.101 * max(0, t - 0.35) ** 1.6
          return [
            (r + z) * sin(phi) + x * cos(phi),
            0.329 + 0.333 * t - x * 0.41,
            (r + z) * cos(phi) - x * sin(phi),
          ]
        })
        g.add(band, sash)
        g.path(
          [
            [-0.15, 0.63, 0.171],
            [-0.094, 0.593, 0.239],
            [-0.03, 0.478, 0.281],
          ],
          [0.048, 0.047, 0.039],
          sash,
          11,
          8,
        )
        g.thing('joint', 'sumi-left', '', [-0.244, 0.589, 0], 1, () => {
          g.ball([-0.277, 0.499, 0.023], [0.111, 0.143, 0.112], tea, [0, 0, -0.377], 21, 13)
          g.ball([-0.318, 0.446, 0.051], [0.093, 0.111, 0.111], skin, [0, 0, 0.442], 22, 14)
        })
        g.thing('joint', 'sumi-paw', '', [0.225, 0.587, 0.013], 1, () => {
          g.ball([0.28, 0.501, 0.022], [0.112, 0.149, 0.117], tea, [0, 0, 0.38], 21, 12)
          g.ball([0.318, 0.446, 0.051], [0.093, 0.111, 0.11], skin, [0, 0, -0.44], 22, 14)
        })
        bloom(g, [0.164, 0.544, 0.236], 0.044, '#fff3cf', [0.41, 0.11, 1], 5, '#e9894d', 0.023)
        pillow(g, [0, 0.683, 0], [0.361, 0.095, 0.309], black, 0.63, origin, 38, 16)
        for (const s of [-1, 1]) {
          g.path(
            [
              [0.322 * s, 0.7, 0.142],
              [0.278 * s, 0.686, 0.246],
              [0.162 * s, 0.665, 0.282],
              [0.041 * s, 0.652, 0.302],
            ],
            [0.043, 0.066, 0.069, 0.047],
            black,
            13,
            14,
          )
          g.ball([0.041 * s, 0.652, 0.302], [0.043, 0.047, 0.047], black, origin, 14, 9)
        }
        g.thing('joint', 'sumi-head', '', [0, 0.706, 0], 0.53, () => {
          pillow(g, [0, 0.957, 0], [0.377, 0.292, 0.333], black, 0.611, origin, 48, 28)
          for (const s of [-1, 1]) curvedEar(g, [0.176 * s, 1.136, -0.02], [0.109, 0.282, 0.114], black, s)
          pillow(g, [0, 0.945, 0.308], [0.327, 0.118, 0.064], lining, 0.61, origin, 36, 18)
          pillow(g, [0, 0.938, 0.333], [0.295, 0.093, 0.05], skin, 0.614, origin, 36, 16)
          pillow(g, [0, 1.015, 0.345], [0.301, 0.042, 0.049], black, 0.647, origin, 28, 12)
          for (const s of [-1, 1]) {
            g.thing('joint', 'sumi-eye-' + s, '', [s * 0.145, 0.921, 0.383], 1, () => {
              g.ball([s * 0.145, 0.921, 0.382], [0.033, 0.037, 0.018], lining, origin, 16, 11)
              g.ball([s * 0.145 - 0.007, 0.934, 0.399], [0.006, 0.006, 0.003], petal, origin, 8, 5)
            })
            g.ball([s * 0.214, 0.901, 0.375], [0.032, 0.011, 0.005], paint('#ea845c'), [0, 0.163 * s, 0], 12, 6)
          }
        })
      })
    })
  })
}

export function grin(g: Studio, p: P, r: number, c = '#693723') {
  const mat = paint(c)
  for (const side of [-1, 1])
    g.path(
      [p, [p[0] + side * 0.51 * r, p[1] - 0.337 * r, p[2]], [p[0] + side * r, p[1] + 0.034 * r, p[2] - 0.002]],
      r * 0.102,
      mat,
      7,
      9,
    )
}
export function dazed(g: Studio, p: P, r: number, side: number, closed = true) {
  if (closed) {
    g.path(
      [
        [p[0] - r, p[1] - 0.25 * r, p[2]],
        [p[0] - 0.352 * r, p[1] + 0.22 * r, p[2] + 0.001],
        [p[0] + r * 0.48, p[1] + 0.21 * r, p[2] + 0.0006],
        [p[0] + r, p[1] - 0.21 * r, p[2]],
      ],
      r * 0.18,
      '#4d3022',
      7,
      11,
    )
  } else {
    g.ball(p, [r * 0.53, r * 0.68, r * 0.26], glaze('#392319'), origin, 14, 8)
    g.ball([p[0] - 0.115 * r, p[1] + 0.29 * r, p[2] + r * 0.246], r * 0.133, bright, origin, 8, 5)
  }
}
export function lucky(g: Studio, p: P, size: number, angle = 0) {
  g.group(
    p,
    [0, angle, 0],
    () => {
      pillow(g, [0, 0.014, 0], [0.159, 0.023, 0.137], paint('#b83127', Surface.Linen), 0.72, origin, 25, 12)
      g.thing('lucky', 'maneki', 'Lucky cat', origin, 0.241 * size, () => {
        const porcelain = glaze('#fff1ce'),
          red = glaze('#bf3725')
        g.ball([0, 0.111, 0], [0.097, 0.105, 0.083], porcelain, origin, 24, 14)
        g.torus([0, 0.177, 0], 0.083, 0.013, red)
        g.ball([0, 0.161, 0.09], 0.027, brass)
        g.ball([0, 0.233, 0], [0.113, 0.098, 0.092], porcelain, origin, 28, 16)
        for (const s of [-1, 1]) {
          g.ball([s * 0.059, 0.052, 0.061], [0.042, 0.023, 0.048], porcelain, origin, 15, 9)
          curvedEar(g, [0.065 * s, 0.269, 0], [0.041, 0.083, 0.036], porcelain, s)
          curvedEar(g, [0.068 * s, 0.279, 0.019], [0.028, 0.059, 0.019], red, s)
          g.group([s * 0.044, 0.232, 0.085], [0, 0.3 * s, 0], () => {
            dazed(g, origin, 0.016, s)
            for (let j = 0; j < 3; j++)
              g.line([0.01 * s, -0.018 + j * 0.005, 0], [0.029 * s, -0.017 + j * 0.009, -0.005], 0.0016, red)
          })
        }
        g.ball([0.019, 0.302, 0.021], [0.037, 0.022, 0.026], glaze('#ea9645'))
        g.ball([0, 0.218, 0.094], [0.009, 0.006, 0.004], red, origin, 12)
        grin(g, [0, 0.212, 0.094], 0.017)
        g.thing('joint', 'beckon', '', [0.084, 0.144, 0], 0.14, () => {
          g.ball([0.106, 0.189, 0.018], [0.038, 0.088, 0.045], porcelain, [0, 0, -0.197], 20)
          g.ball([0.115, 0.255, 0.045], [0.043, 0.047, 0.046], porcelain, origin, 21)
          for (let i = 0; i < 3; i++) g.ball([0.115 + (i - 1) * 0.015, 0.268, 0.087], 0.006, red, origin, 8)
          g.ball([0.115, 0.246, 0.09], [0.014, 0.011, 0.005], red)
        })
        g.ball([-0.08, 0.128, 0.081], [0.032, 0.045, 0.036], porcelain)
        g.cyl([-0.036, 0.101, 0.112], 0.039, 0.009, brass, 0.004, front)
        label(g, 'hana', [-0.036, 0.1, 0.1174], 0.052, 0.052, origin, '#a54125')
      })
    },
    [size, size, size],
  )
}

export function hidden(g: Studio) {
  g.region('wonders', () => {
    g.group([0.532, 4.625, -3.125], [0, -2.161, 0], () => {
      g.thing('friend', 'tori', 'A sleepy sparrow', [0, 0.05, 0], 0.21, () => {
        for (const s of [-1, 1]) {
          g.line([0.04 * s, 0.006, 0.003], [0.04 * s, 0.073, 0], 0.011, clay('#ad5934'))
          for (const toe of [-1, 1])
            g.ball([s * 0.04 + toe * 0.009, 0.007, 0.021], [0.009, 0.007, 0.026], clay('#e89437'), [
              0,
              toe * 0.346,
              0,
            ])
        }
        g.ball([0, 0.124, 0], [0.132, 0.121, 0.119], clay('#945630'), origin, 21)
        g.ball([0, 0.193, 0.066], [0.122, 0.114, 0.106], clay('#ad754a'), origin, 24)
        g.ball([0, 0.134, 0.071], [0.109, 0.112, 0.073], clay('#ffe1ab'), origin, 22)
        for (const s of [-1, 1]) {
          g.ball([s * 0.049, 0.204, 0.168], [0.014, 0.016, 0.011], glaze('#2b2019'))
          g.ball([s * 0.116, 0.123, -0.026], [0.042, 0.078, 0.109], clay('#754330'), [0.43, 0, 0])
        }
        g.ball([0, 0.175, 0.181], [0.023, 0.014, 0.033], glaze('#f89d21'))
        g.ball([0, 0.148, -0.142], [0.049, 0.024, 0.111], clay('#70422c'), [0.34, 0, 0])
      })
    })
    g.group([1.826, 0.009, -3.996], [0, 2.698, 0], () => {
      g.thing('friend', 'kinoko', 'A shy mushroom', origin, 0.269, () => {
        g.ball([0, 0.108, 0], [0.09, 0.117, 0.086], clay('#faeac5'), origin, 21, 13)
        g.ball([0, 0.211, 0], [0.144, 0.113, 0.143], glaze('#d14a36'), origin, 23)
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6
          g.ball([sin(a) * 0.108, 0.266, cos(a) * 0.108], 0.021, clay('#ffe2ac'))
        }
        for (const s of [-1, 1]) g.ball([s * 0.035, 0.101, 0.078], [0.012, 0.016, 0.013], black)
        grin(g, [0, 0.077, 0.083], 0.013)
        leaf(g, [0, 0.303, 0], 0.127, 0.083, 0.048, 0.059, 0.48, '#709639', 0.26, 1)
      })
    })
    g.group([-1.119, 0.766, -3.556], [0, -1.157, 0], () => {
      g.thing('friend', 'snail', 'A travelling snail', origin, 0.2, () => {
        g.ball([0, 0.039, 0], [0.137, 0.045, 0.069], glaze('#f8cf78'))
        g.ball([0.094, 0.087, 0], [0.056, 0.077, 0.058], glaze('#f3bc5e'))
        g.ball([-0.039, 0.113, 0], [0.094, 0.101, 0.088], glaze('#eb8066'), origin, 20)
        const points: P[] = []
        for (let i = 0; i < 30; i++) {
          const a = i / 3
          points.push([
            -0.039 + ((0.0073 * i) / 3) * cos(a),
            0.113 + ((0.0073 * i) / 3) * sin(a),
            0.09 - 0.000031 * i * i,
          ])
        }
        g.path(points, 0.007, '#ffc07c', 6, 40)
        for (const s of [-1, 1]) {
          const p: P = [0.095 + s * 0.042, 0.207, 0.046]
          g.line([0.094, 0.13, 0], p, 0.005, clay('#c18b3b'))
          g.ball(p, 0.017, glaze('#332b23'))
        }
      })
    })
  })
}
