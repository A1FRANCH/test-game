import * as T from 'three'
import { rules, rollEgg, type Breed } from './config'
import { egg, pet, spoon } from './models'
import { meadow } from './world'

export type GameSound = 'catch' | 'hatch' | 'cash' | Breed['kind']

export function game(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  playSound?: (event: GameSound) => void,
) {
  meadow(scene)
  camera.position.set(0, 1.68, 5)
  camera.rotation.set(-0.09, 0, 0, 'YXZ')
  const { hand, slots } = spoon(camera)
  const basket: Breed[] = []
  const owned = new Map<Breed, number>()
  let coins = 0, income = 0
  const ring = new T.RingGeometry(0.67, 0.74, 48)
  const gold = new T.MeshBasicMaterial({ color: 0xffdf68, side: T.DoubleSide })
  const mint = new T.MeshBasicMaterial({ color: 0x6cffe2, side: T.DoubleSide })
  const tip = new T.Vector3()
  const nz = rules.nestZ
  let elapsed = 0,
    next = rules.spawnSeconds,
    total = 0,
    notice = '',
    until = 0
  const pets: { model: T.Group; breed: Breed }[] = []
  let nextCall = 0, nextCash = 0, caller = 0
  function toggleSpoon() {
    hand.visible = !hand.visible
    say(hand.visible ? 'Spoon equipped' : 'Spoon stowed · Press 1 to equip')
  }
  const nest: { breed: Breed; mesh: T.Mesh; time: number }[] = []
  const drops: {
    mesh: ReturnType<typeof egg>
    mark: T.Mesh
    breed: Breed
    velocity: number
  }[] = []
  const near = () =>
    Math.hypot(camera.position.x, camera.position.z - nz) < rules.reach
  function say(s: string) {
    notice = s
    until = elapsed + 2
  }
  function spawn(x: number, z: number, y: number) {
    const breed = rollEgg()
    const mesh = egg(scene, breed.color)
    mesh.position.set(x, y, z)
    const mark = new T.Mesh(ring, gold)
    mark.rotation.x = -Math.PI / 2
    mark.position.set(x, 0.035, z)
    scene.add(mark)
    drops.push({ breed, mesh, mark, velocity: 0.55 })
  }
  spawn(0.04, 4, 3.5)
  spawn(2, -2, 4.2)
  spawn(-3, -4, 3)
  function interact() {
    if (!hand.visible) return say('Press 1 to equip your spoon')
    if (!basket.length) return say('Catch an egg on your spoon first')
    if (!near()) return say('Walk closer to the straw nest')
    while (basket.length && nest.length < 7) {
      const breed = basket.pop()!
      const mesh = egg(scene, breed.color)
      nest.push({ breed, mesh, time: 0 })
    }
    slots.forEach((slot, i) => (slot.visible = i < basket.length))
    say(
      basket.length
        ? 'Nest full • Wait for a hatch'
        : 'Eggs tucked in • Watch them hatch!',
    )
  }
  function tick(dt: number) {
    elapsed += dt
    coins += income * dt
    const pos = camera.position
    pos.x = T.MathUtils.clamp(pos.x, -18, 18)
    pos.z = T.MathUtils.clamp(pos.z, -21, 15)
    hand.getWorldPosition(tip)
    if (elapsed >= next) {
      const a = Math.random() * Math.PI * 2
      const x = T.MathUtils.clamp(
        pos.x + Math.sin(a) * 3,
        -rules.fieldWidth / 2,
        rules.fieldWidth / 2,
      )
      const z = T.MathUtils.clamp(pos.z + Math.cos(a) * 3, -8, 11)
      spawn(x, z, 7)
      next = elapsed + rules.spawnSeconds
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const { mesh, mark, breed } = drops[i]
      const p = mesh.position
      const aligned = hand.visible && Math.hypot(p.x - tip.x, p.z - tip.z) < rules.catchRadius
      mark.material = aligned ? mint : gold
      const prev = p.y
      drops[i].velocity += 0.72 * dt
      p.y -= drops[i].velocity * dt
      mesh.rotation.z = 0.15 * Math.sin(elapsed * 3 + i)
      if (
        aligned &&
        basket.length < slots.length &&
        prev >= tip.y - 0.16 &&
        p.y <= tip.y + 0.24
      ) {
        const slot = slots[basket.length]
        slot.material = mesh.material
        slot.visible = true
        basket.push(breed)
        playSound?.('catch')
        say(breed.rarity + ' egg caught • Take it to the nest')
      } else if (p.y > 0.18) continue
      scene.remove(mesh, mark)
      drops.splice(i, 1)
    }
    for (let i = nest.length - 1; i >= 0; i--) {
      const item = nest[i]
      item.time += dt
      item.mesh.position.set(
        0.75 * Math.sin(i * 2.4),
        0.48,
        nz + 0.75 * Math.cos(i * 2.4),
      )
      item.mesh.rotation.z =
        Math.sin(21 * elapsed) * 0.22 * (item.time / rules.hatchSeconds) ** 4
      if (item.time < rules.hatchSeconds) continue
      scene.remove(item.mesh)
      nest.splice(i, 1)
      const { kind, rate, rarity } = item.breed
      owned.set(item.breed, (owned.get(item.breed) ?? 0) + 1)
      if (!income) {
        nextCash = elapsed + 1
        nextCall = elapsed + 2.5
      }
      income += rate
      playSound?.('hatch')
      const friend = pet(scene, kind)
      friend.position.copy(item.mesh.position)
      pets.push({ model: friend, breed: item.breed })
      if (pets.length > 12) scene.remove(pets.shift()!.model)
      total++
      say(rarity + ' ' + kind + ' hatched!  +' + rate + ' coins/s')
    }
    if (income && elapsed >= nextCash) {
      playSound?.('cash')
      nextCash = elapsed + 5
    }
    if (pets.length && elapsed >= nextCall) {
      const local = pets.filter(({ model }) => model.position.distanceTo(pos) < 8)
      if (local.length) {
        playSound?.(local[caller++ % local.length].breed.kind)
        nextCall = elapsed + 3.8 + Math.random() * 1.4
      } else nextCall = elapsed + 0.5
    }
    pets.forEach(({ model: p }, i) => {
      const a = i * 2.4 + elapsed * 0.13,
        r = 2.25 + (i % 3) * 0.68
      const t = 1 - Math.exp(-dt * 2)
      p.position.x += (Math.sin(a) * r - p.position.x) * t
      p.position.z += (nz + Math.cos(a) * r - p.position.z) * t
      p.position.y = 0.04 * Math.abs(Math.sin(elapsed * 5 + i))
      p.rotation.y = Math.atan2(pos.x - p.position.x, pos.z - p.position.z)
    })
    const target = basket.length ? nz : 0
    const angle = Math.atan2(-pos.x, pos.z - target) + camera.rotation.y
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
      ((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8
    ]
    const distance = Math.round(Math.hypot(pos.x, pos.z - target))
    const guide = basket.length
      ? near()
        ? 'Press E to place eggs'
        : arrow + '  Nest · ' + distance + ' m'
      : near() && nest.length
        ? 'Hatching in ' + Math.ceil(rules.hatchSeconds - nest[0].time) + 's'
        : pos.z < -8 || Math.abs(pos.x) > 10
          ? arrow + '  Meadow · ' + distance + ' m'
          : 'Line up the spoon with a gold ring'
    return {
      equipped: hand.visible,
      count: basket.length,
      total,
      coins: Math.floor(coins),
      income,
      guide: elapsed < until ? notice : hand.visible ? guide : 'Press 1 to equip your spoon',
    }
  }
  return { tick, interact, owned, pets, toggleSpoon }
}
