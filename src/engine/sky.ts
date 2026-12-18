import { Color, Vector3 } from 'three'
import { clamp, PI, sin, cos, lerp } from '../world/clay'

export function smooth(lo: number, hi: number, t: number) {
  const f = clamp((t - lo) / (hi - lo))
  return f * f * (3 - 2 * f)
}
// The daylight paper and shadowed edge stay independent of the shop lights.
export const papers = [
  { name: 'Celadon', low: '#97b49e', high: '#789383' },
  { name: 'Sky', low: '#b5d4de', high: '#799bb6' },
  { name: 'Wisteria', low: '#cabddd', high: '#9786aa' },
  { name: 'Blush', low: '#ecc4b8', high: '#c48986' },
  { name: 'Rice paper', low: '#eddbb9', high: '#c7ae8d' },
  { name: 'Sage', low: '#a4b98e', high: '#839673' },
] as const
export function solar(hour: number, inside = 0, colour: string = papers[0].low) {
  // The clock starts at midnight. Join the long spring day to a shorter
  // night with a continuous direction and intensity across midnight.
  const rise = 5.7,
    setting = 18.65,
    span = setting - rise
  const time = (hour - rise + 24) % 24
  const theta = PI * (time < span ? time / span : 1 + (time - span) / (24 - span))
  const h = sin(theta)
  const day = smooth(-0.19, 0.34, h),
    noon = smooth(0.016, 0.72, h)
  const glow = smooth(-0.35, 0.01, h) * (1 - smooth(0.01, 0.49, h))
  const dusk = hour > 12
  const direction = new Vector3(
    -cos(theta),
    Math.max(0.055, h),
    0.146 + 0.175 * Math.max(h, 0) + 0.297 * Math.max(h, 0) ** 2,
  ).normalize()
  const moon = 1 - smooth(-0.217, -0.037, h)
  const moonDir = new Vector3(0.649, 0.744, -0.647).normalize()
  // Blend two adjacent indirect solutions, and fade to the lunar
  // solution after sunset. The hard sun direction remains continuous.
  const f = h >= 0 ? time / span : dusk ? 1 : 0
  const dawn = smooth(0.05, 0.25, f),
    morning = smooth(0.25, 0.5, f)
  const afternoon = smooth(0.5, 0.75, f),
    late = smooth(0.75, 0.95, f)
  const weights = new Vector3(dawn - morning, morning - afternoon, afternoon - late).multiplyScalar(1 - moon)
  const horizon = new Vector3((1 - dawn) * (1 - moon), late * (1 - moon), moon)
  direction.lerp(moonDir, moon).normalize()
  const sunlight = new Color(1, 0.446, 0.174)
    .lerp(new Color(1, 0.873, 0.749), noon)
    .multiplyScalar(smooth(-0.053, 0.292, h) * (1.16 + 0.353 * noon))
  sunlight.add(new Color(0.159, 0.246, 0.453).multiplyScalar(moon * moon))
  const early = glow * (dusk ? 0 : 1),
    evening = glow * (dusk ? 1 : 0)
  const sky = new Color(0.114, 0.158, 0.301).lerp(new Color(0.631, 0.649, 0.639), day)
  sky.r += 0.206 * evening + 0.027 * early
  sky.g += 0.051 * early - 0.014 * evening
  sky.b += 0.153 * early - 0.075 * evening
  const bulbs = lerp(1.084, 0.731, day) - early * 0.129
  // The pendant and the strip lights have separate ray-traced fields.
  // A shade warms the pendant at sunset. Dawn starts out quiet and cooler.
  const paper = new Color(1, 1, 1).lerp(new Color(1, 0.784, 0.591), 1 - day)
  paper.lerp(new Color(1, 0.841, 0.678), evening * 0.74).lerp(new Color(0.902, 0.978, 1), early)
  paper.multiplyScalar(lerp(0.752, 0.731, day) - early * 0.297 + 0.077 * evening)
  const strip = lerp(0.824, 0.731, day) - early * 0.271 + 0.097 * evening
  const paperTone = papers.find((p) => p.low === colour)
  const base = new Color(colour)
  const edge = paperTone ? new Color(paperTone.high) : base.clone().multiplyScalar(0.626)
  const low = new Color('#424664').lerp(base, day)
  const high = new Color('#161f3e').lerp(edge, day)
  if (paperTone?.name !== 'Sage') {
    low.lerp(base.clone().multiplyScalar(0.14), 0.45 * (1 - day))
    high.lerp(edge.clone().multiplyScalar(0.047), 0.47 * (1 - day))
  }
  low.lerp(new Color(dusk ? '#f08e73' : '#f4d2aa'), glow * 0.886)
  high.lerp(new Color(dusk ? '#8f486f' : '#797ab0'), glow * 0.914)
  const exposure = 1.022 + inside * (0.124 + 0.283 * day) + (1 - day) * 0.137
  return { direction, sunlight, sky, bulbs, paper, strip, low, high, day, exposure, weights, horizon, glow }
}
