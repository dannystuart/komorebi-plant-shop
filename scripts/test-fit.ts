// Exercise the actual vertices instead of checking a bounding box around
// a whole plant. A lily can reach AROUND a corner without entering a wall.
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { makeScene } from '../src/world/world'
import { Surface, V } from '../src/world/clay'
import { hinge, gardenDoor, gardenPane, rearZ } from '../src/world/plan'
import { Reactions } from '../src/engine/motion'
import { Director, stops, type Stop } from '../src/engine/camera'
import type { Painter } from '../src/engine/renderer'

const model = makeScene()
const cast = new Reactions({
  model,
  pose: { image: { data: new Float32Array(16 * model.things.length) } },
} as unknown as Painter)
const parts = model.sections.flatMap((s) =>
  s.ranges.map((r) => ({
    r,
    s,
    b: new Box3(V(r.min), V(r.max)),
    surface: s.color[4 * r.first + 3] as Surface,
  })),
)
const staticParts = parts.filter(
  ({ s, r, b }) => !r.id && (r.solid || s.region === 'glass') && b.max.distanceToSquared(b.min) > 0.01,
)
const plants = model.things.filter((t) => ['plant', 'bonsai', 'watering', 'special'].includes(t.kind))
const tests = plants
  .filter((t) => {
    const [x, y, z] = t.anchor
    return t.key !== 'rooftop' && !(x < 0.1 && y < 1 && z > -0.4)
  })
  .map((t) => {
    const children = parts.filter((o) => o.r.id === t.id || model.things[o.r.id].parent === t.id)
    const region = new Box3()
    for (const child of children) region.union(child.b)
    region.expandByScalar(0.45)
    return { t, children, neighbours: staticParts.filter((o) => o.b.intersectsBox(region)) }
  })
const floor = parts.filter((p) => p.s.region === 'building' && p.b.max.y > 1.01)
const glass = parts.filter((p) => p.s.region === 'glass')
assert(
  glass.some(
    (p) =>
      Math.abs(p.b.getCenter(new Vector3()).x - (gardenPane.left + gardenPane.right) / 2) < 0.001 &&
      Math.abs(p.b.max.z - rearZ) < 0.05,
  ),
)
const door = cast.get('garden-door')
assert.equal(model.things.filter((t) => t.kind === 'gardenDoor').length, 1)
assert(glass.some((p) => p.r.id === door.id))
for (const part of floor) {
  for (const opening of [gardenPane, gardenDoor]) {
    const strip = new Box3(
      new Vector3(opening.left + 0.01, opening.bottom + 0.01, rearZ + 0.033),
      new Vector3(opening.right - 0.01, opening.top - 0.01, rearZ + 0.113),
    )
    assert(!strip.intersectsBox(part.b), 'Rear wall obstructs an opening')
  }
}
// The film sees the cut lettering at very shallow angles. Even one
// collinear triangle can produce a stray highlight at a single pixel.
const letters = parts.filter(
  ({ r, surface }) => model.things[r.id].key === 'sign-letters' && surface === Surface.Milk,
)
assert.equal(letters.length, 4)
for (const { s, r } of letters) {
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  assert(r.end > r.start)
  for (let i = r.start; i < r.end; i += 3) {
    a.fromArray(s.position, 3 * s.index[i])
    b.fromArray(s.position, 3 * s.index[i + 1]).sub(a)
    c.fromArray(s.position, 3 * s.index[i + 2]).sub(a)
    assert(b.cross(c).length() >= 2e-9, 'Collapsed face on the front sign')
  }
}
const stamps = parts.filter((p) => p.surface === Surface.PaintedLantern || p.surface === Surface.CrestLantern)
assert.equal(stamps.length, 2)
for (const { r, s } of stamps) {
  // One continuous printed surface per lantern. A second flat card or a
  // protruding sphere would be able to pierce the ridged paper.
  assert.equal(model.things[r.id].kind, 'lantern')
  assert.equal(
    parts.filter((p) => p.r.id === r.id && p.surface !== Surface.Iron && p.surface !== Surface.Brass).length,
    1,
  )
  assert(s.uv.subarray(2 * r.first, 2 * r.last).some((x) => Math.abs(x) > 500))
}
let last = 0
const v = new Vector3(),
  moved = new Box3()
