import * as T from 'three'
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import {axis,batch,box,group,material,mesh,post,ring,tau,vec} from './workshop.mjs'

RectAreaLightUniformsLib.init()
export function panel(scene,from,to,w,h,power,color=0xfff3e5){
 const light=new T.RectAreaLight(color,power,w,h)
 light.position.set(...from)
 light.lookAt(...to)
 scene.add(light)
}

// HDR panorama in linear radiance. Narrow vertical cards read as reflections
// on the shells, black lacquer and chrome even where direct light falls off.
export function studioMap(){
 const w=512,h=256,rgba=new Uint16Array(w*h*4),half=T.DataUtils.toHalfFloat
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=(x/w-.5)*tau,b=(y/h-.5)*Math.PI
   let warm=.034+.072*Math.cos(4*a)**8,blue=.038+.042*Math.max(0,Math.sin(b))
   if(b<-.2){warm*=.6;blue*=.37}
   if(b>.84&&b<1.31&&Math.cos(a*3)>.12)warm+=1.7
   if(b>-.32&&b<.65){
     if(Math.abs(a-2.51)<.156||Math.abs(a+.52)<.064)warm+=4
     if(Math.abs(a-.41)<.096||Math.abs(a+2.42)<.19)blue+=3.6
     if(Math.cos(26*a)>.978&&b<.11)warm+=1.88
   }
   if(b>.35&&b<.51&&Math.abs(a-1.4)<.53)warm+=2.2
   const i=(x+y*w)*4
   rgba[i]=half(warm+.57*blue)
   rgba[i+1]=half(.74*warm+.76*blue)
   rgba[i+2]=half(.48*warm+blue)
   rgba[i+3]=half(1)
 }
 const map=new T.DataTexture(rgba,w,h,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping
 map.needsUpdate=true
 return map
}

const steel=material(0x242328,.68,.34),brass=material(0xb98950,.78,.3)
const bezel=material(0x131518,.38,.45)
const radiant=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
export const lightGlass=radiant(4.5,2.1,.68)
const filament=radiant(12,6,1.95)

function fresnel(parent,from,to,cool){
 const head=group(parent,...from)
 head.lookAt(...to)
 const shell=group(head);shell.rotation.x=Math.PI/2
 post(shell,steel,0,0,0,.135,.36)
 post(shell,bezel,0,-.204,0,.084,.05,.126)
 for(let j=-4;j<5;j++)post(shell,steel,0,.034*j,0,.15,.013)
 for(const y of [-.16,.171]){
   post(shell,brass,0,y,0,.153,.012)
   post(shell,bezel,0,y+.012,0,.154,.012)
 }
 post(shell,cool?radiant(1.7,2.75,6):lightGlass,0,.187,0,.122,.013)
 for(let j=1;j<=6;j++)ring(head,cool?radiant(5,8,14):filament,0,0,.195,j*.017,.0029)
 for(let i=0;i<4;i++){
   const door=group(head)
   door.rotation.z=i*Math.PI/2
   box(door,steel,0,.195,.255,.21,.009,.154,.004).rotation.x=-.79
   axis(door,brass,[-.09,.145,.2],[.09,.145,.2],.008)
 }
 for(const d of [-1,1]){
   axis(head,brass,[d*.134,0,0],[d*.19,0,0],.028)
   box(head,bezel,d*.174,.123,0,.022,.26,.04)
 }
 box(head,steel,0,.25,0,.37,.03,.05)
 const anchor=vec(0,.25,0).applyQuaternion(head.quaternion).add(head.position)
 post(parent,steel,anchor.x,anchor.y+1,anchor.z,.018,2)
}

