import * as T from 'three'
import { pet } from './pets'
const cache = new Map<number, string>()
let renderer: T.WebGLRenderer | undefined
export function portrait(id: number) {
  const known = cache.get(id)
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
  renderer.setSize(120, 120)
  renderer.render(scene, cam)
  const url = renderer.domElement.toDataURL()
  cache.set(id, url)
  return url
}
