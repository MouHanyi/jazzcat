import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const tau=2*Math.PI
export const vec=(...xyz)=>new T.Vector3(...xyz)
export function material(color,metalness=0,roughness=.55){
 return new T.MeshStandardMaterial({color,metalness,roughness})
}
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 parent.add(g)
 g.position.set(x,y,z)
 return g
}
export function mesh(parent,geo,mat,x=0,y=0,z=0){
 const obj=new T.Mesh(geo,mat)
 obj.position.set(x,y,z)
 parent.add(obj)
 return obj
}
export function box(g,m,x,y,z,w,h,d,r=0){
 return mesh(g,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function post(g,m,x,y,z,r,h,top=r,sides=32){
 return mesh(g,new T.CylinderGeometry(top,r,h,sides),m,x,y,z)
}
export function pipe(g,m,points,r,closed=false){
 const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)),closed)
 return mesh(g,new T.TubeGeometry(curve,Math.max(24,points.length*3),r,8,closed),m)
}
export function ring(g,m,x,y,z,r,thickness){
 return mesh(g,new T.TorusGeometry(r,thickness,8,64),m,x,y,z)
}
export function axis(g,m,a,b,r,sides=12){
 const start=vec(...a),end=vec(...b)
 const rod=post(g,m,0,0,0,r,start.distanceTo(end),r,sides)
 rod.position.lerpVectors(start,end,.5)
 rod.quaternion.setFromUnitVectors(vec(0,1,0),end.sub(start).normalize())
 return rod
}
// Merge only the fixed fittings, in local coordinates. No draw call per bolt.
export function batch(root){
 const buckets=new Map()
 root.updateWorldMatrix(true,true)
 const inverse=root.matrixWorld.clone().invert()
 root.traverse(o=>{
   if(!o.isMesh)return
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
   if(!buckets.has(o.material))buckets.set(o.material,[])
   buckets.get(o.material).push(geo)
 })
 root.clear()
 for(const [mat,parts] of buckets){
   const obj=mesh(root,mergeGeometries(parts),mat)
   obj.receiveShadow=!mat.isMeshBasicMaterial
 }
}

// The stock Grand Atelier GLB batches the desk with the case and fittings.
// Remove the original loose parts by their native bounds, retaining the lid,
// string bed and fallboard even though they share those two materials.
function prepareCase(frame){
 // These contiguous groups are individual parts in the source piano.glb.
 // The key blocks and their metal strips share batches with legs and pedals.
 const groups=[
   {count:103656,first:35028,end:37728}, // both end blocks and old keyslip
   {count:39588,first:11268,end:13968}   // two floating strips and front line
 ]
 for(const obj of frame.children.slice()){
   if(!obj.isMesh||obj.userData.midi)continue
   const geo=obj.geometry,idx=geo.index,p=geo.attributes.position
   if(!idx)continue
   geo.computeBoundingBox()
   const bounds=geo.boundingBox
   if(bounds.min.y>1.10&&bounds.max.y<1.16&&bounds.max.z<-.44){
     obj.removeFromParent()
     continue
   }
   if(bounds.max.y<1.18)continue
   const old=groups.find(part=>part.count===idx.count)
   const keep=[]
   for(let i=0;i<idx.count;i+=3){
     if(old&&i>=old.first&&i<old.end)continue
     let desk=true
     for(let j=i;j<i+3;j++){
       const k=idx.getX(j)
       if(p.getY(k)<.963||p.getY(k)>1.318||p.getZ(k)<-.547||p.getZ(k)>-.289||
         (Math.abs(p.getX(k))>.361&&p.getY(k)>1)){
         desk=false
         break
       }
     }
     if(!desk)keep.push(idx.getX(i),idx.getX(i+1),idx.getX(i+2))
   }
   if(keep.length!==idx.count)geo.setIndex(keep)
 }
}

