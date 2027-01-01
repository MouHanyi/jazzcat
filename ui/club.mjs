import * as T from 'three'
import {axis,batch,box,group,material,mesh,pipe,post,vec} from './workshop.mjs'
import {lightGlass} from './lighting.mjs'

const brass=material(0xaf7943,.83,.32),bright=material(0xe2b16c,.8,.24)
const timber=material(0x341711,.14,.42),ebony=material(0x171115,.25,.38)
const bronze=material(0x513321,.77,.43)
let seed=43435
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}

function boards(){
 const size=2048
 const wood=texture(size,size,(c,w,h)=>{
   // Build complete courses before staggering them, so the tile wraps
   // inside a plank instead of producing a continuous vertical joint.
   const strip=document.createElement('canvas')
   strip.width=w;strip.height=64
   const row=strip.getContext('2d')
   for(let y=0;y<h;y+=64){
     for(let x=0,left=3+Math.floor(rand()*2);left;left--){
       const length=left===1?w-x:Math.round((w-x)/left+190*(rand()-.5))
       c.save();c.beginPath();c.rect(x,y,length,64);c.clip()
       c.fillStyle='hsl('+(19+3*rand())+' 44% '+(22+rand()*4)+'%)'
       c.fillRect(x,y,length,64)
       const knot=x+rand()*length,center=y+rand()*80
       for(let j=0;j<170;j++){
         c.strokeStyle=rand()>.54?'#17060026':'#ffcd8c13'
         const line=y+rand()*80-7,phase=rand()*.6
         c.lineWidth=.28+rand()**3*2;c.beginPath()
         for(let k=0;k<=length+16;k+=12){
           const dist=(x+k-knot)/86
           c.lineTo(x+k,line+1.85*Math.sin(.016*k+phase+line*.063)+.36*Math.sin(k*.062+line)
             +12*Math.exp(-dist*dist)*Math.sin((line-center)*.066))
         }
         c.stroke()
       }
       for(let i=0;i<350;i++){
         c.fillStyle=rand()<.5?'#ffdbac18':'#14050030'
         c.fillRect(x+rand()*length,y+rand()*64,rand()*31,.7)
       }
       c.fillStyle='#1c0d0948'
       c.fillRect(x,y,length,1);c.fillRect(x,y,1,64)
       c.restore();x+=length
     }
     const shift=Math.floor(rand()*w)
     row.drawImage(c.canvas,0,y,w,64,0,0,w,64)
     c.drawImage(strip,shift,y);c.drawImage(strip,shift-w,y)
   }
 })
 // Sample the same fibres for relief and satin finish. Canvas Y runs
 // opposite to tangent-space Y. Wrap derivatives across all four edges.
 const pixels=wood.image.getContext('2d').getImageData(0,0,size,size).data
 const normals=new Uint8Array(pixels.length),finish=new Uint8Array(pixels.length)
 const mask=size-1
 for(let y=0;y<size;y++){
   const above=((y-1)&mask)*size,below=((y+1)&mask)*size
   for(let x=0;x<size;x++){
     const i=4*(y*size+x)
     const dx=(pixels[4*(y*size+((x-1)&mask))]-pixels[4*(y*size+((x+1)&mask))])*.009
     const dy=(pixels[4*(below+x)]-pixels[4*(above+x)])*.009
     const n=127/Math.sqrt(1+dx*dx+dy*dy)
     normals[i]=128+Math.round(dx*n);normals[i+1]=128+Math.round(dy*n)
     normals[i+2]=128+Math.round(n);normals[i+3]=255
     finish[i+1]=Math.max(140,Math.min(216,176+(93-pixels[i])*1.25))
     finish[i+3]=255
   }
 }
 const normalMap=new T.DataTexture(normals,size,size),roughnessMap=new T.DataTexture(finish,size,size)
 for(const map of [wood,normalMap,roughnessMap]){
   map.flipY=true;map.generateMipmaps=true
   map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
   map.wrapS=map.wrapT=T.RepeatWrapping
   map.repeat.set(2.8,1.75);map.anisotropy=8;map.needsUpdate=true
 }
 return {map:wood,normalMap,roughnessMap}
}

