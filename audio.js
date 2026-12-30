'use strict'
// Load bundled brushes and available local kit voices before synthesis fallback.
const drumBuffers=new Map(),drumLoads=new Map()
function loadDrums(list){
  return Promise.all([...new Set(list.map(e=>e.drumSample).filter(x=>x?.startsWith("Brush")||data.kitNames?.includes(x)))].map(name=>{
    if(!drumLoads.has(name))drumLoads.set(name,(async()=>{
      try{
        const response=await fetch('/drums/'+name)
        if(response.ok)drumBuffers.set(name,await audio.decodeAudioData(await response.arrayBuffer()))
      }catch(error){console.warn('Drums',name,error)}
    })())
    return drumLoads.get(name)
  }))
}
let audio,master,bank=new Map(),sources=new Set()
const buses={}, channels=['melody','bass','chords','drums','arp']
let activeBank=null,bassLoad
async function loadSamples(folder){
  const get=async file=>{
    const r=await fetch(folder+'/'+file)
    if(!r.ok)throw Error(file)
    return r
  }
  const rows=await (await get('map.json')).json()
  if(!rows.length)throw Error('empty')
  await Promise.all(rows.map(async row=>{
    row.buf=await audio.decodeAudioData(await (await get(row.file)).arrayBuffer())
  }))
  return rows
}
// Analyze each round robin independently, once, after decoding at device rate.
const attacks=new WeakMap()
function bassAttack(buf){
  if(attacks.has(buf))return attacks.get(buf)
  const limit=Math.min(buf.length,Math.floor(buf.sampleRate/6))
  let peak=0,first=limit
  for(let c=0;c<buf.numberOfChannels;c++){
    const x=buf.getChannelData(c)
    for(let i=0;i<limit;i++)peak=Math.max(peak,Math.abs(x[i]))
  }
  for(let c=0;c<buf.numberOfChannels;c++){
    const x=buf.getChannelData(c)
    for(let i=0;i<first;i++)if(Math.abs(x[i])>=peak*.1){first=i;break}
  }
  const delay=Math.min(.06,first/buf.sampleRate)
  attacks.set(buf,delay)
  return delay
}
async function prepareBass(){
  if(activeBank)return
  try{
    bassLoad??=loadSamples('/upright/sneaky')
    activeBank=await bassLoad
    $('bassName').textContent='Sneakybass'
  }catch{
    bassLoad=null
    $('bassName').textContent='Sneakybass 加载失败，暂用合成贝斯'
  }
}
function muted(key){
  return !!$('solo').value&&$('solo').value!==key
}
function connectDrums(ctx,mix){
  const levels=JSON.parse(data.files['Performance.json']).drumLevels
  mix.parts=(data.drumLabels||[]).map((_,i)=>{
    const bus=ctx.createGain()
    bus.gain.value=(levels?.[i]??100)/100
    bus.connect(mix.drums)
    return bus
  })
}
function renderDrumLevels(perf){
  const labels=data.drumLabels
  $('drumPanel').hidden=!labels
  if(!labels)return
  perf.drumLevels??=labels.map(()=>100)
  const box=$('drumLevels')
  box.innerHTML=labels.map((label,i)=>'<div><label for="part'+i+'">'+esc(label)+'</label><output for="part'+i+'"></output><input type="range" min="0" max="200" id="part'+i+'"></div>').join('')
  const inputs=[...box.querySelectorAll('input')]
  function adjust(i,value){
    perf.drumLevels[i]=value
    inputs[i].value=value
    inputs[i].previousElementSibling.value=value+'%'
    if(buses.parts)buses.parts[i].gain.setTargetAtTime(value/100,audio.currentTime,.012)
  }
  function changed(){
    const key='Performance.json'
    data.files[key]=JSON.stringify(perf)===JSON.stringify(JSON.parse(original[key]))?original[key]:JSON.stringify(perf,null,2)+'\n'
    const count=dirty().length
    $('status').textContent=count?count+' 项调整':''
    $('save').disabled=!count||!takeInfo
  }
  inputs.forEach((input,i)=>{
    adjust(i,perf.drumLevels[i])
    input.oninput=()=>{adjust(i,+input.value);changed()}
  })
  $('resetDrumLevels').onclick=()=>{inputs.forEach((_,i)=>adjust(i,100));changed()}
}
function setupMixer(){
  function adjust(key){
    const value=Number($(key+'Level').value)
    $(key+'Value').value=value+'%'
    $(key+'Level').parentElement.classList.toggle('dim',muted(key))
    if(buses[key]){
      buses[key].gain.setTargetAtTime(muted(key)?0:value/100,audio.currentTime,.012)
    }
  }
  for(const key of channels)$(key+'Level').oninput=()=>adjust(key)
  $('solo').onchange=()=>channels.forEach(adjust)
  $('mixReset').onclick=()=>{
    $('solo').value=''
    for(const key of channels){
      $(key+'Level').value=$(key+'Level').defaultValue
      adjust(key)
    }
  }
}
function pianoRoomLevel(){
  return JSON.parse(data.files['Performance.json']).pianoReverb??16
}
// The fallback synth bypasses the C5 renderer. Use a damped room impulse on its own bus.
function synthRoom(ctx,mix,enabled){
  mix.convolver?.disconnect()
  mix.room?.disconnect()
  mix.room=null
  const level=pianoRoomLevel()/100
  if(!enabled||!level)return
  const ir=ctx.createBuffer(2,Math.ceil(1.25*ctx.sampleRate),ctx.sampleRate)
  let seed=811
  for(let c=0;c<2;c++){
    const x=ir.getChannelData(c)
    let y=0
    for(let i=Math.ceil(.03*ctx.sampleRate);i<x.length;i++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      y+=.52*(seed/2147483648-1-y)
      x[i]=y*Math.exp(-6*(i/ctx.sampleRate-.03))
    }
  }
  const conv=ctx.createConvolver()
  conv.buffer=ir
  mix.room=ctx.createGain()
  mix.room.gain.value=level
  mix.room.connect(conv).connect(mix.chords)
  mix.convolver=conv
}
// Keep the same upright tone for live playback, ghost notes and offline export.
function connectChannel(ctx,key,bus,out){
  if(key==='bass'){
    for(const [type,hz,q,db] of [
      ['highpass',32,-3,0], // Web Audio highpass Q is expressed in dB
      ['peaking',115,.82,-3.2],
      ['peaking',240,1,-1.4],
      ['peaking',950,.7,2.6]
    ]){
      const eq=ctx.createBiquadFilter()
      eq.type=type
      eq.frequency.value=hz
      eq.Q.value=q
      eq.gain.value=db
      bus=bus.connect(eq)
    }
  }
  attachStrip(ctx,key,bus,out)
}
function wake(){
  if(!audio){
    audio=new AudioContext()
    master=audio.createGain()
    master.gain.value=.8
    master.connect(audio.destination)
    for(const key of channels){
      const bus=buses[key]=audio.createGain()
      bus.gain.value=muted(key)?0:Number($(key+'Level').value)/100
      connectChannel(audio,key,bus,master)
    }
    connectDrums(audio,buses)
  }
  if(audio.state==='suspended') audio.resume()
}
// Same damped delay network as LiveBand. Cache before starting the audio clock.
let roomCache=new WeakMap(),lastDrumLevel=-1
function drumRoomBuffer(e,dry){
  const level=JSON.parse(data.files['Performance.json']).drumReverb??0
  if(level!==lastDrumLevel){roomCache=new WeakMap();lastDrumLevel=level}
  if(!level||e.voice==='Click')return dry
  const send=e.drumSample?.startsWith('HH')?28:({Kick:18,Hat:28,Crash:35,Ride:35,Rim:75,Tom:85}[e.voice]??100)
  const cache=roomCache.get(dry)??new Map()
  if(cache.has(send))return cache.get(send)
  const rate=dry.sampleRate,n=dry.length,frames=n+Math.floor(rate*.86)
  const result=audio.createBuffer(2,frames,rate)
  const L=dry.getChannelData(0),R=dry.getChannelData(dry.numberOfChannels-1)
  const outL=result.getChannelData(0),outR=result.getChannelData(1)
  const [a,b,c,d]=[.0173,.0227,.0271,.0317].map(t=>new Float32Array(Math.floor(rate*t)))
  let ia=0,ib=0,ic=0,id=0,la=0,lb=0,lc=0,ld=0,low=0
  const cut=1-Math.exp(-2*Math.PI*165/rate),damp=1-Math.exp(-2*Math.PI*5600/rate)
  for(let i=0;i<frames;i++){
    const l=i<n?L[i]:0,r=i<n?R[i]:0
    low+=cut*((l+r)*.5-low)
    const x=(l-low)*.5,y=(r-low)*.5
    la+=damp*(a[ia]-la);lb+=damp*(b[ib]-lb)
    lc+=damp*(c[ic]-lc);ld+=damp*(d[id]-ld)
    const u=la+lb,v=la-lb,w=lc+ld,z=lc-ld
    a[ia]=x+.419*(u+w);b[ib]=y+.397*(v+z)
    c[ic]=y+.38*(u-w);d[id]=-x+.362*(v-z)
    const wet=level*send*.0001*Math.min(1,(frames-i-1)/(rate*.02))
    outL[i]=l+wet*(v+w);outR[i]=r+wet*(u-z)
    if(++ia===a.length)ia=0
    if(++ib===b.length)ib=0
    if(++ic===c.length)ic=0
    if(++id===d.length)id=0
  }
  cache.set(send,result);roomCache.set(dry,cache)
  return result
}
function buffer(e){
  const dry=dryBuffer(e)
  return e.track===3?drumRoomBuffer(e,dry):dry
}
function dryBuffer(e){
  if(drumBuffers.has(e.drumSample))return drumBuffers.get(e.drumSample)
  // Ghost is a short articulation of the same bass voice, including its attack.
  if(e.voice==='Ghost')return buffer({...e,voice:'Bass'})
  const dur=Math.round(Math.min(9,e.length*beatSeconds)*100)/100
  const upright=e.voice==='Bass'&&selected.walking
  const hold=upright&&e.length>=2
  const key=[e.voice,e.pitch,dur,upright,hold].join('/')
  if(bank.has(key))return bank.get(key)
  const rate=24000,buf=audio.createBuffer(1,Math.ceil((dur+.19)*rate),rate)
  const x=buf.getChannelData(0),freq=440*2**((e.pitch-69)/12)
  const {sin,exp,tanh}=Math
  let last=0,seed=44+e.pitch
  for(let i=0;i<x.length;i++){
    seed=(1664525*seed+1013904223)>>>0
    const t=i/rate,p=2*Math.PI*freq*t,n=seed/2147483648-1,noise=(n-last)*.7
    last=n
    let y,attack=.003
    switch(e.voice){
      case 'Bass':
        y=upright
          ? (1.12*sin(p)+(.64*sin(2*p)+.21*sin(3*p)+.08*sin(4*p))*exp(-2.25*t))*exp(-(hold?.41:1.68)*t)+noise*.13*exp(-105*t)
          : (sin(p)+(.69*sin(2*p)+.28*sin(3*p)+.13*sin(4*p))*exp(-1.8*t))*exp(-1.8*t)+noise*.18*exp(-90*t)
        break
      case 'Piano':y=(.57*sin(p)+.43*sin(p*1.0017)+.52*sin(2.001*p)+(.26*sin(3.003*p)+.32*sin(4.006*p))*exp(-3*t))*exp(-1.45*t);break
      case 'Rhodes':attack=.007;y=sin(p+.63*exp(-5*t)*sin(2.002*p))*exp(-1.25*t)*(.91+.09*Math.cos(30*t));break
      case 'Organ':attack=.014;y=(sin(p)+.54*sin(2*p)+.29*sin(3*p)+.19*sin(4.01*p))*(.87+.13*sin(34*t));break
      case 'Guitar':y=(sin(p)+.48*sin(2*p)+.22*sin(3*p)+noise*.25*exp(-60*t))*exp(-4.2*t);break
      case 'Tom':y=sin(p-1.5*exp(-20*t))*exp(-13*t);break
      case 'Crash':y=(noise+.25*n)*exp(-2.4*t);break
      case 'Brush':y=(.6*n+.5*noise)*exp(-16*t);break
      case 'Kick':y=sin(2*Math.PI*(52*t-.8*exp(-45*t)))*exp(-21*t);break
      case 'Hat':y=noise*exp(-39*t);break
      case 'Snare':y=(noise+.55*sin(p))*exp(-24*t);break
      case 'Rim':y=(sin(2900*t)+.6*sin(7400*t)+.4*noise)*exp(-52*t);break
      default:y=(noise+.16*sin(32500*t))*exp(-10*t)
    }
    const a=Math.min(1,t/attack)
    x[i]=tanh(y)*a*a*(3-2*a)*exp(-Math.max(0,t-dur)*36)
  }
  if(bank.size>300)bank.clear()
  bank.set(key,buf)
  return buf
}
let ghostBus
function ghostOutput(){
  if(ghostBus?.context!==audio){
    ghostBus=audio.createGain()
    ghostBus.gain.value=Number($('ghostLevel').value)/100
    ghostBus.connect(buses.bass)
  }
  return ghostBus
}
function sound(e,at,rendered,ctx=audio,mix=buses,offset=0){
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
  const bass=e.voice==='Bass'||e.voice==='Ghost'
  at+=e.touchOffset??0
  let stopAt
  if(bass&&activeBank){
    const rr=e.rr||1
    let sample,dist=Infinity
    for(const row of activeBank){
      const d=Math.abs(e.pitch-row.pitch)+(row.rr===rr?0:.1)
      if(d<dist){sample=row;dist=d}
    }
    src.buffer=sample.buf
    src.playbackRate.value=2**((e.pitch-sample.pitch+sample.cents/100)/12)
    const advance=bassAttack(src.buffer)/src.playbackRate.value
    at=Math.max(0,at-advance)
    const length=Math.min(e.length*beatSeconds+advance,src.buffer.duration/src.playbackRate.value)
    const level=e.gain*sample.gain
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(level,at+.003)
    if(e.voice==='Ghost')gain.gain.setValueAtTime(level,at+length*.42)
    else{
      gain.gain.setValueAtTime(level,at+Math.min(.075,length*.32))
      gain.gain.linearRampToValueAtTime(level*.83,at+length*.74)
    }
    gain.gain.linearRampToValueAtTime(0,at+length)
    stopAt=at+length+.002
  }else{
    src.buffer=rendered||buffer(e)
    if(bass)at=Math.max(0,at-bassAttack(src.buffer))
    else at=Math.max(0,at)
    // Ride and crash share a voice, and the brush preset overrides it.
    const ride=e.track===3&&e.drumSample?.startsWith('Ride')
    gain.gain.value=e.gain*(ride?.70:1)
  }
  if(e.voice==='Ghost'&&!activeBank){
    const duration=e.length*beatSeconds
    gain.gain.setValueAtTime(e.gain,at+duration*.42)
    gain.gain.linearRampToValueAtTime(0,at+duration)
  }
  pan.pan.value=(e.voice==='Bass'||e.voice==='Ghost')?-.13:e.voice==='Piano'&&e.track!==0?.19:e.voice==='Ride'?-.3:0
  src.connect(gain).connect(pan).connect(e.voice==='Ghost'?(mix.ghost??ghostOutput()):bass?mix.bass:e.track===0?mix.melody:e.track===3?(mix.parts?.[e.drumPart]??mix.drums):e.track===4?mix.arp:mix.chords)
  if(e.track===2&&mix.room)pan.connect(mix.room)
  if(ctx===audio){
    sources.add(src);src.onended=()=>sources.delete(src)
  }
  src.start(at,offset)
  if(stopAt)src.stop(stopAt)
}