// The 1226 mm keyboard remains untouched. On each side allow 3 mm for
// key movement, 103 mm for the removable block and 59 mm for the arm.
function keyboardEnds(trim){
 const lacquer=new T.MeshPhysicalMaterial({color:0x0c0d10,roughness:.18,clearcoat:1,clearcoatRoughness:.12})
 const seam=material(0x080607,0,.52)
 // Draw the rounded Hamburg-style profile in depth/height. A continuous
 // shoulder rises behind the keys and meets the side of the music desk.
 const side=new T.Shape()
 side.moveTo(.775,.683)
 side.lineTo(1.119,.683)
 side.bezierCurveTo(1.136,.683,1.15,.695,1.15,.715)
 side.lineTo(1.15,.815)
 side.bezierCurveTo(1.15,.847,1.137,.866,1.102,.869)
 side.bezierCurveTo(1.059,.873,1.012,.875,.986,.906)
 side.bezierCurveTo(.957,.94,.954,1.002,.923,1.039)
 side.bezierCurveTo(.892,1.076,.848,1.076,.775,1.076)
 side.closePath()
 const arm=new T.ExtrudeGeometry(side,{depth:.051,bevelSize:.004,bevelThickness:.004,bevelSegments:5,curveSegments:22})
 for(const d of [-1,1]){
   mesh(trim,arm.clone(),lacquer,d*.7505-.0255,0,0).rotation.y=Math.PI/2
   // Satin joint beneath the end block, with the top just above white keys.
   box(trim,seam,d*.668,.793,-1.037,.105,.013,.175,.002)
   box(trim,lacquer,d*.6675,.822,-1.037,.103,.056,.175,.005)
   box(trim,lacquer,d*.668,.868,-.926,.104,.16,.049,.004)
 }
 // One uninterrupted keyslip, set below the key fronts; retain the reveal
 // at either end instead of decorative strips that project past the case.
 box(trim,lacquer,0,.784,-1.138,1.44,.057,.026,.004)
 box(trim,seam,0,.751,-1.126,1.44,.004,.003)
 box(trim,lacquer,0,.716,-1.136,1.442,.069,.025,.004)
}

