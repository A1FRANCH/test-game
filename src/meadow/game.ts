import * as T from 'three'
import { rewardBook } from './rewards'
import { tiers, catalog, nests, upgrades, price } from './config'
import { egg, spoon, rainbow, oval } from './models'
import { pet } from './pets'
import { crackEffect } from './crack'
import { weather } from './drops'
import { meadow, insideZone, buyer, trader } from './world'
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
  const tom = trader(scene)
  const hatches: { id: number; fresh: boolean; model: T.Group }[] = []
  let celebration = 0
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
  let held: (typeof pets)[number] | undefined

  const nearBuyer = () => Math.hypot(pos.x - buyer.x, pos.z - buyer.z) < 2.2
  const rewards = rewardBook(seen, (amount) => {
    cash += amount
  })
  const offer = () => (held ? catalog[held.id][1] * 30 : 0)
  const passenger = new T.Group()
  camera.add(passenger)
  passenger.position.set(0, -0.465, -0.95)
  passenger.visible = false
  const grip = new T.Group()
  passenger.add(grip)
  for (const side of [-1, 1]) {
    const palm = new T.Group()
    palm.name = side < 0 ? 'Left hand' : 'Right hand'
    palm.position.x = side * 0.106
    passenger.add(palm)
    const skin = 0xe4a475
    const sleeve = oval(
      palm,
      0x16695d,
      side * 0.127,
      -0.126,
      0.203,
      0.087,
      0.082,
      0.27,
    )
    sleeve.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      new T.Vector3(side * 0.57, -0.54, 1).normalize(),
    )
    oval(
      palm,
      0xffbd43,
      side * 0.049,
      -0.053,
      0.067,
      0.087,
      0.072,
      0.05,
    ).rotation.y = side * 0.45
    oval(palm, skin, 0, -0.032, -0.003, 0.101, 0.059, 0.121).rotation.z =
      side * 0.27
    for (let j = 0; j < 4; j++) {
      const finger = oval(
        palm,
        skin,
        side * (0.064 - j * 0.039),
        0.007,
        -0.083,
        0.022,
        0.029,
        0.076 - j * 0.004,
      )
      finger.rotation.x = 0.57
    }
    oval(
      palm,
      skin,
      side * 0.049,
      0.034,
      0.048,
      0.034,
      0.088,
      0.035,
    ).rotation.z = -side * 0.29
  }
  passenger.traverse((o) => o.layers.set(1))
  function equip(which: 0 | 1 | 2) {
    hand.visible = which === 1
    passenger.visible = which === 2 && !!held
    until = 0
  }
  function togglePetSlot() {
    if (!held) return say('Face a pet and press T to pick it up')
    equip(passenger.visible ? 0 : 2)
  }
  // Choose by facing direction on the ground so flying pets are reachable too.
  function targetPet() {
    if (held) return -1
    let best = -1,
      score = Infinity
    const yaw = camera.rotation.y
    pets.forEach((p, i) => {
      const dx = p.model.position.x - pos.x,
        dz = p.model.position.z - pos.z,
        d = Math.hypot(dx, dz)
      const forward = -dx * Math.sin(yaw) - dz * Math.cos(yaw)
      if (d > 2.5 || (d > 0.45 && forward < 0.68 * d)) return
      const rank = d - forward + 0.12 * d
      if (rank < score) {
        best = i
        score = rank
      }
    })
    return best
  }
  function togglePet() {
    const i = targetPet()
    if (!held && i < 0) return say('Move closer and face a pet · T Pick up')
    pickup(i)
  }
  function pickup(i: number) {
    if (held) {
      grip.clear()
      if (passenger.visible) equip(1)
      held.model.visible = true
      held = undefined
      until = 0
      return
    }
    if (!pets[i]) return
    held = pets[i]
    const miniature = held.model.clone()
    miniature.rotation.set(0, 0.14, 0)
    miniature.position.set(0, 0, 0)
    miniature.scale.setScalar(1)
    const bounds = new T.Box3().setFromObject(miniature, true)
    const size = bounds.getSize(new T.Vector3())
    const fit = Math.min(0.474 / size.y, 0.948 / size.x, 0.798 / size.z)
    // Enlarge compact pets and back the grip away enough to keep faces in view.
    const small = held.height <= 1.25 || size.y * fit < 0.34
    const scale = fit * (small ? 2.5 : 1)
    passenger.position.set(0, small ? -0.68 : -0.465, small ? -1.57 : -0.95)
    passenger.children.slice(1).forEach((palm) => {
      palm.scale.setScalar(small ? 1.6 : 1)
      palm.position.x = Math.sign(palm.position.x) * (small ? 0.19 : 0.106)
    })
    miniature.scale.setScalar(scale)
    miniature.position.y = -bounds.min.y * scale + 0.012
    miniature.traverse((o) => o.layers.set(1))
    grip.add(miniature)
    equip(2)
    held.model.visible = false

    until = 0
  }
  const capacity = () => 5 + levels[0],
    income = () =>
      pets.reduce((sum, p) => sum + (p === held ? 0 : catalog[p.id][1]), 0)
  // Keep saved nest progress in the same units while slowing incubation.
  const hatchSpeed = () => (1 + levels[3] * 0.25) / 5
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
    return p
  }
  add(0, 1.2, 7.2)
  function removePet(i: number) {
    if (held && pets[i] === held) pickup(i)
    if (pets[i]) scene.remove(pets.splice(i, 1)[0].model)
  }
  function caught(id: number) {
    carried = id
    slot.visible = true
    const tier = tiers[id >> 1]
    slot.material = eggMaterial[id >> 1]
    rewards.record('catch')
    sound('catch')
    say(tier[0] + ' egg · Return through the arch')
  }
  const eggMaterial = tiers.map((t, i) =>
    i === 6
      ? rainbow
      : new T.MeshStandardMaterial({ color: t[3], roughness: 0.29 }),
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
      removePet(best)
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
  const handoffs = new Set<(dt: number) => void>()
  const counter = new T.Vector3(buyer.x, 1.2, buyer.z)
  function confirmSale(pet: (typeof pets)[number]) {
    if (held !== pet || !passenger.visible || !nearBuyer()) return false
    const amount = offer(),
      i = pets.indexOf(held)
    removePet(i)
    cash += amount
    rewards.record('sell')
    const copy = pet.model.clone()
    copy.visible = true
    copy.name = 'Tom handoff'
    scene.add(copy)
    const from = new T.Vector3(0, -0.37, -0.95)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    let age = 0
    const normal = copy.scale.x
    const animate = (dt: number) => {
      age += dt
      const u = Math.min(1, age / 0.88)
      copy.position.copy(from).lerp(counter, u)
      copy.position.y += 0.72 * Math.sin(Math.PI * u)
      copy.rotation.set(
        0,
        camera.rotation.y + u * Math.PI * 2,
        Math.sin(Math.PI * u) * 0.18,
      )
      copy.scale.setScalar(
        normal * (0.45 + 0.2 * Math.sin(Math.PI * u)) * (1 - u ** 5),
      )
      if (u === 1) {
        scene.remove(copy)
        handoffs.delete(animate)
      }
    }
    animate(0)
    handoffs.add(animate)
    say('Sold for $' + amount.toLocaleString('en-US'))
    return true
  }
  const canTalk = () =>
    nearBuyer() && !(hand.visible && carried >= 0 && nearest() >= 0)
  function interact() {
    if (canTalk()) return 'tom'
    if (passenger.visible) return say('Take your pet to Tom · 1 Spoon')
    if (!hand.visible) return say('Press 1 to equip the spoon')
    if (carried < 0) return say('Catch an egg first')
    if (pets.length + reserved() >= capacity())
      return say('Pen full · Upgrade or sell a pet')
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
    for (const animate of handoffs) animate(dt)
    passenger.rotation.z = 0.04 * Math.sin(elapsed * 3)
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
      const fresh = !seen.has(job.id)
      const baby = add(job.id, nests[i][0], nests[i][1])
      hatches.push({ id: job.id, fresh, model: baby.model })
      rewards.record('hatch')
      sound('hatch')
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
    const target = pets[targetPet()]
    celebration -= dt
    const hatch = celebration <= 0 ? hatches.shift() : undefined
    if (hatch) {
      celebration = 3
      tom.start(hatch.model)
    }
    tom.animate(dt)
    const guide = canTalk()
      ? 'E · Talk to Tom'
      : held && passenger.visible
        ? 'Take ' + held.model.name + ' to Tom · T Return'
        : target
          ? 'T · Pick up ' +
            target.model.name +
            (carried >= 0 && nearest() >= 0 ? ' · E Place egg' : '')
          : !hand.visible
            ? '1 · Equip spoon'
            : carried >= 0
              ? nearest() >= 0
                ? 'E · Place egg'
                : arrow + '  Return to an open nest'
              : zone
                ? 'Line up the spoon · Avoid red rings'
                : arrow + '  Walk through the Catch Zone arch'
    return {
      warning,
      rareEggs,
      hatch,
      paid,
      target,
      guide: elapsed < until ? notice : guide,
    }
  }
  function snapshot() {
    return {
      cash,
      levels: [...levels],
      activeSlot: passenger.visible ? 2 : hand.visible ? 1 : 0,
      ids: pets.map((p) => p.id),
      held: held ? pets.indexOf(held) : -1,
      carried,
      jobs: jobs.map((j) => j && { id: j.id, remaining: j.remaining }),
      seen: [...seen],
      rewards: rewards.snapshot(),
    }
  }
  return {
    rewards,
    tick,
    buy,
    togglePet,
    togglePetSlot,
    get petEquipped() {
      return passenger.visible
    },
    offer,
    nearBuyer,
    get held() {
      return held
    },
    snapshot,
    restore(data: ReturnType<typeof snapshot>) {
      // Migrate the previous eight-level speed limit without losing saved progress.
      if (
        Number.isInteger(data.levels[1]) &&
        data.levels[1] > upgrades[1][3] &&
        data.levels[1] <= 8
      )
        data = {
          ...data,
          levels: data.levels.map((level, i) =>
            i === 1 ? upgrades[1][3] : level,
          ),
        }
      const valid = (id: number) => Number.isInteger(id) && !!catalog[id]
      if (
        !Number.isSafeInteger(data.cash) ||
        data.cash < 0 ||
        data.levels.length !== levels.length ||
        !data.levels.every(
          (l, i) => Number.isInteger(l) && l >= 0 && l <= upgrades[i][3],
        ) ||
        !data.ids.every(valid) ||
        !data.seen.every(valid) ||
        data.jobs.length !== jobs.length ||
        !data.jobs.every(
          (j, i) =>
            j === null ||
            (i <= data.levels[5] &&
              valid(j.id) &&
              Number.isFinite(j.remaining) &&
              j.remaining > 0 &&
              j.remaining <= tiers[j.id >> 1][2]),
        ) ||
        data.ids.length + data.jobs.filter(Boolean).length >
          5 + data.levels[0] ||
        (data.carried !== -1 && !valid(data.carried)) ||
        !Number.isInteger(data.held) ||
        data.held < -1 ||
        data.held >= data.ids.length
      )
        throw Error('Invalid save')
      while (pets.length) removePet(0)
      cash = data.cash
      rewards.restore(data.rewards)
      levels.splice(0, levels.length, ...data.levels)
      data.ids.forEach((id, i) =>
        add(id, Math.sin(i * 2.4) * 2, 7 + Math.cos(i * 2.4) * 2),
      )
      data.seen.forEach((id) => seen.add(id))
      carried = data.carried
      slot.visible = carried >= 0
      if (slot.visible) slot.material = eggMaterial[carried >> 1]
      if (data.held >= 0) pickup(data.held)
      equip(data.activeSlot === 0 ? 0 : data.activeSlot === 2 && held ? 2 : 1)
      data.jobs.forEach((j, i) => {
        const old = jobs[i]
        if (old) scene.remove(old.mesh)
        jobs[i] = null
        if (!j) return
        const mesh = egg(scene, tiers[j.id >> 1][3])
        mesh.position.set(nests[i][0], 0.44, nests[i][1])
        jobs[i] = { ...j, mesh }
      })
    },
    interact,
    confirmSale,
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
      equip(hand.visible ? 0 : 1)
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