// A low resolution reflected pass only on load and resize. Projective UVs
// and filtered mip levels keep the reflection attached to the floorboards.
function parquet(scene,renderer,camera){
 const mat=new T.MeshStandardMaterial({...boards(),color:0xd1bfac,roughness:1,envMapIntensity:.16})
 const floor=mesh(scene,new T.PlaneGeometry(20,12.5),mat,0,0,0)
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
 const reflected=camera.clone(),projection=new T.Matrix4()
 const buffer=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const strength={value:0}
 mat.onBeforeCompile=shader=>{
   shader.uniforms.mirror={value:buffer.texture}
   shader.uniforms.reflectionMatrix={value:projection}
   shader.uniforms.reflectionStrength=strength
   shader.vertexShader='uniform mat4 reflectionMatrix; varying vec4 vFloor;\n'+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\nvFloor=reflectionMatrix*modelMatrix*vec4(transformed,1.);')
   shader.fragmentShader='uniform sampler2D mirror; uniform float reflectionStrength; varying vec4 vFloor;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 reflectionUV=vFloor.xy/vFloor.w*.5+.5;
    float satin=clamp(1.0-roughnessFactor,0.,1.);
    reflectionUV+=(normal-nonPerturbedNormal).xy*vec2(.035,.09);
    vec3 bounce=textureLod(mirror,reflectionUV,5.6-2.0*satin).rgb;
    outgoingLight+=reflectionStrength*bounce*(.13*satin);
    #include <opaque_fragment>`)
 }
 return ()=>{
   const width=Math.min(1024,Math.ceil(renderer.domElement.width*.58))
   buffer.setSize(width,Math.ceil(width/camera.aspect))
   const focus=camera.getWorldDirection(vec()).add(camera.position)
   reflected.copy(camera)
   reflected.position.y=2*floor.position.y-camera.position.y
   focus.y=2*floor.position.y-focus.y
   reflected.lookAt(focus)
   reflected.updateMatrixWorld()
   projection.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
   floor.visible=false
   renderer.setRenderTarget(buffer)
   renderer.render(scene,reflected)
   renderer.setRenderTarget(null)
   floor.visible=true
   strength.value=1
 }
}

function velvet(scene){
 const geo=new T.PlaneGeometry(24,9,960,60),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)+4.4
   const s=x+.022*y*Math.sin(x*1.72)+.024*Math.sin(x*4.15)+.04*Math.sin(x*.8+y*.63)
   const fold=.126*Math.sin(s*12.4)+.052*Math.sin(s*24.8+.62)+.099*Math.cos(s*4.34)
   p.setZ(i,fold+.012*x*x+Math.exp(-y*3.2)*(.12+.1*Math.sin(12*x+y*11)))
 }
 geo.computeVertexNormals()
 const cloth=new T.MeshPhysicalMaterial({color:0x571022,roughness:.97,sheen:.81,sheenColor:0x692334,sheenRoughness:.84,envMapIntensity:.25})
 mesh(scene,geo,cloth,0,4.4,-4.24).receiveShadow=true
}

function carpet(){
 return texture(1536,1024,(c,w,h)=>{
   c.fillStyle='#4a1f21';c.fillRect(0,0,w,h)
   const ivory='#bf9260',ink='#1d2425',wine='#652426',rust='#964829'
   const shape=(x,y,r,n,paint,ratio=1)=>{
     c.fillStyle=paint;c.beginPath()
     for(let i=0;i<2*n;i++){
       const a=Math.PI*i/n,s=i%2?r*ratio:r
       c.lineTo(x+s*Math.cos(a),y+s*Math.sin(a))
     }
     c.fill()
   }
   for(let y=0;y<24;y++)for(let x=0;x<35;x++){
     const u=x*46+y%2*23,v=y*45
     shape(u,v,18,4,rust,.49);shape(u,v,11,4,ink,.63);shape(u,v,4,4,ivory)
   }
   for(const [i,col,line] of [[3,ink,6],[11,ivory,4],[22,rust,13],[52,ink,48],[81,ivory,6],[90,rust,7],[99,ink,7],[107,ivory,2]]){
     c.strokeStyle=col;c.lineWidth=line;c.strokeRect(i,i,w-2*i,h-2*i)
   }
   for(let y=0;y<=20;y++)for(let x=0;x<=31;x++){
     if(x*y&&x<31&&y<20)continue
     const u=52+x*(w-104)/31,v=52+y*(h-104)/20
     shape(u,v,24,8,rust,.52);shape(u,v,14,8,ivory,.54);shape(u,v,7,4,wine)
   }
   for(const [r,col] of [[370,ink],[354,ivory],[345,wine],[298,rust],[280,ink],[238,ivory],[222,wine],[165,rust],[105,ink],[80,ivory]])
     shape(w/2,h/2,r,12,col,.78)
   for(let i=0;i<100000;i++){
     c.fillStyle=i%2?'#f4b67f33':'#11070942';c.fillRect(rand()*w,rand()*h,1,rand()*6)
   }
 })
}

