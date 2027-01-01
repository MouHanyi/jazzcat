// ninelives • original static models. Coordinates in metres, +Y up, +Z front.
// Run npm run models and open ui/export.html in the browser.
import * as T from 'three'
import {emblem} from './emblem.mjs'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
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
// Separate bookmatched soundboards from the darker, polished back and ribs.
function timber(bass,back=false){
 const wood=surface(0xffffff,0,.29,texture(c=>{
  c.fillStyle=back?(bass?'#883517':'#59251b'):bass?'#bd561e':'#e3a15b';c.fillRect(0,0,1024,1024)
  for(let i=0;i<2200;i++){
   c.beginPath()
   const x=random()*1024
   for(let j=0;j<=64;j++)c.lineTo(x+Math.cos(j*.1+x*.02)*(back?13:bass?4:1.2)+Math.sin(j*.52+x*.1)*.58,j*16)
   c.strokeStyle=random()<.5?'#4618001c':'#fff8cc16';c.lineWidth=.25+random()*1.4;c.stroke()
  }
  if(bass)for(let y=0;y<1024;y+=8+random()*14){
   c.beginPath()
   for(let x=0;x<=1024;x+=8){
     const u=Math.abs(x-512)
     c.lineTo(x,y+Math.sin(u*.027+y*.014)*4+u*(.046+.033*Math.sin(y*.03)))
   }
   c.strokeStyle='#460f001c';c.lineWidth=2+random()*8;c.stroke()
  }
  if(back||bass){
    for(let i=0;i<600;i++){
      const x=random()*1024,y=random()*1024
      c.fillStyle='#25080324'
      c.fillRect(x,y,random()*1.8,2+random()*63)
    }
  }
  const g=c.createRadialGradient(512,493,104,512,510,592)
  g.addColorStop(0,'#ffcd6622');g.addColorStop(.52,bass?'#9f210022':'#9a320011');g.addColorStop(.82,bass?'#66140066':'#9b430021');g.addColorStop(1,bass?'#390805ef':'#65310066')
  c.fillStyle=g;c.fillRect(0,0,1024,1024)
  // Ambient shading at the glue joints and under the tailpiece. Canvas
  // space is top-down, with the centre seam at 512.
  if(!back){
    function shade(x,y,w,h,blur,color){
      c.save()
      c.filter='blur('+blur+'px)'
      c.fillStyle=color;c.fillRect(x,y,w,h)
      c.restore()
    }
    if(bass){
      shade(445,0,134,350,37,'#270a0099')
      shade(454,718,116,275,39,'#210300b3')
      shade(398,476,228,45,26,'#4c12009c')
      for(const d of [-1,1])shade(482+120*d,462,60,47,8,'#1e0700aa')
    }else{
      shade(274,654,476,59,8,'#260e00c9')
      shade(434,0,156,232,9,'#3a0d00d4')
      for(let j=0;j<6;j++)shade(439+j*29,207,2.5,468,2,'#310e0066')
    }
  }
 }))
 wood.name=back?'Figured back':'Bookmatched top'
 return wood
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
// A pair of pierced sound holes with tapered wings and registration notches.
function soundHole(d){
 const h=new T.Path()
 const curve=(a,b,c,e,x,y)=>h.bezierCurveTo(d*a,b,d*c,e,d*x,y)
 h.moveTo(d*.105,.905)
 curve(.075,.895,.088,.951,.116,.926)
 curve(.146,.904,.116,.838,.128,.8)
 h.lineTo(.143*d,.806);h.lineTo(.129*d,.793)
 curve(.135,.762,.177,.694,.141,.674)
 curve(.116,.658,.102,.696,.125,.7)
 curve(.137,.702,.143,.688,.134,.683)
 curve(.163,.691,.128,.746,.115,.79)
 h.lineTo(.101*d,.785);h.lineTo(.113*d,.797)
 curve(.099,.841,.144,.925,.106,.922)
 curve(.112,.918,.112,.908,.105,.905)
 h.closePath()
 return h
}
// Continuous ribs. Use arc length for the longitudinal grain and the
// curve tangent for the surface normal, preserving the bass C-bout corners.
function makeRibs(g,s,bass,z,wood,inside){
 const curves=s.curves.filter(c=>c.getLength()>1e-8)
 const length=curves.reduce((sum,c)=>sum+c.getLength(),0)
 const pos=[],uv=[],normal=[],index=[]
 let distance=0
 for(let j=0;j<curves.length;j++){
   const c=curves[j],count=96
   const arc=c.getLengths(count)
   for(let i=0;i<=count;i++){
     const t=i/count,p=c.getPoint(t),tangent=c.getTangent(t)
     if(!i||i===count){
       const other=curves[(j+(i?1:-1)+curves.length)%curves.length].getTangent(i?0:1)
       if(tangent.dot(other)>.85)tangent.add(other).normalize()
     }
     const f=(distance+arc[i])/length
     const v=.18+1.28*Math.min(f,1-f)
     const height=bass?arch(p.x,p.y):0
     const k=pos.length/3
     for(const front of [false,true]){
       pos.push(p.x,p.y,front?z+height:-z)
       normal.push(-tangent.y,tangent.x,0)
       uv.push(front?.69:.31,v)
     }
     if(i)index.push(k-2,k-1,k,k,k-1,k+1)
   }
   distance+=arc[count]
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index)
 const outer=wood.clone()
 outer.name='Bent ribs'
 put(g,geo,outer)
 const lining=geo.clone(),p=lining.attributes.position
 const cavity=[]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   // Width scaling alone leaves the lining flush at both centre seams.
   const end=1-T.MathUtils.smoothstep(Math.abs(x),bass?.08:.045,bass?.18:.11)
   let dy=(y<(bass?.77:.25)?1:-1)*end*(bass?.006:.003)
   // The pointed bass corners turn back on themselves above and below the waist.
   if(bass){
     const corner=cy=>1-T.MathUtils.smoothstep(Math.abs(y-cy),.005,.045)
     dy+=.004*(corner(.923)-corner(.739))
   }
   p.setXYZ(i,x*.978,y+dy,p.getZ(i)*.99)
   if(i%2===0 && (i===0 || p.getX(i)!==p.getX(i-2) || p.getY(i)!==p.getY(i-2)))
     cavity.push([p.getX(i),p.getY(i)])
 }
 put(g,lining,inside)
 plate(g,inside,polygon(cavity),-z+.003,.001,0)
}
function shell(g,bass){
 const s=outline(bass?[[0,1.32],[.082,1.32,.236,1.23,.234,1.045],[.232,.98,.214,.95,.24,.923],[.133,.938,.124,.758,.258,.739],[.209,.703,.323,.69,.318,.482],[.315,.312,.213,.219,0,.224]]:
 [[0,.50],[.112,.50,.163,.439,.138,.354],[.125,.3098,.09,.29,.156,.216],[.237,.1252,.18,0,0,0]])
 const depth=bass?.192:.098,z=depth/2
 // Closed wall with a hollow cavity, kerfing, braces and a dark inner back.
 const back=timber(bass,true)
 const cy=bass?.77:.25
 const inside=new T.MeshBasicMaterial({color:0x0f0705,side:T.DoubleSide})
 makeRibs(g,s,bass,z,back,inside)
 const rear=plate(g,back,s,-z-.005,.005,.002)
 const attr=rear.geometry.attributes
 for(let i=0;i<attr.position.count;i++)
   attr.uv.setXY(i,.5+attr.position.getX(i)/(bass?.66:.4),.5+(attr.position.getY(i)-cy)/(bass?1.11:.50))
 const top=s.clone()
 if(bass){
   for(const d of [-1,1])top.holes.push(soundHole(d))
 }else{
   const hole=new T.Path();hole.absarc(0,.337,.043,0,tau,false);top.holes.push(hole)
   for(const y of [.19,.275,.394])box(g,inside,0,y,-z+.009,y===.275?.208:.24,.006,.01,.001)
   box(g,inside,0,.25,-z+.008,.006,.48,.004)
 }
 const panel=plate(g,timber(bass),top,z-.001,.005,.00055)
 if(bass)panel.geometry=new TessellateModifier(.016,14).modify(panel.geometry)
 const {position:p,uv}=panel.geometry.attributes
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   uv.setXY(i,.5+x/(bass?.66:.4),(y-(bass?.22:0))/(bass?1.11:.5))
   if(bass)p.setZ(i,p.getZ(i)+arch(x,y))
 }
 panel.geometry.computeVertexNormals()
 // Analytic arch normals keep the varnish continuous across triangle edges.
 if(bass){
   const n=panel.geometry.attributes.normal
   for(let i=0;i<p.count;i++){
     if(Math.abs(n.getZ(i))<.86)continue
     const x=p.getX(i),y=p.getY(i),t=Math.max(0,1-(x/.186)**2-((y-.762)/.472)**2)
     const k=.564*t*(1-t)
     const axis=v(k*x/.186**2,k*(y-.762)/.472**2,1).normalize().multiplyScalar(Math.sign(n.getZ(i)))
     n.setXYZ(i,...axis.toArray())
   }
 }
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
// Side-mounted worm drives. The toothed crown wheels face the tuning keys.
function machine(head,d,x,y,z,r){
 const shaft=(start,end,cy,cz,size,m=brass)=>rod(head,m,[x+d*start,y+cy,z+cz],[x+d*end,y+cy,z+cz],size,size,24)
 shaft(0,.16*r,0,0,r,brass)
 const wheel=group(head,x+d*r*.11,y,z)
 wheel.rotation.y=d*pi/2
 ring(wheel,gold,0,0,.07*r,.76*r,.061*r)
 for(let j=0;j<20;j++){
   const a=j*tau/20
   box(wheel,gold,r*Math.sin(a),r*Math.cos(a),0,r*.17,r*.2,r*.21).rotation.z=-a
 }
 shaft(.15*r,.32*r,0,0,r*.34,chrome)
 box(head,ebony,x+d*.329*r,y,z,.04*r,.5*r,.062*r).rotation.x=.62
 rod(head,chrome,[x+d*.06*r,y-r*1.23,z-r],[x+d*.06*r,y-r*1.23,z+r],r*.16)
 for(let j=-3;j<=3;j++)rod(head,gold,[x+d*.06*r,y-r*1.23,z+j*.22*r],[x+d*.06*r,y-r*1.23,z+(j+.5)*.22*r],r*.26)
}
// Store the string centreline and radius with its material for clearance tests.
// Straight spans are joined only at the edges of actual contact surfaces.
function stringLine(parent,diameter,colour,metal,points){
 const r=diameter/2000,m=surface(colour,metal,metal>.5?.29:.38)
 m.name='String '+diameter.toFixed(3)+' mm'
 m.userData={diameter,points}
 for(let i=1;i<points.length;i++)rod(parent,m,points[i-1],points[i],r,r,16)
 for(const p of points.slice(1,-1))put(parent,new T.SphereGeometry(r,12,8),m,...p)
 return m
}
function pegEnd(head,x,y,z,radius,diameter,step){
 const r=diameter/2000,orbit=radius+r+.00009
 const turns=2.25,coil=[]
 for(let k=0;k<=turns*48;k++){
   const t=k/48,a=t*tau
   const p=v(x+step*t*(2*r+.00032),y+orbit*Math.sin(a),z+orbit*Math.cos(a))
   coil.push(p.applyQuaternion(head.quaternion).add(head.position))
 }
 return coil
}
function wind(parent,m,coil){
 const curve=new T.CatmullRomCurve3(coil)
 put(parent,new T.TubeGeometry(curve,coil.length-1,m.userData.diameter/2000,10),m)
 m.userData.coil=coil.map(p=>p.toArray())
}
// Quartered maple on the bass, straight-grained rosewood veneer on the guitar.
function headWood(bass){
 const m=surface(0xffffff,0,.36,texture(c=>{
   c.fillStyle=bass?'#9b431d':'#522419';c.fillRect(0,0,1024,1024)
   for(let i=0;i<1700;i++){
     const x=random()*1024
     c.beginPath()
     for(let j=0;j<=64;j++)c.lineTo(x+8*Math.sin(x*.018+j*.17)+4*Math.cos(x*.06+j*.12),j*16)
     c.lineWidth=.4+random()**4*3.2
     c.strokeStyle=i%2?'#26100418':'#ffb45213';c.stroke()
   }
   if(bass)for(let y=0;y<1024;y++){
     c.beginPath()
     for(let i=0;i<=64;i++)c.lineTo(i*16,y+5*Math.sin(i*.31+y*.022)+3*Math.sin(i*.48+y*.032))
     const flame=Math.sin(y*.225+Math.sin(y*.073)*2.1+Math.cos(y*.357)*.41)
     c.globalAlpha=.094*Math.abs(flame)
     c.strokeStyle=flame>0?'#451309':'#ffb456';c.lineWidth=1.1;c.stroke()
   }
 }))
 m.name=bass?'Scroll maple':'Rosewood veneer'
 return m
}
function grain(obj,bass){
 const {position:p,uv}=obj.geometry.attributes
 for(let i=0;i<p.count;i++){
   const x=p.getX(i)+obj.position.x,y=p.getY(i)+obj.position.y,z=p.getZ(i)+obj.position.z
   uv.setXY(i,.5+(bass?3.7:6)*(x+.68*z),.04+(bass?3.45:5.6)*(y-.23*z))
 }
}
// A grid follows the carving tool. Keep the same material coordinates across
// the two mirrored side cuts and the flutes cut into the back of the scroll.
function carve(head,wood,steps,across,sample,reverse=false){
 const pos=[],idx=[]
 for(let i=0;i<=steps;i++)for(let j=0;j<=across;j++){
   pos.push(...sample(i/steps,j/across))
   if(!i||!j)continue
   const d=i*(across+1)+j,a=d-across-2,b=d-1,c=a+1
   if(reverse)idx.push(a,c,b,b,c,d)
   else idx.push(a,b,c,b,d,c)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2))
 geo.setIndex(idx);geo.computeVertexNormals()
 grain(put(head,geo,wood),true)
}
function scroll(head,wood){
 const cy=.214,cz=.011
 const radius=t=>.067*Math.pow(.395,t)
 const width=t=>.033+.012*Math.min(t,2)
 const polar=(t,x,r)=>[x,cy-r*Math.cos(t*tau),cz-r*Math.sin(t*tau)]
 const flute=u=>.0052*Math.sin(pi*u)**2+.0018*T.MathUtils.smoothstep(Math.abs(u),.92,1)
 // Outer band: paired concave flutes divided by the central spine.
 carve(head,wood,144,52,(t,v)=>{
   const u=2*v-1
   return polar(t,u*width(t),radius(t)-flute(u))
 })
 // The back of the pegbox flows into the fluted outside of the first turn.
 carve(head,wood,42,52,(s,v)=>{
   const u=2*v-1
   return [u*(.032+s*.003),.004+s*.201,-.032-.012*s**3+flute(u)]
 })
 for(const d of [-1,1]){
   // Close the pegbox cheeks against the carved back, including the heel.
   carve(head,wood,42,8,(s,f)=>{
     const back=-.032-.012*s**3+flute(1)
     return [d*(.032+s*.003-.003*f),.004+s*.201,back+f*(-.012-back)]
   },d>0)
   // One continuous two-turn cut. The outer lip drops into a concave
   // channel, then rises steeply to the next turn. No coiled tubing.
   carve(head,wood,288,40,(s,v)=>{
     const t=2*s,outer=radius(t)-.0018,inner=radius(t+1)-.0018
     const w=width(t),rise=width(t+1)-w
     const r=T.MathUtils.lerp(outer,inner,v)
     const x=w+.0024*Math.sin(Math.min(1,v*7)*pi)
       -.006*Math.sin(pi*v)**1.4+rise*T.MathUtils.smoothstep(v,.83,1)
     return polar(t,d*x,r)
   },d<0)
   // End-grain eye with a turned bevel and a shallow dished face.
   const eye=group(head,0,cy,cz)
   eye.rotation.z=-d*pi/2
   turned(eye,rim,[[.011,.051],[.011,.056],[.010,.058],[.008,.059],[.005,.059],[0,.058]],56)
   ring(eye,wood,0,.0589,0,.0067,.00045,true)
 }
}
function guitarCrest(head){
 const shape=outline([[0,0],[.011,0,.02,0,.026,0],
  [.028,.024,.035,.116,.035,.139],[.035,.144,.032,.146,.031,.151],
  [.028,.151,.026,.147,.021,.147],[.012,.147,.013,.157,0,.159]])
 for(const d of [-1,1]){
   const h=new T.Path()
   h.moveTo(d*.009,.031)
   h.bezierCurveTo(d*.009,.021,d*.022,.021,d*.022,.031)
   h.lineTo(d*.025,.121)
   h.bezierCurveTo(d*.025,.134,d*.01,.134,d*.01,.121)
   h.closePath();shape.holes.push(h)
 }
 const wood=headWood(false)
 grain(plate(head,wood,shape,-.014,.021,.001),false)
 // Inlaid marquetry follows the crown above the rollers.
 for(const d of [-1,1]){
   path(head,maple,[[0,.155,.008],[.008*d,.152,.008],[.016*d,.145,.008],
     [.023*d,.144,.008],[.029*d,.146,.008],[.032*d,.138,.008],[.031*d,.119,.008]],.00049)
   for(const y of [.025,.073,.122]){
     const x=d*(.024+.059*y)
     rod(head,brass,[x,y,.0079],[x,y,.0083],.0011,.0011,20)
   }
 }
 for(let i=0;i<8;i++){
   const petal=group(head,0,.14,.0081)
   petal.rotation.z=i*pi/4
   plate(petal,i%2?maple:ivory,polygon([[0,.001],[-.00145,.0037],[0,i%2?.006:.008],[.00145,.0037]]),0,.0002,0)
 }
 ring(head,brass,0,.14,.0081,.009,.00032)
}

