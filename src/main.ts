import './style.css'
import { viewport } from './core/viewport'
import { firstPerson } from './core/firstPerson'
import { game } from './meadow/game'
import { rules } from './meadow/config'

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
    mode(locked) {
      mode.textContent =
        (locked ? 'Mouse' : 'Drag') + ' or arrows to look · Esc to pause'
    },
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
