import { gzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const path = process.env.BAKE_DIR || '.checks/bake'
const closed = readFileSync(path + '/light.bin'),
  open = readFileSync(path + '/light-open.bin')
assert.equal(open.length, closed.length)
const n = closed.length / 40
// Compare energy after the square-root transfer. Ignore only changes below
// the threshold in all sources. The ordinary closed map stays lossless.
const changed: number[] = []
for (let j = 0; j < n; j++) {
  const i = j * 40
  for (let c = 0; c < 40; c++) {
    const a = closed[i + c],
      b = open[i + c]
    const delta = c === 15 ? Math.abs(a - b) : Math.abs(a * a - b * b) / 255
    if (delta > 1.35) {
      changed.push(j)
      break
    }
  }
}
function save(name: string, bytes: Buffer) {
  const encoded = gzipSync(bytes, { level: 7 })
  writeFileSync('assets/' + name + '.gz', encoded)
  console.log(name, (encoded.length / 1048576).toFixed(2) + ' MiB compressed')
}
const channels = Buffer.alloc(closed.length)
for (let i = 0; i < 40; i++) for (let j = 0; j < n; j++) channels[i * n + j] = closed[j * 40 + i]
save('glow', channels)

// Sorted vertex indices plus the signed byte differences, channel first.
// Storing differences keeps the second solve small in the standalone file.
const m = changed.length
const patch = Buffer.alloc(8 + 44 * m)
patch.writeUInt32LE(n, 0)
patch.writeUInt32LE(m, 4)
for (let j = 0; j < m; j++) {
  const vertex = changed[j]
  patch.writeUInt32LE(vertex, 8 + 4 * j)
  for (let k = 0; k < 40; k++) {
    const v = vertex * 40 + k
    patch[8 + (4 + k) * m + j] = open[v] - closed[v]
  }
}
console.log('Door changes', m, 'of', n, 'vertices')
save('garden', patch)