function guitar(g){
 shell(g,false)
 const z=.055
 for(let i=0;i<14;i++)ring(g,[ebony,ivory,rose,brass,rose,ebony][i%6],0,.337,z,.044+i*.001,.00064)
 // A mosaic rosette, with interlocking stepped lozenges set between purfling rings.
 for(let i=0;i<180;i++){
   const a=tau*i/180
   for(let j=0;j<5;j++){
     const r=.048+.0014*j
     const step=Math.abs(j-2)+Math.abs(i%6-3)
     const m=step===3?ivory:step>3?rose:step===1?rim:ebony
     box(g,m,r*Math.sin(a),.337+r*Math.cos(a),z+.0008,.00183,.00145,.00036).rotation.z=-a
   }
 }
 for(const i of [5,7,9,12]){
   const y=.175+.65*2**(-(i-.5)/12),x=.026+(.825-y)*.013
   rod(g,ivory,[-x+.002,y,.055],[-x-.002,y,.055],.00145)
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
 // The bridge tapers from the tie block to a thin edge at each wing.
 const bridgeShape=new T.Shape()
 bridgeShape.moveTo(-.093,.16)
 bridgeShape.lineTo(-.093,.18)
 bridgeShape.bezierCurveTo(-.062,.18,-.056,.184,-.04,.184)
 bridgeShape.lineTo(.04,.184)
 bridgeShape.bezierCurveTo(.056,.184,.062,.18,.093,.18)
 bridgeShape.lineTo(.093,.16)
 bridgeShape.bezierCurveTo(.059,.16,.053,.156,.038,.156)
 bridgeShape.lineTo(-.038,.156)
 bridgeShape.bezierCurveTo(-.053,.156,-.059,.16,-.093,.16)
 const bridge=plate(g,rose,bridgeShape,.055,.009,.00055)
 bridge.geometry=new TessellateModifier(.006,6).modify(bridge.geometry)
 const points=bridge.geometry.attributes.position
 for(let i=0;i<points.count;i++){
   const t=T.MathUtils.smoothstep(Math.abs(points.getX(i)),.034,.094)
   points.setZ(i,points.getZ(i)*(1-.74*t))
 }
 bridge.geometry.computeVertexNormals()
 const normals=bridge.geometry.attributes.normal
 for(let i=0;i<points.count;i++){
   if(normals.getZ(i)<.92)continue
   const x=points.getX(i),u=T.MathUtils.clamp((Math.abs(x)-.034)/.06,0,1)
   const slope=.00955*.74*6*u*(1-u)*Math.sign(x)/.06
   normals.setXYZ(i,...v(slope,0,1).normalize().toArray())
 }
 for(const d of [-1,1]){
   box(g,ebony,.042*d,.17,.064,.001,.024,.001)
   box(g,ivory,.039*d,.162,.069,.001,.007,.001)
 }
 box(g,rose,0,.17,.064,.083,.026,.01,.002)
 box(g,ivory,0,.175,.07,.077,.003,.004)
 box(g,ivory,0,.162,.069,.074,.007,.002)
 for(let i=-18;i<=18;i++){
   const cell=box(g,i%2?rim:ebony,i*.00193,.162,.0701,.0016,.0024,.00028)
   cell.rotation.z=pi/4
 }
 const head=group(g,0,.828,.052)
 head.rotation.x=-.22
 guitarCrest(head)
 for(const d of [-1,1]){
   box(head,gold,d*.031,.078,-.004,.004,.109,.015,.002).rotation.z=-d*.055
   for(let i=0;i<3;i++){
     const y=.039+i*.036,x=d*(.03+i*.002)
     const fraction=(y-.026)/.101,axis=.003+i*.001
     const inner=d*(.009+.001*fraction+.00065),outer=d*(.022+.003*fraction-.00065)
     rod(head,ivory,[inner,y,axis],[outer,y,axis],.005,.005,48)
     rod(head,gold,[outer,y,axis],[x+d*.012,y,axis],.002)
     box(head,ivory,x+d*.016,y,axis,.011,.019,.009,.004)
     machine(head,d,x+d*.004,y,axis,.0073)
   }
 }

 for(let i=0;i<6;i++){
   // Classical nylon: the plain G is thicker than the wound D.
   const diameter=[.043,.035,.029,.0403,.0322,.028][i]*25.4,r=diameter/2000
   const x=i-2.5,tie=x*.0116,nut=x*.0086,d=Math.sign(x),j=Math.min(i,5-i)
   const coil=pegEnd(head,d*[.020,.016,.012][j],.039+j*.036,.003+j*.001,.005,diameter,j===0?-d:d)
   const line=[
     [tie,.1574,.069+r],[tie,.1583,.0705+r],[tie,.1657,.0705+r],
     [tie,.17345,.072+r],[tie,.17655,.072+r],
     [nut,.824,.064+r],[nut,.828,.064+r],coil[0].toArray()
   ]
   const m=stringLine(g,diameter,[0xe8d3b0,0xded5c8,0xe3ded6,0xc0b19b,0xdbcebc,0xf4e8d4][i],i<3?.71:.12,line)
   wind(g,m,coil)
   // The knot returns over the loaded strand and locks at the rear edge.
   const top=.0705+r
   const knot=path(g,m,[[tie,.1574,.069+r],[tie-.0016,.1565,top],[tie-.002,.159,top],
    [tie-.0017,.163,top+r],[tie,.1635,top+2.3*r],[tie+.0018,.163,top+r],
    [tie+.002,.159,top],[tie+.0027,.1567,.069+r]],r*.93)
   m.userData.knot=knot.geometry.parameters.path.getSpacedPoints(28).map(p=>p.toArray())
 }
}

// Each pair shares a height. Short independent half-posts leave a central
// gap; each string, winding and wheel uses the same post coordinates.
const bassPosts=[{y:.054,z:.010},{y:.133,z:.014}]
function bassMachine(head,side,{y,z}){
 const hub=group(head,0,y,z)
 const axle=(m,a,b,r)=>rod(hub,m,[side*a,0,0],[side*b,0,0],r,r,48)
 axle(chrome,.001,.037,.007)
 axle(brass,.0365,.040,.009)
 axle(brass,.040,.044,.0132)
 axle(chrome,.044,.046,.0056)
 const gear=group(hub,side*.042,0,0)
 gear.rotation.y=side*pi/2
 ring(gear,gold,0,0,.002,.0109,.00075)
 box(gear,ebony,0,0,.0041,.007,.001,.00025).rotation.z=.65
 const teeth=22,radius=.014,pitch=tau*radius/teeth
 for(let j=0;j<teeth;j++){
   const tooth=group(gear)
   tooth.rotation.z=(j+.5)*tau/teeth
   box(tooth,gold,0,radius,0,.00185,.0021,.004,.00024).rotation.y=side*.14
 }
 // One shaft runs continuously through the bearing blocks, worm and key.
 // Local -Z points behind the pegbox, perpendicular to the string post.
 const drive=group(hub,side*.042,-radius-.0045,0)
 const shaft=(m,a,b,r)=>rod(drive,m,[0,0,a],[0,0,b],r,r,32)
 shaft(brass,-.078-z,.015,.00335)
 for(const end of [-.014,.012]){
   box(drive,brass,-side*.0035,0,end,.009,.011,.005,.001)
   shaft(gold,end-.0026,end+.0026,.0052)
   ring(drive,chrome,0,0,end-.0026,.0037,.0005)
 }
 // The helical crest runs through the tooth gaps at the wheel pitch.
 const thread=[]
 for(let k=0;k<=96;k++){
   const a=k*tau/24
   thread.push([.00435*Math.sin(a),.00435*Math.cos(a),(k/24-2)*pitch])
 }
 path(drive,gold,thread,.00094)
 shaft(gold,-.057-z,-.049-z,.0053)
 for(const h of [-.056,-.051])ring(drive,brass,0,0,h-z,.0054,.0006)
 const grip=group(drive,0,0,-.072-z)
 grip.rotation.z=side*(y<.1?.21:-.22)
 put(grip,new T.SphereGeometry(1,36,22),gold).scale.set(.007,.021,.017)
}
function bass(g){
 shell(g,true)
 for(const y of [.031,.178,.194,.212])ring(g,brass,0,y,0,y<.19?.008:.017,.0018,true)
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
 const normal=finger.geometry.attributes.normal
 for(let i=0;i<pos.count;i++){
   if(Math.abs(normal.getZ(i))<.88)continue
   const axis=v(8.4*pos.getX(i),0,1).normalize().multiplyScalar(Math.sign(normal.getZ(i)))
   normal.setXYZ(i,...axis.toArray())
 }
 box(g,ebony,0,1.85,.123,.053,.011,.013,.002)
 const bridge=group(g,0,.797,.143)
 bridge.rotation.x=pi/2
 const bridgeRim=polygon([[-.098,0],[-.063,0],[-.064,.009],[-.075,.012],[-.054,.053],[-.074,.076],[-.066,.102],[0,.121],[.066,.102],[.074,.076],[.054,.053],[.075,.012],[.064,.009],[.063,0],[.098,0],[.098,.009],[.085,.012],[.073,.054],[.089,.083],[.077,.108],[0,.13],[-.077,.108],[-.089,.083],[-.073,.054],[-.085,.012],[-.098,.009]])
 plate(bridge,maple,bridgeRim,-.009,.018,.002)
 const crown=polygon([[-.079,.01],[-.067,.059],[-.084,.082],[-.074,.108],[0,.13],[.074,.108],[.084,.082],[.067,.059],[.079,.01],[.056,.023],[.033,.036],[0,.041],[-.033,.036],[-.056,.023]])
 for(const x of [-.046,0,.046]){
   const h=new T.Path();h.absarc(x,x?.072:.088,.013,0,tau);crown.holes.push(h)
 }
 plate(bridge,maple,crown,-.008,.016,.002)
 for(const d of [-1,1]){
   box(bridge,maple,.078*d,-.003,0,.041,.021,.044,.004)
   // Threaded adjusters between each foot and the bridge waist.
   rod(bridge,brass,[.076*d,.008,0],[.076*d,.034,0],.005)
   rod(bridge,ebony,[.076*d,.014,0],[.076*d,.021,0],.015,.015,36)
   ring(bridge,brass,.076*d,.018,0,.015,.0015,true)
   // Lead the tailgut around the lower rim to the underside of the tailpiece.
   path(g,ebony,[[d*.011,.213,0],[d*.015,.216,.077],[d*.016,.215,.102],
     [d*.017,.221,.111],[d*.018,.237,.117],[d*.019,.279,.131]],.004)
 }
 const tail=group(g,0,.269,.124)
 tail.rotation.x=.235
 plate(tail,ebony,polygon([[-.025,0],[.025,0],[.027,.129],[.053,.278],[0,.291],[-.053,.278],[-.027,.129]]),0,.018,.003)
 box(tail,ivory,0,.266,.02,.098,.004,.005)
 const head=group(g,0,1.847,.105)
 head.rotation.x=-.32
 // Open pegbox with short cheeks: the strings pass inside the cavity.
 const wood=headWood(true)
 grain(box(head,wood,0,.091,-.016,.066,.192,.024,.007),true)
 box(head,black,0,.096,-.003,.049,.149,.003,.001)
 grain(box(head,wood,0,.169,.009,.064,.026,.043,.006),true)
 for(const d of [-1,1]){
   grain(box(head,wood,.029*d,.091,.006,.011,.182,.052,.005),true)
   const cheek=group(head,.034*d,0,0)
   cheek.rotation.y=d*pi/2
   const escutcheon=outline([[0,.014],[.009,.025,.022,.022,.022,.043],
    [.024,.069,.012,.077,.012,.093],[.012,.111,.024,.116,.022,.141],
    [.022,.161,.009,.158,0,.172]])
   plate(cheek,brass,escutcheon,0,.002,.0007)
   for(const y of [.028,.094,.158]){
     rod(cheek,gold,[0,y,.002],[0,y,.0036],.004,.004,20)
     box(cheek,rose,0,y,.0037,.006,.0009,.0003).rotation.z=y*47
   }
   for(const post of bassPosts)bassMachine(head,d,post)
 }
 scroll(head,wood)
 for(let i=0;i<4;i++){
   const x=i-1.5,diameter=[2.75,2.12,1.64,1.22][i],r=diameter/2000
   const j=Math.min(i,3-i),d=Math.sign(x),bx=x*.031,nx=x*.012
   const coil=pegEnd(head,d*(j?.008:.021),bassPosts[j].y,bassPosts[j].z,.007,diameter,j?d:-d)
   // The outer bridge rises .13 m at centre and falls .022 m in .077 m.
   // Include the 2 mm edge bevel and the normal offset on the sloping crown.
   const crownZ=.143+.13-Math.abs(bx)*.022/.077+(.002+r)*Math.hypot(1,.022/.077)
   const tailPoint=(y,z)=>v(x*.023,y,z).applyQuaternion(tail.quaternion).add(tail.position).toArray()
   const start=tailPoint(.2482,.0225+r)
   const line=[tailPoint(.258,.0225+r),tailPoint(.264,.0225+r),tailPoint(.268,.0225+r),
     [bx,.787,crownZ],[bx,.807,crownZ],
     [nx,1.8445,.1295+r],[nx,1.8555,.1295+r],coil[0].toArray()]
   const m=stringLine(g,diameter,[0xcdb99b,0xcbc3b1,0xd7d5cd,0xf1ede2][i],.74,line)
   wind(g,m,coil)
   const silk=surface([0x9b261b,0x324958,0xb3642a,0x7d1621][i])
   silk.userData.wrapFor=m.name
   m.userData.sleeve=start
   rod(g,silk,start,line[0],r+.00045,r,16)
   ring(tail,brass,x*.023,.245,.0205,.0044,.001)
   put(tail,new T.SphereGeometry(.0032,24,16),brass,x*.023,.245,.0225+r)
 }
}
const lacquer=surface(0xffffff,.23,.29,texture(c=>{
 c.fillStyle='#0a3439';c.fillRect(0,0,1024,1024)
 for(let j=0;j<26000;j++){
   c.fillStyle=['#e7e5bc55','#61bba469','#13242388','#487b8e6b'][j%4]
   c.beginPath();c.ellipse(random()*1024,random()*1024,random()*7+1,random()*3+.6,random()*pi,0,tau);c.fill()
 }
}))
lacquer.name='Pearl wrap'
const skin=surface(0xe5dfcc,0,.63)
skin.name='Calfskin'
const resonant=surface(0xeee1c9,0,.64,texture(c=>{
 const paint=c.createRadialGradient(500,450,220,512,512,520)
 paint.addColorStop(0,'#fffbf4');paint.addColorStop(.94,'#eee4d4');paint.addColorStop(1,'#98816c')
 c.fillStyle=paint;c.fillRect(0,0,1024,1024)
 c.save()
 c.translate(512,318)
 c.scale(1.55,1.55)
 c.strokeStyle='#362317'
 c.lineCap=c.lineJoin='round'
 for(const [kind,draw] of emblem){
   c.lineWidth=kind==='groove'?3:8
   c.beginPath()
   draw(c)
   c.stroke()
 }
 c.restore()
}))
resonant.name='Resonant head'
function bassHead(shell,u,r){
 // Cut the microphone port through the actual membrane and roll the edge.
 const port=new T.Path();port.absarc(.093,-.107,.042,0,tau)
 const disc=new T.Shape();disc.absarc(0,0,r,0,tau);disc.holes.push(port)
 const geo=new T.ShapeGeometry(disc,64)
 const {uv,position}=geo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*r),.5+position.getY(i)/(2*r))
 const face=group(shell,0,u+.004,0);face.rotation.x=-pi/2
 put(face,geo,resonant)
 ring(face,black,.093,-.107,0,.043,.003)
 ring(face,chrome,.093,-.107,.001,.046,.001)
 rod(face,black,[.093,-.107,-.04],[.093,-.107,-.022],.078)
}
function drum(g,x,y,z,r,h,angle=0,m= lacquer){
 const shell=group(g,x,y,z);shell.rotation.x=angle
 const big=r>.208
 put(shell,new T.CylinderGeometry(r,r,h,96,1,true),m)
 if(m===chrome){
   for(const y of [-.024,.024])ring(shell,chrome,0,y,0,r,.003,true)
   for(let i=-8;i<=8;i++)rod(shell,wire,[i*.003,-h/2-.006,-r],[i*.003,-h/2-.006,r],.00078)
   for(const d of [-1,1])box(shell,chrome,0,0,r*d,.045,.083,.022,.006)
 }
 const n=r>.208?10:r>.15?8:6
 for(const side of [-1,1]){
  const u=side*h/2
  if(big&&side===1)bassHead(shell,u,r*.985)
  else rod(shell,skin,[0,u,0],[0,u+.004*side,0],r*.99,r*.99,96)
  const hoop=big?.031:.014
  put(shell,new T.CylinderGeometry(r+.004,r+.004,hoop,96,1,true),big?rose:chrome,0,u+side*hoop*.42)
  ring(shell,big?maple:chrome,0,u+side*hoop*.91,0,r+.003,big?.004:.002,true)
  if(big)ring(shell,ivory,0,u+side*.017,0,r+.004,.001,true)
  ring(shell,chrome,0,u,0,r,.006,true)
  ring(shell,chrome,0,u+side*.01,0,r+.003,.003,true)
  for(let i=0;i<n;i++){
   const a=tau*(i+.5)/n,k=group(shell,(r+.008)*Math.sin(a),u,(r+.008)*Math.cos(a))
   k.rotation.y=a
   if(big){
     box(k,chrome,0,side*.028,0,.021,.008,.029,.003)
     rod(k,chrome,[0,.013*side,.008],[0,.038*side,.008],.004)
   }
   const lug=-side*h*.263
   box(k,black,0,lug,-.007,.022,Math.min(.061,h*.31),.006,.002)
   rod(k,chrome,[0,lug,.007],[0,lug,.013],.006,.004)
   box(k,chrome,0,side*.009,.004,.018,.006,.021,.002)
   box(k,chrome,0,-side*h*.263,0,.018,Math.min(.051,h*.24),.021,.005)
   rod(k,chrome,[0,.015*side,.008],[0,-side*h*.263,.008],.0038)
   rod(k,chrome,[0,.009*side,.008],[0,.019*side,.008],.006,.006,6)
  }
 }
 box(shell,brass,0,0,r+.002,.052,.031,.004,.002)
 box(shell,black,0,0,r+.005,.039,.018,.002)
 for(const d of [-1,1])rod(shell,chrome,[d*.022,0,r+.004],[d*.022,0,r+.006],.0015)
 for(let j=-2;j<=2;j++)box(shell,gold,j*.005,0,r+.006,.002,.014-.003*Math.abs(j),.001)
 rod(shell,brass,[r-.002,0,0],[r+.005,0,0],.009)
 rod(shell,black,[r+.005,0,0],[r+.006,0,0],.005)
 return shell
}
function pole(g,x,z,y,span,phase=.45,base=.063){
 for(let j=0;j<3;j++){
   const a=tau*j/3+phase,b=[x+span*Math.sin(a),.014,z+span*Math.cos(a)]
   for(const side of [-1,1]){
     const dx=.006*side*Math.cos(a),dz=-.006*side*Math.sin(a)
     rod(g,chrome,[x+dx,.269,z+dz],[b[0]+dx,b[1],b[2]+dz],.0045)
   }
   rod(g,chrome,[x,.094,z],[x+(b[0]-x)*.65,.103,z+(b[2]-z)*.65],.005)
   rod(g,black,b,[b[0],0,b[2]],.018)
 }
 rod(g,chrome,[x,base,z],[x,y*.61,z],.015)
 rod(g,chrome,[x,y*.6,z],[x,y,z],.009)
 for(const a of [.094,.264,y*.61,y-.035]){
   rod(g,chrome,[x,a-.012,z],[x,a+.012,z],.022)
   box(g,black,x+.023,a,z,.031,.008,.009)
 }
}
// Planar mapping keeps the concentric turning marks continuous over the bell
// and gives each hammer strike a constant width, even close to the centre.
function cymbalMetal(){
 const face=texture(c=>{
   c.translate(512,512)
   c.fillStyle='#b88135';c.fillRect(-512,-512,1024,1024)
   for(let r=12;r<512;r+=2+random()*1.8){
     c.lineWidth=.65+random()*1.35
     c.strokeStyle=random()>.55?'#ffd98770':'#43210a75'
     c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   for(let r=54;r<495;r+=18+random()*6){
     const count=Math.floor(tau*r/23),offset=random()*tau
     for(let j=0;j<count;j++){
       const a=offset+tau*(j+random()*.5)/count,d=r+random()*13
       c.save()
       c.translate(d*Math.cos(a),d*Math.sin(a))
       c.rotate(a+random()*.7)
       c.scale(.66+random()*.33,1)
       const w=8+random()*8,shade=c.createRadialGradient(0,0,0,0,0,w)
       shade.addColorStop(0,'#51260368');shade.addColorStop(.65,'#7d481837')
       shade.addColorStop(.87,'#f6c16836');shade.addColorStop(1,'#f6c16800')
       c.fillStyle=shade;c.fillRect(-w,-w,w*2,w*2)
       c.restore()
     }
   }
   for(const r of [112,118,343,348,466,470,501]){
     c.strokeStyle='#61300696';c.lineWidth=1.6
     c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
 })
 const m=surface(0xffffff,.84,.36,face)
 m.name='Hammered bronze'
 return m
}
let hammered
function cymbal(g,x,y,z,r,tilt,hat=false){
 const c=group(g,x,y,z)
 c.rotation.z=tilt
 const crown=new T.Path()
 crown.moveTo(.008,.049)
 crown.bezierCurveTo(.048,.049,.041,.036,.064,.025)
 crown.bezierCurveTo(.08,.018,.65*r,.009,r,0)
 const profile=crown.getSpacedPoints(32)
 const p=[...profile,...profile.slice().reverse().map(pt=>new T.Vector2(pt.x,pt.y-.0018))]
 function disc(points){
   const geo=new T.LatheGeometry(points,160)
   const {uv,position}=geo.attributes
   for(let i=0;i<uv.count;i++)
     uv.setXY(i,.5+position.getX(i)*.495/r,.5+position.getZ(i)*.495/r)
   put(c,geo,hammered??=cymbalMetal()).rotation.y=8*x+z
 }
 disc(p)
 ring(c,brass,0,-.0009,0,r,.001,true)
 rod(c,black,[0,.049,0],[0,.067,0],.018)
 rod(c,chrome,[0,-.023,0],[0,.09,0],.004)
 for(const side of [-1,1])rod(c,chrome,[0,.074,0],[side*.019,.087,0],.004,.006)
 if(!hat)ring(c,brass,0,.047,0,.027,.0008,true)
 if(hat){
   disc(p.map(pt=>new T.Vector2(pt.x,-.014-pt.y)).reverse())
   rod(c,black,[0,-.078,0],[0,-.061,0],.016)
   for(const h of [.052,.076,.086])rod(c,chrome,[0,h,0],[0,h+.006,0],.011,.011,6)
   ring(c,brass,0,-.014,0,r,.0018,true)
   rod(c,chrome,[0,.06,0],[0,.176,0],.003)
 }
}
// Local origin at the drive, toes along +Z. The hinge stays on the floor.
function footboard(g,hat){
 const hinge=hat?-.253:-.262,tip=-.033
 const pitch=hat?.18:.22,length=(tip-hinge)/Math.cos(pitch)
 const toe=.018+length*Math.sin(pitch),link=hat?.107:.148
 const frame=group(g,0,.018,hinge)
 frame.rotation.x=-pitch
 const board=group(frame)
 board.rotation.x=pi/2
 const profile=outline([[0,0],[.033,0,.028,.002,.029,.027],[.031,.11,.057,length-.015,.034,length-.004],[.028,length+.003,.015,length,0,length]])
 plate(board,chrome,profile,-.004,.008,.001)
 const tread=group(board,0,.008,-.005)
 tread.scale.set(.82,.92,1)
 plate(tread,black,profile,-.002,.002,0)
 for(let j=0;j<8;j++)box(board,chrome,0,.045+j*.021,-.007,.039+j*.002,.003,.001)
 box(g,black,0,.003,hinge/2-.03,.101,.006,-hinge+.068,.003)
 box(g,chrome,0,.011,hinge-.03,.087,.012,.058,.005)
 box(g,black,0,.018,hinge-.032,.073,.004,.039,.002)
 rod(g,chrome,[-.048,.017,hinge],[.048,.017,hinge],.006)
 for(const d of [-1,1]){
   box(g,chrome,d*.038,.014,hinge,.012,.016,.025,.003)
   rod(g,black,[d*.03,.017,hinge-.049],[d*.03,.021,hinge-.049],.0035,.0035,6)
 }
 // Pull chain and transverse pins.
 for(const d of [-1,1])rod(g,black,[.005*d,toe,tip],[.005*d,link,tip],.0025)
 for(let y=toe;y<link;y+=.007)rod(g,chrome,[-.008,y,tip],[.008,y,tip],.002, .002,8)
}
function kickPedal(parent){
 const g=group(parent,0,0,-.256)
 footboard(g,false)
 box(g,chrome,0,.014,0,.122,.016,.058,.005)
 // Hoop clamp, two uprights, cam and bearing blocks.
 box(g,black,0,.006,.035,.055,.01,.048,.003)
 rod(g,chrome,[0,.017,-.01],[0,.034,.047],.009)
 box(g,black,0,.031,.045,.046,.008,.022,.003)
 rod(g,chrome,[0,.02,.009],[0,.05,.009],.004)
 box(g,chrome,0,.05,.009,.026,.005,.008)
 for(const d of [-1,1]){
   const x=d*.049
   rod(g,chrome,[x,.014,0],[x,.143,0],.013,.008)
   rod(g,black,[x-.009,.143,0],[x+.009,.143,0],.016)
   rod(g,chrome,[x,.02,-.024],[x,.084,0],.005)
 }
 rod(g,chrome,[-.065,.143,0],[.077,.143,0],.007,.007,6)
 rod(g,black,[-.012,.148,0],[.012,.148,0],.033,.033,36)
 for(const d of [-1,1])rod(g,chrome,[.012*d,.148,0],[.014*d,.148,0],.034,.034,36)
 // Extension spring and threaded tensioner on the outboard crank.
 rod(g,black,[-.066,.143,0],[-.066,.124,-.018],.006)
 rod(g,chrome,[-.066,.015,0],[-.066,.057,0],.003)
 box(g,chrome,-.057,.027,0,.031,.009,.018)
 for(const y of [.017,.038])rod(g,brass,[-.066,y,0],[-.066,y+.006,0],.007,.007,6)
 const coil=[]
 for(let i=0;i<=128;i++){
   const a=i*pi/4,t=i/128
   coil.push([-.066+.006*Math.cos(a),.057+t*.067,-.018*t+.006*Math.sin(a)])
 }
 path(g,chrome,coil,.0014)
 // Resting felt beater, clear of the batter head.
 rod(g,chrome,[.021,.112,.014],[.021,.295,-.069],.004)
 rod(g,black,[.021,.129,.006],[.021,.166,-.01],.011)
 rod(g,chrome,[.021,.275,-.059],[.021,.286,-.064],.009)
 const head=group(g,.021,.3,-.07)
 head.rotation.x=pi/2-.425
 const wool=surface(0xffedcd,0,.95,fibre(.53))
 wool.name='Pressed felt'
 // Rounded wool shoulders blend into a shallow, worn striking face (+Z).
 turned(head,wool,[[0,-.022],[.011,-.022],[.018,-.019],[.023,-.014],
   [.026,-.007],[.027,.001],[.026,.009],[.023,.016],[.018,.021],
   [.012,.0235],[.006,.024],[0,.0242]],48)
 turned(head,black,[[0,-.026],[.008,-.026],[.014,-.023],[.016,-.020],[.015,-.018]],32)
 ring(head,brass,0,-.0235,0,.012,.0012,true)
 rod(head,chrome,[0,-.026,0],[0,-.028,0],.006,.006,6)
}

function turned(parent,mat,profile,segments){
 const curve=new T.SplineCurve(profile.map(([r,y])=>new T.Vector2(r,y)))
 const points=curve.getPoints(profile.length*4)
 const geo=new T.LatheGeometry(points,segments)
 // Use axial distance for the grain instead of the density of profile points.
 const uv=geo.attributes.uv,low=profile[0][1],span=profile.at(-1)[1]-low
 for(let i=0;i<uv.count;i++)uv.setY(i,(points[i%points.length].y-low)/span)
 return put(parent,geo,mat)
}
function fibre(contrast){
 const c=document.createElement('canvas')
 c.width=c.height=256
 const ctx=c.getContext('2d')
 ctx.fillStyle='#f1f1f1';ctx.fillRect(0,0,256,256)
 for(let i=0;i<23000;i++){
   const x=random()*256,y=random()*256,a=random()*tau
   ctx.strokeStyle=i%2?'white':'#645e54'
   ctx.globalAlpha=random()*contrast
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3*Math.sin(a),y+3*Math.cos(a));ctx.stroke()
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
function throne(seat){
 const leather=surface(0x512d20,0,.54,fibre(.65))
 leather.name='Saddle leather'
 const border=surface(0x29150f,0,.39),welt=surface(0x9c613a,0,.56)
 const frame=outline([[0,.145],[.06,.145,.049,.077,.121,.069],
   [.181,.06,.212,.024,.201,-.042],[.191,-.114,.119,-.16,0,-.16]])
 const n=144,edge=frame.getSpacedPoints(n).slice(0,n)
 // A raised rear bolster, scooped seat and narrow nose between the thighs.
 function point(i,r,y,lift){
   const {x,y:z}=edge[i%n]
   const contour=.017*Math.max(0,-z/.16)**2+.006*(x/.2)**2+.005*Math.max(0,z/.145)**3
   return v(r*x,y+lift*contour,r*z)
 }
 function panel(mat,rows){
   const pos=[],uv=[],indices=[]
   rows.forEach(([r,y,lift],j)=>{
     for(let i=0;i<n;i++){
       const p=point(i,r,y,lift)
       pos.push(...p.toArray())
       uv.push(.5+2.3*p.x,.5+2.3*p.z+(y-.53)*.7)
       const a=j*n+i,b=j*n+(i+1)%n
       if(j)indices.push(a-n,b-n,a,a,b-n,b)
     }
   })
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(indices);geo.computeVertexNormals()
   put(seat,geo,mat)
 }
 panel(border,[[0,.466,0],[.85,.466,0],[.95,.471,0],[.99,.483,.12],[1,.501,.42],[.997,.522,.8]])
 panel(leather,[[.997,.522,.8],[.99,.532,.94],[.966,.542,1],[.91,.549,1],
   [.8,.553,.91],[.62,.554,.66],[.42,.552,.37],[.21,.55,.1],[0,.549,0]])
 for(const [r,y,lift,mat,width] of [[.997,.522,.8,welt,.0023],[.98,.479,.09,black,.0026]]){
   const seam=new T.CatmullRomCurve3(edge.map((_,i)=>point(i,r,y,lift)),true)
   put(seat,new T.TubeGeometry(seam,n,width,8,true),mat)
 }
 for(let i=0;i<n;i++)rod(seat,welt,point(i,.91,.5495,1).toArray(),
   point(i,.91,.5495,1).lerp(point(i+1,.91,.5495,1),.57).toArray(),.0007,.0007,5)
 box(seat,black,0,.459,0,.155,.022,.118,.01)
 rod(seat,chrome,[0,.418,0],[0,.46,0],.026)
 rod(seat,black,[0,.431,0],[.08,.417,0],.007)
 box(seat,black,.083,.416,0,.036,.018,.026,.008)
}
function hatPedal(parent,x,z){
 const g=group(parent,x,0,z)
 g.rotation.y=.41
 footboard(g,true)
 for(const d of [-1,1]){
   rod(g,chrome,[d*.04,.012,-.05],[d*.04,.012,.004],.006)
   rod(g,chrome,[d*.04,.012,.004],[d*.012,.165,0],.008)
 }
 rod(g,chrome,[0,.107,-.033],[0,.107,0],.008)
 rod(g,chrome,[0,.107,0],[0,.21,0],.005)
 rod(g,black,[0,.146,0],[0,.288,0],.016)
 rod(g,chrome,[0,.278,0],[0,.326,0],.012)
 for(const h of [.145,.169,.301])rod(g,chrome,[0,h,0],[0,h+.014,0],.019)
 for(let j=0;j<7;j++)ring(g,chrome,0,.186+j*.006,0,.016,.001,true)
}

function drums(g){
 // Nominal shell sizes in inches (diameter × depth), converted to metres.
 const inch=.0254
 drum(g,0,.244,0,9*inch,15*inch,pi/2)
 for(const d of [-1,1]){
  rod(g,chrome,[d*.211,.237,.12],[d*.323,.014,.215],.011)
  rod(g,black,[d*.323,.021,.215],[d*.323,0,.215],.019)
 }
 // Right-handed player looking along +Z: floor tom on their right.
 const floor=group(g,-.374,0,-.352)
 drum(floor,0,.452,0,7*inch,13*inch)
 for(let i=0;i<3;i++){
   const a=i*tau/3+.42,x=.19*Math.sin(a),z=.19*Math.cos(a)
   rod(floor,chrome,[x,.525,z],[x,.13,z],.006)
   rod(floor,chrome,[x,.13,z],[x*1.18,.019,z*1.18],.006)
   rod(floor,black,[x*1.18,.028,z*1.18],[x*1.18,0,z*1.18],.014)
   for(const h of [.342,.476])rod(floor,chrome,[x*.91,h,z*.91],[x*1.05,h,z*1.05],.014)
 }
 // Twin ball heads on one kick-mounted post. +X is the seated player's left.
 const rack=group(g,.024,0,.142)
 rod(rack,chrome,[0,.46,0],[0,.642,0],.014)
 for(const h of [.473,.505,.617]){
   rod(rack,black,[0,h,0],[0,h+.014,0],.023)
   rod(rack,chrome,[0,h+.007,0],[.031,h+.007,0],.005)
   box(rack,chrome,.032,h+.007,0,.005,.008,.027,.002)
 }
 box(rack,chrome,0,.64,0,.152,.031,.038,.007)
 for(const [side,x,y,z,diameter,depth,tilt] of [
   [1,.192,.686,-.036,10,7,-.26],
   [-1,-.137,.672,.003,12,8,-.215]
 ]){
   const r=diameter*inch/2
   const tom=drum(g,x,y,z,r,depth*inch,tilt)
   tom.rotation.z=side*.058
   const clamp=group(tom)
   clamp.rotation.y=-side*.65
   box(clamp,black,0,0,r,.045,.073,.011,.004)
   box(clamp,chrome,0,0,r+.009,.036,.061,.013,.004)
   for(const h of [-.022,.022])rod(clamp,chrome,[0,h,r+.015],[0,h,r+.021],.005,.005,6)
   const ball=[side*.059,.651,0]
   put(rack,new T.SphereGeometry(.022,20,14),black,...ball)
   rod(rack,chrome,[side*.059,.651,.014],[side*.059,.651,.033],.005)
   box(rack,chrome,side*.059,.651,.033,.029,.007,.005,.002)
   const mount=v(0,0,r+.016).applyQuaternion(clamp.quaternion)
     .applyQuaternion(tom.quaternion).add(tom.position).sub(rack.position)
   rod(rack,chrome,ball,mount.toArray(),.009)
 }
 // Shallow steel snare with a separate three-arm basket and strainer.
 const stand=group(g,.254,0,-.428)
 pole(stand,0,0,.445,.163,.12)
 for(let i=0;i<3;i++){
   const a=i*tau/3+.12,x=.187*Math.sin(a),z=.187*Math.cos(a)
   rod(stand,chrome,[0,.418,0],[x,.478,z],.008)
   rod(stand,black,[x,.475,z],[x,.522,z],.011)
 }
 const snare=drum(stand,0,.555,0,7*inch,5.5*inch,-.045,chrome)
 box(snare,black,0,0,-.187,.036,.081,.014,.005)
 box(snare,chrome,0,0,-.198,.025,.061,.011,.003)
 rod(snare,chrome,[0,-.012,-.203],[.024,.052,-.214],.005)
 rod(snare,black,[.022,.047,-.214],[.029,.065,-.217],.008)
 const hickory=surface(0xffffff,0,.47,texture(c=>{
   c.fillStyle='#dba568';c.fillRect(0,0,1024,1024)
   for(let i=0;i<570;i++){
     const x=random()*1024
     c.strokeStyle=i%2?'#7b3b1355':'#fff0bb55'
     c.lineWidth=1+random()*4
     c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+53,420,x-60,530,x,1024);c.stroke()
   }
 }))
 for(const d of [-1,1]){
   const stick=group(snare,0,.097+.0075*d,0)
   stick.rotation.order='YXZ';stick.rotation.y=.98+d*.31
   stick.rotation.x=pi/2+(d>0?.064:0)
   turned(stick,hickory,[[0,-.202],[.004,-.2015],[.0066,-.2],[.0072,-.196],
     [.0072,-.146],[.00712,-.032],[.007,.072],[.0066,.108],[.0056,.139],
     [.004,.169],[.00325,.184],[.0033,.188],[.0055,.191],[.0058,.195],
     [.0043,.2],[.0022,.202],[0,.2025]],24)
   for(const h of [-.065,-.061])ring(stick,rose,0,h,0,.00714,.00033,true)
 }
 // Low ride at the player's right and a 16-inch crash on the left.
 for(const [x,z,y,r,t] of [[-.535,-.104,.91,10*inch,-.18],[.439,.21,1.057,8*inch,.22]]){
   pole(g,x,z,y,.188);cymbal(g,x,y,z,r,t)
 }
 // The 18-inch crash sits above the right rack tom on its own boom.
 const boom=group(g,-.461,0,.326)
 pole(boom,0,0,.981,.192,.15)
 const joint=[0,.981,0],tip=[.246,1.127,-.058]
 rod(boom,chrome,[-.13,.904,.031],tip,.009)
 rod(boom,black,[-.147,.894,.035],[-.076,.936,.018],.019)
 rod(boom,chrome,[0,.981,-.022],[0,.981,.027],.027,.027,24)
 rod(boom,black,joint,[0,.981,.037],.014)
 box(boom,chrome,0,.981,.039,.057,.008,.008,.003)
 rod(boom,chrome,tip,[.246,1.18,-.058],.008)
 put(boom,new T.SphereGeometry(.014,16,10),chrome,...tip)
 cymbal(boom,.246,1.18,-.058,9*inch,-.19)
 const hx=.575,hz=-.303
 pole(g,hx,hz,.79,.19,.41,.275)
 cymbal(g,hx,.79,hz,7*inch,0,true)
 const seat=group(g,.21,0,-.846)
 pole(seat,0,0,.487,.205,pi)
 throne(seat)
 const pedals=group(g)
 kickPedal(pedals)
 hatPedal(pedals,hx,hz)
 pedals.traverse(o=>{if(o.isMesh)o.userData.pedal=true})
}
window.buildInstrument=async id=>{
 seed=73
 const root=group(),out=group(),body=new Map(),pedals=new Map()
 ;({guitar,bass,drums})[id](root)
 root.updateMatrixWorld(true)
 root.traverse(o=>{
   if(!o.isMesh)return
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
   geo.applyMatrix4(o.matrixWorld)
   const batches=o.userData.pedal?pedals:body
   if(!batches.has(o.material))batches.set(o.material,[])
   batches.get(o.material).push(geo)
 })
 // Weld matching corners only. UV seams and hard normals remain split.
 for(const batches of [body,pedals])for(const [mat,geos] of batches){
   const part=put(out,mergeVertices(mergeGeometries(geos),1e-6),mat)
   if(batches===pedals)part.userData.pedal=true
 }
 const bytes=await new GLTFExporter().parseAsync(out,{binary:true})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes]));a.download=id+'.glb';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