function drumRug(base,thickness){
 const pattern=carpet()
 const rug=new T.MeshStandardMaterial({map:pattern,roughness:.98,bumpMap:pattern,bumpScale:.0007})
 const w=2.04,d=1.64
 box(base,material(0x431e1a,0,.94),0,thickness/2-.0003,0,w,thickness-.0006,d,.003)
 const weave=mesh(base,new T.PlaneGeometry(w,d),rug,0,thickness,0)
 weave.rotation.x=-Math.PI/2;weave.receiveShadow=true
 // Woven ends, cut to slightly different lengths.
 const ends=[]
 for(const side of [-1,1])for(let i=0;i<180;i++){
   const x=side*w/2,z=(i-90)*.009,a=x+side*(.025+.018*rand()),b=z+.004*(rand()-.5)
   ends.push(x,.005,z,a,.002,b,a,.002,b+.006,x,.005,z,a,.002,b+.006,x,.005,z+.006)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(ends,3))
 geo.computeVertexNormals()
 const fringe=mesh(base,geo,new T.MeshStandardMaterial({color:0xaf8960,roughness:1,side:T.DoubleSide}))
 fringe.receiveShadow=true
}

function surround(g){
 for(const d of [-1,1]){
   const wing=group(g,5.25*d,0,-2.65)
   wing.rotation.y=-d*.33
   box(wing,ebony,0,2.99,-.14,1.8,6,.32,.03)
   for(let i=-9;i<=9;i++){
     const x=i*.092
     post(wing,i%4?timber:bronze,x,3,.043,.044,6)
   }
   for(const x of [-.91,-.8,.8,.91])post(wing,brass,x,3,.094,.029,6)
   for(const y of [.063,.235,.296,3.98]){
     box(wing,y===.235?timber:brass,0,y,.074,1.94,y===.235?.148:.045,.26,.014)
   }
   // Opal glass Art Deco sconces with a stepped brass cage.
   const lamp=group(wing,-.28*d,2.16,.22)
   box(lamp,bronze,0,0,-.1,.45,1.15,.11,.034)
   for(let i=-2;i<=2;i++){
     const h=.93-Math.abs(i)*.149
     post(lamp,lightGlass,.075*i,0,0,.034,h)
     for(const side of [-1,1])post(lamp,brass,.075*i,side*h/2,0,.037,.087)
     post(lamp,bright,.075*i,0,.036,.005,h)
   }
   for(const y of [-.32,.32])box(lamp,brass,0,y,.038,.42,.023,.066,.009)
   // Outermost side wall continues behind the camera on wide displays.
   const side=group(g,d*6.16,0,0)
   side.rotation.y=-d*Math.PI/2
   box(side,timber,0,2.5,0,7,5,.21)
   for(let i=-10;i<=10;i++)post(side,bronze,i*.33,2.5,.117,.033,5)
   for(const y of [.16,1.1,1.15,3.1,3.16])box(side,brass,0,y,.103,7,.018,.09)
 }
}

// Metres in the bass GLB's own frame, with the endpin at (0,0,0).
function bassStand(parent){
 const g=group(parent)
 const iron=material(0x25242a,.55,.34),pad=material(0x151318,0,.87)
 const hub=[0,.205,-.206]
 for(const d of [-1,1]){
   const x=d*.292
   axis(g,iron,hub,[x,.032,.205],.018)
   axis(g,pad,[x*.94,.043,.18],[x*1.05,.024,.227],.026)
   axis(g,iron,[0,.078,-.206],[x*.52,.116,.008],.009)
   // Twin saddles follow the bottom bout, then curl up past the front plate.
   axis(g,iron,[0,.28,-.206],[d*.183,.246,-.146],.017)
   pipe(g,pad,[[d*.183,.246,-.146],[d*.183,.252,-.08],[d*.183,.252,.065],[d*.183,.262,.118],[d*.183,.312,.135]],.021)
   post(g,brass,d*.183,.312,.135,.021,.008)
   axis(g,iron,[d*.183,.246,-.12],[d*.183,.116,.013],.011)
   axis(g,pad,[d*.056,1.455,.04],[d*.056,1.455,.148],.016)
   post(g,pad,d*.056,1.467,.148,.017,.04)
 }
 axis(g,iron,hub,[0,.026,-.51],.018)
 axis(g,pad,[0,.048,-.47],[0,.023,-.524],.025)
 post(g,iron,0,.48,-.206,.022,.83)
 post(g,iron,0,1.16,-.206,.015,.59)
 for(const y of [.082,.205,.28,.89]){
   post(g,pad,0,y,-.206,.034,.047)
   post(g,brass,0,y+.018,-.206,.035,.006)
   axis(g,brass,[0,y,-.206],[.049,y,-.206],.009)
 }
 axis(g,iron,[0,1.455,-.206],[0,1.455,.04],.016)
 axis(g,pad,[-.057,1.455,.04],[.057,1.455,.04],.019)
 batch(g)
 for(const part of g.children)part.castShadow=true
}

