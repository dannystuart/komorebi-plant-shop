import { writeFileSync, mkdirSync } from 'node:fs'
import { Matrix4, Vector3 } from 'three'
import { hinge } from '../src/world/plan'
import { makeScene } from '../src/world/world'
import { report, transportMesh } from '../src/world/pack'
const loc = process.env.BAKE_DIR || '.checks/bake'
mkdirSync(loc, { recursive: true })
console.time('Modelling')
const scene = makeScene(true)
console.log(report(scene))
console.timeEnd('Modelling')
const data = transportMesh(scene)
function write(name: string) {
  writeFileSync(loc + '/' + name + '.bin', Buffer.concat(data.map((d) => Buffer.from(d.buffer))))
}
write('model')

// Preserve the vertex and triangle ordering. Only the timber leaf, metalwork
// and glass turn, using the runtime pivot and angle for the open solve.
const door = scene.things.find((t) => t.kind === 'gardenDoor')!
const matrix = new Matrix4()
  .makeTranslation(hinge.x, 0, hinge.z)
  .multiply(new Matrix4().makeRotationY(hinge.swing))
  .multiply(new Matrix4().makeTranslation(-hinge.x, 0, -hinge.z))
const v = new Vector3()
const vertices = data[1]
for (const s of scene.sections) {
  for (let i = 0; i < s.n; i++) {
    if (s.action[i] !== door.id) continue
    const start = (s.begin + i) * 10
    v.fromArray(vertices, start).applyMatrix4(matrix).toArray(vertices, start)
    v.fromArray(vertices, start + 3)
      .transformDirection(matrix)
      .toArray(vertices, start + 3)
  }
}
write('model-open')
