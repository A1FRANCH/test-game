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
  let requested = false,
    retry = false
  let edgeTurn = 0
  canvas.addEventListener('mouseleave', () => {
    edgeTurn = 0
  })
  function syncLock() {
    capture = document.pointerLockElement === canvas
    canvas.classList.toggle('look', capture)
    if (capture) {
      retry = false
      drag = false
      if (!active || !requested) document.exitPointerLock()
    } else if (active && requested) {
      retry = true
      requested = false
    }
  }
  function mode(value: boolean) {
    edgeTurn = 0
    requested = value
    retry = false
    drag = false
    if (!value) {
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      return
    }
    try {
      if (!canvas.requestPointerLock) {
        syncLock()
        return
      }
      canvas.requestPointerLock()?.catch(syncLock)
    } catch {
      syncLock()
    }
  }
  document.addEventListener('pointerlockchange', syncLock)
  document.addEventListener('pointerlockerror', syncLock)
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
    if (!active || (!capture && !drag && !retry)) return
    if (retry) {
      const x = (e.clientX / window.innerWidth) * 2 - 1
      edgeTurn =
        Math.sign(x) * MathUtils.clamp((Math.abs(x) - 0.7) / 0.22, 0, 1)
    }
    const scale = document.pointerLockElement === canvas ? 0.0024 : 0.005
    yaw -= e.movementX * scale
    pitch = MathUtils.clamp(pitch - e.movementY * scale, -1.35, 1.3)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  })
  canvas.onpointerdown = (e) => {
    if (active && !capture && e.button === 0) {
      if (retry) mode(true)
      drag = true
      if (!requested) canvas.setPointerCapture(e.pointerId)
    }
  }
  window.addEventListener('pointerup', () => {
    drag = false
  })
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
      mode(!capture && !retry)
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
    // Some embedded previews reject Pointer Lock. Allow continuous turns before the cursor reaches the edge.
    if (retry && edgeTurn) {
      yaw -= edgeTurn * dt * 2.4
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    }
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
      return capture && requested
    },
    get retryLock() {
      return retry
    },
    start(lock = true) {
      active = true
      canvas.focus()
      mode(lock)
    },
  }
}
