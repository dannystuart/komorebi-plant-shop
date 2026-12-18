// The builder, camera and visibility tests all use the same clearances.
// Horizontal coordinates are x. The garden is in the negative z direction.
export const rearZ = -3.43
export const gardenDoor = { left: 2.447, right: 3.302, bottom: 0.054, top: 1.985 }
export const gardenPane = { left: 0.339, right: 1.161, bottom: 1.038, top: 1.936 }
export const hinge = { swing: -1.556, x: gardenDoor.right - 0.012, z: rearZ - 0.041 }
export const rearPanels = [
  [0, gardenPane.left, 0, 2.412],
  [gardenPane.left, gardenPane.right, 0, gardenPane.bottom],
  [gardenPane.left, gardenPane.right, gardenPane.top, 2.412],
  [gardenPane.right, gardenDoor.left, 0, 2.412],
  [gardenDoor.left, gardenDoor.right, gardenDoor.top, 2.412],
  [gardenDoor.right, 3.65, 0, 2.412],
] as const
export const tillCentre = [1.445, 0, -2.415] as const
