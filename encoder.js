importScripts('vendor/lame.js')
self.onmessage=({data})=>{
  const encoder=new lamejs.Mp3Encoder(2,48000,320),chunks=[]
  for(let i=0;i<data.length;i+=2304){
    const frames=Math.min(1152,(data.length-i)/2)
    const l=new Int16Array(frames),r=new Int16Array(frames)
    for(let j=0;j<frames;j++){
      l[j]=Math.round(data[i+2*j]*32767)
      r[j]=Math.round(data[i+2*j+1]*32767)
    }
    const buf=encoder.encodeBuffer(l,r)
    if(buf.length)chunks.push(buf)
  }
  chunks.push(encoder.flush())
  self.postMessage(new Blob(chunks,{type:'audio/mpeg'}))
}
