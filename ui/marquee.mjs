import * as T from 'three'
import {batch,group,material,mesh,vec,box} from './workshop.mjs'
import {emblem} from './emblem.mjs'

export function marquee(scene){
 const mount=group(scene,0,2.924,-3.66)
 mount.scale.setScalar(.00765)
 const brass=material(0x775433,.72,.32)
 const clip=material(0x351711,.62,.31)
 // Linear HDR colours pass through the same bloom and solo dimmer as the rig.
 const gold=new T.MeshBasicMaterial({color:new T.Color(6.2,2.68,.28)})
 const fine=new T.MeshBasicMaterial({color:new T.Color(3.65,1.78,.24)})
 for(const [kind,draw] of emblem){
   const path=new T.Path()
   draw(path)
   const closed=kind==='rim',thin=kind==='groove'
   const count=Math.max(14,Math.ceil(path.getLength()/3))
   const points=path.getSpacedPoints(count).map(p=>vec(p.x,-p.y,0))
   if(closed)points.pop()
   const curve=new T.CatmullRomCurve3(points,closed)
   const r=thin ? .94 : kind==='eye' ? 1.55 : 2.04
   const z=kind==='cat'?5:0
   for(const [mat,radius,depth] of [[clip,r+.68,z-5],[thin?fine:gold,r,z]]){
     mesh(mount,new T.TubeGeometry(curve,count*2,radius,8,closed),mat,0,0,depth)
   }
   if(!closed){
     for(const p of [points[0],points.at(-1)])
       mesh(mount,new T.SphereGeometry(r,10,8),thin?fine:gold,p.x,p.y,z)
   }
 }
 box(mount,brass,0,111,-6,6,25,4,1)
 box(mount,clip,0,161,-7,1.6,83,1.6)
 batch(mount)
}
