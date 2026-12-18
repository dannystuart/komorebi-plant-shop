import { ShapePath, ExtrudeGeometry } from 'three'
import {
  Studio,
  Surface,
  paint,
  glaze,
  wood,
  metal,
  P,
  Profile,
  times,
  PI,
  sin,
  origin,
  tone,
  brass,
  fromThree,
  turned,
  TAU,
} from './clay'
import { label } from './art'
import glyphs from './glyphs.json'
export const porcelain = paint('#ffedc9', Surface.Milk)
export const jade = paint('#276047', Surface.Jade)
export const enamel = paint('#468b73', Surface.Jade)
export const bronze = metal('#594139')
export const cord = paint('#bb8755', Surface.Linen)
export const sill = wood('#72442e')
export const dark = wood('#583626')
export const brassDark = metal('#ab7242')
export const glass = paint('#a5b5a7', Surface.Glass)
export const smoke = paint('#27362e', Surface.GlassDark)
export const beam = wood('#8f4b30')
export const amber = wood('#b26e44')
export const white = '#ffefcc'
export const front: P = [PI / 2, 0, 0],
  left: P = [0, 0, PI / 2],
  back: P = [0, PI, 0]
export const blossom = '#e65844'
export const eaves = paint('#255b44', Surface.Jade)

export function letter(g: Studio, ch: keyof typeof glyphs, p: P, height: number, c: string) {
  const path = new ShapePath()
  for (const cmd of glyphs[ch]) {
    if (!('x' in cmd)) {
      path.currentPath?.closePath()
      continue
    }
    const x = (cmd.x - 50) * height * 0.01,
      y = (-cmd.y - 37) * height * 0.01
    if (cmd.type === 'M') path.moveTo(x, y)
    if (cmd.type === 'L') path.lineTo(x, y)
    if (cmd.type === 'Q' && typeof cmd.x1 === 'number' && typeof cmd.y1 === 'number')
      path.quadraticCurveTo((cmd.x1 - 50) * height * 0.01, (-cmd.y1 - 37) * height * 0.01, x, y)
  }
  const curves = path.toShapes(false)
  const geo = new ExtrudeGeometry(curves, {
    depth: 0.036 * height,
    curveSegments: 4,
    bevelSize: 0.012 * height,
    bevelThickness: 0.016 * height,
    bevelSegments: 3,
  })
  g.add(fromThree(geo), paint(c, Surface.Milk), p)
}

