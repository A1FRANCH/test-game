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
const catTail=new T.TubeGeometry(new T.CatmullRomCurve3([
 new T.Vector3(),new T.Vector3(.1,-.155,-.45),new T.Vector3(.23,.073,-.94),new T.Vector3(.28,.304,-.9)
]),24,.039,9,false)
const wingTips=[[.82,.38,.16],[1.38,.21,-.18],[1.21,.08,-.692],[.93,-.026,-.989],[.32,-.08,-.778]]
const membrane=new T.BufferGeometry()
membrane.setAttribute('position',new T.Float32BufferAttribute(wingTips.slice(1).flatMap(([x,y,z],i)=>{
 const [a,b,c]=wingTips[i]
 const mid=[(a+x)*.42,(b+y)*.4,(c+z)*.42]
 return [0,0,0,a,b,c,...mid,0,0,0,...mid,x,y,z]
}),3))
membrane.computeVertexNormals()
const wingSkin=new T.MeshStandardMaterial({color:0xd94c13,side:T.DoubleSide})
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
      const w = group(s * 0.19, 0.63, -0.04)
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
  function stride(hoof:boolean){
 for(const s of sides)for(const j of sides){
 const leg=group(.153*s, .51, .43*j)
 oval(leg,fur,0,-.13,0,.094,.21,.12)
 oval(leg,fur,0,-.32,.015,.06,.155,.068)
 oval(leg,hoof?gold:ink,0,-.45,.05,.08,.063,.107)
 motions.push(t=>{leg.rotation.x=s*j*.4*Math.sin(5*t)})
 }
 }
 if(id===8){
 wings()
 ball(fur,0,.59,0,.197,.205,.49).rotation.x=-.34
 ball(gold,0,.59,.26,.155,.16,.28).rotation.x=-.55
 ball(fur,0,.82,.38,.218,.201,.221)
 for(const s of sides){
 ball(0x981e30,s*.111,.84,.553,.108,.061,.039).rotation.z=s*.35
 ball(gold,s*.117,.875,.574,.134,.029,.031).rotation.z=s*.4
 }
 eyes(.824,.592,.103,.036)
 ball(gold,0,.754,.624,.079,.064,.125)
 shape(model,cone,orange,0,.704,.715,.047,.115,.046).rotation.x=Math.PI
 for(let j=-2;j<=2;j++){
 const plumes=[0xff3522,0xff9214,0xffef78]
 const c=plumes[2-Math.abs(j)]
 ball(c,j*.06,1.036-Math.abs(j)*.045,.266,.053,.26,.068).rotation.x=-.85
 const train=group(j*.068,.49,-.25)
 oval(train,c,0,0,-.48,.067,.051,.76-Math.abs(j)*.135)
 train.rotation.y=-j*.113
 motions.push(t=>{train.rotation.x=-.24+.16*Math.sin(4*t+j)})
 }
 }else if(id===9){
 stride(true)
 ball(fur,0,.59,0,.282,.255,.781)
 ball(fur,0,.775,.51,.208,.29,.246).rotation.x=.47
 ball(fur,0,.99,.693,.235,.26,.244)
 eyes(1,.893,.118)
 for(const s of sides){
 spike(fur,s*.151,1.224,.62,.078,.248,-s*.22)
 ball(0xffafcc,s*.146,.929,.874,.052,.023,.019)
 }
 shape(model,cone,gold,0,1.375,.823,.081,.47,.081).rotation.x=.28
 const tail=group(0,.68,-.615)
 ;[0xff7fbd,0xc789ff,0x71dafa,0x9273f8,0xffa4db].forEach((c,j)=>{
 ball(c,0,1.194-j*.093,.524-j*.117,.129,.123,.176)
 oval(tail,c,(j-2)*.049,-.19,-.25,.066,.083,.411).rotation.x=-.85+j*.067
 })
 motions.push(t=>{tail.rotation.y=.31*Math.sin(3*t)})
 }else if(id===11){
 stride(false)
 ball(0x221e3b,0,.533,0,.2,.171,.72)
 for(const j of sides)ball(fur,0,.56,j*.435,.23,.203,.281)
 ball(fur,0,.682,.714,.237,.201,.216)
 for(const s of sides){
 spike(fur,s*.156,.864,.67,.087,.189,-s*.25)
 ball(ink,s*.115,.746,.882,.111,.028,.033).rotation.z=s*.26
 }
 eyes(.713,.906,.099,.034)
 ball(ink,0,.634,.93,.053,.033,.031)
 const tail=group(0,.57,-.566)
 shape(tail,catTail,fur,0,0,0)
 motions.push(t=>{tail.rotation.y=.47*Math.sin(2.8*t)})
 }else if(id===10){
 ball(fur,0,.55,0,.237,.236,.672)
 ball(cream,0,.438,.08,.205,.15,.53)
 ball(fur,0,.731,.503,.182,.416,.19).rotation.x=.56
 ball(fur,0,.979,.733,.259,.202,.292)
 ball(0xe98619,0,.879,1,.198,.119,.265)
 ball(0x8d301b,0,.782,1,.183,.053,.244)
 ball(gold,0,.721,.986,.18,.052,.224)
 for(let i=0;i<7;i++)spike(0xed6615,0,.774+.39*Math.max(0,1-i/3),.64-i*.19,.079,.244)
 for(const s of sides){
 shape(model,cone,cream,s*.183,1.199,.56,.089,.537,.089).rotation.set(-.74,0,-s*.32)
 spike(fur,s*.239,1.066,.652,.092,.319,-s*1.01)
 ball(0xff4911,s*.163,1.01,.957,.073,.052,.046)
 ball(ink,s*.163,1.01,.996,.017,.044,.011)
 ball(gold,s*.168,1.061,.943,.13,.038,.057).rotation.z=s*.33
 ball(ink,s*.09,.931,1.206,.031,.022,.034)
 spike(cream,s*.133,.782,1.154,.035,.141,Math.PI)
 for(const j of sides){
 ball(fur,s*.18,.362,j*.308,.084,.18,.123).rotation.x=.5
 for(let k=-1;k<=1;k++)spike(cream,s*.185+k*.044,.199,j*.308-.033,.024,.111,Math.PI)
 }
 const wing=group(s*.14,.671,.19)
 wing.scale.x=s
 shape(wing,membrane,wingSkin,0,0,0)
 for(const [x,y,z] of wingTips){
 const dir=new T.Vector3(x,y,z)
 const rib=oval(wing,gold,x/2,y/2,z/2,.032,dir.length()/2+.024,.032)
 rib.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 }
 motions.push(t=>{wing.rotation.z=s*(.21+.49*Math.sin(t*4))})
 }
 const tail=group(0,.54,-.412)
 for(let j=0;j<11;j++){
 const r=.175-j*.013
 oval(tail,fur,Math.sin(j*.48)*.12,.014*j*j-.084*j,-j*.121,r,r,.164)
 }
 motions.push(t=>{tail.rotation.y=.34*Math.sin(t*3)})
 } else if ([0,1,2,4,6].includes(id)) {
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
    if(id===0)for(const j of [-1,0,1])ball(j?gold:orange,j*.085,.94,0,.061,.15,.087).rotation.z=-j*.46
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
      const rear=group(s*.26,.56,-.55)
oval(rear,fur,0,-.17,0,.185,.318,.21)
oval(rear,ink,0,-.462,.046,.143,.106,.213)
motions.push(t=>{rear.rotation.x=-s*.41*Math.sin(t*3.4)})
      const arm = group(s * 0.46, 0.862, .29)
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
      lizard=id===7
 const y=bunny ? 0.83 : lizard ? 0.57 : 0.76
    ball(fur, 0, 0.5, 0, 0.325, bunny ? 0.38 : 0.29, 0.45)
    ball(fur, 0, y, 0.354, 0.313, 0.299, 0.29)
    for (const s of sides) {
      if (lizard) ball(0xc5fc55, s * 0.207, y + 0.087, 0.56, 0.122, 0.12, 0.113)
      else if (bunny) {
        ball(fur, s * 0.13, 1.252, 0.326, 0.109, 0.339, 0.091).rotation.z =
          -s * 0.17
        ball(0xff9cac, s * 0.13, 1.267, 0.389, 0.064, 0.259, 0.044).rotation.z =
          -s * 0.17
      }       else
        spike(
          fur,
          s * 0.201,
          y + 0.28,
          0.314,
          0.12,
          0.322,
          -s * 0.26,
        )
      for (const j of sides) {
        const foot = ball(
          fur,
          s * 0.177,
          0.197,
          j * 0.233,
          0.094,
          0.217,
          0.111,
        )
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
      ball(
        cream,
        0,
        y - 0.072,
        0.609,
        0.165,
        0.098,
        0.1,
      )
      ball(
        bunny ? 0xfb8d9a : ink,
        0,
        y - 0.04,
        0.7,
        0.052,
        0.037,
        0.03,
      )
    }
    const tail = group(0, 0.48, -0.32)
    oval(
      tail,
      fur,
      0,
      0.08,
      -0.226,
      0.145,
      0.144,
      bunny ? 0.135 : 0.377,
    )
    motions.push((t) => {
      tail.rotation.y = Math.sin(t * 3) * 0.64
    })
    if (id === 5) oval(tail, cream, 0, 0.08, -0.539, 0.115, 0.108, 0.143)
    if (lizard)
      for (let j = 0; j < 5; j++)
        ball(
          [0xff6292, 0xffba38, 0x5ae99a, 0x64deff, 0xa28aff][j],
          0,
          (0.802) - 0.046 * j,
          0.166 - j * 0.13,
          0.112,
          0.133,
          0.112,
        )

  }
  if (id === 1) model.scale.setScalar(0.68)
  const height = [
    1.2, 1.2, 1.21, 1.71, 1.2, 1.32, 1.33, 1.04, 1.48, 1.74, 1.55, 1.2, 1.44,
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
