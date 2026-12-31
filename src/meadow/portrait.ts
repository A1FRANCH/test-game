import * as T from 'three'
import {pet} from './pets'
const cache=new Map<number,string>()
let renderer:T.WebGLRenderer|undefined
export function portrait(id:number){
 const known=cache.get(id)
 if(known)return known
 const scene=new T.Scene()
 const {model}=pet(scene,id)
 const [y,r]=[[.657,.51],[.84,.417],[.826,.425],[1.05,.609],[.82,.4],[.879,.487],[.88,.475],[.65,.46],[.913,.431],[1.2,.495],[1.028,.54],[.721,.337],[.887,.48],[1.174,.49]][id]
 model.scale.setScalar(1)
 const cam=new T.OrthographicCamera(-r,r,r,-r,.01,10)
 cam.position.set(.49,y+.17,4)
 cam.lookAt(0,y,.45)
 const sun=new T.DirectionalLight(0xfff3d9,2.1)
 sun.position.set(-3,4,5)
 scene.add(sun,new T.HemisphereLight(0xffffff,0xc3c1f4,1.94))
 renderer??=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setSize(120,120)
 renderer.render(scene,cam)
 const url=renderer.domElement.toDataURL()
 cache.set(id,url)
 return url
}