/** A scene-linear RGB OpenEXR, saved without an intermediate display image.
 * The memory used by this path is only allocated on the shutter press.
 * Use half-float pairs in a standard RGBA8 surface so WebGL drivers do not
 * need to support direct reads of a multisampled RGBA16F buffer.
 */
type Capture = (blue: boolean, rgba: Uint8Array<ArrayBuffer>) => void

function header(w: number, h: number) {
  const text = new TextEncoder()
  const bytes: number[] = []
  const name = (s: string) => bytes.push(...text.encode(s), 0)
  const int = (i: number) => bytes.push(i & 255, (i >>> 8) & 255, (i >>> 16) & 255, (i >>> 24) & 255)
  const float = (value: number) => {
    const b = new DataView(new ArrayBuffer(4))
    b.setFloat32(0, value, true)
    bytes.push(...new Uint8Array(b.buffer))
  }
  const attribute = (field: string, type: string, size: number) => {
    name(field)
    name(type)
    int(size)
  }
  int(20000630)
  int(2)
  attribute('channels', 'chlist', 55)
  for (const c of 'BGR') {
    name(c)
    int(1)
    int(0)
    int(1)
    int(1)
  }
  bytes.push(0)
  attribute('compression', 'compression', 1)
  bytes.push(0)
  for (const k of ['dataWindow', 'displayWindow']) {
    attribute(k, 'box2i', 16)
    int(0)
    int(0)
    int(w - 1)
    int(h - 1)
  }
  attribute('lineOrder', 'lineOrder', 1)
  bytes.push(0)
  attribute('pixelAspectRatio', 'float', 4)
  float(1)
  attribute('screenWindowCenter', 'v2f', 8)
  float(0)
  float(0)
  attribute('screenWindowWidth', 'float', 4)
  float(1)
  attribute('chromaticities', 'chromaticities', 32)
  for (const c of [0.64, 0.33, 0.3, 0.6, 0.15, 0.06, 0.3127, 0.329]) float(c)
  const note = text.encode('Komorebi  |  Linear RGB, D65')
  attribute('comments', 'string', note.length)
  bytes.push(...note, 0)
  return new Uint8Array(bytes)
}

export function negative(w: number, h: number, capture: Capture) {
  const start = header(w, h)
  const first = start.length + h * 8
  const stride = w * 6 + 8
  const bytes = new Uint8Array(first + stride * h)
  bytes.set(start)
  const file = new DataView(bytes.buffer)
  for (let y = 0; y < h; y++) {
    const offset = first + y * stride
    file.setUint32(start.length + 8 * y, offset, true)
    file.setInt32(offset, y, true)
    file.setInt32(offset + 4, w * 6, true)
  }
  const pixels = new Uint8Array(w * h * 4)
  // EXR scan lines begin at the top. WebGL begins at the bottom.
  for (const blue of [false, true]) {
    capture(blue, pixels)
    for (let y = 0; y < h; y++) {
      const row = first + y * stride + 8
      let source = (h - 1 - y) * w * 4
      if (blue) {
        for (let x = 0; x < w; x++, source += 4) {
          const b = row + 2 * x
          bytes[b] = pixels[source]
          bytes[b + 1] = pixels[source + 1]
        }
      } else {
        for (let x = 0; x < w; x++, source += 4) {
          const g = row + 2 * (w + x),
            r = g + 2 * w
          bytes[r] = pixels[source]
          bytes[r + 1] = pixels[source + 1]
          bytes[g] = pixels[source + 2]
          bytes[g + 1] = pixels[source + 3]
        }
      }
    }
  }
  return new Blob([bytes], { type: 'image/x-exr' })
}
