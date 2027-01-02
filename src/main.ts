import './style.css'
import { quests } from './meadow/rewards'
import { bombHistory } from './meadow/bombHistory'
import { Vector3 } from 'three'
import { viewport } from './core/viewport'
import { firstPerson } from './core/firstPerson'
import { game } from './meadow/game'
import { portrait } from './meadow/portrait'
import { buyer, walkable } from './meadow/world'
import {
  tiers,
  catalog,
  nests,
  upgrades,
  price,
  money,
  odds,
  split,
} from './meadow/config'
import { enableAudio, playSound, music } from './audio'
const el = (id: string) => document.getElementById(id)!
const canvas = document.querySelector('canvas')!,
  menu = document.querySelector('main')!,
  dialog = document.querySelector('dialog')!
function text(id: string, s: string) {
  if (el(id).textContent !== s) el(id).textContent = s
}
function boot() {
  const { scene, camera, run } = viewport(canvas)
  const bombs = bombHistory()
  const g = game(scene, camera, playSound, bombs.record)
  const saveKey = 'sky-egg-rescue:game:v1',
    prefKey = saveKey + ':preferences'
  const prefs = [true, true, true, true]
  let toast = 0
  function message(s: string) {
    text('saved', s)
    el('saved').hidden = false
    clearTimeout(toast)
    toast = window.setTimeout(() => (el('saved').hidden = true), 2600)
  }
  try {
    const data = localStorage.getItem(saveKey)
    if (data) {
      g.restore(JSON.parse(data))
      text('start', 'Continue →')
    }
    const options = JSON.parse(localStorage.getItem(prefKey) ?? '[]')
    prefs.forEach((_, i) => {
      if (typeof options[i] === 'boolean') prefs[i] = options[i]
    })
  } catch {
    message('Could not load stored game or settings')
  }
  document.querySelectorAll<HTMLElement>('[data-save]').forEach(
    (btn) =>
      (btn.onclick = () => {
        try {
          localStorage.setItem(saveKey, JSON.stringify(g.snapshot()))
          text('summary', 'Game saved in this browser')
        } catch {
          text('summary', 'Save failed · Check browser storage')
        }
      }),
  )
  const controls = firstPerson(canvas, camera, () => {
    music(false)
    text('start', 'Resume →')
    menu.hidden = false
    el('hud').hidden = true
    document.body.classList.remove('free')
  })
  let tab = '',
    resume = false,
    lock = false
  const titles: Record<string, string> = {
    pen: 'Your pen',
    settings: 'Settings',
    tom: 'Tom · Pet buyer',
    shop: 'Upgrades Shop',
    pets: 'Pets Manager',
    index: 'Pet Index',
    bombs: 'Bomb Index',
  }
  const balance = () => money(g.cash) + '  ·  +' + money(g.income()) + '/s'
  const discoveryKey = 'sky-egg-rescue:discovered:v1'
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(discoveryKey) ?? '[]')
    if (Array.isArray(ids))
      for (const id of ids)
        if (Number.isInteger(id) && id >= 0 && id < catalog.length)
          g.seen.add(id)
  } catch {
    /* Session only */
  }
  function face(id: number, known = true) {
    const name = catalog[id][0]
    const frame = document.createElement('span')

    frame.className = known ? 'face' : 'face mystery'
    try {
      const img = document.createElement('img')
      img.alt = known ? name : ''
      img.src = portrait(id)
      frame.append(img)
    } catch {
      frame.textContent = known ? name[0] : ''
    }
    if (!known) frame.append('?')
    return frame
  }
  el('chick').append(face(0))
  const banner = el('hatch')
  let bannerTime = 0
  function showHatch(id: number, fresh: boolean) {
    const body = document.createElement('img')
    body.className = 'hatch-body'
    body.alt = catalog[id][0]
    try {
      body.src = portrait(id, true)
      banner.replaceChildren(body)
    } catch {
      banner.replaceChildren(face(id))
    }
    if (fresh) {
      const badge = document.createElement('strong')
      badge.textContent = 'NEW'
      banner.append(badge)
    }
    banner.append(catalog[id][0] + ' hatched!')
    banner.hidden = false
    bannerTime = 2.9
    banner.animate(
      [
        { opacity: 0, transform: 'translateY(-12px)' },
        { opacity: 1, transform: 'none' },
      ],
      240,
    )
  }
  let saved = g.seen.size
  const board = document.createElement('section')
  board.id = 'quests'
  board.setAttribute('aria-label', 'Daily quests')
  const heading = document.createElement('b')
  heading.textContent = 'Daily quests'
  heading.title = 'Resets at local midnight'
  board.append(heading)
  el('hud').append(board)
  const cards = quests.map((q, i) => {
    const button = document.createElement('button'),
      label = document.createElement('span'),
      progress = document.createElement('progress'),
      reward = document.createElement('strong')
    progress.max = q.goal
    button.append(label, progress, reward)
    button.onclick = () => {
      const amount = g.rewards.collect(i)
      if (amount) message('Quest complete  +' + money(amount))
      syncRewards()
    }
    board.append(button)
    return () => {
      const { count, claimed } = g.rewards.status(i)
      const ready = count === q.goal && !claimed
      label.textContent = q.label + '  ' + count + '/' + q.goal
      progress.value = count
      reward.textContent = claimed
        ? '✓ Collected'
        : (ready ? '! Collect  +' : '+') + money(q.bonus)
      button.disabled = !ready
    }
  })
  let revision = g.rewards.revision
  function syncRewards() {
    const pending = [...g.seen].some((id) => g.rewards.discovery(id) > 0)
    document
      .querySelectorAll('[data-tab="index"]')
      .forEach((btn) => btn.classList.toggle('pending', pending))
    cards.forEach((render) => render())
    if (revision === g.rewards.revision) return
    revision = g.rewards.revision
    text('funds', money(g.cash))
    try {
      localStorage.setItem(saveKey, JSON.stringify(g.snapshot()))
    } catch {
      message('Storage unavailable · Rewards this session only')
    }
  }
  syncRewards()
  function showRows() {
    text('title', titles[tab])
    text(
      'summary',
      tab === 'index'
        ? g.seen.size + ' / 14 discovered · Current egg odds by rarity'
        : balance() +
            '  ·  ' +
            g.pets.length +
            '/' +
            g.capacity() +
            ' pets · ' +
            g.reserved() +
            ' incubating',
    )
    const rows = el('rows')
    rows.replaceChildren()
    function row(name: string, detail: string, color?: number) {
      const item = document.createElement('article')
      if (color) {
        const dot = document.createElement('i')
        dot.style.backgroundColor = '#' + color.toString(16).padStart(6, '0')
        if (color === tiers[6][3]) dot.className = 'rainbow'
        item.append(dot)
      }
      const info = document.createElement('div'),
        small = document.createElement('small')
      info.textContent = name
      small.textContent = detail
      info.append(small)
      item.append(info)
      rows.append(item)
      return item
    }
    if (tab === 'tom') {
      const animal = g.held
      if (animal && g.petEquipped) {
        text(
          'summary',
          'I can offer you ' +
            money(g.offer()) +
            ' for your ' +
            animal.model.name +
            '. Interested?',
        )
        const item = row(
          animal.model.name,
          money(catalog[animal.id][1]) + '/s · ' + tiers[animal.id >> 1][0],
        )
        item.prepend(face(animal.id))
        const sell = document.createElement('button')
        sell.textContent = 'Sell this animal'
        sell.onclick = () => {
          if (!dialog.open || tab !== 'tom') return
          sell.disabled = true
          const amount = g.offer()
          if (!g.confirmSale(animal)) return
          syncRewards()
          const payout = document.createElement('div')
          payout.id = 'sale-payout'
          payout.textContent = '+' + money(amount)
          el('hud').append(payout)
          payout.animate(
            [
              { opacity: 0, transform: 'translate(-50%,40px) scale(.6)' },
              {
                opacity: 1,
                transform: 'translate(-50%,0) scale(1.15)',
                offset: 0.35,
              },
              { opacity: 1, transform: 'translate(-50%,-16px)', offset: 0.8 },
              { opacity: 0, transform: 'translate(-50%,-55px)' },
            ],
            { duration: 1500, delay: 400, fill: 'both' },
          ).onfinish = () => payout.remove()
          dialog.close()
        }
        item.append(sell)
      } else
        text(
          'summary',
          animal
            ? 'Press 2 to hold your pet, then talk to me again.'
            : 'Hi, I’m Tom! Pick up a pet in Pets (F) and bring it here for an offer.',
        )
      const leave = document.createElement('button')
      leave.textContent =
        animal && g.petEquipped ? 'Keep my pet' : 'See you later'
      leave.onclick = () => dialog.close()
      rows.append(leave)
    }
    el('save-game').hidden = tab !== 'settings'
    if (tab === 'pen') {
      const free = Math.max(0, g.capacity() - g.pets.length - g.reserved())
      text(
        'summary',
        g.pets.length +
          ' / ' +
          g.capacity() +
          ' pets · ' +
          g.reserved() +
          ' incubating · ' +
          free +
          ' free spaces',
      )
      g.jobs.forEach((job, i) =>
        row(
          'Nest ' + (i + 1),
          i > g.levels[5]
            ? 'Locked · Upgrade Extra Nests'
            : job
              ? tiers[job.id >> 1][0] +
                ' egg · ' +
                Math.ceil(job.remaining / g.hatchSpeed()) +
                's remaining'
              : 'Available',
          job ? tiers[job.id >> 1][3] : undefined,
        ),
      )
    }
    if (tab === 'settings') {
      text('summary', 'Music and egg alerts · Super Bomb warnings stay on')
      ;[
        'Background music',
        'Legendary eggs',
        'Mythic eggs',
        'Godly eggs',
      ].forEach((label, i) => {
        const item = row(
          label,
          i ? 'Show falling egg announcement' : 'Game effects stay on',
        )
        const btn = document.createElement('button')
        const render = () => {
          btn.textContent = prefs[i] ? 'On' : 'Off'
          btn.setAttribute('aria-pressed', String(prefs[i]))
        }
        render()
        btn.onclick = () => {
          prefs[i] = !prefs[i]
          render()
          if (i === 0) {
            enableAudio()
            music(prefs[0])
          }
          try {
            localStorage.setItem(prefKey, JSON.stringify(prefs))
          } catch {
            text('summary', 'Settings apply this session only')
          }
        }
        item.append(btn)
      })
    }
    if (tab === 'bombs') {
      text(
        'summary',
        bombs.hits.filter((n) => n > 0).length +
          ' / 2 encountered · ' +
          (bombs.persistent
            ? 'Hits saved in this browser'
            : 'Hits this session'),
      )
      const types = [
        [
          'Normal Bomb',
          '99% of bombs · Resets cash, drops your egg and sends you back to the gate.',
        ],
        [
          'Super Bomb',
          '1% of bombs · Evacuate the yellow floor or lose all cash and your highest earner.',
        ],
      ]
      types.forEach(([name, detail], i) => {
        const n = bombs.hits[i]
        const item = row(
          name + (n ? ' ✓' : ''),
          detail,
          i ? 0xe53a28 : 0x55617a,
        )
        item.className = 'bomb-entry'
        const count = document.createElement('strong')
        count.textContent = n ? n + (n === 1 ? ' hit' : ' hits') : 'No hits'
        item.append(count)
      })
    }
    if (tab === 'shop')
      upgrades.forEach(([name, , , max, benefit], i) => {
        const level = g.levels[i],
          cost = price(i, level),
          done = level >= max
        const item = row(name + ' · ' + level + '/' + max, benefit)
        const btn = document.createElement('button')
        btn.disabled = done || cost > g.cash
        btn.textContent = done ? 'Max' : money(cost)
        btn.onclick = () => {
          if (g.buy(i)) showRows()
        }
        item.append(btn)
      })
    if (tab === 'index')
      catalog.forEach(([name, rate], id) => {
        const i = id >> 1,
          t = tiers[i],
          chance = Number(odds(g.levels[4])[i].toFixed(3))
        const within =
          ' · ' + (id % 2 ? 100 - split[i] : split[i]) + '% within tier'
        const item = row(
          g.seen.has(id) ? name + ' ✓' : 'Unknown pet',
          t[0] +
            ' · ' +
            chance +
            '%' +
            within +
            ' · ' +
            Number((t[2] / g.hatchSpeed()).toFixed(1)) +
            's',
          t[3],
        )
        const frame = face(id, g.seen.has(id))
        item.firstElementChild?.replaceWith(frame)
        const rateTag = document.createElement('strong')
        rateTag.textContent = g.seen.has(id)
          ? money(rate) + '/s'
          : 'Undiscovered'
        item.append(rateTag)
        const bonus = g.rewards.discovery(id)
        if (bonus) {
          const collect = document.createElement('button')
          collect.className = 'collect'
          collect.textContent = '! Collect ' + money(bonus)
          collect.onclick = () => {
            const amount = g.rewards.discover(id)
            if (!amount) return
            collect.replaceWith('✓ Collected')
            syncRewards()
            text('summary', name + '  +' + money(amount) + ' · ' + balance())
          }
          item.append(collect)
        }
      })
    if (tab === 'pets') {
      if (!g.pets.length)
        rows.textContent = 'Hatch an egg to start earning again.'
      g.pets
        .slice()
        .sort((a, b) => catalog[b.id][1] - catalog[a.id][1])
        .forEach((animal) => {
          const { id } = animal
          const t = tiers[id >> 1],
            item = row(
              catalog[id][0],
              t[0] + ' · ' + money(catalog[id][1]) + '/s',
              t[3],
            )
          item.firstElementChild?.replaceWith(face(id))
          if (g.held === animal) item.append('In slot 2 · Paused')
          else {
            const take = document.createElement('button')
            take.textContent = 'Pick up'
            take.disabled = !!g.held
            take.onclick = () => {
              if (dialog.open && tab === 'pets' && g.takePet(animal))
                dialog.close()
            }
            item.append(take)
          }
        })
      if (g.pets.length)
        text(
          'summary',
          'Highest income first · Pick up one pet for slot 2. Press 2 to equip or stow it. Left click to return it to the pen or press E near Tom to sell.',
        )
    }
  }
  function open(name: string) {
    if (dialog.open) {
      dialog.close()
      return
    }
    resume = controls.active
    lock = controls.captured || controls.retryLock
    controls.stop()
    tab = name
    showRows()
    dialog.showModal()
    dialog.scrollTop = 0
  }
  dialog.onclose = () => {
    if (resume) controls.start(lock)
  }
  el('close').onclick = () => dialog.close()
  document
    .querySelectorAll<HTMLElement>('[data-tab]')
    .forEach((btn) => (btn.onclick = () => open(btn.dataset.tab!)))
  let fullscreenBlocked = false
  function startGame() {
    enableAudio()
    music(prefs[0])
    menu.hidden = true
    el('hud').hidden = false
    controls.start()
  }
  el('start').onclick = startGame
  el('fullscreen').onclick = () => {
    startGame()
    fullscreenBlocked = !document.fullscreenEnabled
    if (!fullscreenBlocked && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        fullscreenBlocked = true
      })
    }
  }
  canvas.addEventListener('click', (e) => {
    if (e.button === 0 && controls.active && !dialog.open) g.placePet()
  })
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const target = (
      {
        KeyM: 'settings',
        KeyB: 'bombs',
        KeyG: 'index',
        KeyC: 'shop',
        KeyF: 'pets',
      } as Record<string, string>
    )[e.code]
    if (
      target &&
      (controls.active ||
        dialog.open ||
        target === 'settings' ||
        target === 'bombs' ||
        target === 'index')
    ) {
      open(target)
      return
    }
    if (!controls.active) return

    if (e.code === 'KeyE' && g.interact() === 'tom') open('tom')
    if (e.code === 'KeyQ') g.dropEgg()
    if (e.code === 'Digit2' || e.code === 'Numpad2') g.togglePetSlot()
    if (e.code === 'Digit1' || e.code === 'Numpad1') g.toggleSpoon()
  })
  const point = new Vector3(),
    tags: HTMLDivElement[] = []
  let used = 0
  function tag(
    x: number,
    y: number,
    z: number,
    title: string,
    kind: string,
    payment = 0,
  ) {
    point.set(x, y, z)
    const d = point.distanceTo(camera.position)
    point.project(camera)
    // Keep world labels off the pet held in front of the camera.
    if (
      g.petEquipped &&
      kind !== 'zone' &&
      Math.abs(point.x) * camera.aspect < 0.56 &&
      point.y < 0.48
    )
      return
    if (
      Math.abs(point.x) > 1 ||
      Math.abs(point.y) > 1 ||
      Math.abs(point.z) > 1 ||
      !Number.isFinite(point.x) ||
      (kind !== 'zone' && d > 13)
    )
      return
    let label = tags[used++]
    if (!label) {
      label = document.createElement('div')
      label.append(document.createTextNode(''), document.createElement('div'))
      label.lastElementChild!.className = 'pop'
      el('labels').append(label)
      tags.push(label)
    }
    label.hidden = false
    label.className = 'tag ' + kind
    if (label.firstChild!.nodeValue !== title) {
      label.firstChild!.nodeValue = title
      label.lastElementChild!.getAnimations().forEach((a) => a.cancel())
      label.lastElementChild!.textContent = ''
    }
    label.style.transform =
      'translate(' +
      ((1 + point.x) * innerWidth) / 2 +
      'px,' +
      ((1 - point.y) * innerHeight) / 2 +
      'px) translate(-50%,-100%) scale(' +
      Math.max(0.77, Math.min(1.1, 7 / d)) +
      ')'
    if (payment) {
      const pop = label.lastElementChild!
      pop.textContent = '+' + money(payment)
      pop.animate(
        [
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-32px)' },
        ],
        850,
      )
    }
  }
  run((dt) => {
    if (!controls.active) return
    controls.move(dt, 4.5 + g.levels[1] * 0.65, walkable)
    const s = g.tick(dt)
    if (s.paid) g.rewards.refresh()
    if (g.rewards.revision !== revision || saved !== g.seen.size) syncRewards()
    if (s.hatch) showHatch(s.hatch.id, s.hatch.fresh)
    else if (bannerTime > 0) {
      bannerTime -= dt
      if (bannerTime <= 0) banner.hidden = true
    }
    camera.updateMatrixWorld()
    used = 0
    tag(0, 3.91, 0, 'CATCH ZONE', 'zone')
    tag(0, 3, 10.8, 'YOUR PEN', 'zone')
    tag(
      buyer.x,
      2.73,
      buyer.z,
      g.nearBuyer() ? 'Tom · E Talk' : 'Tom · Pet buyer',
      'zone',
    )
    nests.forEach(([x, z], i) => {
      const job = g.jobs[i],
        locked = i > g.levels[5]
      const caption = job
        ? tiers[job.id >> 1][0] +
          ' · ' +
          Math.ceil(job.remaining / g.hatchSpeed() - 1e-9) +
          's'
        : locked
          ? 'LOCKED'
          : 'NEST'
      tag(x, job ? 0.91 : 0.55, z, caption, locked ? 'locked' : 'nest')
    })
    for (const p of g.pets) {
      if (p === g.held) continue
      const v = p.model.position,
        [name, rate] = catalog[p.id]
      tag(
        v.x,
        v.y + p.height,
        v.z,
        name + ' · ' + money(rate) + '/s',
        'animal',
        s.paid ? rate : 0,
      )
    }
    for (let i = used; i < tags.length; i++) tags[i].hidden = true
    document.body.classList.toggle('free', !canvas.classList.contains('look'))
    const affordable = upgrades.filter(
      (u, i) => g.levels[i] < u[3] && price(i, g.levels[i]) <= g.cash,
    ).length
    const badge = el('badge')
    if (badge.textContent !== '! ' + affordable) {
      badge.hidden = !affordable
      text('badge', '! ' + affordable)
      if (affordable)
        badge.animate(
          [
            { boxShadow: '0 0 0 0 #ff3455' },
            { boxShadow: '0 0 0 14px transparent' },
          ],
          { duration: 650, iterations: 2 },
        )
    }
    text('funds', money(g.cash))
    text('income', '+' + money(g.income()) + '/s')
    text('count', g.pets.length + '/' + g.capacity())
    if (saved !== g.seen.size) {
      saved = g.seen.size
      try {
        localStorage.setItem(discoveryKey, JSON.stringify([...g.seen]))
      } catch {
        /* Session only */
      }
    }
    text('guide', s.guide)
    text(
      'spoon',
      '1 · Spoon' +
        (g.carried < 0
          ? ''
          : ' · ' + tiers[g.carried >> 1][0] + ' egg · Q Drop'),
    )
    text('pet-slot', '2 · ' + (g.held ? g.held.model.name : 'Pet (empty)'))
    el('spoon').classList.toggle('selected', g.equipped)
    el('pet-slot').classList.toggle('selected', g.petEquipped)
    text(
      'cursor',
      controls.captured
        ? 'R Show cursor'
        : controls.retryLock
          ? fullscreenBlocked
            ? 'Fullscreen unavailable · IJKL Look · R Cursor'
            : 'Move from center to look · IJKL Look · R Cursor'
          : 'R Lock mouse · Drag to look',
    )
    el('warning').hidden = !s.warning
    const alert = el('egg-alert')
    s.rareEggs = s.rareEggs.filter((i) => prefs[i - 3])
    alert.hidden = !s.rareEggs.length
    if (!alert.hidden) {
      const top = s.rareEggs[0]
      alert.dataset.tier = String(top)
      const titles = [...new Set(s.rareEggs)].map((t) => {
        const count = s.rareEggs.filter((v) => v === t).length
        return tiers[t][0] + ' Egg' + (count > 1 ? ' ×' + count : '')
      })
      text('egg-alert', titles.join(' • ') + ' falling!')
    }
  })
}
try {
  boot()
} catch (err) {
  document.querySelector('p')!.textContent =
    'Could not start the meadow. Check WebGL 2 support.'
  el('start').hidden = true
  console.error(err)
}