const checked = new Set<string>()
const frames = [0, ...Array.from({ length: 52 }, (_, i) => (i + 1) * 0.023), 1.66, 2.04, 3.5, 4.91, 5.5, 6.42]
for (const time of frames) {
  if (!time) {
    for (const { t } of tests) cast.trigger(t)
    for (const { r } of stamps) cast.trigger(model.things[r.id])
    cast.trigger(door)
  }
  cast.update(time - last, 0)
  last = time
  for (const { t, children, neighbours } of tests) {
    for (const { s, r, b } of children) {
      const mat = cast.matrices[r.id]
      moved.copy(b).applyMatrix4(mat)
      for (const { s: wall, b: box } of neighbours) {
        if (!moved.intersectsBox(box)) continue
        const l = box.min,
          h = box.max
        const allowance = wall.region === 'glass' ? 0.0003 : 0.002
        for (let i = r.first; i < r.last; i++) {
          v.fromArray(s.position, i * 3).applyMatrix4(mat)
          if (
            v.x > l.x + allowance &&
            v.x < h.x - allowance &&
            v.z > l.z + allowance &&
            v.z < h.z - allowance &&
            v.y > l.y + allowance &&
            v.y < h.y - allowance
          ) {
            checked.add(
              t.name +
                ' (' +
                t.key +
                ') intersects ' +
                wall.region +
                ' ' +
                l.toArray().map((a) => a.toFixed(3)) +
                ' at ' +
                time.toFixed(3),
            )
            break
          }
        }
      }
    }
  }
  for (const { s, r } of stamps) {
    const threshold = model.things[r.id].key === 'terrace-lamp' ? 3.645 : 0.038
    for (let i = r.first; i < r.last; i++) {
      v.fromArray(s.position, i * 3).applyMatrix4(cast.matrices[r.id])
      assert((threshold > 1 ? v.x : v.z) > threshold, 'Moving lantern struck the wall or sign')
    }
  }
}
assert.deepEqual([...checked].slice(0, 5), [])
assert(Math.abs(cast.gardenSwing - 1) < 0.00001)
assert(Math.abs(cast.matrices[door.id].elements[0] - Math.cos(hinge.swing)) < 0.00001)
console.log(
  tests.length,
  'plants and shop items, both lanterns and the shared rear openings,',
  frames.length,
  'poses.',
)

// Check walking and step-aside behaviour at a low as well as a high frame rate.
function stopAt(stop: Stop) {
  const d = new Director()
  d.inside = true
  d.stop = stop
  d.walk = { ...stops[stop] }
  d.seek = { ...d.walk }
  d.resize(1420, 896)
  return d
}
for (const hz of [24, 60, 120]) {
  const dt = 1 / hz
  const d = stopAt('garden')
  d.seek.turn = d.walk.turn = Math.PI
  d.keys.add('KeyW')
  function walk(seconds: number) {
    for (let i = 0; i < Math.floor(hz * seconds); i++) d.update(dt)
  }
  walk(2)
  assert(d.cam.position.z < -4.4, 'Walked into the swing of a shut door')
  d.gardenClear = true
  walk(1.01)
  assert(Math.abs(d.cam.position.z - rearZ) < 0.19, 'Could not walk through open door')
  let shut = false
  d.clearDoor(() => {
    shut = true
    d.gardenClear = false
  })
  walk(1.3)
  assert(shut && (d.cam.position.z < -4.45 || d.cam.position.z > -3.13), 'Door shut on visitor')
  for (const stop of ['entrance', 'plants', 'pots', 'till', 'window'] as const) {
    const v = stopAt(stop)
    for (const dest of ['garden', stop] as const) {
      v.go(dest)
      let steps = 0,
        through = 0
      while (v.travel && steps < 4 * hz) {
        v.update(dt)
        const { x, z } = v.cam.position
        steps++
        if (Math.abs(z - rearZ) < 0.14) {
          through++
          assert(x > gardenDoor.left + 0.108 && x < gardenDoor.right - 0.119, 'Missed the garden door')
        }
        if (z < -2.03 && z > -2.333) assert(x > 2.241 && x < 2.619, 'Walked through the counter')
      }
      assert(through > 1 && v.stop === dest, stop + ' to ' + dest)
    }
  }
}
console.log('Both directions from every ground-floor stop at 24, 60 and 120 Hz.')

// Check the sign approach as well as crossing the open sliding door. The
// camera needs clearance under the parasol and along the whole path.
const deckParts = parts.filter(
  ({ s, b }) =>
    ['terrace', 'loft', 'glass'].includes(s.region) && b.max.y > 2.92 && b.max.z > -2.78 && b.max.x > 1.82,
)
const crew = new Reactions({
  model,
  pose: { image: { data: new Float32Array(16 * model.things.length) } },
} as unknown as Painter)
assert.equal(model.things.filter((t) => t.key.endsWith('-maple')).length, 2)
assert.equal(model.things.filter((t) => t.key.endsWith('-pine')).length, 2)
let closest = Infinity
for (const hz of [24, 60, 120]) {
  for (const start of ['outside', 'studio', 'balcony'] as const) {
    const d = start === 'outside' ? new Director() : stopAt(start)
    const next = start === 'balcony' ? 'studio' : 'balcony'
    d.go(next)
    let through = 0,
      steps = 0
    while (d.travel && steps < 4 * hz) {
      d.update(1 / hz)
      crew.update(1 / hz, d.lens.part, d.lens.loft)
      const eye = d.cam.position
      steps++
      if (Math.abs(eye.z + 1.856) < 0.12) {
        through++
        assert(eye.x > 2.15 && eye.x < 2.46 && eye.y < 4.1, 'Missed balcony door')
      }
      if (eye.z > 0.4) continue
      for (const { r, b } of deckParts) {
        const distance = (r.id ? moved.copy(b).applyMatrix4(crew.matrices[r.id]) : b).distanceToPoint(eye)
        closest = Math.min(distance, closest)
        assert(distance > 0.04, 'Balcony path hit ' + model.things[r.id].key + ' at ' + eye.toArray().join(','))
      }
    }
    assert(d.stop === next && steps > 0 && (start === 'outside' || through > 1), start + ' to ' + next)
  }
}
console.log('Balcony approach and both directions through the sash passed. Nearest surface', closest.toFixed(3))
