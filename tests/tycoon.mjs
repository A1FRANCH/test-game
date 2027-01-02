import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Scene, PerspectiveCamera } from 'three'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const load = (name) => server.ssrLoadModule('/src/meadow/' + name + '.ts')
const random = Math.random
try {
  const { game } = await load('game')
  const { eggSpot } = await load('drops')
  for (const [x, z] of [
    [-8, -15],
    [8, -1],
    [0, -5],
  ]) {
    const occupied = []
    for (let i = 0; i < 8; i++) {
      const p = eggSpot(x, z, occupied)
      assert(p && Math.abs(p.x) <= 8 && p.z >= -15 && p.z <= -1)
      assert(occupied.every((q) => Math.hypot(p.x - q.x, p.z - q.z) >= 1.65))
      occupied.push(p)
    }
    occupied.shift()
    assert.deepEqual(eggSpot(x, z, occupied), { x, z })
  }
  console.log('PASS repeated egg positions and reuse after landing')
  const { pet } = await load('pets')
  const { walkable } = await load('world')
  const { catalog, tiers, rollEgg, price, odds, dropKind, velocity, upgrades } =
    await load('config')
  assert.deepEqual(odds(0), [47.5, 27, 15, 8, 1.5, 0.75, 0.25])
  assert(odds(8)[6] > odds(0)[6])
  assert.deepEqual(velocity, { egg: -4.2, bomb: -5.8, super: -8.5 })
  assert.equal(
    dropKind(() => 0.22),
    'egg',
  )
  assert.equal(
    dropKind(() => 0.01),
    'bomb',
  )
  assert.equal(
    dropKind(() => 0.009),
    'super',
  )
  for (let i = 0; i < 14; i++) {
    const tier = i >> 1,
      sequence = [
        (odds(0)
          .slice(0, tier)
          .reduce((a, b) => a + b, 0) +
          0.001) /
          100,
        [0.55, 0.6, 0.65, 0.65, 0.7, 0.7, 0.75][tier] - (i % 2 ? 0 : 0.00001),
      ]
    assert.equal(
      rollEgg(0, () => sequence.shift()),
      i,
    )
    const p = pet(new Scene(), i)
    if (i === 3) {
      p.animate(0.4)
      assert(p.model.position.y > 1)
      assert.equal(p.animate(1), false)
      assert.equal(p.model.position.y, 0)
    }
    if ([1, 2, 6, 8, 10, 12].includes(i)) {
      for (let j = 0; j < 100; j++) {
        p.animate(j / 10)
        assert(p.model.position.y > 0.6)
      }
    }
    p.animate(1)
    assert(p.model.children.length > 3)
    assert.equal(p.model.name, catalog[i][0])
    if (i === 10) assert.equal(p.model.position.y, 2.65)
  }
  assert.deepEqual(
    tiers.map((t) => t[2]),
    [4, 7, 12, 18, 25, 35, 50].map((t) => t / 1.75),
  )
  assert.deepEqual(
    upgrades.map((u) => u[3]),
    [5, 5, 5, 5, 5, 3],
  )
  assert.equal(price(0, 1), 11138)
  assert.deepEqual(
    catalog.map((p) => p[1]),
    [1, 5, 10, 20, 30, 50, 100, 200, 350, 500, 1000, 2000, 10000, 15000],
  )
  assert(walkable(0, 2))
  assert(!walkable(4, 2))
  assert(!walkable(6, 8))
  assert(!walkable(1.65, 5))
  console.log('PASS 14 species, odds, limits, boundaries and models')
  const scene = new Scene(),
    cam = new PerspectiveCamera()
  scene.add(cam)
  const events = []
  const { bombHistory } = await load('bombHistory')
  const memory = new Map()
  const storage = {
    getItem: (k) => memory.get(k),
    setItem: (k, v) => memory.set(k, v),
  }
  const log = bombHistory(storage)
  assert.deepEqual(log.hits, [0, 0])
  const g = game(scene, cam, (e) => events.push(e), log.record)
  assert.equal(g.hatchSpeed(), 0.2)
  assert.deepEqual(
    upgrades.map((_, i) => price(i, 0)),
    [2475, 413, 660, 990, 1650, 3300],
  )
  assert.equal(g.income(), 1)
  assert.equal(g.capacity(), 5)
  assert(!g.buy(1))
  assert.equal(g.cash, 0)
  Math.random = () => 0.4
  for (let j = 0; j < 6000; j++) g.tick(1)
  assert.equal(g.cash, 6000)
  assert(g.buy(5))
  assert(g.buy(3))
  assert(g.buy(1))
  assert.equal(g.cash, 1297)
  assert.equal(g.hatchSpeed(), 0.25)
  const frames = (n) => {
    let s
    for (let j = 0; j < n; j++) s = g.tick(0.05)
    return s
  }
  function catchOne() {
    cam.position.set(0, 1.68, -6)
    for (let j = 0; j < 65 && g.carried < 0; j++) {
      // Follow the oldest active landing ring with the spoon.
      const ring = scene.children.find(
        (m) => m.geometry?.type === 'RingGeometry' && m.position.y === 0.092,
      )
      if (ring)
        cam.position.set(
          ring.position.x - 0.04,
          1.68,
          Math.min(-1, ring.position.z + 0.93),
        )
      g.tick(0.05)
    }
    assert.equal(g.carried, 0)
  }
  function place(x) {
    cam.position.set(x, 1.68, 6.1)
    g.interact()
  }
  catchOne()
  g.dropEgg()
  const shell = cam.getObjectByName('Dropped shell')
  assert(shell.visible)
  frames(6)
  assert(shell.children[0].position.x < 0)
  assert.equal(events.filter((e) => e === 'crack').length, 1)
  frames(11)
  assert(!shell.visible)
  assert.equal(g.carried, -1)
  assert.equal(g.reserved(), 0)
  catchOne()
  g.toggleSpoon()
  g.dropEgg()
  g.dropEgg()
  assert.equal(g.carried, -1)
  assert.equal(g.equipped, false)
  g.toggleSpoon()
  catchOne()
  place(-1.65)
  assert.equal(g.reserved(), 1)
  catchOne()
  place(1.65)
  assert.equal(g.reserved(), 2)
  frames(65)
  assert.equal(g.reserved(), 2)
  const copy = game(new Scene(), new PerspectiveCamera(), () => {})
  copy.restore(JSON.parse(JSON.stringify(g.snapshot())))
  assert.deepEqual(copy.snapshot(), g.snapshot())
  frames(185)
  assert.equal(g.pets.length, 3)
  assert.equal(g.income(), 3)
  catchOne()
  place(-1.65)
  catchOne()
  place(1.65)
  frames(185)
  assert.equal(g.pets.length, 5)
  catchOne()
  place(-1.65)
  assert.equal(g.reserved(), 0)
  assert.equal(g.carried, 0)
  for (let j = 0; j < 300; j++) g.tick(1)
  assert(g.buy(0))
  assert.equal(g.capacity(), 6)
  place(-1.65)
  frames(185)
  assert.equal(g.pets.length, 6)
  console.log(
    'PASS purchases, simultaneous nests, slot reservations and five-pet limit',
  )
  // A higher earner must be removed even when it isn't first in the pen.
  g.pets[3].id = 13
  Math.random = () => 0.0001
  cam.position.set(0, 1.68, -6)
  assert(g.tick(0.05).warning || frames(12).warning)
  frames(81)
  assert.equal(g.pets.length, 5)
  assert(g.cash < 12)
  assert(!g.pets.some((p) => p.id === 13))
  assert(events.includes('blast'))
  assert(events.includes('hatch'))
  assert(!events.includes('cash'))
  assert.deepEqual(log.hits, [0, 1])
  frames(90)
  assert.deepEqual(log.hits, [0, 1])
  Math.random = () => 0.18
  const normalCam = new PerspectiveCamera(),
    normal = game(new Scene(), normalCam, () => {}, log.record)
  normalCam.position.set(-8, 1.68, -15)
  for (let j = 0; j < 60; j++) {
    normal.tick(0.05)
    if (log.hits[0]) {
      assert.equal(normal.cash, 0)
      break
    }
  }
  assert(normal.cash < 4)
  assert.equal(normal.pets.length, 1)
  assert.deepEqual(log.hits, [1, 1])
  const { Box3, Vector3, OrthographicCamera } = await import('three')
  const { frameHatch } = await load('portrait')
  for (let id = 0; id < catalog.length; id++) {
    const { model } = pet(new Scene(), id)
    model.scale.setScalar(1)
    const cam = new OrthographicCamera(-1, 1, 1, -1, 0.01, 10)
    frameHatch(model, id, cam)
    cam.updateMatrixWorld()
    const bounds = new Box3().setFromObject(model, true)
    for (const point of [bounds.min, bounds.max]) {
      point.project(cam)
      assert(
        point.toArray().every((v) => Math.abs(v) < 1),
        catalog[id][0],
      )
    }
    if (id === 10)
      assert.equal(
        model.getObjectByName('Dragon tail').geometry.type,
        'TubeGeometry',
      )
  }
  console.log(
    'PASS full-body framing for all 14 hatch portraits and continuous dragon tail',
  )
  const { weather } = await load('drops')
  function makeRain() {
    const scene = new Scene()
    const fall = weather(
      scene,
      new PerspectiveCamera(),
      () => {},
      () => {},
    )
    return () => fall(0.5, 0, new Vector3(), false, 1)
  }
  for (const [x, z, expected] of [
    [8.7, -15.6, true],
    [-8.7, -0.9, true],
    [0, 0.1, false],
  ]) {
    const area = new Scene(),
      viewer = new PerspectiveCamera(),
      hits = []
    const fall = weather(
      area,
      viewer,
      () => {},
      (big) => hits.push(big),
    )
    viewer.position.set(0, 1.68, -8)
    Math.random = () => 0.001
    fall(0.5, 0, new Vector3(), false, 1)
    const floor = area.getObjectByName('Super Bomb danger zone')
    assert(floor.visible)
    const giant = area.getObjectByName('Super Bomb')
    assert.equal(giant.position.x, 0)
    assert.equal(giant.position.z, -8)
    assert.equal(giant.scale.x, 9)
    const bounds = new Box3().setFromObject(floor)
    assert.equal(bounds.min.x, -9)
    assert.equal(bounds.max.x, 9)
    assert.equal(bounds.min.z, -16)
    assert.equal(bounds.max.z, 0)
    viewer.position.set(x, 1.68, z)
    Math.random = () => 0.4
    for (let i = 0; i < 7; i++) fall(0.5, 0, new Vector3(), false, 1)
    assert.deepEqual(hits, expected ? [true] : [])
    assert(floor.visible)
    fall(0.5, 0, new Vector3(), false, 1)
    assert(!floor.visible)
  }
  console.log('PASS shell split, crack audio event, corner hits and safe exit')
  const { rewardBook, quests } = await load('rewards')
  let day = 'today',
    wallet = 0
  const ledger = rewardBook(
    new Set([0, 1]),
    (n) => (wallet += n),
    () => day,
  )
  assert.deepEqual(
    quests.map((q) => [q.key, q.goal, q.bonus]),
    [
      ['catch', 5, 1000],
      ['hatch', 10, 25000],
      ['sell', 25, 1000000],
    ],
  )
  const previous = rewardBook(
    new Set(),
    () => assert.fail('Duplicate reward'),
    () => day,
  )
  previous.restore({
    day,
    counts: [4, 2, 1],
    paid: [false, false, true],
    discoveries: [],
  })
  assert.deepEqual(previous.snapshot().counts, [4, 2, 25])
  assert.equal(previous.collect(2), 0)
  assert.equal(previous.status(2).claimed, true)
  assert.equal(ledger.discover(11), 0)
  assert.equal(ledger.discover(0), 20)
  assert.equal(ledger.discover(0), 0)
  for (const [i, q] of quests.entries()) {
    assert.equal(ledger.collect(i), 0)
    for (let j = 1; j < q.goal; j++) ledger.record(q.key)
    assert.equal(ledger.collect(i), 0)
    ledger.record(q.key)
    assert.equal(ledger.status(i).count, q.goal)
    assert.equal(ledger.collect(i), q.bonus)
    ledger.restore(JSON.parse(JSON.stringify(ledger.snapshot())))
    assert.equal(ledger.collect(i), 0)
  }
  assert.equal(wallet, 1026020)
  day = 'tomorrow'
  ledger.refresh()
  assert.equal(ledger.discover(0), 0)
  quests.forEach((_, i) =>
    assert.deepEqual(ledger.status(i), { count: 0, claimed: false }),
  )
  console.log('PASS reward claims, save round trip and daily reset')
  const pen = new Scene(),
    view = new PerspectiveCamera(),
    sale = game(pen, view, () => {})
  assert(!sale.placePet())
  assert.equal(sale.held, undefined)
  const legacy = sale.snapshot()
  delete legacy.rewards
  legacy.levels[1] = 8
  legacy.cash = 1000000
  sale.restore({
    ...legacy,
    levels: [7, 8, 6, 6, 8, 3],
    ids: Array(12).fill(0),
  })
  assert.deepEqual(sale.levels, [5, 5, 5, 5, 5, 3])
  sale.restore(sale.snapshot())
  assert.equal(sale.pets.length, 12)
  sale.restore(legacy)
  assert.equal(sale.levels[1], 5)
  assert.equal(sale.buy(1), false)
  sale.restore({ ...legacy, cash: 0, carried: 12 })
  view.position.set(0, 1.68, 7.5)
  assert(!sale.takePet({ id: 0 }))
  assert.equal(sale.held, undefined)
  view.position.set(0, 1.68, 10.5)
  assert(sale.takePet(sale.pets[0]))
  assert(!sale.takePet(sale.pets[0]))
  assert.equal(sale.carried, 12)
  assert.equal(sale.equipped, false)
  assert(sale.petEquipped)
  assert(
    view.getObjectByName('Left hand') && view.getObjectByName('Right hand'),
  )
  assert(pen.getObjectByName('Pet stand'))
  assert(!walkable(3.8, 4.05))
  assert.equal(sale.income(), 0)
  const carriedChick = view.getObjectByName('Cube Chick')
  assert(carriedChick)
  const chickHeight = new Box3()
    .setFromObject(carriedChick, true)
    .getSize(new Vector3()).y
  assert(Math.abs(chickHeight - 0.474 * 5) < 0.001)
  sale.interact()
  assert.equal(sale.cash, 0)
  sale.restore(sale.snapshot())
  assert.equal(sale.held.id, 0)
  assert(sale.placePet())
  assert.equal(sale.carried, 12)
  assert.equal(sale.income(), 1)
  assert(sale.takePet(sale.pets[0]))
  view.position.set(3, 1.68, 5.2)
  assert(walkable(3, 5.2))
  sale.togglePetSlot()
  assert(!sale.petEquipped && !sale.equipped)
  assert(!sale.placePet())
  sale.interact()
  assert.equal(sale.cash, 0)
  sale.togglePetSlot()
  assert(sale.petEquipped)
  sale.toggleSpoon()
  assert(sale.equipped && !sale.petEquipped)
  sale.restore(sale.snapshot())
  assert(sale.equipped && !sale.petEquipped)
  assert.equal(sale.carried, 12)
  sale.togglePetSlot()
  sale.restore(sale.snapshot())
  assert(sale.petEquipped && !sale.equipped)
  assert.equal(sale.interact(), 'tom')
  assert.equal(sale.cash, 0)
  const offered = sale.held
  sale.togglePetSlot()
  assert(!sale.confirmSale(offered))
  sale.togglePetSlot()
  assert(sale.confirmSale(offered))
  assert(!sale.confirmSale(offered))
  assert.equal(sale.cash, 30)
  assert.equal(sale.rewards.status(2).count, 1)
  const restoredSale = game(new Scene(), new PerspectiveCamera(), () => {})
  restoredSale.restore(sale.snapshot())
  assert.equal(restoredSale.rewards.collect(2), 0)
  for (let i = 1; i < quests[2].goal; i++) restoredSale.rewards.record('sell')
  assert.equal(restoredSale.rewards.collect(2), 1000000)
  assert.equal(restoredSale.rewards.discover(0), 20)
  restoredSale.restore(restoredSale.snapshot())
  assert.equal(restoredSale.cash, 1000050)
  assert.equal(restoredSale.rewards.collect(2), 0)
  assert.equal(restoredSale.rewards.discover(0), 0)
  assert(pen.getObjectByName('Tom handoff'))
  assert.equal(sale.carried, 12)
  assert.equal(sale.equipped, true)
  assert.equal(sale.pets.length, 0)
  Math.random = () => 0.999
  for (let i = 0; i < 6; i++) sale.tick(0.5)
  assert(!pen.getObjectByName('Tom handoff'))
  const marker = pen.children.find(
    (m) => m.geometry?.type === 'RingGeometry' && m.position.y === 0.092,
  )
  assert(marker.material.vertexColors)
  assert(new Set(marker.geometry.attributes.color.array).size > 10)
  console.log(
    'PASS rainbow ring, upgrade migration, inventory pickup and simultaneous egg carry',
  )
  const cracked = pen.getObjectByName('Cracked egg')
  assert(cracked)
  assert(cracked.children[2].material.vertexColors)
  sale.tick(1)
  assert.equal(cracked.parent, null)
  console.log(
    'PASS save and restore, buyer range, sale, rainbow and shell cleanup',
  )
  const nursery = new Scene(),
    tw = game(nursery, new PerspectiveCamera(), () => {})
  const seed = tw.snapshot()
  seed.levels[5] = 1
  seed.jobs[0] = { id: 3, remaining: 0.001 }
  seed.jobs[1] = { id: 3, remaining: 0.001 }
  tw.restore(seed)
  const first = tw.tick(0.05).hatch
  assert.equal(first.id, 3)
  assert(first.fresh)
  assert(nursery.getObjectByName('Tom hatch').visible)
  let second
  for (let j = 0; j < 63; j++) second = tw.tick(0.05).hatch ?? second
  assert.equal(second.id, 3)
  assert(!second.fresh)
  for (let j = 0; j < 65; j++) tw.tick(0.05)
  assert(!nursery.getObjectByName('Tom hatch').visible)
  console.log(
    'PASS Tom confirmation, concurrent hatches, first discovery and counter animation',
  )
  const steady = makeRain()
  Math.random = () => 0.98
  for (let i = 1; i <= 5; i++)
    assert.equal(steady().rareEggs.length, Math.min(i, 4))
  const storm = makeRain()
  Math.random = () => 0.001
  assert(storm().warning)
  Math.random = () => 0.98
  for (let i = 1; i <= 7; i++) {
    const frame = storm()
    assert.equal(frame.warning, i < 7)
    assert.deepEqual(frame.rareEggs, [])
  }
  assert.deepEqual(storm().rareEggs, [4])
  console.log('PASS 20% fewer eggs, evacuation pause and restart')
  const bird = pet(new Scene(), 1)
  for (let i = 0; i < 60; i++) {
    bird.animate(i / 60)
    const size = new Box3()
      .setFromObject(bird.model, true)
      .getSize(new Vector3())
    assert(
      size.x < 1.6 && size.y < 1.2 && size.z < 1.2,
      size.toArray().join(','),
    )
  }
  for (const [r, t] of [
    [0.94, 0],
    [0.9749, 0],
    [0.98, 4],
    [0.995, 5],
    [0.999, 6],
  ]) {
    Math.random = () => r
    const sim = game(new Scene(), new PerspectiveCamera(), () => {})
    assert.deepEqual(sim.tick(0.05).rareEggs, t ? [t] : [])
    Math.random = () => 0.4
    for (let j = 0; j < 60; j++) sim.tick(0.05)
    assert.deepEqual(sim.tick(0.05).rareEggs, [])
  }
  console.log('PASS sparrow dimensions and all rare egg alerts')
  assert.deepEqual(bombHistory(storage).hits, [1, 1])
  const blocked = bombHistory({
    getItem() {
      throw Error('blocked')
    },
  })
  blocked.record(false)
  assert.equal(blocked.persistent, false)
  assert.deepEqual(blocked.hits, [1, 0])
  const other = game(new Scene(), new PerspectiveCamera(), () => {})
  const cam2 = new PerspectiveCamera()
  cam2.position.x = 5
  const another = game(new Scene(), cam2, () => {})
  cam2.position.set(-4, 1.68, 8)
  for (let i = 0; i < 100; i++) {
    other.tick(0.05)
    another.tick(0.05)
  }
  assert.equal(other.pets[0].model.rotation.y, another.pets[0].model.rotation.y)
  console.log('PASS movement, both bomb counts, storage, no hits outside zone')
  console.log('PASS evacuation, loss, cash reset and sound events')
} finally {
  Math.random = random
  await server.close()
}