function musicDesk(trim,brass,steel){
 const piano=material(0x100e10,.13,.31),rubber=material(0x130e0c,0,.8)
 const walnut=material(0x241611,.12,.38),felt=material(0x681522,0,.91)
 const satin=material(0x171414,.05,.43)
 // Bridge the gap behind the raised fallboard. The carriage rests on the
 // front rim at 1080 mm, forward of the open lid's leading edge.
 box(trim,piano,0,1.012,-.829,1.446,.099,.12,.008)
 box(trim,walnut,0,1.058,-.835,1.454,.024,.129,.005)
 box(trim,piano,0,1.073,-.831,1.46,.014,.098,.004)
 box(trim,piano,0,1.093,-.809,1.318,.026,.226,.006)
 box(trim,walnut,0,1.087,-.922,1.306,.004,.002)
 for(const d of [-1,1]){
   box(trim,piano,d*.679,.929,-.832,.09,.11,.121,.01)
   box(trim,satin,d*.499,1.111,-.81,.305,.013,.204,.005)
   box(trim,rubber,d*.633,1.081,-.788,.031,.003,.216)
   box(trim,brass,d*.633,1.08,-.907,.026,.003,.026,.001)
   post(trim,steel,d*.633,1.082,-.912,.003,.001)
 }
 // A thin, gently crowned desk in its own hinge frame. In native piano
 // coordinates -Z faces the player, +Z points towards the strings.
 const board=group(trim,0,1.121,-.874)
 board.rotation.x=.215
 const panel=new T.Shape()
 panel.moveTo(-.33,0);panel.lineTo(.33,0);panel.lineTo(.33,.226)
 panel.quadraticCurveTo(.33,.239,.315,.24)
 panel.bezierCurveTo(.25,.242,.273,.267,.188,.267)
 panel.lineTo(-.188,.267)
 panel.bezierCurveTo(-.273,.267,-.25,.242,-.315,.24)
 panel.quadraticCurveTo(-.33,.239,-.33,.226);panel.closePath()
 mesh(board,new T.ExtrudeGeometry(panel,{depth:.014,bevelThickness:.003,bevelSize:.003,bevelSegments:4}),satin,0,0,-.007)
 // Satin tray with a raised front stop and two pivoting page retainers.
 box(trim,piano,0,1.115,-.898,.692,.018,.076,.005)
 box(trim,rubber,0,1.125,-.909,.674,.002,.046,.001)
 box(trim,felt,0,1.127,-.891,.678,.004,.009,.001)
 box(trim,piano,0,1.128,-.934,.69,.014,.008,.003)
 for(const d of [-1,1]){
   const x=d*.223
   axis(trim,brass,[x-.037,1.122,-.869],[x+.037,1.122,-.869],.005,24)
   box(trim,brass,x,1.108,-.849,.074,.004,.026,.002)
   for(const u of [-.023,.023])post(trim,steel,x+u,1.111,-.847,.003,.002)
   // Runner notches and folding support are anchored to the tilted board.
   box(trim,piano,x,1.111,-.775,.032,.01,.131,.002)
   for(let n=0;n<5;n++)box(trim,walnut,x,1.119,-.731-n*.018,.029,.006,.005,.001)
   const foot=[x,1.119,-.74]
   const top=vec(x,.164,.014).applyQuaternion(board.quaternion).add(board.position).toArray()
   box(board,brass,x,.164,.013,.037,.023,.006,.002)
   axis(trim,brass,foot,top,.005,16)
   for(const [,y,z] of [foot,top])axis(trim,brass,[x-.016,y,z],[x+.016,y,z],.006)
   const pivot=d*.302
   post(trim,brass,pivot,1.128,-.922,.006,.006)
   const tip=pivot-d*.071
   pipe(trim,brass,[[pivot,1.131,-.922],[pivot-d*.012,1.141,-.916],
     [tip+d*.016,1.145,-.914],[tip,1.152,-.912]],.0022)
   axis(trim,rubber,[tip,1.152,-.912],[tip-d*.01,1.156,-.911],.0032)
 }
}