export function noren(g: Studio, p: P, w: number, h: number, c: string, n = 2, interactive = false) {
  g.group(p, origin, () => {
    g.line([-w * 0.598, 0, 0], [w * 0.598, 0, 0], 0.028, wood('#884833'), 0.028, 16)
    for (const side of [-1, 1]) {
      g.cyl([w * 0.581 * side, 0, 0], 0.038, 0.056, brassDark, 0.006, left)
      g.bar([w * 0.542 * side, 0, 0], [w * 0.542 * side, 0, -0.091], 0.039, 0.055, bronze)
    }
    const width = w / n
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * width - w * 0.5
      const half = x > 0 ? 1 : -1
      const piece = () => {
        g.box(
          [x, -h * 0.51 - 0.025, 0],
          [width - 0.005, h, 0.021],
          paint(c, Surface.Linen),
          0.009,
          origin,
          0.048,
          2,
        )
        for (const side of [-1, 1]) {
          const u = x + side * width * 0.344
          g.box([u, -0.038, 0.008], [0.07, 0.138, 0.022], paint(tone(c, 0.038), Surface.Linen), 0.004)
          g.torus([u, 0, 0], 0.033, 0.009, paint(c, Surface.Linen), left, 13, 5)
        }
        g.box([x, -h - 0.004, 0.012], [width - 0.009, 0.008, 0.005], paint(tone(c, 0.17), Surface.Linen), 0.001)
      }
      if (interactive)
        g.thing('curtain', 'door-' + i, 'Enter shop', [x + half * width * 0.5, 0, 0], half, piece)
      else piece()
    }
    const r = Math.min(w * 0.74, h * 0.726)
    if (n === 2) {
      // Separate halves keep the print attached as the doorway opens.
      for (let i = 0; i < 2; i++) {
        const half = i ? 1 : -1
        if (interactive)
          g.thing('curtain', 'print-' + i, 'Enter shop', [half * w * 0.5, 0, 0], half, () =>
            halfCrest(g, r, h, i),
          )
        else halfCrest(g, r, h, i)
      }
    } else label(g, 'crest', [0, -h * 0.518 - 0.031, 0.012], r, r)
  })
}
function halfCrest(g: Studio, r: number, h: number, i: number) {
  label(g, 'crest', [(i ? 1 : -1) * r * 0.251, -h * 0.526 - 0.023, 0.0124], r * 0.497, r)
  const mat = g.parts[g.parts.length - 1].mat
  if (mat.uv) {
    mat.uv[0] += mat.uv[2] * (i * 0.5)
    mat.uv[2] *= 0.5
  }
}
export function lantern(g: Studio, p: P, r: number, key: string, stamp = true, rotation = 0.0) {
  const scale = r / 0.15
  g.group(
    p,
    [0, rotation, 0],
    () => {
      g.line([0, 0.307, 0], [0, 0.326, 0], 0.009, bronze)
      g.torus([0, 0.304, 0], 0.014, 0.0048, brassDark, left, 20)
      g.thing('lantern', key, 'Paper lantern', [0, 0.299, 0], r, () => {
        g.torus([0, 0.278, 0], 0.022, 0.0048, bronze, front, 24)
        g.cyl([0, 0.255, 0], 0.021, 0.012, brassDark, 0.002)
        const prof: Profile = [
          [0, -0.232],
          [0.078, -0.232],
          [0.109, -0.218],
          [0.131, -0.201],
        ]
        const k = 12,
          curve = (t: number) => 0.143 + 0.009 * sin(t * PI)
        times(k, (i) => {
          const t = i / k,
            y = (t - 0.5) * 0.394
          prof.push(
            [curve(t) - 0.006, y],
            [curve(t), y + 0.008],
            [curve(t) + 0.001, y + 0.019],
            [curve(t) - 0.0008, y + 0.028],
          )
        })
        prof.push([0.139, 0.197], [0.12, 0.214], [0.082, 0.232], [0, 0.232])
        // Print directly in the paper's cylindrical coordinates. A flat patch
        // at the crest would cut across the valleys as the lantern turns.
        const shell = turned(prof, 64, 0, 0, true)
        for (let i = 0; i < shell.t.length; i++) {
          shell.uv[2 * i] = (shell.uv[2 * i] - 0.5) * TAU * 0.151
          shell.uv[2 * i + 1] = shell.v[3 * i + 1]
        }
        g.add(shell, paint('#ff9c42', stamp ? Surface.PaintedLantern : Surface.CrestLantern))
        for (const s of [-1, 1]) {
          g.cyl([0, 0.236 * s, 0], 0.082, 0.039, bronze, 0.009)
          g.cyl([0, 0.214 * s, 0], 0.094, 0.013, brassDark, 0.004)
        }
        g.cyl([0, -0.264, 0], 0.021, 0.03, brass, 0.003)
      })
    },
    [scale, scale, scale],
  )
  g.lamp(p, r * 1.28, [1, 0.47, 0.136], r * r * 3.79)
}
export function potStand(g: Studio, p: P, w: number, d: number, h: number, c = '#a66138') {
  g.group(p, origin, () => {
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        g.box(
          [a * (w * 0.5 - 0.072), h * 0.446, b * (d * 0.5 - 0.053)],
          [0.057, h * 0.916, 0.064],
          wood(tone(c, -0.12)),
          0.008,
        )
      }
      g.box([0, h - 0.06, a * (d * 0.5 - 0.054)], [w - 0.068, 0.055, 0.045], wood(tone(c, -0.15)), 0.006)
    }
    times(3, (i) =>
      g.box(
        [0, h - 0.023, ((i - 1) * d) / 3],
        [w, 0.046, d / 3 - 0.003],
        wood(g.rnd.hue(c, 0.051)),
        0.008,
        origin,
        0.044,
      ),
    )
  })
}
export function windBell(g: Studio, p: P, key: string) {
  g.line(p, [p[0], p[1] - 0.127, p[2]], 0.0049, cord)
  g.thing('bell', key, 'Ring the wind chime', p, 0.1, () => {
    g.group([p[0], p[1] - 0.142, p[2]], [0, -0.38, 0], () => {
      g.torus([0, 0.038, 0], 0.017, 0.004, brass, front)
      g.lathe(
        origin,
        [
          [0.087, -0.082],
          [0.085, -0.079],
          [0.075, -0.066],
          [0.07, -0.025],
          [0.063, -0.004],
          [0.042, 0.019],
          [0.021, 0.029],
          [0, 0.034],
        ],
        glaze('#68b8a0'),
        28,
      )
      g.torus([0, -0.079, 0], 0.086, 0.004, brass)
      g.line(origin, [0, -0.198, 0], 0.0024, '#9a513f')
      g.ball([0, -0.102, 0], 0.018, brass)
      g.box([0, -0.296, 0], [0.064, 0.211, 0.006], paint('#f3b473', Surface.Linen), 0.003)
      label(g, 'hana', [0, -0.291, 0.004], 0.051, 0.062)
    })
  })
}
