// JazzCat Studio • original static models. Coordinates in metres, +Y up, +Z front.
// Bundle with esbuild for a browser, call buildInstrument('guitar' | 'bass' | 'drums').
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
const v=(...p)=>new T.Vector3(...p),pi=Math.PI,tau=pi*2
let seed=73
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function surface(color,metalness=0,roughness=.38,map=null){
 return new T.MeshStandardMaterial({color,metalness,roughness,map,side:T.DoubleSide})
}
function texture(draw){
 const c=document.createElement('canvas')
 c.width=c.height=1024
 draw(c.getContext('2d'))
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
function timber(bass){
 return surface(0xffffff,0,.29,texture(c=>{
  c.fillStyle=bass?'#b75924':'#dfa45e';c.fillRect(0,0,1024,1024)
  for(let i=0;i<1900;i++){
   c.beginPath()
   const x=random()*1024
   for(let j=0;j<=64;j++)c.lineTo(x+Math.cos(j*.1+x*.02)*(bass?6:1.6),j*16)
   c.strokeStyle=random()<.5?'#46180026':'#fff8cc19';c.lineWidth=.25+random()*1.4;c.stroke()
  }
  if(bass)for(let y=0;y<1024;y+=8+random()*14){
   c.beginPath()
   for(let x=0;x<=1024;x+=8)c.lineTo(x,y+Math.sin(x*.03+y)*2+Math.abs(x-512)*.085)
   c.strokeStyle='#460f0022';c.lineWidth=4+random()*5;c.stroke()
  }
  const g=c.createRadialGradient(512,493,95,512,510,620)
  g.addColorStop(0,'#ffcd6622');g.addColorStop(.56,'#9a320011');g.addColorStop(1,bass?'#390805ef':'#65310066')
  c.fillStyle=g;c.fillRect(0,0,1024,1024)
 }))
}
const chrome=surface(0xc3c8cf,.86,.19),gold=surface(0xe5b14d,.81,.24),brass=surface(0xb7792a,.68,.32)
const ivory=surface(0xffebbc),ebony=surface(0x171314),black=surface(0x0e1012,.18,.5)
const rose=surface(0x491e12),rim=surface(0x61230c),maple=surface(0xe29e5a)
const wire=surface(0xfdf0cc,.46,.24),nylon=surface(0xded6c1,.15,.36)
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
}
function put(g,geo,m,x=0,y=0,z=0){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o
}
function box(g,m,x,y,z,w,h,d,r=0){
 return put(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
function rod(g,m,a,b,r,r2=r,n=12){
 const delta=v(...b).sub(v(...a))
 const o=put(g,new T.CylinderGeometry(r2,r,delta.length(),n),m)
 o.position.lerpVectors(v(...a),v(...b),.5)
 o.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize())
 return o
}
function ring(g,m,x,y,z,r,t,horizontal=false){
 const o=put(g,new T.TorusGeometry(r,t,8,80),m,x,y,z)
 if(horizontal)o.rotation.x=pi/2
 return o
}
function path(g,m,points,r){
 return put(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),Math.max(28,points.length*2),r,7),m)
}
function plate(g,m,shape,z,d,bevel=.001){
 return put(g,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:32}),m,0,0,z)
}
function polygon(points){
 const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));s.closePath();return s
}
function outline(half){
 const s=new T.Shape()
 s.moveTo(0,half[0][1])
 for(const row of half.slice(1))s.bezierCurveTo(...row)
 for(let i=half.length-1;i>=1;i--){
  const [a,b,c,d]=half[i],p=half[i-1]
  s.bezierCurveTo(-c,d,-a,b,-p.at(-2),p.at(-1))
 }
 return s
}
function shell(g,bass){
 const s=outline(bass?[[0,1.32],[.082,1.32,.236,1.23,.234,1.045],[.232,.98,.214,.95,.24,.923],[.133,.938,.124,.758,.258,.739],[.209,.703,.323,.69,.318,.482],[.315,.312,.213,.219,0,.224]]:
 [[0,.50],[.112,.50,.163,.439,.138,.354],[.123,.313,.09,.29,.156,.216],[.234,.119,.18,0,0,0]])
 const depth=bass?.192:.098,z=depth/2
 plate(g,bass?rim:rose,s,-z,depth-.006,.002)
 plate(g,bass?rim:rose,s,-z-.005,.005,.003)
 const top=s.clone()
 if(!bass){
   const hole=new T.Path();hole.absarc(0,.337,.043,0,tau,false);top.holes.push(hole)
   rod(g,black,[0,.337,z-.008],[0,.337,z-.003],.045,.045,64)
 }
 const panel=plate(g,timber(bass),top,z-.001,.005,.001)
 if(bass)panel.geometry=new TessellateModifier(.033,11).modify(panel.geometry)
 const {position:p,uv}=panel.geometry.attributes
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   uv.setXY(i,.5+x/(bass?.66:.4),(y-(bass?.22:0))/(bass?1.11:.5))
   if(bass)p.setZ(i,p.getZ(i)+arch(x,y))
 }
 panel.geometry.computeVertexNormals()
 const edge=s.getPoints(32)
 for(const [scale,mat,r] of [[1,bass?rim:ivory,bass?.005:.0025],[.982,ebony,.0014],[.968,bass?ebony:ivory,.0008]]){
   path(g,mat,edge.map(p=>{
     const x=p.x*scale,y=(p.y-(bass?.77:.25))*scale+(bass?.77:.25)
     return [x,y,z+.005+(bass?arch(x,y):0)]
   }),r)
 }
 path(g,bass?rim:ivory,edge.map(p=>[p.x,p.y,-z-.004]),bass?.005:.002)
}
function arch(x,y){
 const t=Math.max(0,1-(x/.186)**2-((y-.762)/.472)**2)
 return .047*t*t*(3-2*t)
}
function guitar(g){
 shell(g,false)
 const z=.055
 for(let i=0;i<14;i++)ring(g,[ebony,ivory,rose,brass,rose,ebony][i%6],0,.337,z,.044+i*.001,.00064)
 for(let i=0;i<96;i++){
   const a=tau*i/96
   box(g,i%2?maple:ebony,.051*Math.sin(a),.337+.051*Math.cos(a),z+.0009,.002,.005,.001).rotation.z=-a
 }
 rod(g,rose,[0,.46,.041],[0,.837,.042],.03,.024,32).scale.z=.51
 plate(g,rose,polygon([[-.03,.485],[.03,.485],[.025,.83],[-.025,.83]]),.04,.011,.001)
 box(g,rose,0,.478,.002,.054,.078,.082,.011)
 plate(g,ebony,polygon([[-.032,.389],[.032,.389],[.026,.825],[-.026,.825]]),.051,.008)
 box(g,ivory,0,.826,.061,.054,.004,.006,.0006)
 for(let i=1;i<=19;i++){
   const y=.175+.65*2**(-i/12),x=.026+(.825-y)*.013
   rod(g,chrome,[-x,y,.06],[x,y,.06],.00087)
 }
 box(g,rose,0,.17,.059,.186,.028,.009,.002)
 box(g,rose,0,.17,.064,.083,.026,.01,.002)
 box(g,ivory,0,.175,.07,.077,.003,.004)
 box(g,ivory,0,.162,.069,.074,.007,.002)
 const head=group(g,0,.828,.052)
 head.rotation.x=-.22
 const shape=polygon([[-.027,0],[.027,0],[.036,.143],[.031,.155],[.016,.15],[0,.157],[-.016,.15],[-.031,.155],[-.036,.143]])
 for(const d of [-1,1]){
   const h=new T.Path()
   h.moveTo(d*.009,.026);h.lineTo(d*.022,.026);h.lineTo(d*.025,.127);h.lineTo(d*.01,.127);h.closePath();shape.holes.push(h)
   box(head,gold,d*.031,.078,-.004,.004,.109,.015,.002).rotation.z=-d*.055
   for(let i=0;i<3;i++){
     const y=.039+i*.036,x=d*(.03+i*.002)
     rod(head,ivory,[0,y,0],[x,y,0],.005)
     rod(head,gold,[x,y,0],[x+d*.012,y,0],.002)
     box(head,ivory,x+d*.016,y,0,.011,.019,.009,.004)
     rod(head,brass,[x,y,-.01],[x+d*.002,y,-.01],.007)
   }
 }
 plate(head,rose,shape,-.014,.021,.001)
 for(let i=0;i<6;i++){
   const x=(i-2.5),m=i<3?wire:nylon,r=.00066-i*.000055
   rod(g,m,[x*.0116,.162,.071],[x*.0116,.175,.073],r)
   rod(g,m,[x*.0116,.175,.073],[x*.0086,.826,.065],r)
   const y=.039+Math.min(i,5-i)*.036
   rod(g,m,[x*.0086,.826,.065],[Math.sign(x)*.016,.828+y*.976,.056-y*.218],r)
 }
}

