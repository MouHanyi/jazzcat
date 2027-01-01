import * as T from 'three'

// Encode tangent-space slopes in linear RGB. The instrument tops use the
// same UVs as their baked grain, and the cymbals use planar UVs on both faces.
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
  const size=512,c=document.createElement('canvas')
  c.width=c.height=size
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(map.image,0,0,size,size)
  const data=ctx.getImageData(0,0,size,size).data
  const height=new Float32Array(size*size)
  for(let i=0;i<height.length;i++){
    const x=i%size,y=i>>9
    const grain=x+(bass?6:1.6)*Math.cos(y/160+x*.02)
    height[i]=data[i*4+1]/255+.036*Math.sin(grain*.61)+.014*Math.sin(grain*1.64)
  }
  const normal=relief(size,height,bass?2.4:1.85)
  normal.flipY=map.flipY
  return normal
}

function spunBronze(map){
  const size=1024,c=document.createElement('canvas')
  c.width=c.height=size
  const ctx=c.getContext('2d')
  ctx.drawImage(map.image,0,0,size,size)
  const data=ctx.getImageData(0,0,size,size).data
  const height=new Float32Array(size*size)
  for(let i=0;i<height.length;i++)height[i]=data[i*4+1]/255
  const normal=relief(size,height,.94)
  normal.flipY=map.flipY
  return normal
}

let skin
function coating(base,coat,roughness){
 const m=new T.MeshPhysicalMaterial()
 T.MeshStandardMaterial.prototype.copy.call(m,base)
 m.defines={STANDARD:'',PHYSICAL:''}
 m.clearcoat=coat
 m.clearcoatRoughness=roughness
 return m
}

export function finish(id,m){
  if(m.map)m.map.anisotropy=8
  if(id==='piano'&&m.clearcoat===1){
    m.color.setHex(0x0c0d10)
    m.roughness=.166
    m.clearcoatRoughness=.095
    m.envMapIntensity=.66
  }
  if((id==='bass'||id==='guitar')&&m.map){
    const rib=m.name==='Bent ribs'
    m=coating(m,id==='bass'?.64:.42,rib?.26:.2)
    m.normalMap=soundboard(m.map,id==='bass')
    m.normalScale.setScalar(rib?.065:id==='bass'?.35:.22)
    m.roughness=id==='bass'?.36:.4
  }
  if(id==='drums'){
    if(m.name==='Pearl wrap'){
      m=coating(m,.84,.145)
      m.roughness=.31
    }else if(m.name==='Calfskin'||m.name==='Resonant head'){
      if(!skin){
        const h=new Float32Array(256*256)
        for(let i=0;i<h.length;i++)h[i]=Math.sin(i*749.22+Math.sin(i*44.43))*.06
        skin=relief(256,h,.64)
      }
      m.normalMap=skin
      m.roughness=.69
    }else if(m.name==='Pressed felt'||m.name==='Saddle leather'){
      const felt=m.name==='Pressed felt'
      m=coating(m,felt?0:.12,.58)
      m.sheen=felt?.62:.18
      m.sheenColor.setHex(felt?0xffe6c6:0x9d7155)
      m.sheenRoughness=.87
      m.bumpMap=m.map
      m.bumpScale=felt?.00032:.00065
    }else if(m.name==='Hammered bronze'){
      m.normalMap=spunBronze(m.map)
      m.normalScale.set(.74,.74)
      m.color.setHex(0xf2e9ce)
      m.roughness=.43
      m.metalness=.88
    }else if(m.metalness>.8){
      m.metalness=.96
      m.roughness=.176
    }
  }
  return m
}
