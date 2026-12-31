import {
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  PCFSoftShadowMap,
} from 'three'

export function viewport(canvas: HTMLCanvasElement) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(70, 1, 0.035, 145)
  scene.add(camera)
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  // Render the camera-space spoon separately so nearby scenery never cuts through it.
  function run(update: (seconds: number) => void) {
    let last = performance.now()
    renderer.setAnimationLoop((now) => {
      update(Math.max(0, Math.min(0.05, (now - last) / 1000)))
      last = now
      renderer.render(scene, camera)
      const view = camera.children[0]
      if (view?.visible) {
        const sky = scene.background
        scene.background = null
        renderer.autoClear = false
        renderer.shadowMap.autoUpdate = false
        renderer.clearDepth()
        camera.layers.set(1)
        renderer.render(scene, camera)
        camera.layers.set(0)
        renderer.shadowMap.autoUpdate = true
        renderer.autoClear = true
        scene.background = sky
      }
    })
  }
  return { scene, camera, run }
}
