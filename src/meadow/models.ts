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
    kind === 'bunny' ? 0xffe6cf : kind === 'duck' ? 0xfff2d5 : 0xffc238
  oval(p, fur, 0, 0.31, 0, 0.32, 0.3, 0.36)
  oval(p, fur, 0, 0.65, 0.115, 0.308, 0.29, 0.29)
  for (const s of [-1, 1]) {
    oval(p, 0x292230, s * 0.115, 0.674, 0.375, 0.033, 0.046, 0.032)
    oval(p, 0xffffff, s * 0.115, 0.689, 0.402, 0.011, 0.012, 0.011)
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
  return p
}
