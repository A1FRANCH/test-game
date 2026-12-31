import { MathUtils, PerspectiveCamera } from 'three'
export function firstPerson(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  pauseMenu: () => void,
) {
  let active = false,
    capture = false,
    drag = false,
    vy = 0,
    yaw = camera.rotation.y,
    pitch = camera.rotation.x
  const keys = new Set<string>()
  function mode(value: boolean) {
    capture = value
    drag = false
    canvas.classList.toggle('look', value)
    if (!value) {
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      return
    }
    try {
      canvas.requestPointerLock?.()?.catch(() => {})
    } catch {
      /* Free look in embedded browsers */
    }
  }
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      if (!active || !capture) document.exitPointerLock()
    } else if (capture && active) mode(false)
  })
  function stop() {
    active = false
    keys.clear()
    mode(false)
  }
  window.addEventListener('blur', () => {
    if (active) {
      stop()
      pauseMenu()
    }
  })
  document.addEventListener('mousemove', (e) => {
    if (!active || (!capture && !drag)) return
    const scale = document.pointerLockElement === canvas ? 0.0024 : 0.005
    yaw -= e.movementX * scale
    pitch = MathUtils.clamp(pitch - e.movementY * scale, -1.35, 1.3)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  })
  canvas.onpointerdown = (e) => {
    if (active && !capture && e.button === 0) {
      drag = true
      canvas.setPointerCapture(e.pointerId)
    }
  }
  canvas.onlostpointercapture = () => {
    drag = false
  }
  window.addEventListener('keydown', (e) => {
    if (!active || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    keys.add(e.code)
    if (e.repeat) return
    if (e.code === 'KeyR') {
      canvas.focus()
      mode(!capture)
    }
    if (e.code === 'Escape') {
      stop()
      pauseMenu()
    }
    if (e.code === 'Space' && camera.position.y <= 1.681) vy = 6.5
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  function move(
    dt: number,
    speed: number,
    allowed: (x: number, z: number) => boolean,
  ) {
    const x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      z = down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp')
    const step = (speed * dt) / Math.max(1, Math.hypot(x, z)),
      p = camera.position
    const nx = p.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) * step,
      nz = p.z + (z * Math.cos(yaw) - x * Math.sin(yaw)) * step
    if (allowed(nx, p.z)) p.x = nx
    if (allowed(p.x, nz)) p.z = nz
    vy -= 17 * dt
    p.y = Math.max(1.68, p.y + vy * dt)
    if (p.y === 1.68) vy = 0
  }
  return {
    move,
    stop,
    get active() {
      return active
    },
    get captured() {
      return capture
    },
    start(lock = true) {
      active = true
      canvas.focus()
      mode(lock)
    },
  }
}
