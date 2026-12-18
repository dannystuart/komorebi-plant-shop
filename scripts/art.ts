// Hand-drawn textile, packaging, ceramic and print plates.
import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'
import { tiles, nTiles, tile, type Art } from '../src/world/art'
import { TAU, Seed, lerp, sin, clamp } from '../src/world/clay'
const data = readFileSync('node_modules/@fontsource/kiwi-maru/files/kiwi-maru-japanese-500-normal.woff')
const font = opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.length))
const repeat = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
const jade = '#284e43',
  leaf = '#719150',
  paper = '#ffebc1',
  coral = '#db513d',
  yellow = '#eba834',
  pink = '#f39583',
  navy = '#30516d'
const ground = (c: string) => '<rect width="512" height="512" fill="' + c + '"/>'
function text(t: string, x: number, y: number, size: number, c: string, scale = 1) {
  const w = font.getAdvanceWidth(t, size)
  return (
    '<path transform="translate(' +
    x +
    ',' +
    y +
    ') scale(' +
    scale +
    ',1)" fill="' +
    c +
    '" d="' +
    font.getPath(t, -w / 2, 0, size).toPathData(2) +
    '"/>'
  )
}
const path = (d: string, c: string, stroke = 0) =>
  '<path d="' +
  d +
  '" ' +
  (stroke
    ? 'fill="none" stroke="' +
      c +
      '" stroke-width="' +
      stroke +
      '" stroke-linecap="round" stroke-linejoin="round"'
    : 'fill="' + c + '"') +
  '/>'
const circle = (x: number, y: number, r: number, c: string, stroke = 0) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" ' +
  (stroke ? 'fill="none" stroke="' + c + '" stroke-width="' + stroke + '"' : 'fill="' + c + '"') +
  '/>'
const group = (x: number, y: number, scale: number, angle: number, d: string, scaleY = scale) =>
  '<g transform="translate(' +
  x +
  ' ' +
  y +
  ') rotate(' +
  angle +
  ') scale(' +
  scale +
  ' ' +
  scaleY +
  ')">' +
  d +
  '</g>'
const flower = (x: number, y: number, r: number, c = coral, center = yellow, a = 0) =>
  group(
    x,
    y,
    r / 100,
    a,
    repeat(5, (i) =>
      group(0, 0, 1, i * 72, path('M0 -9 C-27 -15 -64 -71 -16 -99 L0 -85 L16 -99 C64 -71 27 -15 0 -9Z', c)),
    ) +
      circle(0, 0, 12, center) +
      repeat(5, (i) => group(0, 0, 1, i * 72 - 12, path('M0 -9L0 -34', center, 3) + circle(0, -34, 5, center))),
  )
const frond = (x: number, y: number, s: number, a: number, c = leaf) =>
  group(x, y, s, a, path('M0 0 Q-76 -32 0 -124 Q76 -32 0 0Z', c) + path('M0 0 L0 -83', jade, 3))
const sprig = (x: number, y: number, s: number, a: number, c: string) =>
  group(
    x,
    y,
    s,
    a,
    path('M0 50Q-10 -34 15 -95', jade, 6) +
      frond(1, 5, 0.7, -62) +
      frond(0, 19, 0.55, 62) +
      flower(11, -95, 70, c, yellow, 11),
  )
const waves = (x: number, y: number, s: number, c: string) =>
  group(
    x,
    y,
    s,
    0,
    repeat(4, (i) =>
      path(
        'M-' + (48 - i * 11) + ' 0 a' + (48 - i * 11) + ' ' + (48 - i * 11) + ' 0 0 1 ' + (96 - i * 22) + ' 0',
        c,
        4,
      ),
    ),
  )
const crest = (c: string) => circle(256, 256, 227, c, 14) + flower(256, 258, 184, c, '#bc5142')
const frame = (c: string) =>
  '<rect x="18" y="18" width="476" height="476" rx="22" fill="none" stroke="' + c + '" stroke-width="5"/>'
