import * as T from 'three'
import { box, oval, shape } from './models'
import { rules } from './config'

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
    const r = 22 + rand() * 11,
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
  // Red timber barn east of the gate
  const barn = new T.Group()
  barn.position.set(11, 0, -16)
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
  const nz = rules.nestZ
  function fence(x: number, z: number, length: number, angle = 0) {
    const f = new T.Group()
    scene.add(f)
    f.position.set(x, 0, z)
    f.rotation.y = angle
    const n = Math.ceil(length / 2)
    for (let i = 0; i <= n; i++)
      box(f, 0x885332, (length * i) / n, 0.62, 0, 0.19, 1.24, 0.19)
    for (const y of [0.42, 0.96])
      box(f, 0xc3884f, length / 2, y, 0, length, 0.15, 0.12)
  }
  fence(-5, nz - 5, 10)
  for (const x of [-5, 5]) fence(x, nz + 5, 10, Math.PI / 2)
  fence(-5, nz + 5, 3)
  fence(2, nz + 5, 3)
  oval(scene, 0xb07b35, 0, 0.09, nz, 0.56, 0.11, 0.56)
  const twig = new T.TorusGeometry(0.49, 0.052, 6, 56)
  for (let i = 0; i < 12; i++) {
    const r = 0.94 + rand() * 0.14
    shape(
      scene,
      twig,
      [0xe7ab49, 0xa16732, 0xe1bd69][i % 3],
      0,
      0.12 + i * 0.012,
      nz,
      r,
      r,
      1,
    ).rotation.set(1.51 + rand() * 0.13, rand() * 0.12, 0)
  }
}
