import './style.css'
import { viewport } from './core/viewport'
import { firstPerson } from './core/firstPerson'
import { Vector3 } from 'three'
import { game, type GameSound } from './meadow/game'
import { rules, catalog } from './meadow/config'

const canvas = document.querySelector('canvas')!
const menu = document.querySelector('main')!
const start = document.querySelector<HTMLButtonElement>('main button')!
const hud = document.getElementById('hud')!
const score = document.getElementById('score')!
const guide = document.getElementById('guide')!
const mode = document.getElementById('mode')!
// Short, generated game effects. Create audio only after a user gesture.
let audio: AudioContext | undefined
function enableAudio() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch {
    // Browsers that block audio can still run the game.
  }
}
function playSound(event: GameSound) {
  const ctx = audio
  if (!ctx || ctx.state !== 'running') return
  function sweep(delay: number, from: number, to: number, length: number, volume: number, type: OscillatorType = 'sine') {
    const start = ctx!.currentTime + delay
    const wave = ctx!.createOscillator()
    const gain = ctx!.createGain()
    wave.type = type
    wave.frequency.setValueAtTime(from, start)
    wave.frequency.exponentialRampToValueAtTime(to, start + length)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    wave.connect(gain).connect(ctx!.destination)
    wave.start(start)
    wave.stop(start + length)
  }
  if (event === 'catch') {
    sweep(0, 370, 1050, 0.14, 0.17)
    sweep(0.025, 1250, 660, 0.09, 0.055)
  } else if (event === 'chick') {
    sweep(0, 1750, 2650, 0.105, 0.046)
    sweep(0.14, 2180, 1590, 0.14, 0.045)
  } else if (event === 'duck') {
    for (const delay of [0, 0.26]) {
      sweep(delay, 390, 192, 0.21, 0.042, 'sawtooth')
      sweep(delay, 865, 565, 0.16, 0.038, 'triangle')
    }
  } else if (event === 'bunny') {
    sweep(0, 1080, 650, 0.12, 0.045, 'triangle')
    sweep(0.17, 145, 52, 0.18, 0.11)
  } else if (event === 'hatch') {
    sweep(0, 740, 100, 0.045, 0.055, 'triangle')
    sweep(0.045, 970, 170, 0.055, 0.045, 'triangle')
    sweep(0, 520, 90, 0.07, 0.14)
    sweep(0.09, 1180, 2480, 0.16, 0.08)
    sweep(0.23, 1520, 2920, 0.2, 0.07)
  }
}
function boot() {
  const { scene, camera, run } = viewport(canvas)
  const meadow = game(scene, camera, playSound)
  const controls = firstPerson(canvas, camera, {
    interact: meadow.interact,
    pause() {
      start.textContent = 'Resume  →'
      setWallet(false)
      hud.hidden = true
      menu.hidden = false
    },
    mode() {
      mode.textContent = 'F Income · I Pet Index · Esc Pause'
    },
  })
  const money = document.getElementById('money')!
  const earnings = document.getElementById('earnings')!
  function setWallet(open: boolean) {
    earnings.hidden = !open
    money.setAttribute('aria-expanded', String(open))
  }
  function toggleWallet() {
    if (controls.active) setWallet(earnings.hidden)
  }
  money.onclick = toggleWallet
  canvas.onclick = toggleWallet
  window.addEventListener('keydown', (event) => {
    if (!controls.active || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.code === 'KeyF') toggleWallet()
    if (event.code === 'Digit1' || event.code === 'Numpad1') meadow.toggleSpoon()
  })
  let displayedTotal = -1
  function updateRates(total: number, income: number) {
    if (displayedTotal === total) return
    displayedTotal = total
    const rates = document.getElementById('rates')!
    rates.replaceChildren()
    if (!total) rates.textContent = 'Hatch your first egg to earn coins.'
    for (const breed of catalog) {
      const count = meadow.owned.get(breed) ?? 0
      if (!count) continue
      const row = document.createElement('div')
      row.innerHTML = `<div><strong>${breed.kind} × ${count}</strong>
        <small>${breed.rarity} · ${breed.rate}/s each</small></div>
        <b>+${count * breed.rate}/s</b>`
      rates.append(row)
    }
    document.getElementById('sum')!.textContent = 'Total  +' + income + ' coins/s'
  }
  const book = document.querySelector('dialog')!
  const index = document.getElementById('index')!
  function openIndex() {
    controls.pause()
    document.getElementById('progress')!.textContent =
      meadow.owned.size + ' / ' + catalog.length + ' discovered · Egg drop chances'
    const rows = catalog.map((breed) => {
      const row = document.createElement('div')
      const count = meadow.owned.get(breed) ?? 0
      row.style.setProperty('--shell', '#' + breed.color.toString(16).padStart(6, '0'))
      row.innerHTML = `<div><strong>${breed.kind}</strong><small>${breed.rarity} · ${breed.chance}% · ${breed.hatchSeconds}s</small></div>
        <div>+${breed.rate} coins/s<small>${count ? 'Owned × ' + count : 'Undiscovered'}</small></div>`
      return row
    })
    document.getElementById('pets')!.replaceChildren(...rows)
    book.showModal()
  }
  index.onclick = openIndex
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyI' || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
    if (book.open) book.close()
    else openIndex()
  })
  start.onclick = () => {
    menu.hidden = true
    hud.hidden = false
    enableAudio()
    controls.start()
  }
  // Reuse one screen-space label per visible pen slot, even after the pen fills.
  const labels: HTMLDivElement[] = []
  const point = new Vector3()
  const timer = document.getElementById('timer')!
  function positionLabels(payout: number) {
    if (!meadow.pets.length) return
    camera.updateMatrixWorld()
    meadow.pets.forEach(({ model, breed }, i) => {
      if (!labels[i]) {
        const label = document.createElement('div')
        label.className = 'pet-rate'
        hud.prepend(label)
        labels.push(label)
      }
      const label = labels[i]
      const text = '+' + breed.rate + ' coins/s'
      if (label.dataset.pet !== model.uuid) {
        label.dataset.pet = model.uuid
        label.textContent = text
        const pop = document.createElement('div')
        pop.className = 'coin-pop'
        pop.textContent = '+' + breed.rate
        label.append(pop)
      } else if (payout) {
        label.firstElementChild!.animate([
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'translateY(-4px)', offset: 0.18 },
          { opacity: 1, transform: 'translateY(-15px)', offset: 0.65 },
          { opacity: 0, transform: 'translateY(-30px)' },
        ], 850)
      }
      point.copy(model.position)
      point.y += breed.kind === 'bunny' ? 1.59 : breed.kind === 'duck' ? 1.23 : 1.39
      const distance = camera.position.distanceTo(point)
      point.project(camera)
      label.hidden = distance > 13 || Math.abs(point.z) > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1
      if (label.hidden) return
      const x = (point.x + 1) * innerWidth / 2
      const y = (1 - point.y) * innerHeight / 2
      const scale = Math.max(0.75, Math.min(1.15, 5 / distance))
      label.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%, -100%) scale(' + scale + ')'
    })
  }
  run((dt) => {
    if (!controls.active) return
    controls.move(dt, rules.speed)
    const status = meadow.tick(dt)
    positionLabels(status.payout)
    if (timer.textContent !== status.timer) {
      timer.textContent = status.timer
      timer.hidden = !status.timer
    }
    if (status.payout) money.animate([
      { backgroundColor: '#896019' }, { backgroundColor: '#103934' },
    ], 360)
    updateRates(status.total, status.income)
    const balance = 'Pet income  ·  ' + status.coins.toLocaleString() + ' coins  ·  +' + status.income + '/s  ▾  F'
    if (money.textContent !== balance) money.textContent = balance
    const count =
      (status.equipped ? '1 · Spoon  ' : '1 · Stowed  ') +
      status.count +
      ' / ' +
      rules.capacity +
      '     •     Hatched  ' +
      status.total
    if (score.textContent !== count) score.textContent = count
    if (guide.textContent !== status.guide) guide.textContent = status.guide
  })
}
try {
  boot()
} catch (error) {
  document.querySelector('p')!.textContent =
    'The meadow could not load. Open the downloaded file in Chrome or Edge with WebGL 2 enabled.'
  start.hidden = true
  console.error(error)
}