export function dressPiano(model){
 prepareCase(model.children[0])
 // Grand Atelier uses a reflected glTF root. Work in the native case frame.
 const trim=group(model.children[0])
 const gilt=material(0xe5ae58,.86,.23),steel=material(0xbcb4a2,.84,.24)
 const hide=material(0x30221e,0,.53),ebony=material(0x121014,.16,.2)
 // The GLB stores each wire as twelve collinear segments followed by
 // bridge and tuning-pin returns. Real diameters prevent solid bands of
 // one-pixel lines at grazing angles. Retain the original termination points.
 for(const strings of model.children[0].children.slice()){
   if(!strings.isLineSegments)continue
   const {index,attributes:{position:p}}=strings.geometry
   const count=index?.count??p.count
   if(count%30!==0)continue
   strings.geometry.computeBoundingBox()
   const wound=strings.geometry.boundingBox.max.x<0
   const wire=material(wound?0xc88550:0xaaa59b,.84,.31)
   const pos=i=>vec().fromBufferAttribute(p,index?index.getX(i):i).toArray()
   for(let i=0;i<count;i+=30){
     axis(trim,wire,pos(i),pos(i+23),wound?.00105:.00051,6)
     for(let j=24;j<30;j+=2)axis(trim,wire,pos(i+j),pos(i+j+1),.00055,5)
   }
   strings.removeFromParent()
 }
 const hinge=group(trim,-.8,1.089,0)
 hinge.rotation.z=.55
 // Fine pinstriping follows the curved underside of the open lid.
 const edge=new T.Shape()
 edge.moveTo(.028,-.745);edge.lineTo(1.573,-.745);edge.lineTo(1.573,-.35)
 edge.bezierCurveTo(1.573,.02,1.26,.28,1.144,.57)
 edge.bezierCurveTo(1.045,.83,1.17,1.27,.90,1.5)
 edge.bezierCurveTo(.665,1.734,.14,1.68,.028,1.39)
 edge.closePath()
 pipe(hinge,gilt,edge.getSpacedPoints(260).slice(0,-1).map(p=>[p.x,-.045,p.y]),.0023,true)
 for(const z of [-.30,.42,1.16]){
   box(hinge,gilt,.035,-.038,z,.067,.008,.088,.002)
   for(const side of [-1,1]){
     post(hinge,steel,.049,-.043,z+side*.026,.004,.003)
     axis(hinge,gilt,[0,0,z+side*.037],[0,0,z+side*.06],.009)
   }
 }
 // Bring the original rim and lid in to concert-grand width without
 // rescaling the action or moving the 88 keys.
 // Bake the hinge into the case frame before tapering the outer rim so
 // its inlay stays on the underside even at the curved end of the lid.
 batch(trim)
 const stock=model.children[0].children.filter(o=>o.isMesh&&!o.userData.midi).concat(trim.children)
 for(const o of stock){
   const p=o.geometry.attributes.position
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),a=Math.abs(x)
     if(a>.72){
       const width=Math.min(.78,.72+(a-.72)*.65)
       p.setX(i,Math.sign(x)*width)
     }
   }
 }
 keyboardEnds(trim)
 musicDesk(trim,gilt,steel)
 // Matching front rail, cheek-block and leg ferrules.
 for(const d of [-1,1]){
   for(const z of [-1.83,-1.49]){
     box(trim,gilt,.33*d,.055,z,.045,.016,.045,.002)
     box(trim,ebony,.33*d,.389,z,.054,.051,.054,.004)
   }
   axis(trim,gilt,[.391*d,.453,-1.66],[.425*d,.453,-1.66],.014)
   axis(trim,ebony,[.417*d,.453,-1.66],[.451*d,.453,-1.66],.036,32)
   axis(trim,gilt,[.45*d,.453,-1.66],[.454*d,.453,-1.66],.025,32)
   for(let j=0;j<26;j++){
     const a=tau*j/26,y=.453+.036*Math.sin(a),z=-1.66+.036*Math.cos(a)
     axis(trim,hide,[.425*d,y,z],[.446*d,y,z],.0016,6)
   }
 }
 for(const [x,z] of [[-.66,-.99],[.66,-.99],[-.29,1.36]]){
   box(trim,ebony,x,.642,z,.117,.055,.117,.006)
   for(const [y,w] of [[.614,.109],[.63,.119],[.134,.067],[.145,.068]])
     box(trim,gilt,x,y,z,w,.005,w,.001)
 }
 box(trim,gilt,0,.707,-1.149,1.435,.0016,.0016)
 // A piped seam around the leather, with individual recessed buttons.
 const seam=[]
 for(const [x,z,a] of [[.364,.193,0],[-.364,.193,1],[-.364,-.193,2],[.364,-.193,3]])
   for(let j=0;j<=5;j++){
     const theta=(a+j/5)*Math.PI/2
     seam.push([x+.025*Math.cos(theta),.499,z-1.66+.025*Math.sin(theta)])
   }
 pipe(trim,hide,seam,.0028,true)
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)
   post(trim,hide,i*.15,.518,-1.66+j*.14,.008,.004)
 batch(trim)
 // Shorten only the uprights. The white key surface starts at 838 mm,
 // the seat at 522 mm. Preserve the action, pedal box, casters and cushion.
 const adjusted=new Set()
 model.children[0].traverse(obj=>{
   const geo=obj.geometry
   if(!geo||adjusted.has(geo))return
   adjusted.add(geo)
   const p=geo.attributes.position
   for(let i=0;i<p.count;i++){
     const y=p.getY(i),bench=p.getZ(i)<-1.30
     const drop=bench?.032:.098
     const fraction=T.MathUtils.clamp((y-.16)/(bench?.18:.40),0,1)
     p.setY(i,y-drop*fraction)
   }
   p.needsUpdate=true
   geo.computeBoundingBox()
   geo.computeBoundingSphere()
 })
}
