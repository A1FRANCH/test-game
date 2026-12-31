import * as T from 'three'
import { tiers, catalog, nests, upgrades, price } from './config'
import { egg, spoon } from './models'
import { pet } from './pets'
import { crackEffect } from './crack'
import { weather } from './drops'
import { meadow, insideZone } from './world'
export type GameSound =
  | 'crack'
  | 'catch'
  | 'hatch'
  | 'chick'
  | 'duck'
  | 'bunny'
  | 'blast'
export function game(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  sound: (s: GameSound) => void,
  recordHit: (big: boolean) => void = () => {},
) {
  meadow(scene)
  const pos = camera.position
  pos.set(0, 1.68, 10.5)
  camera.rotation.set(-0.15, 0, 0, 'YXZ')
  const { hand, slot } = spoon(camera),
    tip = new T.Vector3()
  const crack = crackEffect(camera, () => sound('crack'))
  hand.traverse((o) => o.layers.set(1))
  scene.traverse((o) => {
    if (o instanceof T.Light) o.layers.enable(1)
  })
  const levels = upgrades.map(() => 0),
    seen = new Set<number>()
  const pets: ReturnType<typeof pet>[] = []
  type Job = { id: number; mesh: ReturnType<typeof egg>; remaining: number }
  const jobs: (Job | null)[] = nests.map(() => null)
  let cash = 0,
    carried = -1,
    elapsed = 0,
    payClock = 0,
    nextCall = 4,
    call = 0,
    notice = '',
    until = 0
  const capacity = () => 5 + levels[0],
    income = () => pets.reduce((sum, p) => sum + catalog[p.id][1], 0)
  const hatchSpeed = () => 1 + levels[3] * 0.25
  const reserved = () => jobs.filter(Boolean).length
  function say(text: string) {
    notice = text
    until = elapsed + 2
  }
  function buy(i: number) {
    if (!upgrades[i] || levels[i] >= upgrades[i][3]) return false
    const cost = price(i, levels[i])
    if (cash < cost) return false
    cash -= cost
    levels[i]++
    return true
  }
  function add(id: number, x: number, z: number) {
    const p = pet(scene, id)
    p.model.position.set(x, 0, z)
    p.animate(0)
    pets.push(p)
    seen.add(id)
  }
  add(0, 1.2, 7.2)
  function release(i: number) {
    if (pets[i]) scene.remove(pets.splice(i, 1)[0].model)
  }
  function caught(id: number) {
    carried = id
    slot.visible = true
    const tier = tiers[id >> 1]
    slot.material = eggMaterial[id >> 1]
    sound('catch')
    say(tier[0] + ' egg · Return through the arch')
  }
  const eggMaterial = tiers.map(
    (t) => new T.MeshStandardMaterial({ color: t[3], roughness: 0.29 }),
  )
  function hit(big: boolean) {
    recordHit(big)
    sound('blast')
    carried = -1
    slot.visible = false
    cash = 0
    payClock = 0
    if (big) {
      const best = pets.reduce(
        (a, p, i) => (catalog[p.id][1] > catalog[pets[a].id][1] ? i : a),
        0,
      )
      const lost = pets[best]?.model.name
      release(best)
      say('Super Bomb · Cash reset' + (lost ? ' · Lost ' + lost : ''))
    } else say('Bomb hit · Cash reset · Back to the gate')
    pos.set(0, 1.68, 1.3)
  }
  const fall = weather(scene, camera, caught, hit)
  function nearest() {
    let found = -1,
      min = 2.75
    nests.forEach(([x, z], i) => {
      const d = Math.hypot(pos.x - x, pos.z - z)
      if (i <= levels[5] && !jobs[i] && d < min) {
        found = i
        min = d
      }
    })
    return found
  }
  function interact() {
    if (!hand.visible) return say('Press 1 to equip the spoon')
    if (carried < 0) return say('Catch an egg first')
    if (pets.length + reserved() >= capacity())
      return say('Pen full · Upgrade or release a pet')
    const i = nearest()
    if (i < 0) return say('Move closer to an empty, unlocked nest')
    const [x, z] = nests[i],
      tier = tiers[carried >> 1],
      mesh = egg(scene, tier[3])
    mesh.position.set(x, 0.44, z)
    jobs[i] = { id: carried, mesh, remaining: tier[2] }
    carried = -1
    slot.visible = false
    say('Egg nestled · You can catch another')
  }
  function tick(dt: number) {
    crack.update(dt)
    elapsed += dt
    payClock += dt
    const paid = payClock >= 1 - 1e-9
    if (paid) {
      payClock = Math.max(0, payClock - 1)
      cash += income()
    }
    hand.getWorldPosition(tip)
    const { warning, rareEggs } = fall(
      dt,
      levels[4],
      tip,
      hand.visible && carried < 0,
      0.82 + levels[2] * 0.16,
    )
    jobs.forEach((job, i) => {
      if (!job) return
      job.remaining -= dt * hatchSpeed()
      job.mesh.rotation.z =
        Math.sin(21 * elapsed) *
        0.23 *
        (1 - job.remaining / tiers[job.id >> 1][2]) ** 4
      if (job.remaining > 1e-8) return
      scene.remove(job.mesh)
      jobs[i] = null
      add(job.id, nests[i][0], nests[i][1])
      sound('hatch')
      say(catalog[job.id][0] + ' hatched!')
    })
    pets.forEach((p, i) => {
      const a = 1.1 + elapsed * 0.22 + i * 2.4,
        r = 1.35 + (i % 3) * 0.88,
        v = p.model.position,
        k = 1 - Math.exp(-dt * 2)
      const moving = p.animate(elapsed + i)
      if (!moving) return
      const dx = Math.sin(a) * r - v.x
      const dz = 7.4 + Math.cos(a) * r * 0.83 - v.z
      v.x += dx * k
      v.z += dz * k
      if (dx * dx + dz * dz > 0.00001) {
        const delta = Math.atan2(dx, dz) - p.model.rotation.y
        p.model.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 9))
      }
    })
    if (elapsed >= nextCall && pets.length) {
      const p = pets[call++ % pets.length]
      if (p.model.position.distanceTo(pos) < 8)
        sound(
          p.id === 2
            ? 'duck'
            : [0, 1, 4, 6, 8].includes(p.id)
              ? 'chick'
              : 'bunny',
        )
      nextCall = elapsed + 4.6
    }
    const zone = insideZone(pos.x, pos.z)
    const angle =
      Math.atan2(-pos.x, pos.z - (carried < 0 ? -2 : 3)) + camera.rotation.y
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
      ((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8
    ]
    const guide = !hand.visible
      ? '1 · Equip spoon'
      : carried >= 0
        ? nearest() >= 0
          ? 'E · Place egg'
          : arrow + '  Return to an open nest'
        : zone
          ? 'Line up the spoon · Avoid red rings'
          : arrow + '  Walk through the Catch Zone arch'
    return { warning, rareEggs, paid, guide: elapsed < until ? notice : guide }
  }
  return {
    tick,
    buy,
    release,
    interact,
    dropEgg() {
      if (carried < 0) return
      crack.start(tiers[carried >> 1][3])
      carried = -1
      slot.visible = false
      say('Egg dropped')
    },
    capacity,
    income,
    hatchSpeed,
    reserved,
    levels,
    seen,
    pets,
    jobs,
    toggleSpoon() {
      hand.visible = !hand.visible
    },
    get cash() {
      return cash
    },
    get carried() {
      return carried
    },
    get equipped() {
      return hand.visible
    },
  }
}
