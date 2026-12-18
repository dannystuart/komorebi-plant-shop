// A deliberately tiny two-surface experiment, independent of the art.
// White light only points up. The floor can receive it only by reflection.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const dir = '.checks/reflect'
mkdirSync(dir, { recursive: true })
const solver = dir + '/transport'
execFileSync(process.env.CXX || 'c++', [
  '-std=c++17',
  '-Wall',
  '-Wextra',
  '-O3',
  '-ffast-math',
  '-pthread',
  'scripts/transport.cpp',
  '-o',
  solver,
])
const size = 9
function lightTest(ceiling, bounces) {
  const v = [],
    faces = []
  for (let plane = 0; plane < 2; plane++) {
    for (let z = 0; z < size; z++)
      for (let x = 0; x < size; x++) {
        const i = v.length / 10
        v.push(x / 4 - 1, plane, z / 4 - 1, 0, 1 - 2 * plane, 0, ...(plane ? ceiling : [0.84, 0.84, 0.84]), 0)
        if (x && z) faces.push(i, i - 1, i - size, i - 1, i - size - 1, i - size)
      }
  }
  const lamp = new Float32Array([0, 0.31, 0, 0.045, 1, 1, 1, 1, 0, 1, 0, 0])
  const header = new Uint32Array([v.length / 10, faces.length / 3, 1, 3])
  const binary = Buffer.concat(
    [header, new Float32Array(v), new Uint32Array(faces), lamp].map((a) => Buffer.from(a.buffer)),
  )
  writeFileSync(dir + '/input', binary)
  execFileSync(solver, [dir + '/input', dir + '/output', '1024', '2', String(bounces)])
  const result = readFileSync(dir + '/output')
  assert.equal(result.length, 40 * 2 * size * size)
  const centre = Math.floor((size * size) / 2)
  const rgb = (vertex, channel) =>
    Array.from(result.subarray(vertex * 40 + channel, vertex * 40 + channel + 3), (x) => 8 * (x / 255) ** 2)
  return {
    floorDirect: rgb(centre, 19),
    floorLight: rgb(centre, 3),
    ceilingDirect: rgb(centre + size * size, 19),
  }
}

const black = lightTest([0, 0, 0], 6)
const red = lightTest([0.9, 0.06, 0.04], 6)
const blue = lightTest([0.04, 0.06, 0.9], 6)
const one = lightTest([0.9, 0.06, 0.04], 1)
for (const run of [black, red, blue, one]) {
  assert.deepEqual(run.floorDirect, [0, 0, 0])
  assert.deepEqual(run.ceilingDirect, black.ceilingDirect)
  assert(run.ceilingDirect[0] > 0.5)
}
assert.deepEqual(black.floorLight, [0, 0, 0])
assert(red.floorLight[0] > red.floorLight[2] * 10)
assert.deepEqual(red.floorLight, [...blue.floorLight].reverse())
assert(red.floorLight[0] > one.floorLight[0])
console.log('White floor lit only by reflection', { black, red, blue, one })
console.log('Light transport checks passed.')
