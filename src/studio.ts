import { PerspectiveCamera, Vector3 } from 'three'
import { makeScene } from './world/world'
import { Painter, resources } from './engine/renderer'
import { report } from './world/pack'
import { Director, type Stop } from './engine/camera'
import { Reactions } from './engine/motion'
import { Breeze } from './engine/petals'
import { Showcase } from './engine/showcase'
const canvas = document.createElement('canvas')
document.body.appendChild(canvas)
canvas.style.cssText = 'width:100%;height:100dvh;display:block'
const lib = resources()
const scene = makeScene()
console.log(report(scene))
const renderer = new Painter(canvas, scene, await lib)
const cam = new PerspectiveCamera(32, innerWidth / innerHeight, 0.05, 200)
const scale = Math.min(devicePixelRatio, 1.75)
renderer.resize(innerWidth, innerHeight, scale)
function place(
  eye = [-52.8, 20.25, 49.98],
  target = [1.53, 2.25, -1.74],
  fov = 6.38,
  hour = 14.65,
  inside = 0,
) {
  cam.fov = fov
  cam.position.fromArray(eye)
  cam.near = Math.max(0.017, cam.position.length() - 10)
  cam.lookAt(new Vector3().fromArray(target))
  cam.updateProjectionMatrix()
  renderer.setSun(hour, inside)
  renderer.render(cam, 0)
}
place()
Object.assign(window, { place, renderer, ready: true, cam })
const rig = new Director()
rig.resize(innerWidth, innerHeight)
function view(time: number, stop?: Stop, hr = 15.75) {
  rig.travel = undefined
  rig.inside = false
  rig.reset()
  rig.update(1)
  rig.enter(stop)
  if (rig.travel !== undefined) rig.update(time)
  if (time > 2.45) rig.update(3.6)
  cast.gardenOpen = stop === 'garden'
  cast.gardenSwing = Number(cast.gardenOpen)
  cast.update(0, rig.lens.part, rig.lens.loft)
  renderer.setSun(hr, rig.lens.inside)
  renderer.render(rig.cam, time)
}
Object.assign(window, { view, rig })
const cast = new Reactions(renderer)
rig.openGarden = () => {
  cast.gardenOpen = true
}
function probe(key: string, t: number, mode = 'ext') {
  if (mode === 'int') view(3, 'till')
  if (mode === 'ext') view(0)
  if (mode === 'door') view(t)
  if (key) cast.trigger(cast.get(key))
  cast.update(t, rig.lens.part)
  if (key == 'cherry') breeze.shake()
  if (key == 'sumi') breeze.celebrate(new Vector3(3.567, 1.063, 2.439), rig.cam)
  breeze.update(t, rig.cam, rig.lens.inside, renderer.params.uDay.value)
  renderer.render(rig.cam, t)
}
Object.assign(window, { probe, cast })
const breeze = new Breeze(renderer)
Object.assign(window, { breeze })
const booth = new Showcase(renderer)
function inspect(key: string, plain = false) {
  booth.show(cast.get(key))
  booth.update(1, innerWidth, innerHeight, plain)
  renderer.render(booth.camera, 0)
}
Object.assign(window, { booth, inspect })