function cradle(parent){
 const g=group(parent)
 g.scale.setScalar(.51)
 const rubber=material(0x171319,.08,.72)
 for(const d of [-1,1]){
   axis(g,ebony,[0,.51,-.21],[.276*d,.026,.13],.021)
   axis(g,rubber,[.25*d,.06,.106],[.288*d,.013,.15],.029)
   pipe(g,rubber,[[d*.184,.185,-.17],[d*.184,.169,-.08],[d*.184,.165,.1],[d*.184,.212,.135]],.021)
   axis(g,brass,[d*.184,.169,-.17],[d*.184,.164,-.083],.024)
 }
 axis(g,ebony,[0,.021,-.32],[0,.51,-.21],.025)
 axis(g,rubber,[0,.49,-.207],[0,.73,-.103],.028)
}

function backline(parent){
 const black=material(0x141317,.19,.57),steel=material(0x5a5553,.8,.3)
 const cable=material(0x100e11,.04,.78)
 const amp=group(parent,4.65,0,-1.12)
 amp.rotation.y=-.51
 box(amp,black,0,.465,0,.88,.86,.55,.055)
 for(const d of [-1,1]){
   for(const z of [-.19,.19])post(amp,black,.339*d,.026,z,.042,.052)
   box(amp,steel,.16*d,.901,0,.056,.024,.085,.011)
 }
 pipe(amp,black,[[-.16,.901,0],[-.109,.957,0],[.109,.957,0],[.16,.901,0]],.019)
 const cloth=texture(512,448,(c,w,h)=>{
   c.fillStyle='#211c1b';c.fillRect(0,0,w,h)
   c.fillStyle='#09080a';c.beginPath();c.arc(256,225,187,0,Math.PI*2);c.fill()
   for(let y=0;y<h;y+=5)for(let x=0;x<w;x+=6){
     c.fillStyle=(x+y)%2?'#ad93777a':'#72634d80';c.fillRect(x,y,3,4)
   }
 })
 box(amp,bronze,0,.405,.276,.81,.668,.015,.009)
 mesh(amp,new T.PlaneGeometry(.79,.65),new T.MeshStandardMaterial({map:cloth,roughness:.86}),0,.405,.286)
 box(amp,bronze,0,.796,.272,.78,.094,.011)
 for(let i=-3;i<=3;i++){
   const x=i*.084
   axis(amp,black,[x,.796,.276],[x,.796,.316],.028,24)
   box(amp,bright,x,.809,.317,.004,.021,.003).rotation.z=i*.23
 }
 axis(amp,lightGlass,[.337,.796,.278],[.337,.796,.284],.009)
 pipe(amp,cable,[[-.344,.796,.28],[-.344,.79,.36],[-.448,.39,.38],[-.55,.028,.39],[-.61,.009,.39],[-.77,.009,.36],[-.92,.009,.16],[-.64,.009,-.47],[.13,.009,-.94],[.63,.009,-1.37]],.007)
 // Overhead boom with a counterweight and a cable following the shaft.
 const boom=group(parent,-.95,0,-2.63)
 for(let i=0;i<3;i++){
   const a=i*2.094+.25
   axis(boom,black,[0,.21,0],[.36*Math.cos(a),.015,.36*Math.sin(a)],.015)
 }
 post(boom,black,0,.695,0,.019,1.18)
 post(boom,steel,0,1.66,0,.012,.79)
 for(const h of [.21,1.27,2.055])post(boom,black,0,h,0,.038,.069)
 axis(boom,black,[-.22,2.1,-.11],[.98,1.86,.49],.012)
 axis(boom,black,[-.24,2.104,-.12],[-.105,2.077,-.053],.031)
 axis(boom,steel,[.95,1.934,.475],[1.03,1.738,.515],.024)
 axis(boom,black,[1.018,1.768,.509],[1.04,1.714,.52],.026)
 pipe(boom,cable,[[.95,1.934,.475],[.90,1.986,.46],[.66,1.906,.33],[.02,2.042,.01],[-.014,1.24,0],[.015,.23,0],[.13,.009,-.12],[.68,.009,-.46],[1.84,.009,-.64]],.006)
 // Short kick microphone angled at the port, with slack left on the deck.
 const kick=group(parent,.77,.012,.055)
 post(kick,black,0,.017,0,.11,.033)
 post(kick,black,0,.127,0,.014,.236)
 axis(kick,black,[.06,.266,.02],[-.31,.198,-.14],.012)
 axis(kick,steel,[-.26,.19,-.062],[-.4,.194,-.251],.048,24)
 axis(kick,black,[-.37,.194,-.212],[-.409,.195,-.268],.051,24)
 pipe(kick,cable,[[-.26,.19,-.062],[-.16,.17,.038],[.05,.009,.11],[.49,.009,.136],[.68,.009,.21],[.47,.009,.299],[.31,.009,.17],[.67,.009,-.006],[.8,-.003,-.44],[.82,-.003,-1.35],[1.6,-.003,-2.2],[3.15,-.003,-2.65],[4.04,-.003,-3.46]],.006)
}

