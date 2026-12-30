import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import {film} from './film.mjs'
import {finish} from './finish.mjs'

const canvas=document.querySelector('#scene canvas')
const stage=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,65)
const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'low-power'})
if(!context){
  $('scene').classList.add('fallback')
  for(const [id,name] of Object.entries(names)){
    const button=document.createElement('button')
    button.textContent=name
    button.onclick=()=>showPart(id)
    $('hotspots').append(button)
  }
}else{
const renderer=new T.WebGLRenderer({canvas,context,antialias:true,powerPreference:'low-power'})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.145
stage.background=new T.Color(0x0a0607)
stage.fog=new T.FogExp2(0x140d11,.022)
const guitarX=2.98
const players=[
 ['piano','三角钢琴',-2.61,.26,4.05,.88],
 ['drums','爵士鼓组',0,-1.12,2.96,.06],
 ['bass','低音提琴',1.93,-.24,3.16,-.27],
 ['guitar','尼龙吉他',guitarX,1.04,1.89,-.32]
]
const mat=(color,metalness=0,roughness=.6)=>new T.MeshStandardMaterial({color,metalness,roughness})
const gold=mat(0xb57d3e,.66,.31),black=mat(0x17161a,.3),oak=mat(0x572719)
function add(geometry,material,x,y,z,parent=stage){
 const m=new T.Mesh(geometry,material)
 m.position.set(x,y,z);parent.add(m);m.receiveShadow=true
 return m
}
function cylinder(r,h,m,x,y,z,group){
 return add(new T.CylinderGeometry(r,r,h,48),m,x,y,z,group)
}
function block(w,h,d,m,x,y,z,parent){
 return add(new T.BoxGeometry(w,h,d),m,x,y,z,parent)
}
let seed=43435
function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const wood=texture(2048,2048,(c,w,h)=>{
 for(let y=0;y<h;y+=32){
   c.fillStyle='#2b1a14';c.fillRect(0,y,w,32)
   for(let x=-rand()*580;x<w;x+=580){
     c.fillStyle='hsl('+(21+4*rand())+' 32% '+(19+rand()*5)+'%)'
     c.fillRect(x+1,y+1,578,30)
     for(let i=0;i<95;i++){
       c.fillStyle=rand()>.4?'#14070019':'#fcb07214'
       c.fillRect(x+rand()*290,y+1+rand()*29,rand()*290,rand()*1.2)
     }
   }
 }
})
wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(1.5,1)
const floor=add(new T.PlaneGeometry(24,15),new T.MeshStandardMaterial({map:wood,roughness:.91,envMapIntensity:.22}),0,-.01,0)
floor.rotation.x=-Math.PI/2
// Folded velvet cyclorama
const drape=new T.PlaneGeometry(29,10,620,34),pos=drape.attributes.position
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),y=pos.getY(i),s=x+.014*y*Math.sin(x*1.7)
 pos.setZ(i,.146*Math.sin(s*11)+.056*Math.sin(s*22+.6)+.043*Math.cos(s*5)+.017*x*x)
}
drape.computeVertexNormals()
add(drape,mat(0x451723,0,.96),0,4.86,-4.0)
for(let i=-1;i<=1;i+=2){
 for(let j=0;j<5;j++)cylinder(.18,8,j%2?black:gold,i*(5.85+j*.32),3.94,-2+j*.72)
}
const carpet=texture(1024,640,(c,w,h)=>{
 c.fillStyle='#411821';c.fillRect(0,0,w,h)
 for(let i=0;i<10;i++){
   c.strokeStyle=['#874735','#c89965','#231d23','#623025'][i%4]
   c.lineWidth=i===6?11:3;const k=5+6*i;c.strokeRect(k,k,w-2*k,h-2*k)
 }
 for(let y=0;y<13;y++)for(let x=0;x<22;x++){
   c.save();c.translate(80+x*41,75+y*41);c.rotate(Math.PI/4)
   c.fillStyle='#a365464f';c.fillRect(-10,-10,20,20);c.fillStyle='#1a0e1c88';c.fillRect(-6,-6,12,12);c.restore()
 }
})
const rug=add(new T.PlaneGeometry(3.63,2.48),new T.MeshStandardMaterial({map:carpet}),0,0,-1.12)
rug.rotation.x=-Math.PI/2
const glow=texture(256,256,c=>{
 const g=c.createRadialGradient(128,128,0,128,128,128)
 g.addColorStop(0,'#fff');g.addColorStop(.31,'#ffffff80');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(0,0,256,256)
})
function halo(x,y,z,size,color,opacity){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 sprite.position.set(x,y,z);sprite.scale.setScalar(size);stage.add(sprite)
}
// Local softboxes supply broad highlights without ambient or environment light.
RectAreaLightUniformsLib.init()
function panel(scene,from,to,w,h,power,color=0xfff3e5){
 const light=new T.RectAreaLight(color,power,w,h)
 light.position.set(...from)
 light.lookAt(...to)
 scene.add(light)
}
panel(stage,[-6.9,5.1,-2.3],[-2.8,1.6,0],2.4,.48,4.2)
panel(stage,[.2,4.4,-3.1],[0,.9,0],4.8,1.25,4.2)
panel(stage,[.6,2.6,5.8],[.2,1,0],5.4,2.4,4.6)
function softSpot(x,z,tx,tz,power,angle){
 const lamp=new T.SpotLight(0xffeed9,power,15,angle,.94,2)
 lamp.position.set(x,5.8,z)
 lamp.target.position.set(tx,.7,tz)
 lamp.castShadow=true
 lamp.shadow.mapSize.set(1024,1024)
 lamp.shadow.radius=4.5
 lamp.shadow.normalBias=.008
 lamp.shadow.bias=-.00025
 stage.add(lamp,lamp.target)
}
softSpot(-3.8,3.1,-1.65,-.4,212,.87)
softSpot(3.7,3.4,1.94,-.18,196,.84)
for(const x of [-3.62,3.62]){
 const y=3.41,z=-2.4
 cylinder(.012,3,black,x,y+1.65,z)
 cylinder(.15,.25,black,x,y+.06,z)
 cylinder(.155,.03,gold,x,y-.06,z)
 add(new T.SphereGeometry(.099),new T.MeshBasicMaterial({color:0xffeed0}),x,y-.11,z)
 halo(x,y-.16,z+.08,1.32,0xffce99,.13)
}
const shadow=new T.MeshBasicMaterial({map:glow,color:0x050202,transparent:true,opacity:.62,depthWrite:false})
const loader=new GLTFLoader(),items=[],ray=new T.Raycaster()
let over
$('inspector').addEventListener('close',()=>select(null))
function select(item){
 if(item===over)return
 over=item
 for(const it of items){
  const on=it===over
  for(const m of it.materials){
    m.emissive.copy(m.userData.base)
    if(on)m.emissive.add(new T.Color(.073,.034,.009))
  }
  it.pool.visible=on
  it.btn.classList.toggle('lit',on)
 }
 canvas.style.cursor=over?'pointer':'default'
 paint()
}
const project=v=>{v.project(camera);return [(1+v.x)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2]}
const expose=film(renderer,stage,camera)
function paint(){
 expose()
 for(const item of items){
   const [x,y]=project(item.base.clone())
   item.btn.style.left=x+'px';item.btn.style.top=y+'px'
 }
 const [x,y]=project(new T.Vector3(0,3.19,-3.66))
 $('sign').style.left=x+'px';$('sign').style.top=Math.max(y,88+$('sign').offsetHeight*.56)+'px'
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false)
 camera.aspect=w/h
 const dist=Math.max(9.95,16.7/camera.aspect)
 camera.position.set(0,1.54+dist*.265,dist)
 camera.lookAt(0,1.44,0)
 camera.updateProjectionMatrix()
 paint()
}
new ResizeObserver(resize).observe(canvas)
resize()
for(const [id,name,x,z,size,angle] of players){
 const btn=document.createElement('button')
 btn.type='button';btn.textContent='';btn.dataset.id=id
 btn.setAttribute('aria-label',name+' · 调音')
 btn.onclick=()=>showPart(id)
 $('hotspots').append(btn)
 loader.load('/models/'+id+'.glb',({scene:model})=>{
   const bounds=new T.Box3().setFromObject(model),dims=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
   const group=new T.Group(),materials=new Set()
   model.position.sub(center);model.position.y+=dims.y/2
   group.add(model)
   group.rotation.y=angle
   const scale=size/Math.max(dims.x,dims.y,dims.z)
   group.scale.setScalar(scale)
   group.position.set(x,id==='guitar' ? .135 : .015,z)
   model.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=true;o.receiveShadow=true
      if(id==='piano'&&o.userData.midi)o.castShadow=false
      for(const m of [o.material].flat()){
        if(!m.emissive)continue
        m.userData.base=m.emissive.clone()
        if(!materials.has(m))finish(id,m)
        materials.add(m)
      }
   })
   stage.add(group)
   renderer.shadowMap.needsUpdate=true
   const w=id==='piano'?3.55:id==='drums'?3.2:1.5
   for(const [mat,y] of [[shadow,.009],[new T.MeshBasicMaterial({map:glow,color:0xffba68,opacity:.26,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),.011]]){
     const pool=add(new T.PlaneGeometry(w,w*.76),mat,x,y,z)
     pool.rotation.x=-Math.PI/2
     if(mat!==shadow){
       pool.visible=false
       const item={id,group,btn,pool,materials,base:new T.Vector3(x,0,z+w*.31)}
       items.push(item)
       btn.onfocus=btn.onmouseenter=()=>select(item)
       btn.onblur=btn.onmouseleave=()=>select(null)
       btn.dataset.ready='true'
     }
   }
   paint()
 },undefined,()=>{
   btn.textContent=name;btn.classList.add('missing')
   items.push({btn,base:new T.Vector3(x,0,z),group:new T.Group(),materials:[],pool:{}})
   paint()
 })
}
// Guitar stand
for(const dir of [-1,1]){
 const leg=cylinder(.021,.77,black,guitarX+.21*dir,.31,1.02)
 leg.rotation.z=dir*.62
 cylinder(.04,.12,gold,guitarX+.33*dir,.07,1.02)
}
function hit(e){
 const rect=canvas.getBoundingClientRect()
 ray.setFromCamera(new T.Vector2((e.clientX-rect.x)*2/rect.width-1,1-(e.clientY-rect.y)*2/rect.height),camera)
 let target=null,min=Infinity
 for(const it of items){
   const result=ray.intersectObject(it.group,true)[0]
   if(result&&result.distance<min){target=it;min=result.distance}
 }
 return target
}
canvas.onpointermove=e=>select(hit(e))
canvas.onpointerleave=()=>{if(!$('inspector').open)select(null)}
canvas.onclick=e=>{const item=hit(e);if(item)showPart(item.id)}



