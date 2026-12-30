import * as T from 'three'

// Encode tangent-space slopes in linear RGB. The instrument tops use the
// same UVs as their baked grain, and the lathed cymbals unwrap radially in V.
function relief(size,height,amount){
  const texels=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x
    const dx=(height[i-x+(x+1)%size]-height[i-x+(x+size-1)%size])*amount
    const dy=(height[(i+size)%height.length]-height[(i+height.length-size)%height.length])*amount
    const k=127/Math.hypot(dx,dy,1)
    texels[4*i]=128-dx*k
    texels[4*i+1]=128-dy*k
    texels[4*i+2]=128+k
    texels[4*i+3]=255
  }
  const map=new T.DataTexture(texels,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=8
  map.needsUpdate=true
  return map
}

function soundboard(map,bass){
  const size=1024,c=document.createElement('canvas')
  c.width=c.height=size
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(map.image,0,0,size,size)
  const data=ctx.getImageData(0,0,size,size).data
  const height=new Float32Array(size*size)
  for(let i=0;i<height.length;i++){
    const x=i%size,y=i>>10
    const grain=x+(bass?6:1.6)*Math.cos(y/160+x*.02)
    height[i]=data[i*4+1]/255+.036*Math.sin(grain*.61)+.014*Math.sin(grain*1.64)
  }
  const normal=relief(size,height,bass?2.4:1.85)
  normal.flipY=map.flipY
  return normal
}

function spunBronze(){
  const size=512,h=new Float32Array(size*size)
  let seed=231
  for(let i=0;i<h.length;i++){
    const u=(i%size)*Math.PI*2/size,v=Math.floor(i/size)*Math.PI*2/size
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    const tooling=Math.sin(87*v+.23*Math.cos(4*u))+Math.sin(137*v)*.48
    const hammer=Math.cos(38*u+1.8*Math.sin(11*v))*Math.sin(26*v+Math.sin(18*u))
    h[i]=.075*tooling+.17*hammer+.08*(seed/4294967296-.5)
  }
  return relief(size,h,1)
}

export function finish(id,m){
  if(m.map)m.map.anisotropy=4
  if(id==='piano'&&m.clearcoat===1){
    m.roughness=.105
    m.clearcoatRoughness=.065
  }
  if((id==='bass'||id==='guitar')&&m.map){
    m.normalMap=soundboard(m.map,id==='bass')
    m.roughness=id==='bass' ? .32 : .37
  }
  if(id==='drums'&&m.metalness>.78&&m.color.r>m.color.b*2){
    m.normalMap=spunBronze()
    m.color.multiplyScalar(.8)
    m.roughness=.415
    m.metalness=.84
  }
}