const fish = (x: number, y: number, size: number, a: number, c: string) =>
  group(
    x,
    y,
    size,
    a,
    path('M-101 3Q-2 -93 66 -8L106 -30Q92 4 106 28L66 10Q0 88 -101 3Z', c) +
      circle(-62, -6, 6, navy) +
      path('M-31 -26Q-7 -1 -32 28', navy, 6),
  )
function poster(cactus = false) {
  const art = cactus
    ? '<g transform="translate(240 335) scale(1 .76)">' +
      path('M-35 31C-119 -192 -5 -222 41 -105C71 -25 43 30 26 38', leaf) +
      path('M-30 -91 C-175 -98 -105 -243 -74 -212 Q-40 -206 -30 -91', jade) +
      path('M12 -81 C60 -248 165 -118 74 -81 Q48 -74 12 -81', jade) +
      repeat(11, (i) => circle(-49 + (i % 3) * 29 + (i % 2) * 9, -89 + Math.floor(i / 3) * 32, 4, paper)) +
      flower(-88, -217, 54, coral) +
      flower(87, -148, 38, pink) +
      '</g>'
    : path('M241 347Q220 251 268 184', jade, 7) +
      frond(242, 302, 1.32, -60) +
      frond(244, 332, 1.03, 58, jade) +
      frond(282, 226, 0.98, 70) +
      frond(214, 211, 0.94, -32, jade) +
      flower(269, 183, 113, coral, yellow, -20) +
      flower(131, 164, 44, pink) +
      circle(251, 193, 11, paper)
  return (
    ground('#f7deb4') +
    art +
    text(cactus ? '仙人掌' : '山茶花', 250, 444, 37, jade, 1.25) +
    circle(433, 441, 23, coral) +
    text('花', 433, 451, 27, paper)
  )
}
function tag(i: number) {
  return (
    ground('#fff2d7') +
    sprig(240, 283, 1.58, -7, [coral, pink, yellow, '#658faf'][i]) +
    circle(142, 420, 41, yellow) +
    flower(142, 420, 32, paper, yellow) +
    text(['20', '25', '15', '20'][i], 302, 460, 110, jade)
  )
}
const stamp = flower(256, 256, 174, paper, coral)
const fuji =
  ground('#fff1cc') +
  group(
    256,
    238,
    0.31,
    0,
    circle(139, -84, 81, coral) +
      path('M-500 260L-152 143L-38 -98L41 -98L129 75L500 222V467H-500Z', navy) +
      path('M-80 -9L-38 -96H41L90 0L43 -42L37 -23L9 -56L-26 -28L-34 -54Z', paper) +
      path('M-170 171 Q-84 103 -56 27M-106 137L-45 30M84 69L125 133', paper, 6) +
      repeat(4, (i) => waves(-132 + i * 110, 196, 1.39, paper)),
    0.984,
  )
