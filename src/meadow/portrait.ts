import * as T from 'three'
import { pet } from './pets'
const cache = new Map<number, string>()
let renderer: T.WebGLRenderer | undefined
export function portrait(id: number, fullBody = false) {
  const key = fullBody ? -1 - id : id
  const known = cache.get(key)
  if (known) return known
  const scene = new T.Scene()
  const { model } = pet(scene, id)
  const [y, r] = [
    [0.657, 0.51],
    [0.84, 0.417],
    [0.826, 0.425],
    [1.05, 0.609],
    [0.82, 0.4],
    [0.879, 0.487],
    [0.88, 0.475],
    [0.65, 0.46],
    [0.913, 0.431],
    [1.2, 0.495],
    [1.028, 0.54],
    [0.755, 0.411],
    [0.887, 0.48],
    [1.174, 0.49],
  ][id]
  model.scale.setScalar(1)
  const cam = new T.OrthographicCamera(-r, r, r, -r, 0.01, 10)
  cam.position.set(0.49, y + 0.17, 4)
  cam.lookAt(0, y, 0.45)
  const sun = new T.DirectionalLight(0xfff3d9, 2.1)
  sun.position.set(-3, 4, 5)
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xc3c1f4, 1.94))
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true })
  if (fullBody) frameHatch(model, id, cam)
  const pixels = fullBody ? 256 : 120
  renderer.setSize(pixels, pixels)
  renderer.render(scene, cam)
  const url = renderer.domElement.toDataURL()
  cache.set(key, url)
  return url
}
export function frameHatch(
  model: T.Group,
  id: number,
  cam: T.OrthographicCamera,
) {
  model.rotation.set(0.14, id === 12 ? 0.15 : 0.67, 0, 'YXZ')
  const bounds = new T.Box3().setFromObject(model, true)
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3())
  const radius = Math.max(size.x, size.y) * 0.55
  cam.position.copy(center)
  cam.position.z += 5
  cam.lookAt(center)
  cam.left = cam.bottom = -radius
  cam.right = cam.top = radius
  cam.updateProjectionMatrix()
}