export function lightStage(scene){
 scene.environment=studioMap()
 scene.environmentIntensity=.40
 panel(scene,[-5,4.5,-2.35],[-2.8,1.6,0],2.6,.46,8,0xffbe87)
 panel(scene,[.7,3.95,-3.1],[0,.9,0],4.8,.68,11,0x86baff)
 panel(scene,[-.4,2.95,5.8],[.2,1,0],4.9,1.92,1.4)
 const rig=group(scene)
 const beams=[]
 for(const d of [-1,1]){
   // Visible backlight heads and their optical axes, shared with the haze pass.
   const source=[d*3.63,3.48,-2.26],target=[d<0?-1.94:1.7,.38,.34]
   fresnel(rig,source,target,d>0)
   beams.push({from:vec(...source),axis:vec(...target).sub(vec(...source)).normalize()})
   const kicker=new T.SpotLight(d<0?0xffad64:0x749fff,122,8,.39,.82,2)
   kicker.position.set(...source);kicker.target.position.set(...target)
   scene.add(kicker,kicker.target)
   // The two downstage keys cast cached shadows, independent of view direction.
   const key=new T.SpotLight(d<0?0xffdcaf:0xffe1c6,d<0?155:141,13,.565,.84,2)
   key.position.set(d*3.1,5.54,3.23)
   key.target.position.set(d*2.22,.91,-.12)
   key.castShadow=true
   key.shadow.mapSize.set(1536,1536)
   key.shadow.radius=2.2
   key.shadow.camera.near=1.5
   key.shadow.camera.far=12
   key.shadow.bias=-.00016
   key.shadow.normalBias=.006
   scene.add(key,key.target)
   const wash=new T.SpotLight(d<0?0xff5326:0x8754ff,32,6,.59,.92,2)
   wash.position.set(d*2.53,.07,-2.63)
   wash.target.position.set(d*2.3,2.1,-4.16)
   scene.add(wash,wash.target)
 }
 const drumKey=new T.SpotLight(0xffdfb7,86,9,.382,.85,2)
 drumKey.position.set(-.4,4.78,.59)
 drumKey.target.position.set(.31,.6,-1.09)
 scene.add(drumKey,drumKey.target)
 const bounce=new T.PointLight(0xff9e38,7.2,3.6,2)
 bounce.position.set(0,2.95,-3.1)
 scene.add(bounce)
 batch(rig)
 return beams
}

// One front-of-house followspot. Coordinates are relative to the instrument
// root so repositioning the ensemble also moves the focus cue.
export function followspot(scene,renderer,beams){
 const house=[],bulbs=new Map(),ambient=scene.environmentIntensity
 scene.traverse(o=>{
   if(o.isLight)house.push([o,o.intensity])
   if(o.material?.isMeshBasicMaterial&&!o.material.transparent)
     bulbs.set(o.material,o.material.color.clone())
 })
 const normal=beams.map(b=>({from:b.from.clone(),axis:b.axis.clone()}))
 const spot=new T.SpotLight(0xffe0b2,0,14,.3,.34,2)
 spot.castShadow=true
 spot.shadow.mapSize.set(1536,1536)
 spot.shadow.camera.near=1
 spot.shadow.camera.far=12
 spot.shadow.bias=-.00012
 spot.shadow.normalBias=.004
 scene.add(spot,spot.target)
 // Source offsets, aim height/depth, cone half-angle intensity and optional lateral aim.
 const cues={
   piano:[.85,5.85,2.85,1,.78,.30,232,-.38],
   drums:[-.75,5.3,2.72,.76,.04,.306,167],
   bass:[-.44,5.92,1.66,1.68,.04,.17,156],
   guitar:[.36,4.8,2.14,.61,0,.137,129]
 }
 return item=>{
   for(const [light,power] of house)light.intensity=item?0:power
   for(const [m,c] of bulbs)m.color.copy(c).multiplyScalar(item?0:1)
   scene.environmentIntensity=item?.034:ambient
   if(!item){
     spot.intensity=0
     beams.forEach((b,i)=>{b.from.copy(normal[i].from);b.axis.copy(normal[i].axis)})
     return
   }
   const [x,y,z,h,d,angle,power,offset=0]=cues[item.id],root=item.group.position
   spot.position.set(x,y,z).add(root)
   spot.target.position.set(offset,h,d).add(root)
   spot.angle=angle
   spot.intensity=power
   beams[0].from.copy(spot.position)
   beams[0].axis.subVectors(spot.target.position,spot.position).normalize()
   renderer.shadowMap.needsUpdate=true
   return Math.tan(angle)
 }
}
