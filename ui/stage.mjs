import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

import {lightStage,panel,followspot} from './lighting.mjs'
import {club,contact} from './club.mjs'
import {dressPiano} from './workshop.mjs'
import {marquee} from './marquee.mjs'
import {film,dissolve} from './film.mjs'
import {finish} from './finish.mjs'

const canvas=document.querySelector('#scene canvas')
const stage=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,65)
const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
if(!context){
  $('scene').classList.add('fallback')
  for(const [id,name] of Object.entries(names)){
    const button=document.createElement('button')
    button.textContent=name
    button.onclick=()=>showPart(id)
    $('hotspots').append(button)
  }
}else{
const renderer=new T.WebGLRenderer({canvas,context,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
stage.background=new T.Color(0x0a0607)
stage.fog=new T.FogExp2(0x140d11,.022)
// All four GLBs use metres. Only the detail viewer normalizes framing.
const metre=1.42
const players=[
 ['piano','三角钢琴',-2.40,-.68,-.39,0],
 ['drums','爵士鼓组',.21,-1.03,.035,.008],
 ['bass','低音提琴',2.25,-.35,-.34,0],
 ['guitar','尼龙吉他',3.06,.90,-.37,.070]
]
const reflect=club(stage,renderer,camera)
const beams=lightStage(stage)
marquee(stage)
const loader=new GLTFLoader(),items=[]
// The stage is static, so one unlit ID pass replaces repeated ray tests
// against every string, tuning pin and cymbal triangle on pointer movement.
const picking=new T.Scene(),mask=new T.WebGLRenderTarget(1,1)
let pixels
function indexStage(){
 const w=Math.min(1536,canvas.clientWidth),h=Math.ceil(w/camera.aspect)
 mask.setSize(w,h)
 pixels=new Uint8Array(w*h*4)
 renderer.setRenderTarget(mask)
 renderer.render(picking,camera)
 renderer.readRenderTargetPixels(mask,0,0,w,h,pixels)
 renderer.setRenderTarget(null)
}
let over=null,cueTimer,active=null
function select(item){
 if(item===over)return
 over=item
 for(const it of items){
  const on=it===over
  it.btn.classList.toggle('lit',on)
 }
 canvas.style.cursor=over?'pointer':'default'
 clearTimeout(cueTimer)
 if(active!==over)cueTimer=setTimeout(()=>{
   active=over
   showCue(active,still.matches?0:active?300:430)
 },over?48:115)
}
const project=v=>{v.project(camera);return [(1+v.x)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2]}
const expose=film(renderer,stage,camera,beams)
const setLight=followspot(stage,renderer,beams)
const showCue=dissolve(renderer,item=>{
 const cone=setLight(item)
 // Keep the soloist's lacquer and metal reflections readable. These
 // materials are shared with the inspector, so restore them immediately.
 const highlights=new Map()
 item?.group.traverse(o=>{
   if(!o.isMesh)return
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
     if(!m.isMeshStandardMaterial||m.envMap)continue
     highlights.set(m,m.envMapIntensity)
     m.envMap=stage.environment
     m.envMapIntensity=m.name==='Hammered bronze'?1.12:item.id==='piano'?.67:.46
   }
 })
 try{
   reflect()
   expose(cone)
 }finally{
   for(const [m,power] of highlights){m.envMap=null;m.envMapIntensity=power}
 }
})
let pending=0
function paint(){
 if(items.length!==players.length)return
 cancelAnimationFrame(pending)
 pending=requestAnimationFrame(()=>{
   indexStage()
   showCue(active,0,true)
   for(const item of items){
     const [x,y]=project(item.base.clone())
     item.btn.style.left=x+'px';item.btn.style.top=y+'px'
   }
   if(!$('scene').classList.contains('loaded')){
     $('scene').classList.add('loaded')
     reveal()
   }
 })
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const dpr=Math.min(Math.max(devicePixelRatio,1.25),1.8,Math.sqrt(3100000/(w*h)))
 if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr)
 renderer.setSize(w,h,false)
 camera.aspect=w/h
 const dist=Math.max(10.18,16.7/camera.aspect)
 camera.position.set(0,1.5+dist*.216,dist)
 camera.lookAt(0,1.50,0)
 camera.updateProjectionMatrix()
 paint()
}
new ResizeObserver(resize).observe(canvas)
resize()
for(const [id,name,x,z,angle,lift] of players){
 const height=lift*metre
 const btn=document.createElement('button')
 btn.type='button';btn.textContent=name;btn.dataset.id=id
 btn.setAttribute('aria-label',name+' · 调音')
 btn.onclick=()=>showPart(id)
 $('hotspots').append(btn)
 loader.load('/models/'+id+'.glb',({scene:model})=>{
   if(id==='piano')dressPiano(model)
   const bounds=new T.Box3().setFromObject(model),dims=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
   const group=new T.Group(),materials=new Map()
   model.position.sub(center);model.position.y+=dims.y/2
   group.add(model)
   group.rotation.y=angle
   group.scale.setScalar(metre)
   group.position.set(x,height,z)
   model.traverse(o=>{
      if(!o.isMesh)return
      if(o.userData.pedal)group.userData.hasPedals=true
      o.castShadow=true;o.receiveShadow=true
      if(id==='piano'&&o.userData.midi)o.castShadow=false
      function coat(m){
        if(!m.isMeshStandardMaterial)return m
        if(!materials.has(m))materials.set(m,finish(id,m))
        return materials.get(m)
      }
      o.material=Array.isArray(o.material)?o.material.map(coat):coat(o.material)
   })
   stage.add(group)
   const silhouette=group.clone()
   const ink=new T.MeshBasicMaterial({color:new T.Color((items.length+1)/5,0,0),side:T.DoubleSide})
   silhouette.traverse(o=>{if(o.isMesh)o.material=ink})
   picking.add(silhouette)
   contact(stage,id,group)
   renderer.shadowMap.needsUpdate=true
   const item={id,group,btn,base:new T.Vector3(x,height,z+({piano:.86,drums:1.12,bass:.19,guitar:.18})[id])}
   items.push(item)
   btn.onfocus=()=>select(item)
   btn.onblur=()=>select(null)
   btn.dataset.ready='true'
   paint()
 },undefined,()=>{
   btn.textContent=name;btn.classList.add('missing')
   items.push({id,btn,base:new T.Vector3(x,0,z),group:new T.Group()})
   paint()
 })
}
function hit(e){
 if(!pixels)return null
 const rect=canvas.getBoundingClientRect()
 const x=Math.floor((e.clientX-rect.left)*mask.width/rect.width)
 const y=mask.height-1-Math.floor((e.clientY-rect.top)*mask.height/rect.height)
 const id=Math.round(pixels[4*(y*mask.width+x)]/51)
 return items[id-1]??null
}
canvas.onpointermove=e=>{if(e.pointerType!=='touch')select(hit(e))}
window.addEventListener('blur',()=>select(null))
canvas.onpointerleave=()=>{if(!$('inspector').open)select(null)}
canvas.onclick=e=>{const item=hit(e);if(item)showPart(item.id)}

// A separate turntable shares geometry and textures with the stage.
const viewer=$('model').querySelector('canvas'),detail=new T.Scene()

const lens=new T.PerspectiveCamera(32,1,.05,60),pivot=new T.Group()
let display,frame,drag,last,hold=0,closeup=false,magnification=1
const zoom=document.createElement('button')
zoom.id='keyView'
$('model').append(zoom)
const pedalView=document.createElement('button')
pedalView.id='pedalView'
pedalView.hidden=true
$('model').append(pedalView)
const headView=document.createElement('button')
headView.id='headView'
headView.hidden=true
$('model').append(headView)
const bridgeFocus=new T.Vector3(),headFocus=new T.Vector3()
let pedalsOnly=false,atHead=false
const focus=new T.Vector3()
const still=matchMedia('(prefers-reduced-motion: reduce)')
let current,restX,restY,dirty=true
const closeViews={
 piano:['键盘近景',.82,0],
 guitar:['琴桥与音孔',.095,-.18],
 bass:['琴码与音孔',.36,-.31],
 drums:['俯看鼓组',1.28,Math.PI]
}
function viewDetail(on,pedals=false,head=false){
  atHead=head
  if(current==='bass'||current==='guitar'||current==='piano'){
    focus.copy(head?headFocus:bridgeFocus)
    headView.textContent=head?'查看全貌':current==='piano'?'谱架近景':'琴头近景'
    headView.setAttribute('aria-pressed',String(head))
  }
  pedalsOnly=pedals
  if(current==='drums'){
    const bounds=new T.Box3()
    pivot.children[0].updateMatrix()
    pivot.children[0].traverse(o=>{
      if(!o.isMesh)return
      o.visible=!pedals||!!o.userData.pedal
      if(pedals&&o.visible)bounds.union(o.geometry.boundingBox)
    })
    if(pedals){
      const copy=pivot.children[0]
      copy.children[0].updateMatrix()
      bounds.getCenter(focus).applyMatrix4(copy.children[0].matrix).applyMatrix4(copy.matrix)
    }
    else focus.set(0,0,0)
    pedalView.textContent=pedals?'查看全貌':'查看踏板'
    pedalView.setAttribute('aria-pressed',String(pedals))
  }
  magnification=1
  closeup=on
  const [text,x,y]=closeViews[current]
  zoom.textContent=on&&!pedals&&!head?'查看全貌':text
  zoom.setAttribute('aria-pressed',String(on&&!pedals&&!head))
  pivot.rotation.set(pedals?.49:on?x:restX,pedals?Math.PI-.34:on?y:restY,0)
  if(head)pivot.rotation.set(current==='piano'?.36:.19,current==='bass'?-1.02:current==='piano'?-.12:-.24,0)
  hold=performance.now()+2800
  fit()
}
zoom.onclick=()=>viewDetail(!closeup||pedalsOnly||atHead)
headView.onclick=()=>viewDetail(!atHead,false,!atHead)
pedalView.onclick=()=>viewDetail(!pedalsOnly,!pedalsOnly)
zoom.hidden=true
detail.add(pivot)
detail.environment=stage.environment
detail.environmentIntensity=.72
panel(detail,[1.6,2.5,2.1],[0,0,0],2.4,1.6,4.0)
panel(detail,[-2.5,.8,1.4],[0,0,0],1.3,3,3.8,0xcedfff)
panel(detail,[-1.1,2.6,-2.4],[0,0,0],3.1,1.3,8,0xffcf8c)
// The narrow key projects the strings, bridge and hardware across the
// instrument. Keep the broad reflections independent of the shadow map.
const key=new T.DirectionalLight(0xffebd5,1.2)
key.position.set(-2.2,3.2,3.4)
key.castShadow=true
key.shadow.mapSize.set(1536,1536)
key.shadow.normalBias=.0011
key.shadow.bias=-.00019
key.shadow.radius=2.6
Object.assign(key.shadow.camera,{left:-1.48,right:1.48,top:1.48,bottom:-1.48,near:2,far:8})
key.shadow.camera.updateProjectionMatrix()
detail.add(key,key.target)
function fit(){
  const w=viewer.clientWidth,h=viewer.clientHeight
  if(!display||!w||!h)return
  if(viewer.width!==Math.floor(w*display.getPixelRatio())||viewer.height!==Math.floor(h*display.getPixelRatio()))
    display.setSize(w,h,false)
  lens.aspect=w/h
  const near=atHead?pivot.scale.x*metre*(current==='piano'?1.87:current==='bass'?.55:.31):pedalsOnly?pivot.scale.x*metre*1.66:current==='piano'?pivot.scale.x*metre*3.06:current==='drums'?4.38:2.12
  const aspect=current==='bass'||current==='guitar'?Math.min(.84,lens.aspect):Math.min(1,lens.aspect)
  lens.position.z=(closeup?near/aspect:4.3/Math.min(1,lens.aspect))
  lens.zoom=magnification
  lens.updateProjectionMatrix()
  dirty=true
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
  if(!drag&&!closeup&&!still.matches&&time>hold){
    pivot.rotation.y-=Math.min(time-last,60)*.00021
    dirty=true
  }
  last=time
  if(dirty){
    pivot.position.set(0,0,0)
    if(closeup)pivot.position.copy(focus).multiplyScalar(-pivot.scale.x).applyQuaternion(pivot.quaternion)
    display.render(detail,lens)
    dirty=false
  }
  frame=requestAnimationFrame(spin)
}
window.addEventListener('inspect',({detail:id})=>{
  select(null)
  const source=items.find(it=>it.id===id)?.group
  zoom.hidden=!source?.children.length
  pedalView.hidden=id!=='drums'||!source?.userData.hasPedals
  headView.hidden=zoom.hidden||id==='drums'
  viewer.hidden=zoom.hidden
  viewer.nextElementSibling.hidden=zoom.hidden
  if(zoom.hidden)return
  current=id
  if(!display){
    display=new T.WebGLRenderer({canvas:viewer,alpha:true,antialias:true})
    display.shadowMap.enabled=true
    display.shadowMap.type=T.PCFShadowMap
    display.setPixelRatio(Math.min(Math.max(1.45,devicePixelRatio),1.8))
    display.toneMapping=T.ACESFilmicToneMapping
    display.toneMappingExposure=.93
  }
  magnification=1
  const copy=source.clone()
  copy.position.set(0,0,0)
  copy.rotation.set(0,0,0)
  const bounds=new T.Box3().setFromObject(copy),size=bounds.getSize(new T.Vector3())
  copy.position.copy(bounds.getCenter(new T.Vector3())).negate()
  pivot.clear()
  pivot.scale.setScalar(({piano:2.38,drums:2.14,bass:2.36,guitar:2.34}[id])/Math.max(Math.hypot(size.x,size.z)*.91,size.y))
  restX=id==='drums'?.3:id==='piano'?.32:0
  restY=id==='piano'?-.76:id==='drums'?-.56:source.rotation.y
  focus.set(0,0,0)
  if(id==='piano'){
    copy.updateMatrixWorld(true)
    const keys=new T.Box3()
    copy.traverse(o=>{if(o.userData.midi)keys.expandByObject(o)})
    keys.getCenter(bridgeFocus)
    copy.children[0].children[0].localToWorld(headFocus.set(0,1.054,-.87))
  }else if(id==='guitar'||id==='bass'){
    // Centres in the original instrument geometry, in metres.
    focus.set(0,id==='guitar'?.27:.79,id==='guitar'?.055:.17)
    bridgeFocus.copy(copy.children[0].localToWorld(focus))
    headFocus.set(0,id==='guitar'?.894:1.953,id==='guitar'?.042:.089)
    copy.children[0].localToWorld(headFocus)
  }
  pivot.add(copy)
  viewDetail(false)
  last=performance.now()
  hold=last+2400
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
  if(closeup&&!atHead&&current!=='drums'&&current!=='piano')pivot.rotation.y=T.MathUtils.clamp(pivot.rotation.y,-.43,.43)
  pivot.rotation.x=T.MathUtils.clamp(pivot.rotation.x+(e.clientY-drag[1])*.009,closeup&&current==='piano'?.16:-1.2,1.56)
  dirty=true
  drag=[e.clientX,e.clientY]
}
viewer.onlostpointercapture=()=>{drag=null;hold=performance.now()+1800}
$('inspector').addEventListener('close',()=>{cancelAnimationFrame(frame);drag=null;pivot.clear()})
}
