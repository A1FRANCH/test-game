import './style.css'
import { viewport } from './core/viewport'
import { firstPerson } from './core/firstPerson'
import { game } from './meadow/game'
import { rules, catalog } from './meadow/config'

const canvas = document.querySelector('canvas')!
const menu = document.querySelector('main')!
const start = document.querySelector('button')!
const hud = document.getElementById('hud')!
const score = document.getElementById('score')!
const guide = document.getElementById('guide')!
const mode = document.getElementById('mode')!
function boot() {
  const { scene, camera, run } = viewport(canvas)
  const meadow = game(scene, camera)
  const controls = firstPerson(canvas, camera, {
    interact: meadow.interact,
    pause() {
      start.textContent = 'Resume  →'
      hud.hidden = true
      menu.hidden = false
    },
    mode() {
      mode.textContent = 'Move mouse to look · I Pet Index · Esc Pause'
    },
  })
  const money = document.getElementById('money')!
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
    controls.start()
  }
  run((dt) => {
    if (!controls.active) return
    controls.move(dt, rules.speed)
    const status = meadow.tick(dt)
    const balance = status.coins.toLocaleString() + ' coins  ·  +' + status.income + '/s'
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
