import * as T from 'three'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const point=new T.Vector3(),edge=new T.Vector3(),tri=new T.Triangle(),box=new T.Box3()
function clearance(s){
 const {ray,a,b,length}=s
 // The silk sleeve has a flat cut end tangent to the ball anchor.
 if(s.flatStart&&[tri.a,tri.b,tri.c].every(p=>edge.subVectors(p,a).dot(ray.direction)<1e-7))return Infinity
 if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,point)&&point.distanceTo(a)<=length)return 0
 let best=Math.min(tri.closestPointToPoint(a,point).distanceTo(a),tri.closestPointToPoint(b,point).distanceTo(b))
 for(const [p,q] of [[tri.a,tri.b],[tri.b,tri.c],[tri.c,tri.a]]){
   ray.distanceSqToSegment(p,q,point,edge)
   if(point.distanceTo(a)<=length)best=Math.min(best,point.distanceTo(edge))
 }
 return best
}
for(const id of ['guitar','bass']){
 const bytes=readFileSync((process.argv[2]||'models')+'/'+id+'.glb')
 const end=20+bytes.readUInt32LE(12)
 const gl=JSON.parse(bytes.toString('utf8',20,end))
 function data(i){
   const a=gl.accessors[i],b=gl.bufferViews[a.bufferView]
   const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
   return new Type(bytes.buffer,bytes.byteOffset+end+8+(b.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))
 }
 // Test each run as a swept radius against the baked triangles of all
 // other parts, including neighbouring strings. Units are metres.
 const strings=gl.materials.filter(m=>m.extras?.coil)
 assert.equal(strings.length,id==='bass'?4:6)
 const spans=[]
 for(const m of strings){
   const {points,coil,diameter,knot,sleeve}=m.extras
   const route=[...(knot?knot.slice(1).reverse():[]),...(sleeve?[sleeve]:[]),...points,...coil.slice(1)].map(p=>new T.Vector3(...p))

   for(let j=1;j<route.length;j++){
     const r=diameter/2000*(knot&&j<knot.length?.93:1)+(sleeve&&j===1?.00045:0)
     const a=route[j-1],b=route[j]
     const ray=new T.Ray(a,b.clone().sub(a).normalize())
     const bounds=new T.Box3().setFromPoints([a,b]).expandByScalar(r)
     spans.push({m,j,a,b,r,ray,flatStart:sleeve&&j===1,length:a.distanceTo(b),bounds})
   }
 }
 const hits=new Map()
 for(const mesh of gl.meshes){
   const p=mesh.primitives[0],m=gl.materials[p.material]
   const pos=data(p.attributes.POSITION),indices=data(p.indices)
   const test=spans.filter(s=>s.m!==m&&s.m.name!==m.extras?.wrapFor)
   for(let i=0;i<indices.length;i+=3){
     tri.a.fromArray(pos,indices[i]*3)
     tri.b.fromArray(pos,indices[i+1]*3)
     tri.c.fromArray(pos,indices[i+2]*3)
     box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
     for(const s of test){
       if(!s.bounds.intersectsBox(box))continue
       const depth=(s.r-clearance(s))*1000
       if(depth<.002)continue
       const key=s.m.name+' span '+s.j+' vs '+p.material
       if(depth>(hits.get(key)?.depth||0))hits.set(key,{depth,at:tri.a.toArray().map(n=>n.toFixed(4)).join(',')})
     }
   }
 }
 console.log(id,strings.length,'strings,',spans.length,'segments, conflicts:',hits)
 if(hits.size)process.exitCode=1
}

