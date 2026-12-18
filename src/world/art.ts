import { Surface, pt, quad, raw, type Paint, type P, type Rotation, type Studio } from './clay'
export const tiles = [
  'crest',
  'seal',
  'mount',
  'spray',
  'camellia',
  'prickly',
  'ying',
  'kiri',
  'open',
  'nursery',
  'shop',
  'waves',
  'rabbit',
  'cat',
  'stitch',
  'seeds',
  'cathedral',
  'leafTag',
  'redTag',
  'yellowTag',
  'blueTag',
  'time',
  'menu',
  'print',
  'bird',
  'price0',
  'price1',
  'price2',
  'price3',
  'plate',
  'blossomArt',
  'map',
  'letter',
  'hana',
  'woodcut',
  'ticket',
] as const
export type Art = (typeof tiles)[number]
export const nTiles = 6,
  tile = 512
export function ink(key: Art, c = '#ffffff', m = Surface.Print): Paint {
  const idx = tiles.indexOf(key)
  const e = 1 / nTiles,
    d = (2 / tile) * e
  return {
    c,
    m,
    uv: [(idx % nTiles) * e + d, 1 - (Math.floor(idx / nTiles) + 1) * e + d, e - 2 * d, e - 2 * d],
  }
}
// The normal of a label painted on a wall faces local +Z.
export function label(
  g: Studio,
  key: Art,
  p: P,
  w: number,
  h: number,
  q: Rotation = [0, 0, 0],
  color = '#ffffff',
  m = Surface.Print,
) {
  const s = raw(),
    n: P = [0, 0, 1]
  // Fine lighting samples keep ink and the underlying object in the same shade.
  const nx = Math.max(2, Math.ceil(w / 0.047)),
    ny = Math.max(2, Math.ceil(h / 0.047))
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        id = pt(s, [w * (u - 0.5), h * (v - 0.5), 0], n, u, v)
      if (i * j > 0) quad(s, id - nx - 2, id - nx - 1, id, id - 1)
    }
  g.decoration(() => g.add(s, ink(key, color, m), p, q))
}
