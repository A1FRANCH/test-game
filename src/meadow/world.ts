import * as T from 'three'
import { box, oval, shape } from './models'
import { nests } from './config'

function treeLine(scene: T.Scene, rand: () => number) {
  const spots: [number, number][] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      spots.push([side * (10.1 + rand() * 0.7), -1 - i * 2.14])
    for (let i = 0; i < 3; i++) spots.push([side * (4.3 + 2.2 * i), 1.25])
  }
  for (let i = -4; i <= 4; i++) spots.push([i * 2.17, -17.4 - rand() * 0.7])
  const trunks = new T.InstancedMesh(
    new T.CylinderGeometry(0.14, 0.31, 1, 10),
    new T.MeshStandardMaterial({ color: 0x795035 }),
    spots.length,
  )
  const crowns = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 10),
    new T.MeshStandardMaterial({ roughness: 0.87 }),
    spots.length * 4,
  )
  const part = new T.Object3D()
  spots.forEach(([x, z], i) => {
    const h = 3.4 + rand() * 2.1
    part.position.set(x, h * 0.37, z)
    part.scale.set(1, h * 0.74, 1)
    part.updateMatrix()
    trunks.setMatrixAt(i, part.matrix)
    for (let j = 0; j < 4; j++) {
      const a = i * 2.4 + j * 2.094,
        r = j === 3 ? 0 : 0.64,
        w = 1 + rand() * 0.35
      part.position.set(
        x + Math.cos(a) * r,
        h * (j === 3 ? 0.93 : 0.65),
        z + Math.sin(a) * r,
      )
      part.scale.set(w, w * 1.28, w)
      part.updateMatrix()
      crowns.setMatrixAt(i * 4 + j, part.matrix)
      crowns.setColorAt(
        i * 4 + j,
        new T.Color([0x296244, 0x397943, 0x56943e, 0x78aa45][j]).multiplyScalar(
          0.8 + rand() * 0.35,
        ),
      )
    }
  })
  for (const m of [trunks, crowns]) {
    m.castShadow = m.receiveShadow = true
    scene.add(m)
  }
}
export function meadow(scene: T.Scene) {
  scene.background = new T.Color(0x85cef1)
  scene.fog = new T.FogExp2(0xd5e8dc, 0.025)
  scene.add(new T.HemisphereLight(0xfffaff, 0x889960, 1.68))
  const sun = new T.DirectionalLight(0xffedd2, 2.05)
  sun.position.set(14, 21, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
  })
  sun.shadow.normalBias = 0.023
  scene.add(sun)
  const ground = box(scene, 0x80af4c, 0, -0.11, 0, 150, 0.2, 150)
  ground.castShadow = false
  let seed = 320
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      x = Math.cos(a),
      z = Math.sin(a)
    oval(scene, 0x5b9569, x * 48, -3, z * 48, 15, 7 + rand() * 11, 16)
    const r = 26 + rand() * 11,
      h = 3 + rand() * 3
    box(scene, 0x774d30, x * r, h * 0.32, z * r, 0.55, h * 0.64, 0.55)
    for (let j = 0; j < 3; j++)
      oval(
        scene,
        [0x357653, 0x488341, 0x70a447][j],
        x * r + j - 1,
        h - j * 0.67,
        z * r,
        2.2,
        2.7,
        2.2,
      )
    if (i % 3 === 0)
      for (let j = -1; j <= 1; j++)
        oval(
          scene,
          0xfffefa,
          x * 36 + j * 3,
          10 + rand() * 2,
          z * 36,
          4,
          2.2,
          3,
        )
  }
  const grass = new T.InstancedMesh(
    new T.ConeGeometry(0.032, 1, 3),
    new T.MeshStandardMaterial(),
    16000,
  )
  const blade = new T.Object3D()
  for (let i = 0; i < grass.count; i++) {
    const h = 0.045 + rand() * 0.15
    blade.position.set(rand() * 38 - 19, h * 0.4, rand() * 38 - 23)
    if (
      blade.position.z < 2 &&
      blade.position.z > -17 &&
      Math.abs(blade.position.x) < 10
    )
      blade.position.y = -1
    blade.rotation.z = rand() - 0.5
    blade.scale.set(1, h, 1)
    blade.updateMatrix()
    grass.setMatrixAt(i, blade.matrix)
    grass.setColorAt(
      i,
      new T.Color([0x669637, 0xabca52, 0x528435, 0xe7bc55][i % 4]),
    )
  }
  scene.add(grass)
  treeLine(scene, rand)
  // Red timber barn east of the gate
  const barn = new T.Group()
  barn.position.set(15, 0, -12)
  barn.rotation.y = -0.32
  scene.add(barn)
  box(barn, 0xb23d2c, 0, 2, 0, 7, 4, 7)
  box(barn, 0xb23d2c, 0, 3.97, 0, 4.8, 4.8, 6.98).rotation.z = Math.PI / 4
  for (const s of [-1, 1]) {
    box(barn, 0x31424a, 1.87 * s, 5.64, 0, 5.55, 0.24, 8).rotation.z =
      (-s * Math.PI) / 4
    box(barn, 0xffedc6, s * 3.36, 2, 3.52, 0.21, 4, 0.14)
    box(barn, 0xffedc6, s * 1.54, 1.56, 3.6, 0.16, 3.12, 0.15)
    box(barn, 0xffedc6, 0, 1.54, 3.63, 0.14, 4.12, 0.14).rotation.z =
      (s * Math.PI) / 4
  }
  box(barn, 0x72281c, 0, 1.5, 3.51, 3, 3, 0.09)
  box(barn, 0xffedc6, 0, 3.12, 3.61, 3.25, 0.17, 0.15)
  box(barn, 0x392d33, 0, 4.74, 3.5, 1, 1, 0.14)
  const ink = 0x28313b
  function fence(x: number, z: number, len: number, angle = 0) {
    const f = new T.Group()
    scene.add(f)
    f.position.set(x, 0, z)
    f.rotation.y = angle
    for (let i = 0; i <= len; i += 2) {
      box(f, 0x935231, i, 1.13, 0, 0.23, 2.26, 0.23)
      box(f, 0xe09f63, i, 2.27, 0, 0.29, 0.12, 0.29)
    }
    for (const y of [0.4, 1.09, 1.82])
      box(f, 0xd89251, len / 2, y, 0, len, 0.22, 0.13)
  }
  fence(-6, 12, 12)
  fence(-6, 2, 4)
  fence(2, 2, 4)
  for (const x of [-6, 6]) fence(x, 12, 10, Math.PI / 2)
  box(scene, 0xe7c483, 0, 0, 1, 4, 0.045, 2.3)
  box(scene, 0xffc634, 0, 0, -8, 18, 0.08, 16)
  for (const s of [-1, 1]) {
    box(scene, ink, s * 2, 2.05, 0, 0.45, 4.1, 0.58)
    box(scene, 0xffaf15, s * 2, 2, 0, 0.28, 4, 0.62)
    box(scene, ink, s * 2, 0.44, 0, 0.68, 0.88, 0.76)
    for (let i = 0; i < 16; i++)
      box(scene, ink, s * 8.72, 0.05, -15.5 + i, 0.58, 0.03, 0.46).rotation.y =
        0.38
    for (let i = 0; i < 18; i++)
      if (s < 0 || Math.abs(i - 8.5) > 2)
        box(
          scene,
          ink,
          i - 8.5,
          0.05,
          -8 + s * 7.72,
          0.46,
          0.03,
          0.58,
        ).rotation.y = 0.38
  }
  box(scene, ink, 0, 4.05, 0, 5.2, 0.85, 0.72)
  for (const y of [3.65, 4.45]) box(scene, 0xffb825, 0, y, 0, 5.3, 0.1, 0.8)
  const twig = new T.TorusGeometry(0.51, 0.065, 8, 44)
  for (const [x, z] of nests) {
    oval(scene, 0xad7035, x, 0.09, z, 0.58, 0.12, 0.58)
    for (let j = 0; j < 7; j++)
      shape(
        scene,
        twig,
        j % 2 ? 0xa26130 : 0xebb44e,
        x,
        0.13 + j * 0.025,
        z,
      ).rotation.x = 1.57 + rand() * 0.09
  }
}
export const buyer = { x: 4.15, z: 3.66 }
const standAngle = -0.67
function clearOfStand(x: number, z: number) {
  const dx = x - buyer.x,
    dz = z - buyer.z,
    c = Math.cos(standAngle),
    s = Math.sin(standAngle)
  return (
    Math.abs(dx * c - dz * s) > 1.23 || Math.abs(dx * s + dz * c - 0.21) > 0.99
  )
}
export function trader(scene: T.Scene) {
  const g = new T.Group()
  g.position.set(buyer.x, 0, buyer.z)
  g.rotation.y = standAngle
  g.name = 'Pet stand'
  const wood = 0x834326,
    honey = 0xe59d52,
    green = 0x087567,
    ivory = 0xffebbb
  for (const side of [-1, 1]) {
    box(g, wood, side * 0.89, 1.23, 0.42, 0.105, 2.46, 0.105)
    box(g, honey, side * 0.89, 1.99, 0.42, 0.157, 0.107, 0.157)
  }
  for (let i = -4; i <= 4; i++) {
    const stripe = i % 2 ? ivory : green
    box(g, stripe, i * 0.25, 2.396, 0.17, 0.251, 0.097, 1.63).rotation.x = 0.16
    box(g, stripe, i * 0.25, 2.19, 0.963, 0.25, 0.17, 0.071)
    oval(g, stripe, i * 0.25, 2.11, 0.963, 0.125, 0.089, 0.036)
    box(
      g,
      i % 2 ? 0xb56837 : 0xc98045,
      i * 0.21,
      0.465,
      0.604,
      0.205,
      0.89,
      0.35,
    )
  }
  box(g, wood, 0, 0.102, 0.635, 1.99, 0.147, 0.427)
  box(g, honey, 0, 0.954, 0.57, 2.09, 0.13, 0.672)
  box(g, wood, 0, 0.862, 0.59, 2, 0.068, 0.56)
  box(g, green, 0, 0.521, 0.812, 0.91, 0.55, 0.064)
  oval(g, ivory, 0, 0.468, 0.86, 0.144, 0.1, 0.024)
  for (let j = -1; j <= 1; j++)
    oval(
      g,
      ivory,
      j * 0.133,
      0.633 - Math.abs(j) * 0.045,
      0.86,
      0.052,
      0.064,
      0.024,
    )
  for (let i = 0; i < 3; i++)
    for (let j = 0; j <= i; j++)
      oval(
        g,
        0xffbf29,
        0.42 + 0.129 * i,
        1.038 + j * 0.039,
        0.59,
        0.074,
        0.023,
        0.074,
      )
  scene.add(g)
  const arms: T.Group[] = []
  const skin = 0xc88353,
    navy = 0x203356
  for (const s of [-1, 1]) {
    box(g, navy, s * 0.138, 0.37, 0, 0.23, 0.68, 0.23)
    oval(g, 0x693917, s * 0.138, 0.12, 0.066, 0.154, 0.114, 0.203)
    const arm = new T.Group()
    arm.position.set(s * 0.335, 1.18, 0)
    g.add(arm)
    arms.push(arm)
    oval(arm, 0x168376, 0, -0.18, 0, 0.101, 0.284, 0.13)
    oval(arm, skin, 0, -0.413, 0.041, 0.096, 0.133, 0.106)
  }
  oval(g, 0x168376, 0, 0.953, 0, 0.328, 0.459, 0.214)
  box(g, navy, 0, 0.94, 0.164, 0.415, 0.493, 0.11)
  oval(g, skin, 0, 1.544, 0.006, 0.269, 0.3, 0.257)
  for (const s of [-1, 1]) {
    oval(g, navy, s * 0.097, 1.567, 0.245, 0.027, 0.036, 0.015)
    oval(g, 0x532d19, s * 0.057, 1.44, 0.241, 0.072, 0.033, 0.029).rotation.z =
      -s * 0.27
  }
  oval(g, 0xffb539, 0, 1.773, 0, 0.399, 0.048, 0.367)
  oval(g, 0xd68931, 0, 1.823, 0, 0.251, 0.158, 0.244)
  oval(g, 0xffcc3d, 0, 0.984, 0.225, 0.09, 0.09, 0.023)
  const display = new T.Group(),
    reveal = new T.Group()
  display.name = 'Tom hatch'
  display.visible = false
  display.position.set(-0.49, 1.026, 0.62)
  g.add(display)
  display.add(reveal)
  const shell = new T.SphereGeometry(1, 16, 14, 0, Math.PI)
  const porcelain = new T.MeshStandardMaterial({
    color: ivory,
    side: T.DoubleSide,
  })
  const halves = [-1, 1].map((side) => {
    const half = new T.Mesh(shell, porcelain)
    half.rotation.y = (side * Math.PI) / 2
    display.add(half)
    return half
  })
  let age = 3
  return {
    start(model: T.Group) {
      age = 0
      display.visible = true
      reveal.clear()
      const baby = model.clone()
      baby.visible = true
      baby.rotation.set(0, 0, 0)
      baby.position.set(0, 0, 0)
      baby.scale.setScalar(1)
      const bounds = new T.Box3().setFromObject(baby, true),
        size = bounds.getSize(new T.Vector3())
      const scale = Math.min(0.43 / size.y, 0.64 / size.x, 0.54 / size.z)
      baby.scale.setScalar(scale)
      baby.position.y = -bounds.min.y * scale
      reveal.add(baby)
    },
    animate(dt: number) {
      if (!display.visible) return
      age += dt
      const open = T.MathUtils.smoothstep(age, 0.43, 0.88),
        fade = 1 - T.MathUtils.smoothstep(age, 2.35, 2.85)
      const cheer = Math.sin(Math.PI * T.MathUtils.smoothstep(age, 0.36, 2.43))
      arms.forEach((arm, i) => {
        arm.rotation.z = (i ? 1 : -1) * cheer * 2.23
        arm.rotation.x = -cheer * 0.64
      })
      halves.forEach((half, i) => {
        const side = i ? 1 : -1
        half.position.set(
          side * 0.226 * open,
          0.204 - 0.127 * open + 0.1 * Math.sin(Math.PI * open),
          0,
        )
        half.rotation.z =
          0.18 * Math.sin(age * 34) * (1 - open) - side * open * 1.55
        half.scale.set(0.15, 0.202, 0.15).multiplyScalar(fade)
      })
      reveal.scale.setScalar(open * fade)
      reveal.position.y = 0.046 + 0.19 * Math.sin(Math.PI * open)
      reveal.rotation.y = 0.33 * Math.sin(age * 5)
      if (age >= 2.85) {
        display.visible = false
        reveal.clear()
      }
    },
  }
}
export const insideZone = (x: number, z: number) =>
  Math.abs(x) <= 9 && z <= 0 && z >= -16
export function walkable(x: number, z: number) {
  if (z < -15.7 || z > 11.56) return false
  if (z < -0.75) return Math.abs(x) < 8.72
  if (z < 2.48) return Math.abs(x) < 1.43
  return (
    Math.abs(x) < 5.56 &&
    clearOfStand(x, z) &&
    nests.every(([a, b]) => Math.hypot(a - x, b - z) > 0.76)
  )
}
