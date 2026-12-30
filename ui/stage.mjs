import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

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
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.3
stage.background=new T.Color(0x0a0607)
stage.fog=new T.FogExp2(0x140d11,.022)
const players=[
 ['piano','三角钢琴',-2.71,.26,4.05,.88],
 ['drums','爵士鼓组',0,-1.12,2.96,.06],
 ['bass','低音提琴',2.04,-.24,3.16,-.27],
 ['guitar','尼龙吉他',3.64,1.04,1.89,-.32]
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
   c.fillStyle='#190f0d';c.fillRect(0,y,w,32)
   for(let x=-rand()*580;x<w;x+=580){
     c.fillStyle='hsl('+(20+5*rand())+' 37% '+(21+rand()*10)+'%)'
     c.fillRect(x+1,y+1,578,30)
     for(let i=0;i<95;i++){
       c.fillStyle=rand()>.4?'#14070019':'#fcb07214'
       c.fillRect(x+rand()*290,y+1+rand()*29,rand()*290,rand()*1.2)
     }
   }
 }
})
wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(1.5,1)
const floor=add(new T.PlaneGeometry(24,15),new T.MeshStandardMaterial({map:wood,roughness:.54}),0,-.01,0)
floor.rotation.x=-Math.PI/2
// Folded velvet cyclorama
const drape=new T.PlaneGeometry(29,10,620,34),pos=drape.attributes.position
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),y=pos.getY(i),s=x+.014*y*Math.sin(x*1.7)
 pos.setZ(i,.146*Math.sin(s*11)+.056*Math.sin(s*22+.6)+.043*Math.cos(s*5)+.017*x*x)
}
drape.computeVertexNormals()
add(drape,mat(0x581620,0,.96),0,4.86,-4.0)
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
// Studio strip lights reflected in lacquer and metal.
const studioMap=texture(1024,512,(c,w,h)=>{
  c.fillStyle='#252128';c.fillRect(0,0,w,h)
  for(const [x,y,a,b,color] of [[0,94,1024,10,'#988876'],[34,135,140,102,'#ffedcb'],[192,135,7,102,'#efdbbc'],[310,205,230,24,'#dfd9cf'],[586,124,64,185,'#fff4e1'],[660,124,18,185,'#ebd8bc'],[792,150,170,84,'#dee5ff'],[0,320,1024,58,'#715039']]){
    c.fillStyle=color;c.fillRect(x,y,a,b)
  }
})
studioMap.mapping=T.EquirectangularReflectionMapping
stage.environment=studioMap
stage.environmentIntensity=.48
const ambient=new T.HemisphereLight(0xffecd3,0xffccab,.98)
stage.add(ambient)
const rim=new T.DirectionalLight(0xa8cbff,1.55)
rim.position.set(-4,4,-5);stage.add(rim)
function spot(x,y,z,tx,ty,tz,color,intensity,angle,shadow=false){
 const light=new T.SpotLight(color,intensity,16,angle,.72,2)
 light.position.set(x,y,z);light.target.position.set(tx,ty,tz);stage.add(light,light.target)
 if(shadow){
   light.castShadow=true;light.shadow.mapSize.set(1024,1024)
   light.shadow.normalBias=.008;light.shadow.bias=-.00025
 }
 return light
}
for(let i=-3;i<=3;i++)spot(i*1.8,.12,-2.86,i*1.8,2.8,-4,0xff7041,20,.58)
spot(-4,5.6,2.4,-2.7,0,.4,0xffe2b7,180,.52,true)
spot(.7,5.5,1,0,0,-1.18,0xffdda5,166,.54,true)
spot(3.95,5.14,2.9,2.52,.25,.1,0xffd89e,175,.58,true)
for(const x of [-4.55,-2.82,2.82,4.55]){
 const y=3.41,z=-2.4
 cylinder(.012,3,black,x,y+1.65,z)
 cylinder(.15,.25,black,x,y+.06,z)
 cylinder(.155,.03,gold,x,y-.06,z)
 add(new T.SphereGeometry(.099),new T.MeshBasicMaterial({color:0xffdfa2}),x,y-.11,z)
 halo(x,y-.16,z+.08,1.52,0xffb764,.54)
}
const shadow=new T.MeshBasicMaterial({map:glow,color:0x050202,transparent:true,opacity:.94,depthWrite:false})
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
    if(on)m.emissive.add(new T.Color(.125,.056,.011))
  }
  it.pool.visible=on
  it.btn.classList.toggle('lit',on)
 }
 canvas.style.cursor=over?'pointer':'default'
 paint()
}
const project=v=>{v.project(camera);return [(1+v.x)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2]}
function paint(){
 renderer.render(stage,camera)
 for(const item of items){
   const [x,y]=project(item.base.clone())
   item.btn.style.left=x+'px';item.btn.style.top=y+'px'
 }
 const [x,y]=project(new T.Vector3(0,3.19,-3.66))
 $('sign').style.left=x+'px';$('sign').style.top=y+'px'
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false)
 camera.aspect=w/h
 const dist=Math.max(10.7,18.1/camera.aspect)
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
        if(m.map)m.map.anisotropy=4
        materials.add(m)
      }
   })
   stage.add(group)
   const w=id==='piano'?3.55:id==='drums'?3.2:1.5
   for(const [mat,y] of [[shadow,.009],[new T.MeshBasicMaterial({map:glow,color:0xffba68,opacity:.6,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),.011]]){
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
 const leg=cylinder(.021,.77,black,3.64+.21*dir,.31,1.02)
 leg.rotation.z=dir*.62
 cylinder(.04,.12,gold,3.64+.33*dir,.07,1.02)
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
detail.environment=studioMap
detail.environmentIntensity=.85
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
detail.add(pivot,new T.HemisphereLight(0xffedd9,0xa9998d,1.45))
for(const [x,y,z,color,power] of [[2,4,3,0xffe4bd,2.7],[-4,3,-3,0xffbb76,4],[-2,1,2,0xb4d5ff,1]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  detail.add(light)
}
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
    display.toneMappingExposure=1.1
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