function bass(g){
 shell(g,true)
 rod(g,chrome,[0,.006,0],[0,.239,0],.008)
 rod(g,black,[0,.19,0],[0,.24,0],.017)
 rod(g,black,[0,0,0],[0,.026,0],.019,.013)
 rod(g,rose,[0,1.262,.114],[0,1.86,.082],.052,.026,36)
 box(g,rim,0,1.289,.047,.083,.103,.194,.018)
 // Arched ebony fingerboard with a flat-free continuous playing surface.
 const neck=group(g,0,1.849,.126)
 neck.rotation.x=-.115
 plate(neck,rose,polygon([[-.023,0],[.023,0],[.043,-.59],[-.043,-.59]]),-.055,.031,.002)
 const board=polygon([[-.025,0],[.025,0],[.056,-.888],[-.056,-.888]])
 const finger=plate(neck,ebony,board,-.026,.024,.002)
 finger.geometry=new TessellateModifier(.015,13).modify(finger.geometry)
 const pos=finger.geometry.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)-pos.getX(i)**2*4.2)
 finger.geometry.computeVertexNormals()
 box(g,ebony,0,1.85,.123,.053,.011,.013,.002)
 const bridge=group(g,0,.797,.144)
 bridge.rotation.x=pi/2
 const outline=polygon([[-.098,0],[-.063,0],[-.064,.009],[-.075,.012],[-.054,.053],[-.074,.076],[-.066,.102],[0,.121],[.066,.102],[.074,.076],[.054,.053],[.075,.012],[.064,.009],[.063,0],[.098,0],[.098,.009],[.085,.012],[.073,.054],[.089,.083],[.077,.108],[0,.13],[-.077,.108],[-.089,.083],[-.073,.054],[-.085,.012],[-.098,.009]])
 plate(bridge,maple,outline,-.009,.018,.002)
 const crown=polygon([[-.079,.01],[-.067,.059],[-.084,.082],[-.074,.108],[0,.13],[.074,.108],[.084,.082],[.067,.059],[.079,.01],[.056,.023],[.033,.036],[0,.041],[-.033,.036],[-.056,.023]])
 for(const x of [-.046,0,.046]){
   const h=new T.Path();h.absarc(x,x?.072:.088,.013,0,tau);crown.holes.push(h)
 }
 plate(bridge,maple,crown,-.008,.016,.002)
 for(const d of [-1,1]){
   box(bridge,maple,.078*d,0,0,.041,.019,.044,.004)
   const points=[[.098,.906],[.111,.921],[.126,.915],[.132,.891],[.122,.845],[.119,.808],[.129,.768],[.148,.722],[.143,.688],[.125,.681],[.119,.7]]
   const line=points.map(([x,y])=>[x*d,y,.101+arch(x,y)])
   path(g,black,line,.0074)
   for(const p of [line[0],line.at(-1)])rod(g,black,p,[p[0],p[1],p[2]+.004],.015,.015,28)
   rod(g,black,[d*.111,.793,.101+arch(.111,.793)],[d*.137,.802,.101+arch(.137,.802)],.004,.0007)
   rod(g,ebony,[d*.011,.221,0],[d*.023,.286,.135],.005)
 }
 const tail=group(g,0,.269,.124)
 tail.rotation.x=.235
 plate(tail,ebony,polygon([[-.025,0],[.025,0],[.027,.129],[.053,.278],[0,.291],[-.053,.278],[-.027,.129]]),0,.018,.003)
 box(tail,ivory,0,.266,.02,.098,.004,.005)
 const head=group(g,0,1.847,.105)
 head.rotation.x=-.32
 box(head,rose,0,.091,0,.066,.192,.064,.014)
 box(head,black,0,.096,.032,.043,.137,.003,.001)
 for(const d of [-1,1]){
   box(head,brass,.034*d,.092,0,.004,.159,.047,.002)
   for(let i=0;i<2;i++){
     const y=.054+.079*i
     rod(head,chrome,[0,y,.026],[.031*d,y,.026],.007)
     rod(head,gold,[.034*d,y,0],[.042*d,y,0],.021,.021,32)
     rod(head,ebony,[.042*d,y,0],[.046*d,y,0],.007)
     rod(head,brass,[.043*d,y-.017,-.014],[.079*d,y-.017,-.014],.004)
     box(head,gold,.083*d,y-.017,-.014,.016,.037,.024,.007)
   }
 }
 rod(head,rim,[-.04,.204,.005],[.04,.204,.005],.047,.047,40)
 for(const d of [-1,1]){
   const helix=Array.from({length:95},(_,i)=>{
     const a=i*.137,r=.047-i*.00044
     return [d*(.038+i*.00019),.204+Math.cos(a)*r,.005+Math.sin(a)*r]
   })
   path(head,rim,helix,.007)
 }
 for(let i=0;i<4;i++){
   const x=i-1.5,r=.0015-i*.00019,y=.054+Math.min(i,3-i)*.079
   const a=[x*.023,.536,.208],b=[x*.031,.797,.276-Math.abs(x)*.009],c=[x*.012,1.852,.13]
   rod(g,wire,a,b,r);rod(g,wire,b,c,r)
   rod(g,wire,c,[Math.sign(x)*.014,1.847+y*.95,.137-.315*y],r)
   rod(g,brass,[a[0],.505,.202],a,.003)
 }
}
const lacquer=surface(0xffffff,.23,.29,texture(c=>{
 c.fillStyle='#0a3439';c.fillRect(0,0,1024,1024)
 for(let j=0;j<26000;j++){
   c.fillStyle=['#e7e5bc55','#61bba469','#13242388','#487b8e6b'][j%4]
   c.beginPath();c.ellipse(random()*1024,random()*1024,random()*7+1,random()*3+.6,random()*pi,0,tau);c.fill()
 }
}))
const skin=surface(0xe5dfcc,0,.63)
function drum(g,x,y,z,r,h,angle=0,m= lacquer){
 const shell=group(g,x,y,z);shell.rotation.x=angle
 rod(shell,m,[0,-h/2,0],[0,h/2,0],r,r,64)
 const n=r>.208?10:r>.15?8:6
 for(const side of [-1,1]){
  const u=side*h/2
  rod(shell,skin,[0,u,0],[0,u+.004*side,0],r*.98,r*.98,64)
  ring(shell,chrome,0,u,0,r,.006,true)
  ring(shell,chrome,0,u+side*.01,0,r+.003,.003,true)
  for(let i=0;i<n;i++){
   const a=tau*(i+.5)/n,k=group(shell,(r+.008)*Math.sin(a),u,(r+.008)*Math.cos(a))
   k.rotation.y=a
   box(k,chrome,0,-side*h*.263,0,.018,Math.min(.051,h*.24),.021,.005)
   rod(k,chrome,[0,.015*side,.008],[0,-side*h*.263,.008],.0038)
   rod(k,chrome,[0,.009*side,.008],[0,.019*side,.008],.006,.006,6)
  }
 }
 box(shell,brass,0,0,r+.002,.052,.031,.004,.002)
 box(shell,black,0,0,r+.005,.039,.018,.002)
 return shell
}
function pole(g,x,z,y,span){
 for(let j=0;j<3;j++){
   const a=tau*j/3+.45,b=[x+span*Math.sin(a),.014,z+span*Math.cos(a)]
   rod(g,chrome,[x,.269,z],b,.009)
   rod(g,chrome,[x,.094,z],[x+(b[0]-x)*.65,.103,z+(b[2]-z)*.65],.005)
   rod(g,black,b,[b[0],0,b[2]],.018)
 }
 rod(g,chrome,[x,.063,z],[x,y*.61,z],.015)
 rod(g,chrome,[x,y*.6,z],[x,y,z],.009)
 for(const a of [.094,.264,y*.61,y-.035]){
   rod(g,chrome,[x,a-.012,z],[x,a+.012,z],.022)
   box(g,black,x+.023,a,z,.031,.008,.009)
 }
}
function cymbal(g,x,y,z,r,tilt,hat=false){
 const c=group(g,x,y,z)
 c.rotation.z=tilt
 const p=[[.008,.049],[.023,.049],[.04,.045],[.052,.034],[.064,.025],[r*.56,.014],[r*.8,.006],[r,0],[r,-.0018],[r*.8,.004],[.065,.023],[.045,.038],[.008,.047]]
 put(c,new T.LatheGeometry(p.map(k=>new T.Vector2(...k)),88),gold)
 for(let i=1;i<16;i++){
   const radius=.064+(r-.064)*i/16
   const j=p.findIndex(([x])=>x>=radius)
   const [x1,y1]=p[j-1],[x2,y2]=p[j]
   ring(c,brass,0,y1+(y2-y1)*(radius-x1)/(x2-x1),0,radius,.00039,true)
 }
 rod(c,black,[0,.049,0],[0,.067,0],.018)
 rod(c,chrome,[0,-.023,0],[0,.09,0],.004)
 box(c,chrome,0,.078,0,.044,.008,.012,.002)
 if(hat){
   rod(c,gold,[0,-.03,0],[0,-.014,0],r*.55,r,72)
   ring(c,brass,0,-.014,0,r,.0018,true)
   rod(c,chrome,[0,.06,0],[0,.176,0],.003)
 }
}
function drums(g){
 const kick=drum(g,0,.26,0,.245,.365,pi/2)
 for(const d of [-1,1]){
  rod(g,chrome,[d*.211,.237,.12],[d*.323,.014,.215],.011)
  rod(g,black,[d*.323,.021,.215],[d*.323,0,.215],.019)
 }
 const badge=surface(0xffffff,0,.67,texture(c=>{
   c.fillStyle='#eae1ce';c.fillRect(0,0,1024,1024)
   c.fillStyle='#231c19';c.textAlign='center';c.font='italic bold 122px Georgia';c.fillText('JazzCat',512,344)
   c.beginPath();c.arc(705,780,81,0,tau);c.fill()
 }))
 put(kick,new T.CircleGeometry(.239,80),badge,0,.188,0).rotation.x=-pi/2
 drum(g,-.46,.463,-.045,.191,.36)
 for(let i=0;i<3;i++){
  const x=-.46+.2*Math.sin(i*tau/3),z=-.045+.2*Math.cos(i*tau/3)
  rod(g,chrome,[x,.54,z],[x,.02,z],.007)
  rod(g,black,[x,.032,z],[x,0,z],.014)
 }
 drum(g,.07,.668,-.065,.151,.215,-.24)
 rod(g,chrome,[0,.47,.034],[0,.626,.034],.016)
 for(const side of [-1,1]){
   rod(g,chrome,[0,.523,.036],[side*.08,.565,.13],.007)
   rod(g,chrome,[.385,.44,-.32],[.385+side*.161,.499,-.32],.007)
   rod(g,chrome,[.385+side*.161,.499,-.32],[.385+side*.185,.53,-.32],.007)
 }
 pole(g,.385,-.32,.502,.17)
 drum(g,.385,.556,-.32,.178,.14,-.07,chrome)
 for(const [x,z,y,r,t] of [[-.61,.15,.95,.271,-.21],[.524,.17,1.12,.214,.19],[.704,-.33,.814,.18,0]]){
   pole(g,x,z,y,.194);cymbal(g,x,y,z,r,t,!t)
 }
 pole(g,-.024,-.648,.492,.209)
 rod(g,black,[-.024,.47,-.648],[-.024,.565,-.648],.168,.168,48)
 ring(g,chrome,-.024,.482,-.648,.168,.004,true)
 for(const [x,z] of [[0,-.20],[.704,-.33]]){
   box(g,chrome,x,.021,z-.088,.071,.014,.18,.006)
   box(g,black,x,.031,z-.092,.057,.01,.146,.005)
   for(let i=0;i<7;i++)box(g,chrome,x,.037,z-.061-i*.014,.04,.002,.003)
 }
 rod(g,chrome,[0,.03,-.22],[0,.264,-.242],.005)
 rod(g,ivory,[0,.264,-.242],[0,.264,-.201],.027)
}
window.buildInstrument=async id=>{
 const root=group(),out=group(),batches=new Map()
 ;({guitar,bass,drums})[id](root)
 root.updateMatrixWorld(true)
 root.traverse(o=>{
   if(!o.isMesh)return
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
   geo.applyMatrix4(o.matrixWorld)
   if(!batches.has(o.material))batches.set(o.material,[])
   batches.get(o.material).push(geo)
 })
 for(const [mat,geos] of batches)put(out,mergeGeometries(geos),mat)
 const bytes=await new GLTFExporter().parseAsync(out,{binary:true})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes]));a.download=id+'.glb';a.click()
}