const art: Record<Art, string> = {
  crest: crest(paper),
  seal: circle(256, 256, 226, coral) + text('花', 256, 389, 337, paper),
  mount: fuji,
  spray:
    circle(377, 195, 83, '#ef7251') +
    path('M62 339Q200 119 468 346Q222 289 62 339', '#c8462c') +
    path('M22 391Q160 251 470 372Q222 345 22 391', '#ffb766') +
    flower(166, 197, 82, paper, coral, -14) +
    flower(77, 118, 37, pink, coral, 7) +
    flower(283, 237, 45, '#f59973', coral),
  camellia: poster(),
  prickly: poster(true),
  ying: circle(256, 256, 230, paper, 13) + fish(242, 186, 1.58, -9, paper) + fish(266, 338, 1.52, 170, paper),
  kiri: text('木漏れ日', 256, 353, 213, paper, 0.58),
  open: text('営業中', 256, 364, 245, paper, 0.61),
  nursery: text('園', 256, 214, 195, jade, 1.75) + text('芸', 256, 448, 195, jade, 1.75),
  shop: text('植物と器', 256, 344, 201, jade, 0.56),
  waves:
    ground('#c44e39') +
    repeat(8, (j) => repeat(6, (i) => waves((i - 0.5 * (j % 2)) * 102.4, (j + 1) * 64, 1.056, '#ffcd8d'))),
  rabbit:
    ground('#fbacaa') +
    repeat(12, (i) =>
      group(
        19 + i * 43,
        i === 5 || i === 6 ? 374 : i % 2 ? 189 : 305,
        0.26,
        0,
        flower(0, 0, 37, paper, pink, 11),
        1,
      ),
    ),
  cat:
    ground('#fff4d8') +
    group(145, 290, 0.39, 0, circle(0, 0, 89, '#e59047') + circle(76, -115, 55, '#ce6e38'), 1) +
    group(357, 106, 0.31, 0, circle(0, 0, 120, '#e89552') + circle(29, 159, 34, '#7c4e31'), 1) +
    group(48, 144, 0.3, 0, circle(2, 12, 90, '#604139'), 1),
  stitch:
    ground('#bb503c') +
    frame('#e89054') +
    group(256, 256, 1, 0, group(-192, -192, 0.75, 0, stamp)) +
    repeat(4, (i) =>
      group(
        256,
        256,
        1,
        i * 90,
        path('M-210 -175V-210H-175M-154 -210H154M-189 -163V-189H-163', paper, 6) +
          flower(-171, -170, 22, yellow, coral),
      ),
    ),
  seeds:
    ground('#ffe4b0') +
    frame('#bf5635') +
    text('花の種', 256, 112, 77, jade) +
    sprig(251, 387, 1.38, -10, coral) +
    text('こもれび', 256, 477, 42, jade),
  cathedral:
    ground('#fdf4d1') +
    group(
      257,
      248,
      1,
      0,
      repeat(12, (i) => group(0, 0, 1, 30 * i, circle(0, -195, 7, navy))),
    ) +
    path('M256 118V256L388 300', navy, 18) +
    circle(256, 256, 19, coral),
  leafTag: ground('#fff0ce') + frond(240, 408, 2.65, 20, leaf) + frond(221, 412, 1.55, -44, jade),
  redTag: ground('#fff4d3') + sprig(222, 377, 2.1, -7, coral),
  yellowTag:
    ground('#ffedbb') +
    frame('#bd8943') +
    text('ひまわり', 256, 113, 78, jade) +
    sprig(251, 378, 1.42, 6, yellow) +
    text('花の種', 256, 475, 47, jade),
  blueTag:
    ground('#ffedcb') +
    frame(navy) +
    text('あさがお', 256, 113, 76, jade) +
    sprig(251, 378, 1.4, -8, '#748ab8') +
    text('花の種', 256, 475, 47, jade),
  time: text('10:00 〜 18:00', 256, 330, 163, paper, 0.39),
  menu:
    ground('#2f4c3e') +
    frame('#d2b789') +
    text('今日の花', 256, 119, 79, paper, 1.17) +
    text('桜      さくら', 256, 221, 48, paper) +
    text('椿      つばき', 256, 306, 48, paper) +
    text('菊        きく', 256, 388, 48, paper) +
    flower(416, 432, 56, pink),
  print: repeat(6, (i) => repeat(6, (j) => flower(45 + i * 85, 42 + j * 85, 27, paper, coral, (j % 2) * 35))),
  bird: circle(256, 256, 230, coral) + fish(256, 260, 1.88, -20, paper),
  price0: tag(0),
  price1: tag(1),
  price2: tag(2),
  price3: tag(3),
  plate: text('植物店', 256, 344, 215, paper, 0.61),
  blossomArt:
    ground('#c04837') +
    frame('#f5c988') +
    path(
      'M48 496Q176 399 209 299 Q319 254 397 39 M208 300Q173 214 83 161 M143 408Q319 372 434 292',
      '#5f302a',
      13,
    ) +
    flower(147, 344, 85, paper, coral, 12) +
    flower(359, 125, 104, paper, coral, 16) +
    flower(273, 280, 72, '#ffca94', coral) +
    flower(387, 345, 63, paper, coral) +
    flower(115, 166, 58, paper, coral),
  map:
    ground('#ecddb1') +
    circle(309, 155, 152, '#fab18b') +
    path('M0 372L223 120L270 120L516 391V512H0Z', navy) +
    path('M145 208L223 120H270L353 210L294 175L290 222L242 163L202 200L196 166Z', paper) +
    repeat(6, (i) => waves(115 * i, 419, 1.44, paper)) +
    flower(106, 297, 73, coral),
  letter: text('こもれび', 256, 326, 192, jade, 0.64),
  hana: text('花', 256, 423, 421, paper),
  woodcut:
    ground('#374f4b') +
    repeat(5, (j) => repeat(5, (i) => frond(44 + i * 106, 84 + j * 100, 0.6, i % 2 ? 23 : -23, '#869570'))),
  ticket:
    ground(paper) +
    text('木漏れ日', 256, 89, 73, jade) +
    text('012  348', 256, 181, 55, jade) +
    text('----------', 256, 257, 57, jade) +
    text('¥ 500', 256, 339, 79, jade) +
    flower(256, 422, 48, coral),
}
const parts = tiles.map((k, i) => ({
  left: (i % nTiles) * tile,
  top: Math.floor(i / nTiles) * tile,
  input: Buffer.from('<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">' + art[k] + '</svg>'),
}))
await sharp({ create: { width: nTiles * tile, height: nTiles * tile, channels: 4, background: '#00000000' } })
  .composite(parts)
  .png({ palette: true, colours: 245, dither: 0 })
  .toFile('assets/paper.png')
