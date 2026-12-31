import * as T from 'three'
import { superRadius, bomb, egg, rainbow, oval } from './models'
import { dropKind, rollEgg, tiers, velocity } from './config'
import { insideZone } from './world'
const fragment = new T.SphereGeometry(1, 10, 8, 0, Math.PI)
const shades = new T.Float32BufferAttribute(
  new Float32Array(fragment.attributes.position.count * 3),
  3,
)
for (let i = 0; i < shades.count; i++) {
  const c = new T.Color().setHSL(
    (1 - fragment.attributes.position.getY(i)) * 0.46,
    1,
    0.55,
  )
  shades.setXYZ(i, c.r, c.g, c.b)
}
fragment.setAttribute('color', shades)
const shells = tiers.map((t, i) =>
  i === 6
    ? rainbow
    : new T.MeshStandardMaterial({ color: t[3], side: T.DoubleSide }),
)
function shatter(scene: T.Scene, x: number, z: number, tier: number) {
  const root = new T.Group()
  root.name = 'Cracked egg'
  root.position.set(x, 0.09, z)
  scene.add(root)
  oval(root, 0xfff8de, 0, 0.01, 0, 0.42, 0.028, 0.32)
  oval(root, 0xffa900, 0, 0.05, 0, 0.17, 0.09, 0.16)
  const pieces = Array.from({ length: 10 }, (_, i) => {
    const m = new T.Mesh(fragment, shells[tier])
    root.add(m)
    const a = i < 2 ? i * Math.PI : i * Math.PI * 0.75
    const size = i < 2 ? 0.24 : 0.05
    m.scale.set(size, size * 1.3, size)
    return { m, a, size }
  })
  let age = 0
  return (dt: number) => {
    age += dt
    const t = Math.min(1, age / 0.6)
    for (const { m, a, size } of pieces) {
      const r = 0.12 + t * (1.4 - size * 3)
      m.position.set(
        Math.sin(a) * r,
        size + 1.65 * t * (1 - t),
        Math.cos(a) * r,
      )
      m.rotation.set(t * (size > 0.1 ? 2 : 6), a, t)
    }
    root.scale.setScalar(Math.min(1, Math.max(0, (0.88 - age) * 4)))
    if (age >= 0.88) scene.remove(root)
    return age < 0.88
  }
}
const ring = new T.RingGeometry(0.89, 1, 48),
  column = new T.CylinderGeometry(0.05, 0.13, 1, 12)
const light = (color: number, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
  })
const spectrum = ring.clone()
const vertices = spectrum.attributes.position
const colors = new T.Float32BufferAttribute(
  new Float32Array(vertices.count * 3),
  3,
)
for (let i = 0; i < vertices.count; i++) {
  const hue =
    Math.atan2(vertices.getY(i), vertices.getX(i)) / (2 * Math.PI) + 0.5
  const c = new T.Color().setHSL(hue, 1, 0.5)
  colors.setXYZ(i, c.r, c.g, c.b)
}
spectrum.setAttribute('color', colors)
const rainbowRing = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
const ready = light(0x00ffcd),
  danger = light(0xff2712),
  beam = light(0xffffff, 0.38),
  red = light(0xff2600, 0.56)
const marks = tiers.map((t) => light(t[3])),
  blast = new T.SphereGeometry(1, 18, 12),
  fire = light(0xff7024, 0.55)
