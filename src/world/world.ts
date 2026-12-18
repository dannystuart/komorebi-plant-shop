import { plant } from './botany'
import { tree } from './spring'
import { potStand } from './trades'
import { insideShop } from './interior'
import { Studio, Seed } from './clay'
import { paving, shell, storefront, sideCase, terrace } from './building'
import { cherry, hedge, pavementPlants } from './garden'
import { mascot, hidden } from './friends'
import { compile } from './pack'
import { pottingRoom } from './loft'
export function makeScene(transport = false) {
  const g = new Studio()
  paving(g)
  shell(g)
  // Fixed seeds keep the neighbouring displays intact when a shelf is moved.
  g.rnd = new Seed(657709995)
  storefront(g)
  g.rnd = new Seed(601667460)
  sideCase(g)
  g.rnd = new Seed(3251505987)
  terrace(g)
  g.rnd = new Seed(3904265849)
  pavementPlants(g)
  g.rnd = new Seed(2576854306)
  cherry(g)
  hedge(g)
  mascot(g)
  hidden(g)
  g.rnd = new Seed(1176989233)
  insideShop(g)
  g.rnd = new Seed(2355168098)
  pottingRoom(g)
  // Append new keepsakes so saved plant numbers stay stable.
  g.region('rear', () => {
    tree(g, [3.919, 0.001, -4.487], 1.39, 0.072, 'garden-maple', true)
    potStand(g, [1.291, 0, -4.765], 0.872, 0.483, 0.274)
    tree(g, [1.291, 0.274, -4.765], 0.888, 2.93, 'garden-pine')
  })
  g.region('counter', () => tree(g, [0.723, 1.04, -3.037], 0.487, -0.168, 'sill-pine'))
  g.region('right', () => {
    // Three little pots sit just inside the lip of the cedar sill.
    plant(g, [3.824, 0.805, -0.694], 0.08, 'jade', '#b96238', { space: 'shelf', size: 1.1, profile: 'bowl' })
    plant(g, [3.824, 0.805, -0.903], 0.072, 'lotus', '#ec963d', { space: 'shelf', profile: 'tray' })
    plant(g, [3.824, 0.805, -1.704], 0.074, 'pillar', '#79ae9c', {
      space: 'shelf',
      profile: 'cup',
      size: 1.36,
      flower: '#fb855b',
    })
  })
  return compile(g, transport)
}