const glyphs = Object.fromEntries(
  Array.from('木漏れ日園芸').map((letter) => [
    letter,
    font
      .getPath(letter, 0, 0, 100)
      .commands.map((cmd) =>
        Object.fromEntries(
          Object.entries(cmd).map(([key, v]) => [key, typeof v === 'number' ? Math.round(v * 100) / 100 : v]),
        ),
      ),
  ]),
)
writeFileSync('src/world/glyphs.json', JSON.stringify(glyphs))
// Tileable fibre, pore and glaze fields. Store independent scalar fields rather than lit materials.
const N = 512,
  buf = Buffer.alloc(N * N * 4),
  gen = new Seed(4328)
const rand = Array.from({ length: N * N }, () => gen.num(-1, 1))
const ease = (a: number) => a * a * (3 - 2 * a)
function noise(u: number, v: number, w: number, h = w) {
  const x = u * w,
    y = v * h,
    i = Math.floor(x),
    j = Math.floor(y),
    a = ease(x - i),
    b = ease(y - j)
  const at = (p: number, q: number) => rand[(((p % w) + w) % w) + N * (((q % h) + h) % h)]
  return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b)
}
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const u = x / N,
      v = y / N
    let a = 0,
      b = 0
    for (let k = 0; k < 7; k++) {
      a += noise(u, v, 5 * 2 ** k) * 0.52 ** k
      b += noise(v + 0.16, u, 4 * 2 ** k) * 0.78 ** k
    }
    const t = (y * N + x) * 4
    const w = v + 0.039 * noise(u, v, 3, 7) + 0.006 * noise(u, v, 6, 17) + 0.004 * noise(u, v, 5, 48)
    const grain =
      sin(TAU * (w * 32 + noise(u, w, 2, 18))) * 0.29 +
      noise(u, w, 4, 111) * 0.81 +
      noise(u, w, 14, 196) * 0.44 +
      noise(u, w, 4, 18) * 0.47 +
      noise(u, w, 55, 256) * 0.33
    buf[t] = clamp(128 + 97 * a, 0, 255)
    buf[t + 1] = clamp(128 + 70 * b, 0, 255)
    buf[t + 2] = Math.round(gen.num(0, 255))
    buf[t + 3] = clamp(128 + 77 * grain, 1, 255)
  }
await sharp(buf, { raw: { width: N, height: N, channels: 4 } })
  .png()
  .toFile('assets/fields.png')
console.log('36 printed tiles and four surface channels baked.')
