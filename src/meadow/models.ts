import { tiers } from './config'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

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
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.43 }),
      )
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

export const rounded = new RoundedBoxGeometry(1, 1, 1, 4, 0.22)
const shell = new T.SphereGeometry(1, 14, 16)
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
const hues = new T.Float32BufferAttribute(
  new Float32Array(vertices.count * 3),
  3,
)
for (let i = 0; i < vertices.count; i++) {
  const c = new T.Color().setHSL((1 - vertices.getY(i)) * 0.46, 1, 0.55)
  hues.setXYZ(i, c.r, c.g, c.b)
}
shell.setAttribute('color', hues)
export const rainbow = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.25,
  side: T.DoubleSide,
})
export function egg(parent: T.Object3D, color: number) {
  return shape(
    parent,
    shell,
    color === tiers[6][3] ? rainbow : color,
    0,
    0,
    0,
    0.19,
    0.26,
    0.19,
  )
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
  const handle = new T.CylinderGeometry(0.034, 0.019, 0.49, 18)
  handle.rotateX(Math.PI / 2)
  const grip = shape(hand, handle, steel, 0.21, -0.034, 0.335, 1, 0.52, 1)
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
  const slot = egg(hand, 0xffffff)
  slot.scale.multiplyScalar(0.62)
  slot.position.set(0, 0.115, 0)
  slot.visible = false
  hand.traverse((o) => (o.castShadow = false))
  return { hand, slot }
}
const body = new T.SphereGeometry(1, 16, 16),
  cap = new T.CylinderGeometry(0.095, 0.115, 0.15, 16)
const chrome = new T.MeshStandardMaterial({
  color: 0xb6aa90,
  metalness: 0.62,
  roughness: 0.26,
})
const spark = new T.MeshBasicMaterial({ color: 0xffeb52 })
const halos = [0xffb021, 0xff2214].map(
  (color) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
)
export const superScale = 9
export const superRadius = 0.34 * superScale
export function bomb(scene: T.Scene, big: boolean) {
  const group = new T.Group()
  scene.add(group)
  shape(group, body, big ? 0xb81c10 : 0x242b38, 0, 0, 0, 0.34, 0.34, 0.34)
  shape(group, cap, chrome, 0, 0.35, 0)
  box(group, 0x70503b, 0.04, 0.49, 0, 0.04, 0.19, 0.04).rotation.z = -0.48
  shape(group, body, spark, 0.09, 0.59, 0, 0.064, 0.064, 0.064)
  const glow = shape(group, body, halos[Number(big)], 0.09, 0.59, 0)
  glow.castShadow = false
  if (big) {
    group.name = 'Super Bomb'
    group.scale.setScalar(superScale)
  }
  return { group, glow }
}
