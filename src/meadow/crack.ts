import * as T from 'three'
// The two halves share the same zigzag rim.
function halfShell(top: boolean) {
  const geo = new T.SphereGeometry(
    1,
    20,
    8,
    0,
    Math.PI * 2,
    top ? 0 : Math.PI / 2,
    Math.PI / 2,
  )
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const rim = (i % 2 ? 0.11 : -0.11) * (1 - Math.abs(y))
    const taper = 1 - 0.16 * y
    p.setXYZ(i, p.getX(i) * taper, y + rim, p.getZ(i) * taper)
  }
  geo.computeVertexNormals()
  return geo
}
const shells = [halfShell(true), halfShell(false)],
  chip = new T.TetrahedronGeometry(0.014)
export function crackEffect(camera: T.Camera, onBreak: () => void) {
  const group = new T.Group()
  group.name = 'Dropped shell'
  group.visible = false
  camera.add(group)
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide })
  for (const geo of shells) {
    const half = new T.Mesh(geo, material)
    half.scale.set(0.118, 0.161, 0.118)
    group.add(half)
  }
  for (let i = 0; i < 8; i++) group.add(new T.Mesh(chip, material))
  group.traverse((o) => o.layers.set(1))
  let age = 0
  function start(color: number) {
    age = 0
    group.visible = true
    material.color.setHex(color)
    update(0)
  }
  function update(dt: number) {
    if (!group.visible) return
    const split = 0.24
    if (age < split && age + dt >= split) onBreak()
    age += dt
    if (age >= 0.78) {
      group.visible = false
      return
    }
    const t = Math.max(0, age - split)
    group.position.set(
      0.04 - age * 0.65,
      -0.175 + age * (1.1 - 4 * age),
      -0.93 - age,
    )
    group.children.forEach((piece, i) => {
      if (i < 2) {
        const sign = i ? 1 : -1
        piece.position.set(sign * t * 0.84, -sign * t * 0.84, 0)
        piece.rotation.z = sign * t * 4
      } else {
        const angle = (i * Math.PI) / 4
        piece.visible = t > 0
        piece.position.set(
          t * 1.7 * Math.cos(angle),
          t * 1.45 * Math.sin(angle),
          -t,
        )
        piece.rotation.set(t * i, 0, t * 12)
      }
    })
  }
  return { start, update }
}
