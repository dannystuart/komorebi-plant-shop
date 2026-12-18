import { PI, clamp, cos, sin, turned, type Profile } from './clay'

export const clays = [
  { name: 'Moss', color: '#97b079' },
  { name: 'Persimmon', color: '#d77652' },
  { name: 'Indigo', color: '#466b88' },
  { name: 'Sakura', color: '#e497a3' },
  { name: 'Honey', color: '#e8ae52' },
  { name: 'Firefly', color: '#153956' },
] as const
export const fireflyGlaze = clays.length - 1
export const forms = ['Round', 'Fluted', 'Bowl'] as const
export const motifs = ['Plum', 'Waves', 'Snow'] as const
export type Design = { shape: number; finish: number; motif: number }
export const firstPot: Design = { shape: 0, finish: 0, motif: 0 }
export function validDesign(d: unknown): d is Design {
  if (typeof d !== 'object' || !d) return false
  const { shape, finish, motif } = d as Design
  return [shape, finish, motif].every(Number.isInteger) && !!forms[shape] && !!clays[finish] && !!motifs[motif]
}
export const wheelCentre: [number, number, number] = [0.482, 3.319, -2.6]
// All three thrown shapes use the same rings. We can interpolate the clay
// and its surface normals without reallocating buffers as the wheel turns.
export function thrown(shape: number) {
  const tall = shape === 1,
    flat = shape === 2
  const H = tall ? 0.216 : flat ? 0.128 : 0.166
  const r = (t: number) => {
    const a = clamp(t)
    return tall
      ? 0.063 + 0.026 * sin(PI * (0.049 + a * 0.977)) - 0.01 * a + 0.015 * a ** 12
      : flat
        ? 0.068 + 0.05 * sin(a * 1.56) ** 0.64
        : 0.066 + 0.031 * sin(PI * (0.883 * a + 0.041)) ** 0.81
  }
  const p: Profile = [
    [0, 0],
    [0.05, 0],
    [0.058, 0.001],
    [0.06, 0.004],
    [0.061, 0.011],
    [0.065, 0.013],
  ]
  const level = (t: number) => 0.014 + (H - 0.019) * t
  for (let i = 0; i <= 28; i++) p.push([r(i / 28), level(i / 28)])
  for (let j = 1; j < 8; j++) {
    const a = (j * PI) / 8
    p.push([r(1) - 0.005 + 0.005 * cos(a), level(1) + 0.005 * sin(a)])
  }
  for (let i = 28; i >= 1; i--) p.push([r(i / 28) - 0.01, level(i / 28)])
  p.push([0.047, 0.017], [0.041, 0.016], [0.018, 0.016], [0, 0.016])
  const result = turned(p, 96, tall ? 16 : 0, tall ? 0.038 : 0, true)
  // Mark the inner wall separately so the painted motif ends at the lip.
  for (let i = 42 * 97; i < result.uv.length / 2; i++) result.uv[i * 2] += 2
  return result
}