// A separate turntable shares geometry and textures with the stage.
const viewer=$('model').querySelector('canvas'),detail=new T.Scene()

const lens=new T.PerspectiveCamera(32,1,.05,60),pivot=new T.Group()
let display,frame,drag,last,hold=0,closeup=false,magnification=1
const zoom=document.createElement('button')
zoom.id='keyView'
$('model').append(zoom)
const keyboard=new T.Vector3()
function viewKeys(on){
  magnification=1
  closeup=on
  zoom.textContent=on?'查看全琴':'键盘近景'
  zoom.setAttribute('aria-pressed',String(on))
  pivot.rotation.set(on ? .82 : .38,on ? 0 : -.62,0)
  hold=performance.now()+1200
  fit()
}
zoom.onclick=()=>viewKeys(!closeup)
detail.add(pivot)
panel(detail,[1.6,2.5,2.1],[0,0,0],2.4,1.6,11)
panel(detail,[-2.5,.8,1.4],[0,0,0],1.3,3,6,0xfffaf4)
panel(detail,[-1.1,2.6,-2.4],[0,0,0],3.1,1.3,4)
function fit(){
  const w=viewer.clientWidth,h=viewer.clientHeight
  if(!display||!w||!h)return
  display.setSize(w,h,false)
  lens.aspect=w/h
  lens.position.z=closeup?pivot.scale.x*2.72/lens.aspect:4.3/Math.min(1,lens.aspect)
  lens.zoom=magnification
  lens.updateProjectionMatrix()
}
new ResizeObserver(fit).observe(viewer)
viewer.addEventListener('wheel',e=>{
  e.preventDefault()
  magnification=T.MathUtils.clamp(magnification*Math.exp(-e.deltaY*.001),.65,2.4)
  hold=performance.now()+1800
  fit()
},{passive:false})
function spin(time){
  if(!$('inspector').open)return
  if(!drag&&!closeup&&time>hold)pivot.rotation.y-=Math.min(time-last,60)*.00021
  last=time
  pivot.position.set(0,0,0)
  if(closeup)pivot.position.copy(keyboard).multiplyScalar(-pivot.scale.x).applyQuaternion(pivot.quaternion)
  display.render(detail,lens)
  frame=requestAnimationFrame(spin)
}
window.addEventListener('inspect',({detail:id})=>{
  const source=items.find(it=>it.id===id)?.group
  if(!source?.children.length)return
  if(!display){
    display=new T.WebGLRenderer({canvas:viewer,alpha:true,antialias:true})
    display.setPixelRatio(Math.min(devicePixelRatio,1.6))
    display.toneMapping=T.ACESFilmicToneMapping
    display.toneMappingExposure=1.04
  }
  magnification=1
  select(null)
  const copy=source.clone()
  copy.position.set(0,0,0)
  copy.rotation.set(0,0,0)
  const bounds=new T.Box3().setFromObject(copy),size=bounds.getSize(new T.Vector3())
  copy.position.copy(bounds.getCenter(new T.Vector3())).negate()
  pivot.clear()
  pivot.add(copy)
  pivot.scale.setScalar(({piano:2.1,drums:1.91,bass:2.23,guitar:2.23}[id])/Math.max(Math.hypot(size.x,size.z)*.91,size.y))
  pivot.rotation.set((id==='drums'||id==='piano') ? .27 : 0,id==='piano' ? .55 : source.rotation.y,0,'XYZ')
  zoom.hidden=id!=='piano'
  closeup=false
  if(id==='piano'){
    copy.updateMatrixWorld(true)
    const keys=new T.Box3()
    copy.traverse(o=>{if(o.userData.midi)keys.expandByObject(o)})
    keys.getCenter(keyboard)
    viewKeys(false)
  }
  fit()
  last=performance.now()
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(spin)
})
viewer.onpointerdown=e=>{
  viewer.setPointerCapture(e.pointerId)
  drag=[e.clientX,e.clientY]
}
viewer.onpointermove=e=>{
  if(!drag)return
  pivot.rotation.y+=(e.clientX-drag[0])*.012
  if(closeup)pivot.rotation.y=T.MathUtils.clamp(pivot.rotation.y,-.43,.43)
  pivot.rotation.x=T.MathUtils.clamp(pivot.rotation.x+(e.clientY-drag[1])*.009,closeup ? .16 : -1.2,1.2)
  drag=[e.clientX,e.clientY]
}
viewer.onlostpointercapture=()=>{drag=null;hold=performance.now()+1800}
$('inspector').addEventListener('close',()=>{cancelAnimationFrame(frame);drag=null;pivot.clear()})
}
