import './style.css'
import { viewport } from './core/viewport'
import { firstPerson } from './core/firstPerson'
import { game } from './meadow/game'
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
function playSound(event: 'catch' | 'hatch') {
  const ctx = audio
  if (!ctx || ctx.state !== 'running') return
  function sweep(delay: number, from: number, to: number, length: number, volume: number) {
    const start = ctx!.currentTime + delay
    const wave = ctx!.createOscillator()
    const gain = ctx!.createGain()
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
  } else {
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
      mode.textContent = 'Click for income · I Pet Index · Esc Pause'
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
    if (event.code === 'KeyP' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) toggleWallet()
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
      row.innerHTML = `<div><strong>${breed.kind}</strong><small>${breed.rarity} · ${breed.chance}%</small></div>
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
  run((dt) => {
    if (!controls.active) return
    controls.move(dt, rules.speed)
    const status = meadow.tick(dt)
    updateRates(status.total, status.income)
    const balance = 'Pet income  ·  ' + status.coins.toLocaleString() + ' coins  ·  +' + status.income + '/s  ▾  P'
    if (money.textContent !== balance) money.textContent = balance
    const count =
      'Spoon  ' +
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
