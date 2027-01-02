import * as T from 'three'
import { shape, oval, rounded } from './models'
import { catalog } from './config'
const cone = new T.ConeGeometry(1, 1, 14)
const glow = new T.MeshStandardMaterial({
  color: 0x72faff,
  emissive: 0x2087c7,
  emissiveIntensity: 1.4,
})
const gold = 0xffb82e,
  cream = 0xfff2d2,
  orange = 0xff7922,
  ink = 0x151831
const colors = [
  0xffcd32, 0xa46a43, 0x2caa97, 0xf5e6f6, 0x274668, 0xe96724, 0x5a477c,
  0x5bdd85, 0xf5471b, 0xfff8fb, 0xffbd23, 0x332c56, 0x433a88, 0x404554,
]
const catTail = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    new T.Vector3(),
    new T.Vector3(0.1, -0.155, -0.45),
    new T.Vector3(0.23, 0.073, -0.94),
    new T.Vector3(0.28, 0.304, -0.9),
  ]),
  24,
  0.039,
  9,
  false,
)
// One continuous tapered surface, with a buried root and a pointed tip.
function makeDragonTail() {
  const path = new T.CatmullRomCurve3([
    new T.Vector3(),
    new T.Vector3(0.04, -0.11, -0.36),
    new T.Vector3(0.18, -0.08, -0.78),
    new T.Vector3(0.31, 0.13, -1.1),
    new T.Vector3(0.28, 0.41, -1.34),
  ])
  const segments = 36,
    sides = 16
  const geo = new T.TubeGeometry(path, segments, 1, sides, false)
  const vertices = geo.getAttribute('position'),
    v = new T.Vector3()
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      center = path.getPointAt(t),
      radius = 0.19 * (1 - t) ** 0.84
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      v.fromBufferAttribute(vertices, k)
        .sub(center)
        .multiplyScalar(radius)
        .add(center)
      vertices.setXYZ(k, v.x, v.y, v.z)
    }
  }
  geo.computeVertexNormals()
  return geo
}
const dragonTail = makeDragonTail()
const wingTips = [
  [0.82, 0.38, 0.16],
  [1.38, 0.21, -0.18],
  [1.21, 0.08, -0.692],
  [0.93, -0.026, -0.989],
  [0.32, -0.08, -0.778],
]
const membrane = new T.BufferGeometry()
membrane.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    wingTips.slice(1).flatMap(([x, y, z], i) => {
      const [a, b, c] = wingTips[i]
      const mid = [(a + x) * 0.42, (b + y) * 0.4, (c + z) * 0.42]
      return [0, 0, 0, a, b, c, ...mid, 0, 0, 0, ...mid, x, y, z]
    }),
    3,
  ),
)
membrane.computeVertexNormals()
const wingSkin = new T.MeshStandardMaterial({
  color: 0xd94c13,
  side: T.DoubleSide,
})
export function pet(scene: T.Scene, id: number) {
  const model = new T.Group()
  model.name = catalog[id][0]
  scene.add(model)
  const fur = colors[id],
    sides = [-1, 1],
    motions: ((time: number) => void)[] = []
  function group(x: number, y: number, z: number) {
    const g = new T.Group()
    model.add(g)
    g.position.set(x, y, z)
    return g
  }
  const ball = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => oval(model, c, x, y, z, w, h, d)
  function spike(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    tilt = 0,
  ) {
    shape(model, cone, c, x, y, z, r, h, r).rotation.z = tilt
  }
  function eyes(y: number, z: number, gap: number, size = 0.048) {
    for (const s of sides) {
      if (id === 13 || id === 6)
        ball(
          id === 13 ? 0xffffff : gold,
          s * gap,
          y,
          z - 0.02,
          size * 1.8,
          size * 1.8,
          size,
        )
      ball(
        id === 11 ? 0x8affde : ink,
        s * gap,
        y,
        z + (id === 13 || id === 6 ? size * 0.55 : 0),
        size,
        size * 1.2,
        size * 0.72,
      )
      ball(
        0xffffff,
        s * gap - 0.012,
        y + 0.018,
        z + size * (id === 13 || id === 6 ? 1.2 : 0.64),
        0.012,
        0.012,
        0.009,
      )
    }
  }
  function wings(butterfly = false) {
    for (const s of sides) {
      const w = group(s * (butterfly ? 0.055 : 0.19), 0.63, -0.04)
      if (butterfly) oval(w, 0x72faff, s * 0.085, 0, 0, 0.135, 0.11, 0.052)
      if (butterfly)
        for (const j of sides) {
          shape(
            w,
            rounded,
            glow,
            s * 0.36,
            j * 0.23,
            0,
            0.69,
            j > 0 ? 0.48 : 0.36,
            0.09,
          ).rotation.z = s * j * 0.52
          oval(w, 0xb252ff, s * 0.46, j * 0.29, 0.06, 0.136, 0.129, 0.04)
          oval(w, cream, s * 0.46, j * 0.29, 0.094, 0.05, 0.05, 0.02)
        }
      else
        for (let k = 0; k < 4; k++)
          oval(
            w,
            k % 2 ? gold : 0xff5122,
            s * (0.62 - k * 0.075),
            0.17 - k * 0.105,
            -k * 0.12,
            0.55 - k * 0.055,
            0.065,
            0.14,
          ).rotation.z = s * 0.27
      motions.push((t) => {
        if (butterfly) w.rotation.y = s * Math.sin(t * 8) * 0.95
        else w.rotation.z = s * Math.sin(t * 5) * 0.54
      })
    }
  }
  function stride(hoof: boolean) {
    for (const s of sides)
      for (const j of sides) {
        const leg = group(0.153 * s, 0.51, 0.43 * j)
        oval(leg, fur, 0, -0.13, 0, 0.094, 0.21, 0.12)
        oval(leg, fur, 0, -0.32, 0.015, 0.06, 0.155, 0.068)
        oval(leg, hoof ? gold : ink, 0, -0.45, 0.05, 0.08, 0.063, 0.107)
        motions.push((t) => {
          leg.rotation.x = s * j * 0.4 * Math.sin(5 * t)
        })
      }
  }
  if (id === 8) {
    wings()
    ball(fur, 0, 0.59, 0, 0.197, 0.205, 0.49).rotation.x = -0.34
    ball(gold, 0, 0.59, 0.26, 0.155, 0.16, 0.28).rotation.x = -0.55
    ball(fur, 0, 0.82, 0.38, 0.218, 0.201, 0.221)
    for (const s of sides) {
      ball(0x981e30, s * 0.111, 0.84, 0.553, 0.108, 0.061, 0.039).rotation.z =
        s * 0.35
      ball(gold, s * 0.117, 0.875, 0.574, 0.134, 0.029, 0.031).rotation.z =
        s * 0.4
    }
    eyes(0.824, 0.592, 0.103, 0.036)
    ball(gold, 0, 0.754, 0.624, 0.079, 0.064, 0.125)
    shape(
      model,
      cone,
      orange,
      0,
      0.704,
      0.715,
      0.047,
      0.115,
      0.046,
    ).rotation.x = Math.PI
    for (let j = -2; j <= 2; j++) {
      const plumes = [0xff3522, 0xff9214, 0xffef78]
      const c = plumes[2 - Math.abs(j)]
      ball(
        c,
        j * 0.06,
        1.036 - Math.abs(j) * 0.045,
        0.266,
        0.053,
        0.26,
        0.068,
      ).rotation.x = -0.85
      const train = group(j * 0.068, 0.49, -0.25)
      oval(train, c, 0, 0, -0.48, 0.067, 0.051, 0.76 - Math.abs(j) * 0.135)
      train.rotation.y = -j * 0.113
      motions.push((t) => {
        train.rotation.x = -0.24 + 0.16 * Math.sin(4 * t + j)
      })
    }
  } else if (id === 9) {
    stride(true)
    ball(fur, 0, 0.59, 0, 0.282, 0.255, 0.781)
    ball(fur, 0, 0.775, 0.51, 0.208, 0.29, 0.246).rotation.x = 0.47
    ball(fur, 0, 0.99, 0.693, 0.235, 0.26, 0.244)
    eyes(1, 0.893, 0.118)
    for (const s of sides) {
      spike(fur, s * 0.151, 1.224, 0.62, 0.078, 0.248, -s * 0.22)
      ball(0xffafcc, s * 0.146, 0.929, 0.874, 0.052, 0.023, 0.019)
    }
    shape(model, cone, gold, 0, 1.375, 0.823, 0.081, 0.47, 0.081).rotation.x =
      0.28
    const tail = group(0, 0.68, -0.615)
    ;[0xff7fbd, 0xc789ff, 0x71dafa, 0x9273f8, 0xffa4db].forEach((c, j) => {
      ball(c, 0, 1.194 - j * 0.093, 0.524 - j * 0.117, 0.129, 0.123, 0.176)
      oval(
        tail,
        c,
        (j - 2) * 0.049,
        -0.19,
        -0.25,
        0.066,
        0.083,
        0.411,
      ).rotation.x = -0.85 + j * 0.067
    })
    motions.push((t) => {
      tail.rotation.y = 0.31 * Math.sin(3 * t)
    })
  } else if (id === 11) {
    model.scale.setScalar(1.34)
    // Deep chest, tucked waist and separate haunches.
    ball(fur, 0, 0.589, -0.075, 0.222, 0.184, 0.484)
    ball(fur, 0, 0.573, 0.269, 0.292, 0.283, 0.375)
    ball(fur, 0, 0.583, -0.426, 0.246, 0.235, 0.287)
    ball(fur, 0, 0.693, 0.486, 0.265, 0.25, 0.319).rotation.x = -0.35
    ball(fur, 0, 0.74, 0.733, 0.306, 0.25, 0.253)
    ball(0x201d34, 0, 0.608, 0.901, 0.219, 0.105, 0.164)
    for (const s of sides) {
      ball(ink, s * 0.221, 0.9, 0.64, 0.084, 0.091, 0.055)
      ball(0x40395b, s * 0.172, 0.692, 0.827, 0.139, 0.119, 0.131)
      ball(0x111024, s * 0.135, 0.788, 0.948, 0.102, 0.055, 0.026).rotation.z =
        s * 0.28
      ball(0x84ffcb, s * 0.135, 0.787, 0.967, 0.065, 0.023, 0.016).rotation.z =
        s * 0.28
      ball(ink, s * 0.136, 0.787, 0.983, 0.009, 0.023, 0.006)
      ball(fur, s * 0.129, 0.849, 0.926, 0.145, 0.048, 0.055).rotation.z =
        s * 0.28
      ball(0x544e6d, s * 0.084, 0.662, 0.989, 0.119, 0.084, 0.101)
      spike(cream, s * 0.113, 0.588, 1.038, 0.024, 0.089, Math.PI)
      for (const j of sides) {
        const leg = group(s * 0.195, 0.542, j * 0.385)
        oval(leg, fur, 0, -0.069, 0, 0.14, 0.229, 0.177)
        oval(leg, ink, 0, -0.288, -0.024, 0.084, 0.2, 0.096)
        oval(leg, fur, 0, -0.47, 0.036, 0.101, 0.075, 0.151)
        motions.push((t) => {
          leg.rotation.x = s * j * 0.39 * Math.sin(t * 5)
        })
      }
    }
    ball(ink, 0, 0.723, 1.066, 0.083, 0.045, 0.04)
    const tail = group(0, 0.57, -0.566)
    shape(tail, catTail, fur, 0, 0, 0)
    motions.push((t) => {
      tail.rotation.y = 0.47 * Math.sin(2.8 * t)
    })
  } else if (id === 10) {
    ball(fur, 0, 0.55, 0, 0.237, 0.236, 0.672)
    ball(cream, 0, 0.438, 0.08, 0.205, 0.15, 0.53)
    ball(fur, 0, 0.731, 0.503, 0.182, 0.416, 0.19).rotation.x = 0.56
    ball(fur, 0, 0.979, 0.733, 0.259, 0.202, 0.292)
    ball(0xe98619, 0, 0.879, 1, 0.198, 0.119, 0.265)
    ball(0x8d301b, 0, 0.782, 1, 0.183, 0.053, 0.244)
    ball(gold, 0, 0.721, 0.986, 0.18, 0.052, 0.224)
    for (let i = 0; i < 7; i++)
      spike(
        0xed6615,
        0,
        0.774 + 0.39 * Math.max(0, 1 - i / 3),
        0.64 - i * 0.19,
        0.079,
        0.244,
      )
    for (const s of sides) {
      shape(
        model,
        cone,
        cream,
        s * 0.183,
        1.199,
        0.56,
        0.089,
        0.537,
        0.089,
      ).rotation.set(-0.74, 0, -s * 0.32)
      spike(fur, s * 0.239, 1.066, 0.652, 0.092, 0.319, -s * 1.01)
      ball(0xff4911, s * 0.163, 1.01, 0.957, 0.073, 0.052, 0.046)
      ball(ink, s * 0.163, 1.01, 0.996, 0.017, 0.044, 0.011)
      ball(gold, s * 0.168, 1.061, 0.943, 0.13, 0.038, 0.057).rotation.z =
        s * 0.33
      ball(ink, s * 0.09, 0.931, 1.206, 0.031, 0.022, 0.034)
      spike(cream, s * 0.133, 0.782, 1.154, 0.035, 0.141, Math.PI)
      for (const j of sides) {
        ball(fur, s * 0.18, 0.362, j * 0.308, 0.084, 0.18, 0.123).rotation.x =
          0.5
        for (let k = -1; k <= 1; k++)
          spike(
            cream,
            s * 0.185 + k * 0.044,
            0.199,
            j * 0.308 - 0.033,
            0.024,
            0.111,
            Math.PI,
          )
      }
      const wing = group(s * 0.14, 0.671, 0.19)
      wing.scale.x = s
      shape(wing, membrane, wingSkin, 0, 0, 0)
      for (const [x, y, z] of wingTips) {
        const dir = new T.Vector3(x, y, z)
        const rib = oval(
          wing,
          gold,
          x / 2,
          y / 2,
          z / 2,
          0.032,
          dir.length() / 2 + 0.024,
          0.032,
        )
        rib.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          dir.normalize(),
        )
      }
      motions.push((t) => {
        wing.rotation.z = s * (0.21 + 0.49 * Math.sin(t * 4))
      })
    }
    const tail = group(0, 0.54, -0.412)
    shape(tail, dragonTail, fur, 0, 0, 0).name = 'Dragon tail'
    motions.push((t) => {
      tail.rotation.y = 0.34 * Math.sin(t * 3)
    })
  } else if ([0, 1, 2, 4, 6].includes(id)) {
    if (id === 0) shape(model, rounded, fur, 0, 0.57, 0, 0.73, 0.7, 0.66)
    else {
      ball(
        id === 2 ? 0xe7dcc4 : fur,
        0,
        0.49,
        0,
        0.33,
        id === 4 ? 0.45 : 0.32,
        id === 2 ? 0.48 : 0.35,
      )
      ball(fur, 0, 0.81, 0.12, 0.32, 0.3, 0.296)
      ball(cream, 0, 0.46, 0.215, 0.252, 0.27, 0.176)
    }
    const y = id === 0 ? 0.65 : 0.835,
      z = id === 0 ? 0.33 : 0.39
    eyes(y, z, 0.132, id === 6 ? 0.074 : 0.047)
    ball(
      orange,
      0,
      y - 0.095,
      z + 0.046,
      id === 2 ? 0.172 : 0.09,
      0.052,
      id === 2 ? 0.15 : 0.096,
    )
    for (const s of sides) {
      const leg = group(s * 0.148, 0.26, 0)
      oval(leg, orange, 0, -0.09, 0, 0.043, 0.12, 0.046)
      oval(leg, orange, 0, -0.19, 0.07, 0.091, 0.051, 0.145)
      if (id === 2)
        for (const j of [-1, 0, 1])
          oval(
            leg,
            orange,
            j * 0.057,
            -0.191,
            0.144,
            0.056,
            0.035,
            0.119,
          ).rotation.y = j * 0.42
      motions.push((t) => {
        leg.rotation.x = s * Math.sin(7 * t) * 0.57
      })
      {
        const wing = ball(
          id === 0 ? gold : id === 2 ? 0x246e89 : fur,
          s * 0.33,
          0.49,
          0,
          0.088,
          0.19,
          0.235,
        )
        motions.push((t) => {
          if (id === 1 || id === 2 || id === 6) {
            const flap = Math.sin(t * (id === 1 ? 12 : 6)) * 0.68
            wing.scale.set(0.057, 0.41, 0.25)
            wing.position.x = s * (0.27 + 0.34 * Math.cos(flap))
            wing.position.y = 0.57 + 0.34 * Math.sin(flap)
            wing.rotation.z = s * (flap - Math.PI / 2)
          } else wing.rotation.z = s * (0.13 + Math.sin(t * 4) * 0.16)
        })
      }
      if (id === 6) spike(fur, s * 0.205, 1.08, 0.09, 0.115, 0.27, -s * 0.31)
      if (id === 4)
        ball(0x9deaff, s * 0.14, 0.953, 0.335, 0.115, 0.041, 0.037).rotation.z =
          s * 0.26
      if (id === 1) ball(0x623e28, s * 0.2, 0.74, 0.325, 0.084, 0.053, 0.04)
    }
    if (id === 1)
      ball(0x613e32, 0, 0.515, -0.39, 0.157, 0.078, 0.32).rotation.x = 0.35
    if (id === 2) ball(cream, 0, 0.64, 0.105, 0.278, 0.047, 0.28)
    if (id === 0)
      for (const j of [-1, 0, 1])
        ball(
          j ? gold : orange,
          j * 0.085,
          0.94,
          0,
          0.061,
          0.15,
          0.087,
        ).rotation.z = -j * 0.46
  } else if (id === 12) {
    ball(fur, 0, 0.6, 0, 0.112, 0.36, 0.13)
    ball(fur, 0, 0.885, 0, 0.16, 0.158, 0.164)
    eyes(0.89, 0.14, 0.068, 0.035)
    wings(true)
    for (const s of sides) {
      ball(fur, s * 0.103, 1.08, 0, 0.017, 0.19, 0.017).rotation.z = -s * 0.42
      ball(gold, s * 0.18, 1.25, 0, 0.049, 0.049, 0.049)
    }
  } else if (id === 13) {
    model.scale.setScalar(1.38)
    ball(fur, 0, 0.68, -0.21, 0.45, 0.36, 0.64)
    ball(0xabb4c1, 0, 0.8, -0.24, 0.418, 0.31, 0.55)
    ball(fur, 0, 1.06, 0.245, 0.36, 0.343, 0.33)
    ball(0x786d71, 0, 0.96, 0.517, 0.235, 0.158, 0.115)
    eyes(1.14, 0.545, 0.136, 0.043)
    for (const s of sides) {
      ball(ink, s * 0.052, 1, 0.623, 0.032, 0.022, 0.02)
      const rear = group(s * 0.26, 0.56, -0.55)
      oval(rear, fur, 0, -0.17, 0, 0.185, 0.318, 0.21)
      oval(rear, ink, 0, -0.462, 0.046, 0.143, 0.106, 0.213)
      motions.push((t) => {
        rear.rotation.x = -s * 0.41 * Math.sin(t * 3.4)
      })
      ball(fur, s * 0.317, 0.814, 0.143, 0.267, 0.247, 0.285)
      const arm = group(s * 0.408, 0.845, 0.217)
      oval(arm, fur, 0, -0.05, 0, 0.237, 0.25, 0.242)
      oval(arm, fur, s * 0.079, -0.326, 0, 0.222, 0.462, 0.22)
      oval(arm, 0x665c66, s * 0.09, -0.691, 0.074, 0.181, 0.162, 0.185)
      motions.push((t) => {
        arm.rotation.x = s * 0.28 * Math.sin(t * 3.4)
      })
    }
    ball(gold, 0, 1.359, 0.225, 0.317, 0.088, 0.304)
    for (let j = 0; j < 7; j++)
      spike(
        gold,
        0.23 * Math.sin(j * 0.898),
        1.48,
        0.225 + 0.23 * Math.cos(j * 0.898),
        0.086,
        0.26,
      )
  } else {
    const bunny = id === 3,
      lizard = id === 7
    const y = bunny ? 0.83 : lizard ? 0.57 : 0.76
    ball(fur, 0, 0.5, 0, 0.325, bunny ? 0.38 : 0.29, 0.45)
    ball(fur, 0, y, 0.354, 0.313, 0.299, 0.29)
    for (const s of sides) {
      if (lizard) ball(0xc5fc55, s * 0.207, y + 0.087, 0.56, 0.122, 0.12, 0.113)
      else if (bunny) {
        ball(fur, s * 0.13, 1.252, 0.326, 0.109, 0.339, 0.091).rotation.z =
          -s * 0.17
        ball(0xff9cac, s * 0.13, 1.267, 0.389, 0.064, 0.259, 0.044).rotation.z =
          -s * 0.17
      } else spike(fur, s * 0.201, y + 0.28, 0.314, 0.12, 0.322, -s * 0.26)
      for (const j of sides) {
        const foot = ball(fur, s * 0.177, 0.197, j * 0.233, 0.094, 0.217, 0.111)
        motions.push((t) => {
          if (id === 3) {
            const phase = Math.min(1, (t % 1.15) / 0.8)
            foot.rotation.x = j * Math.sin(phase * Math.PI) * 0.95
            foot.position.y = 0.197 + 0.07 * Math.sin(phase * Math.PI)
          } else foot.rotation.x = s * j * 0.42 * Math.sin(t * 5)
        })
      }
    }
    eyes(y + 0.082, lizard ? 0.66 : 0.61, lizard ? 0.207 : 0.134)
    if (!lizard) {
      ball(cream, 0, y - 0.072, 0.609, 0.165, 0.098, 0.1)
      ball(bunny ? 0xfb8d9a : ink, 0, y - 0.04, 0.7, 0.052, 0.037, 0.03)
    }
    const tail = group(0, 0.48, -0.32)
    oval(tail, fur, 0, 0.08, -0.226, 0.145, 0.144, bunny ? 0.135 : 0.377)
    motions.push((t) => {
      tail.rotation.y = Math.sin(t * 3) * 0.64
    })
    if (id === 5) oval(tail, cream, 0, 0.08, -0.539, 0.115, 0.108, 0.143)
    if (lizard)
      for (let j = 0; j < 5; j++)
        ball(
          [0xff6292, 0xffba38, 0x5ae99a, 0x64deff, 0xa28aff][j],
          0,
          0.802 - 0.046 * j,
          0.166 - j * 0.13,
          0.112,
          0.133,
          0.112,
        )
  }
  if (id === 1) model.scale.setScalar(0.68)
  const height = [
    1.2, 1.2, 1.21, 1.71, 1.2, 1.32, 1.33, 1.04, 1.48, 1.74, 1.55, 1.57, 1.44,
    2.37,
  ][id]
  // A short grounded phase separates the rabbit's jumps. Flying species never touch the floor.
  const altitude = [0, 1.25, 0.88, 0, 0, 0, 1.65, 0, 1.98, 0, 2.65, 0, 1.48, 0][
    id
  ]
  function animate(time: number) {
    const phase = (time % 1.15) / 0.8
    const hopping = id === 3 && phase < 1
    if (id === 3) {
      model.position.y = hopping ? 4 * 1.05 * phase * (1 - phase) : 0
      model.rotation.x = hopping
        ? 0.22 * Math.sin((phase - 0.5) * Math.PI * 2)
        : 0
    } else if (altitude) {
      model.position.y =
        altitude + (id === 10 ? 0 : 0.18 * Math.sin(time * 2.65))
      model.rotation.z = 0.09 * Math.sin(time * 1.7)
      model.rotation.x = -0.045 * Math.cos(time * 2.65)
    } else model.position.y = Math.abs(Math.sin(time * 5)) * 0.045
    for (const motion of motions) motion(time)
    return id !== 3 || hopping
  }
  return {
    id,
    model,
    height: id === 1 ? height * model.scale.y : height,
    animate,
  }
}
