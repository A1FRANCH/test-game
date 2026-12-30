import * as T from 'three'
import { rules, type Animal } from './config'

const materials = new Map<number, T.MeshStandardMaterial>()
const sphere = new T.SphereGeometry(1, 20, 14),
  cube = new T.BoxGeometry()
export function shape(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  color: number | T.Material,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
) {
  if (typeof color === 'number') {
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color }))
    color = materials.get(color)!
  }
  const m = new T.Mesh(geo, color)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
export const oval = (
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => shape(p, sphere, c, x, y, z, w, h, d)
export const box = (
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => shape(p, cube, c, x, y, z, w, h, d)

const shell = sphere.clone()
const vertices = shell.attributes.position
for (let i = 0; i < vertices.count; i++) {
  const k = 1 - 0.16 * vertices.getY(i)
  vertices.setXYZ(
    i,
    vertices.getX(i) * k,
    vertices.getY(i),
    vertices.getZ(i) * k,
  )
}
shell.computeVertexNormals()
export function egg(parent: T.Object3D, color: number) {
  return shape(parent, shell, color, 0, 0, 0, 0.19, 0.26, 0.19)
}
export function spoon(camera: T.Camera) {
  const hand = new T.Group()
  camera.add(hand)
  hand.position.set(0.04, -0.29, -0.93)
  const steel = new T.MeshStandardMaterial({
    color: 0xc8d8e5,
    metalness: 0.38,
    roughness: 0.24,
    side: T.DoubleSide,
  })
  const dish = new T.SphereGeometry(
    1,
    48,
    16,
    0,
    Math.PI * 2,
    Math.PI / 2,
    Math.PI / 2,
  )
  shape(hand, dish, steel, 0, 0, 0, 0.19, 0.068, 0.235)
  shape(
    hand,
    new T.TorusGeometry(0.19, 0.009, 8, 48),
    steel,
    0,
    0,
    0,
    1,
    1.24,
    1,
  ).rotation.x = Math.PI / 2
  const grip = shape(hand, cube, steel, 0.21, -0.034, 0.335, 0.049, 0.022, 0.46)
  grip.rotation.set(0.15, 0.62, 0, 'YXZ')
  oval(hand, 0xd98f61, 0.335, -0.095, 0.5, 0.092, 0.102, 0.115)
  for (let i = 0; i < 4; i++)
    oval(
      hand,
      0xe9a377,
      0.278 + i * 0.024,
      -0.077,
      0.438 + i * 0.032,
      0.034,
      0.052,
      0.033,
    ).rotation.z = 0.5
  oval(hand, 0xf2ab7d, 0.338, -0.022, 0.455, 0.045, 0.039, 0.089).rotation.y =
    0.38
  oval(hand, 0x28505a, 0.423, -0.189, 0.625, 0.117, 0.125, 0.22).rotation.x =
    0.55
  const slots = Array.from({ length: rules.capacity }, (_, i) => {
    const e = egg(hand, rules.shells[0])
    e.scale.multiplyScalar(0.45)
    e.position.set(
      Math.sin(i * 2.094) * 0.103,
      0.083,
      Math.cos(i * 2.094) * 0.103,
    )
    e.visible = false
    return e
  })
  hand.traverse((o) => (o.castShadow = false))
  return { hand, slots }
}
export function pet(scene: T.Scene, kind: Animal) {
  const p = new T.Group()
  scene.add(p)
  const fur =
    kind === 'bunny' ? 0xd4b4ff : kind === 'duck' ? 0x50c4f7 : 0xffcb36
  const cream = 0xfff6df
  const gold = 0xffaf29
  const accent = kind === 'bunny' ? 0x8046df : kind === 'duck' ? 0x174ba3 : 0xef6234
  // Contrasting bib, bright cheeks and a tiny scarf with a gold clasp.
  oval(p, cream, 0, 0.29, 0.22, 0.244, 0.23, 0.165)
  oval(p, accent, 0, 0.466, 0.03, 0.319, 0.085, 0.335)
  oval(p, gold, 0, 0.45, 0.365, 0.055, 0.055, 0.026)
  oval(p, accent, 0.16, 0.355, 0.326, 0.061, 0.14, 0.036).rotation.z = 0.45
  for (const side of [-1, 1]) {
    oval(p, 0xff8f92, side * 0.18, 0.602, 0.344, 0.057, 0.029, 0.027)
    if (kind === 'bunny') {
      oval(p, cream, side * 0.05, 0.55, 0.387, 0.066, 0.053, 0.042)
      oval(p, cream, side * 0.252, 0.3, 0.21, 0.087, 0.12, 0.088)
    }
  }
  if (kind === 'chick') {
    // Three flame-shaped crest feathers.
    for (const i of [-1, 0, 1]) {
      oval(p, i ? gold : 0xff7330, i * 0.083, 0.936, 0.1, 0.055, i ? 0.105 : 0.15, 0.062).rotation.z = -i * 0.46
    }
  } else if (kind === 'duck') {
    // Aviator goggles above the eyes.
    oval(p, 0x263764, 0, 0.818, 0.11, 0.298, 0.054, 0.282)
    for (const side of [-1, 1]) {
      oval(p, gold, side * 0.115, 0.837, 0.327, 0.112, 0.1, 0.058)
      oval(p, 0x153969, side * 0.115, 0.837, 0.359, 0.089, 0.078, 0.049)
      oval(p, 0x74f7ff, side * 0.115 - 0.025, 0.86, 0.405, 0.034, 0.016, 0.009).rotation.z = 0.5
    }
  } else {
    // A jewel crown framed by the long ears.
    oval(p, cream, 0, 0.26, -0.335, 0.14, 0.14, 0.14)
    oval(p, gold, 0, 0.887, 0.265, 0.184, 0.05, 0.107)
    for (const i of [-1, 0, 1]) {
      box(p, gold, i * 0.114, 0.935, 0.274, 0.084, 0.123, 0.066).rotation.z = -i * 0.4
    }
    box(p, 0x7c32e8, 0, 0.963, 0.318, 0.092, 0.092, 0.056).rotation.z = Math.PI / 4
  }
  oval(p, fur, 0, 0.31, 0, 0.32, 0.3, 0.36)
  oval(p, fur, 0, 0.65, 0.115, 0.308, 0.29, 0.29)
  for (const s of [-1, 1]) {
    oval(p, 0x292230, s * 0.115, 0.674, 0.375, 0.043, 0.054, 0.038)
    oval(p, 0xffffff, s * 0.115, 0.691, 0.41, 0.014, 0.015, 0.011)
    oval(
      p,
      kind === 'bunny' ? fur : 0xf98726,
      s * 0.14,
      0.08,
      0.12,
      0.102,
      0.069,
      0.16,
    )
    if (kind === 'bunny') {
      oval(p, fur, s * 0.127, 0.999, 0.108, 0.09, 0.251, 0.085).rotation.z =
        -s * 0.16
      oval(
        p,
        0xff9c9a,
        s * 0.127,
        1.025,
        0.178,
        0.046,
        0.17,
        0.026,
      ).rotation.z = -s * 0.16
    } else oval(p, fur, s * 0.292, 0.33, 0, 0.084, 0.16, 0.224)
  }
  oval(
    p,
    kind === 'bunny' ? 0xd67164 : 0xfa821e,
    0,
    0.573,
    0.4,
    kind === 'duck' ? 0.147 : 0.068,
    0.046,
    kind === 'bunny' ? 0.04 : 0.108,
  )
  p.scale.setScalar(1.18)
  return p
}