export function club(scene,renderer,camera){
 const reflect=parquet(scene,renderer,camera)
 velvet(scene)
 const decor=group(scene)
 surround(decor)
 const equipment=group(scene)
 backline(equipment)
 batch(equipment)
 for(const part of equipment.children)part.castShadow=true
 batch(decor)
 return reflect
}

// Short-range occlusion beneath the feet. Draw it in the deck's plane so
// small hardware stays grounded at resolutions below the shadow texel size.
const shade=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffffac')
 g.addColorStop(.55,'#ffffff40');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function contact(scene,id,player){
 const scale=player.scale.x
 const y=(id==='drums'?player.position.y:0)+.001
 if(id==='drums'||id==='guitar'){
   const base=group(scene,player.position.x,0,player.position.z)
   base.rotation.copy(player.rotation)
   base.scale.copy(player.scale)
   if(id==='drums')drumRug(base,player.position.y/scale)
   else cradle(base)
 }
 const patches=group(scene)
 const smudge=(point,w,h,opacity)=>{
   const m=new T.MeshBasicMaterial({map:shade,color:0x090304,transparent:true,opacity,depthWrite:false})
   const plane=mesh(patches,new T.PlaneGeometry(w*scale,h*scale),m,point.x,y,point.z)
   plane.rotation.set(-Math.PI/2,player.rotation.y,0,'YXZ')
 }
 const origin=player.position
 if(id==='piano'){
   const frame=player.children[0].children[0]
   const at=(x,z)=>frame.localToWorld(vec(x,0,z))
   smudge(at(0,0),3.2,4.75,.52)
   smudge(at(0,-1.66),1.45,.96,.54)
   for(const x of [-.33,.33])for(const z of [-1.83,-1.49])smudge(at(x,z),.29,.22,.86)
   for(const [x,z] of [[-.66,-.99],[.66,-.99],[-.29,1.36]])smudge(at(x,z),.41,.33,.92)
 }else if(id==='drums'){
   smudge(origin,2.04,1.55,.55)
   smudge(player.children[0].localToWorld(vec(0,0,0)),.69,.82,.89)
 }else if(id==='bass'){
   smudge(origin,1.12,.69,.63)
   const model=player.children[0]
   const stand=group(scene,...origin.toArray())
   stand.rotation.copy(player.rotation)
   stand.scale.copy(player.scale)
   // Undo the loader's bounding-box centering, just as on the instrument.
   bassStand(group(stand,...model.position.toArray()))
   for(const [x,z] of [[0,0],[-.292,.205],[.292,.205],[0,-.51]])
     smudge(model.localToWorld(vec(x,0,z)),.17,.12,.94)
 }else{
   smudge(origin,.86,.57,.76)
   for(const d of [-1,1])smudge(vec(.288*d,0,.15).multiplyScalar(.51).applyQuaternion(player.quaternion).add(origin),.13,.10,.9)
 }
}