// Keep the preferred drop when possible, even on clamped edges.
export function eggSpot(
  x: number,
  z: number,
  occupied: readonly { x: number; z: number }[],
) {
  const clear = (a: number, b: number) =>
    occupied.every((p) => Math.hypot(p.x - a, p.z - b) >= 1.65)
  if (clear(x, z)) return { x, z }
  let best: { x: number; z: number } | undefined,
    distance = Infinity
  for (let a = -8; a <= 8; a += 2)
    for (let b = -15; b <= -1; b += 2) {
      const d = Math.hypot(x - a, z - b)
      if (d < distance && clear(a, b)) {
        distance = d
        best = { x: a, z: b }
      }
    }
  return best
}
export function weather(
  scene: T.Scene,
  camera: T.Camera,
  catchEgg: (id: number) => void,
  hit: (big: boolean) => void,
) {
  const pos = camera.position
  let cracks: ReturnType<typeof shatter>[] = []
  const flashes: { mesh: T.Mesh; age: number; radius: number }[] = []
  const drops: NonNullable<ReturnType<typeof spawn>>[] = []
  let next = 0,
    time = 0
  const floor = new T.Mesh(new T.PlaneGeometry(18, 16), light(0xff2615))
  floor.name = 'Super Bomb danger zone'
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0.085, -8)
  floor.visible = false
  scene.add(floor)
  let blastTime = 0
  let eggRolls = 0
  function spawn(luck: number) {
    const kind = dropKind()
    // Skip one in five egg opportunities without changing bomb rolls.
    if (
      kind === 'egg' &&
      (drops.some((d) => d.kind === 'super') || ++eggRolls % 5 === 0)
    )
      return
    const big = kind === 'super',
      id = kind === 'egg' ? rollEgg(luck) : -1,
      tier = Math.floor(id / 2)
    const hazard = id < 0 ? bomb(scene, big) : null
    const mesh = hazard?.group ?? egg(scene, tiers[tier][3])
    if (id >= 0) mesh.scale.multiplyScalar(1.43)
    const close = insideZone(pos.x, pos.z) && Math.random() < 0.68
    const preferredX = close
      ? T.MathUtils.clamp(pos.x + Math.random() * 6 - 3, -8, 8)
      : Math.random() * 16 - 8
    const preferredZ = close
      ? T.MathUtils.clamp(pos.z + Math.random() * 6 - 3, -15, -1)
      : -1 - Math.random() * 14
    const spot = big
      ? floor.position
      : id < 0
        ? { x: preferredX, z: preferredZ }
        : eggSpot(
            preferredX,
            preferredZ,
            drops.filter((d) => d.id >= 0).map((d) => d.mesh.position),
          )
    if (!spot) {
      scene.remove(mesh)
      return
    }
    const { x, z } = spot
    mesh.position.set(x, big ? 34 + superRadius : 12, z)
    const mark = new T.Mesh(
        tier === 6 ? spectrum : ring,
        tier === 6 ? rainbowRing : id >= 0 ? marks[tier] : danger,
      ),
      trail = new T.Mesh(column, id >= 0 ? beam : red)
    mark.position.set(x, 0.092, z)
    mark.rotation.x = -Math.PI / 2
    scene.add(mark, trail)
    return { kind, id, mesh, mark, trail, glow: hazard?.glow } as const
  }
  return (
    dt: number,
    luck: number,
    tip: T.Vector3,
    canCatch: boolean,
    radius: number,
  ) => {
    time += dt
    cracks = cracks.filter((update) => update(dt))
    blastTime = Math.max(0, blastTime - dt)
    next -= dt
    if (next <= 0) {
      const drop = spawn(luck)
      if (drop) drops.push(drop)
      next = 0.5
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]
      f.age += dt
      f.mesh.scale.setScalar(
        f.radius * Math.sin(Math.PI * Math.min(1, f.age / 0.35)),
      )
      if (f.age >= 0.35) {
        scene.remove(f.mesh)
        flashes.splice(i, 1)
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const { kind, id, mesh, mark, trail, glow } = drops[i],
        p = mesh.position,
        prev = p.y,
        big = kind === 'super'
      p.y += velocity[kind] * dt
      mesh.rotation.z = 0.15 * Math.sin(time * 3 + i)
      glow?.scale.setScalar(0.16 + 0.06 * Math.sin(32 * time))
      trail.position.set(p.x, p.y + 3, p.z)
      trail.scale.y = 6
      const zone = insideZone(pos.x, pos.z)
      if (kind === 'egg') {
        const aligned =
          zone && canCatch && Math.hypot(p.x - tip.x, p.z - tip.z) < radius
        if (id >= 12) {
          mark.rotation.z = time * 1.7
          mark.scale.setScalar(
            radius * (aligned ? 1.1 + 0.06 * Math.sin(time * 12) : 1),
          )
        } else {
          mark.material = aligned ? ready : marks[Math.floor(id / 2)]
          mark.scale.setScalar(radius)
        }
        if (aligned && prev >= tip.y - 0.16 && p.y <= tip.y + 0.22) {
          catchEgg(id)
          canCatch = false
        } else if (p.y > 0.4) continue
        else cracks.push(shatter(scene, p.x, p.z, id >> 1))
      } else {
        const range = Math.hypot(pos.x - p.x, pos.z - p.z)
        mark.visible = !big
        mark.scale.setScalar(2 * (1 + 0.05 * Math.sin(time * 12)))
        if (
          big
            ? p.y > superRadius + 1e-8
            : p.y > 0.32 && !(zone && range < 0.78 && p.y <= pos.y + 0.28)
        )
          continue
        if (big) blastTime = 0.45
        const flash = new T.Mesh(blast, fire)
        flash.position.copy(p)
        scene.add(flash)
        flashes.push({ mesh: flash, age: 0, radius: big ? 5 : 2 })
        if (zone && (big || range < 2)) {
          hit(big)
          canCatch = false
        }
      }
      scene.remove(mesh, mark, trail)
      drops.splice(i, 1)
    }
    const rareEggs = drops
      .filter((d) => d.id >= 8)
      .map((d) => d.id >> 1)
      .sort((a, b) => b - a)
    const warning = drops.some((d) => d.kind === 'super')
    floor.visible = warning || blastTime > 0
    floor.material.color.setHex(blastTime > 0 ? 0xffae36 : 0xff1406)
    floor.material.opacity =
      blastTime > 0
        ? 0.95 * (blastTime / 0.45)
        : 0.56 + 0.2 * Math.sin(time * 6)
    return { warning, rareEggs }
  }
}
