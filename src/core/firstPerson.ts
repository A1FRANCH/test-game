import { MathUtils, PerspectiveCamera } from 'three'

export function firstPerson(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  actions: {
    pause: () => void
    interact: () => void
    mode: (locked: boolean) => void
  },
) {
  const keys = new Set<string>()
  let playing = false,
    locked = false,
    yaw = camera.rotation.y,
    pitch = camera.rotation.x
  let drag: { id: number; x: number; y: number } | undefined
  function look(dx: number, dy: number) {
    yaw -= dx
    pitch = MathUtils.clamp(pitch - dy, -1.27, 1.27)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  }
  function pause() {
    if (!playing) return
    playing = false
    keys.clear()
    drag = undefined
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    actions.pause()
  }
  function start() {
    playing = true
    canvas.focus()
    actions.mode(false)
    try {
      canvas.requestPointerLock?.()?.catch(() => {
        /* Free mouse movement stays active without capture. */
      })
    } catch {
      /* Embedded browsers can deny capture synchronously. */
    }
  }
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = locked
    locked = document.pointerLockElement === canvas
    drag = undefined
    if (locked && !playing) document.exitPointerLock()
    if (wasLocked && !locked) pause()
    actions.mode(locked)
  })
  document.addEventListener('mousemove', (e) => {
    if (!playing || drag) return
    const sensitivity = locked ? 0.0023 : 0.006
    look(e.movementX * sensitivity, e.movementY * sensitivity)
  })
  canvas.onpointerdown = (e) => {
    if (!playing || locked || e.pointerType === 'mouse' || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  canvas.onpointermove = (e) => {
    if (!playing || locked || drag?.id !== e.pointerId) return
    look((e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.006)
    drag.x = e.clientX
    drag.y = e.clientY
  }
  canvas.onlostpointercapture = () => {
    drag = undefined
  }
  window.addEventListener('blur', pause)
  window.addEventListener('keydown', (e) => {
    if (!playing || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code.startsWith('Arrow')) e.preventDefault()
    keys.add(e.code)
    if (e.code === 'Escape') pause()
    if (!e.repeat && e.code === 'KeyE') actions.interact()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const axis = (a: string, b: string) =>
    Number(keys.has(a)) - Number(keys.has(b))
  function move(dt: number, speed: number) {
    look(
      axis('ArrowRight', 'ArrowLeft') * dt * 2,
      axis('ArrowDown', 'ArrowUp') * dt * 1.5,
    )
    const x = axis('KeyD', 'KeyA'),
      z = axis('KeyS', 'KeyW')
    const step = (speed * dt) / Math.max(1, Math.hypot(x, z))
    camera.position.x += (x * Math.cos(yaw) + z * Math.sin(yaw)) * step
    camera.position.z += (z * Math.cos(yaw) - x * Math.sin(yaw)) * step
  }
  return {
    start,
    pause,
    move,
    get active() {
      return playing
    },
  }
}
