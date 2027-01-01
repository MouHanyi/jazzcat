'use strict'
const strips=['piano','bass','drums','guitar']
const stripState=Object.fromEntries(strips.map(id=>[id,{room:0,low:0,mid:0,high:0,pan:0}]))
const liveStrips={},impulses=new WeakMap()
function owner(key){
  if(key==='chords')return $('tone').value==='nylon'?'guitar':'piano'
  return key==='melody'||key==='arp'?'piano':key
}
function impulse(ctx){
  if(impulses.has(ctx))return impulses.get(ctx)
  const ir=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.6),ctx.sampleRate)
  let seed=1234
  for(let i=0;i<2;i++){
    const x=ir.getChannelData(i)
    let lp=0
    for(let j=Math.ceil(.016*ctx.sampleRate);j<x.length;j++){
      seed=(1664525*seed+1013904223)>>>0
      lp+=.55*(seed/2147483648-1-lp)
      x[j]=lp*Math.exp(-5*j/ctx.sampleRate)
    }
  }
  impulses.set(ctx,ir)
  return ir
}
function attachStrip(ctx,key,bus,out){
  const nodes={}
  for(const [name,type,freq] of [['low','lowshelf',120],['mid','peaking',1000],['high','highshelf',6500]]){
    const eq=ctx.createBiquadFilter()
    eq.type=type;eq.frequency.value=freq;eq.Q.value=.85
    nodes[name]=eq.gain
    bus=bus.connect(eq)
  }
  const panner=ctx.createStereoPanner()
  nodes.pan=panner.pan
  bus.connect(panner).connect(out)
  const send=ctx.createGain(),room=ctx.createConvolver()
  room.buffer=impulse(ctx)
  panner.connect(send).connect(room).connect(out)
  nodes.room=send.gain
  const apply=instant=>{
    for(const [k,v] of Object.entries(stripState[owner(key)])){
      const value=k==='room'||k==='pan'?v/100:v
      if(instant)nodes[k].value=value
      else nodes[k].setTargetAtTime(value,ctx.currentTime,.012)
    }
  }
  apply(true)
  if(ctx===audio)liveStrips[key]=apply
}
function syncMix(){Object.values(liveStrips).forEach(f=>f(false))}
// The original mixer shares a comping bus between piano and guitar.
const compLevels={piano:100,guitar:100}
let compOwner='piano'
window.addEventListener('instrumentchange',()=>{
  const next=owner('chords'),fader=$('chordsLevel')
  if(next!==compOwner){
    compLevels[compOwner]=+fader.value
    compOwner=next
    fader.value=compLevels[next]
    fader.oninput?.()
  }
  syncMix()
})
$('mixReset').addEventListener('click',()=>{compLevels.piano=compLevels.guitar=100})
const names={piano:'三角钢琴',bass:'低音提琴',drums:'爵士鼓组',guitar:'尼龙吉他'}
const partIds={piano:'chords',bass:'bass',drums:'drums',guitar:'chords'}
function desk(show,part,sheet=false){
  document.body.classList.toggle('sheet',show&&sheet)
  $('club').inert=show
  if(!show)document.body.classList.remove('idle')
  $('pageTitle').textContent=sheet?'总谱':'高级设置'
  $('desk').inert=!show
  document.body.classList.toggle('editing',show)
  if(show){
    $('transport').prepend($('play'),$('song'),$('tempo').parentElement,$('roll'),$('exportMp3'))
    document.querySelector('header').append($('styleButtons'))
    if(part)focusPart(partIds[part])
    $('rules').scrollTop=0
    if(sheet&&takeInfo)score(pageIndex||0)
    window.scrollTo(0,0)
    $('backStage').focus()
  }else{
    homeControls()
    $('work').focus()
  }
}
function homeControls(){
  $('songControls').append($('styleButtons'))
  $('trackSelect').append($('song'))
  $('speed').lastElementChild.before($('tempo').parentElement)
  $('transportHome').prepend($('roll'),$('play'))
  $('actions').append($('exportMp3'))
}
homeControls()
for(const button of $('speed').querySelectorAll('button')){
  button.onclick=()=>{
    const input=$('tempo'),before=input.value
    input.stepUp(+button.dataset.delta)
    if(input.value!==before)input.dispatchEvent(new Event('change',{bubbles:true}))
  }
}
const previewSeek=$('previewSeek')
function showProgress(){
  const range=$('seekRange')
  const seconds=b=>Math.max(0,Math.floor(b*beatSeconds))
  const timestamp=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
  const atStart=!timer&&!draggingSeek&&+range.value===0
  const value=atStart?+range.min:+range.value,span=+range.max- +range.min
  previewSeek.min=range.min
  previewSeek.max=range.max
  previewSeek.value=value
  previewSeek.disabled=$('seekBar').disabled
  previewSeek.style.setProperty('--progress',(value- +range.min)*100/span+'%')
  $('elapsed').textContent=timestamp(seconds(value- +range.min))
  $('length').textContent=timestamp(seconds(span+.25))
}
for(const name of ['input','change','pointercancel']){
  previewSeek.addEventListener(name,()=>{
    const original=$('seekRange')
    original.value=previewSeek.value
    original.dispatchEvent(new Event(name))
    showProgress()
  })
}
new MutationObserver(()=>{previewSeek.disabled=$('seekBar').disabled}).observe($('seekBar'),{attributes:true,attributeFilter:['disabled']})
$('sheet').onclick=()=>desk(true,null,true)
$('work').onclick=()=>desk(true)
$('backStage').onclick=()=>desk(false)
$('leave').onclick=()=>$('inspector').close()
$('inspector').onclick=e=>{
  if(e.target!==$('inspector'))return
  const r=e.target.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
}
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('inspector').open&&!$('customStyle').open)desk(false)
  if(e.code==='Space'&&!e.repeat&&!e.target.closest('button,select,input,textarea,summary')){
    e.preventDefault();$('play').click()
  }
})
let noticeTimer
function announce(text){
  clearTimeout(noticeTimer)
  $('notice').textContent=text
  $('notice').hidden=!text
  noticeTimer=setTimeout(()=>$('notice').hidden=true,5000)
}
new MutationObserver(()=>announce($('exportStatus').textContent)).observe($('exportStatus'),{childList:true})
new MutationObserver(()=>{if($('message').classList.contains('error'))announce($('message').textContent)}).observe($('message'),{childList:true})
function showPart(id){
  if(!data||!presetReady)return
  const rack=$('inspector'),fx=stripState[id],box=$('effects')
  const nylon=$('tone').value==='nylon'
  rack.dataset.part=id
  if(!rack.open){
    focusPart(partIds[id])
    setRack(false)
    rack.showModal()
    window.dispatchEvent(new CustomEvent('inspect',{detail:id}))
    $('scrollRack').scrollTop=0
  }
  mountTech(id)
  $('partTag').textContent=({piano:'Grand Piano',bass:'Double Bass',drums:'Drum Kit',guitar:'Classical Guitar'})[id]
  $('partName').textContent=names[id]
  const pianoTone=$('tone').value==='synth'?'Salamander C5 · 旋律 / 合成钢琴伴奏':'Salamander C5 · 旋律'+(nylon?'':'与伴奏')
  $('sourceInfo').textContent=({piano:pianoTone,bass:$('bassName').textContent+' · 拨弦',guitar:nylon?'FreePats · Nylon':'当前由钢琴伴奏',drums:(data.kitNames.length?'HQ Jazz Kit · '+data.kitNames.length+' 个本地采样':'合成鼓组')+' / Brush Kit'})[id]
  box.replaceChildren()
  if(id==='guitar'){
    const use=document.createElement('button')
    use.textContent=nylon?'换回钢琴伴奏':'启用尼龙吉他伴奏'
    use.onclick=()=>{$('tone').value=nylon?'grand':'nylon';$('tone').dispatchEvent(new Event('change'));showPart(id);queueSave()}
    $('guitarTech').querySelector('button')?.remove()
    $('guitarTech').prepend(use)
  }
  function slider(label,min,max,value,unit,adjust){
    const line=document.createElement('label'),el=document.createElement('input'),output=document.createElement('output')
    el.type='range';el.min=min;el.max=max;el.value=value
    el.setAttribute('aria-label',label)
    function paint(){
      output.textContent=(unit==='dB'&&+el.value>0?'+':'')+el.value+' '+unit
      el.style.setProperty('--fill',100*(+el.value-min)/(max-min)+'%')
    }
    el.oninput=()=>{paint();adjust(+el.value)}
    paint();line.append(label,el,output);box.append(line)
  }
  const keys=channels.filter(k=>owner(k)===id&&(k!=='arp'||!$('arpStrip').hidden))
  for(const k of keys){
    const level=$(k+'Level')
    slider(({melody:'旋律音量',arp:'和弦音量',chords:'伴奏音量'})[k]||'音量',0,150,level.value,'%',v=>{level.value=v;level.oninput()})
  }
  for(const [k,label,min,max,unit] of [['pan','声像',-100,100,''],['room','空间混响',0,100,'%'],['low','低频 · 120 Hz',-12,12,'dB'],['mid','中频 · 1 kHz',-12,12,'dB'],['high','高频 · 6.5 kHz',-12,12,'dB']]){
    if(k==='low'){const line=document.createElement('h3');line.textContent='EQ　均衡器';box.append(line)}
    slider(label,min,max,fx[k],unit,v=>{fx[k]=v;syncMix()})
  }
  $('zero').onclick=()=>{
    for(const key of keys){const level=$(key+'Level');level.value=level.defaultValue;level.oninput()}
    for(const k in fx)fx[k]=0
    syncMix();showPart(id);queueSave()
  }
  $('deep').onclick=()=>{rack.close();desk(true,id)}

}
window.showPart=showPart

const audition=document.createElement('button')
$('zero').after(audition)
audition.onclick=()=>$('play').click()
function updatePlay(){
  const play=$('play')
  play.classList.toggle('running',play.textContent!=='Play')
  audition.textContent=play.textContent==='Play'?'▶ 试听':'■ 停止'
  audition.disabled=play.disabled
  play.classList.toggle('loading',play.textContent==='Loading…')
  play.setAttribute('aria-label',play.textContent==='Play'?'播放':play.textContent==='Stop'?'停止':'载入中，点击取消')
  play.title=play.getAttribute('aria-label')
}
updatePlay()
new MutationObserver(updatePlay).observe($('play'),{childList:true,attributes:true,attributeFilter:['disabled']})

// Reuse the same controls and event handlers as the arrangement editor.
const technique=$('tech')
technique.innerHTML='<div id="pianoTech"></div><div id="bassTech"></div><div id="drumTech"></div><div id="guitarTech"></div><div id="touchTech"></div>'
$('pianoTech').append($('performance'))
$('bassTech').append($('ghostPanel'))
$('drumTech').append($('drumMode'),$('drumPanel'))
$('performancePanel').hidden=true
$('guitarTech').innerHTML='<p>标准调弦 · 就近手位　/　自动选择变调夹</p>'
function mountTech(id){
  for(const [key,name] of Object.entries({piano:'piano',drums:'drum',guitar:'guitar',bass:'bass'}))$(name+'Tech').hidden=key!==id
  const box=$('touchTech')
  box.replaceChildren()
  const wanted={
    piano:['pianoExpression','touchMs','pianoSpace','touchPercent'],
    guitar:['subChance','touchMs','touchPercent'],
    drums:['snareGhostChance','snareGhostIntensity','fill4','fill8','fillIntensity'],
    bass:['ghostChance','ghostIntensity']
  }[id]
  for(const node of $('rules').querySelectorAll('.intensity input')){
    if(!wanted.includes(fields[node.dataset.field].key))continue
    const copy=node.parentElement.cloneNode(true),range=copy.querySelector('input')
    range.removeAttribute('data-field')
    range.oninput=()=>{node.value=range.value;node.oninput();range.nextElementSibling.value=node.nextElementSibling.value}
    box.append(copy)
  }
  if(id==='bass'&&!selected.walking){
    const group=$('rules').querySelector('.stylePanel .fv')
    if(group){
      for(const node of group.querySelectorAll('input')){
        const copy=node.parentElement.cloneNode(true),input=copy.querySelector('input')
        input.removeAttribute('data-field')
        input.oninput=()=>{node.value=input.value;node.oninput()}
        box.append(copy)
      }
    }
    if(!box.children.length)box.textContent='闷音适用于 Swing Jazz 的 Walking 贝斯。'
  }
}
$('repeat').onclick=()=>{
  $('loopSong').checked=!$('loopSong').checked
  $('loopSong').dispatchEvent(new Event('change',{bubbles:true}))
}
function markLoop(){$('repeat').setAttribute('aria-pressed',String($('loopSong').checked))}
$('loopSong').addEventListener('change',markLoop)
let idleTimer
function reveal(){
  if($('opening'))return
  clearTimeout(idleTimer)
  document.body.classList.remove('idle')
  idleTimer=setTimeout(()=>{
    if(!$('inspector').open&&!document.body.classList.contains('editing')&&!document.querySelector('#club :focus-visible,#club input:focus'))document.body.classList.add('idle')
  },3500)
}
for(const name of ['pointermove','pointerdown','keydown','focusin','focusout'])window.addEventListener(name,reveal)
$('inspector').addEventListener('close',reveal)

// Start behind the sign. Neither pointer movement nor the renderer's first
// frame should unhide the controls before the empty stage has had a beat.
function openClub(){
  const sign=$('opening'),scene=$('scene')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let timer,observer
  function finish(){
    clearTimeout(timer)
    observer?.disconnect()
    window.removeEventListener('keydown',skip,true)
    sign.remove()
    $('club').inert=false
    reveal()
  }
  function skip(e){
    if(!['Escape','Enter','Space'].includes(e.code))return
    e.preventDefault()
    e.stopImmediatePropagation()
    finish()
  }
  if(reduced.matches)return finish()
  sign.addEventListener('click',finish,{once:true})
  window.addEventListener('keydown',skip,true)

  function fade(){
    observer?.disconnect()
    clearTimeout(timer)
    const exit=sign.animate([{opacity:1},{opacity:0}],{duration:1050,easing:'ease-in-out',fill:'forwards'})
    exit.onfinish=()=>{
      if(sign.isConnected)timer=setTimeout(finish,550)
    }
  }
  function checkStage(){
    if(scene.matches('.loaded,.fallback'))fade()
  }
  timer=setTimeout(()=>{
    observer=new MutationObserver(checkStage)
    observer.observe(scene,{attributes:true,attributeFilter:['class']})
    // A failed renderer should never trap the user on the title card.
    timer=setTimeout(fade,8000)
    checkStage()
  },2200)
}
openClub()

let profileId='default',presetReady=false,lastSaved='',saveTimer,writing=Promise.resolve()
function mixSnapshot(){
  return {fx:stripState,comp:{...compLevels,[owner('chords')]:+$('chordsLevel').value},
    levels:Object.fromEntries([...channels,'ghost'].map(k=>[k,+$(k+'Level').value])),
    selected,previousTone,bossaTone,loop:$('loopSong').checked,follow:$('follow').checked}
}
function signature(){return JSON.stringify([data.files,mixSnapshot()])}
function queueSave(){
  if(!presetReady)return
  if(signature()!==lastSaved)$('savedHint').textContent='保存中…'
  clearTimeout(saveTimer)
  saveTimer=setTimeout(()=>savePreset().catch(()=>{}),360)
}
function savePreset(manual=false){
  clearTimeout(saveTimer)
  writing=writing.catch(()=>{}).then(async()=>{
    if(!presetReady)return
    const key=signature()
    if(key===lastSaved&&!manual){$('savedHint').textContent=$('status').textContent=profileId;return}
    const result=await previewTake(variation,true)
    if(!result.saved)throw Error('invalid')
    lastSaved=key
    $('savedHint').textContent=$('status').textContent='已保存 · '+profileId
    if(manual)announce('已保存 · '+profileId)
  }).catch(e=>{
    $('savedHint').textContent=$('status').textContent='未保存，请检查演奏参数'
    announce($('status').textContent)
    throw e
  })
  return writing
}
async function loadPreset(id){
  $('profile').disabled=true
  try{
    if(presetReady)await savePreset()
    const saved=await (await fetch('/profile/'+id)).json()
    presetReady=false
    halt()
    profileId=id
    $('savedHint').textContent=id
    const state=saved.state||{}
    data.files={...original,...saved.files}
    if(state.selected)Object.assign(selected,state.selected)
    else if(lastSaved)Object.assign(selected,presets[0].parts,{song:0,bpm:0})
    $('song').value=selected.song
    previousTone=state.previousTone||'grand'
    bossaTone=state.bossaTone||'nylon'
    lastComp=undefined
    compOwner=(selected.chords===2?bossaTone:previousTone)==='nylon'?'guitar':'piano'
    Object.assign(compLevels,{piano:100,guitar:100},state.comp)
    for(const key of strips)for(const k in stripState[key])stripState[key][k]=state.fx?.[key]?.[k]??0
    $('solo').value=''
    for(const key of [...channels,'ghost']){
      const input=$(key+'Level')
      input.value=key==='chords'?compLevels[compOwner]:state.levels?.[key]??input.defaultValue
      input.oninput()
    }
    $('follow').checked=state.follow??true
    $('loopSong').checked=!!state.loop
    markLoop()
    pageIndex=0
    render()
    lastSaved=signature()
    presetReady=true
    refresh()
  }finally{
    $('profile').value=profileId
    $('profile').disabled=false
  }
}
$('profile').onchange=async e=>{
  document.body.inert=true
  try{await loadPreset(e.target.value)}catch{announce('切换失败，请检查当前设置')}
  finally{document.body.inert=false}
}
for(const name of ['input','change','click'])document.addEventListener(name,e=>{
  if(e.target!==$('profile')&&e.target.closest('#tech,#effects,#desk,#rail,#playerBar,#zero'))queueSave()
})
window.addEventListener('beforeunload',e=>{
  if(presetReady&&signature()!==lastSaved){queueSave();e.preventDefault();e.returnValue=true}
})
function setRack(mixing){
  $('tech').hidden=mixing
  $('effects').hidden=!mixing
  $('zero').hidden=!mixing
  $('techPage').setAttribute('aria-pressed',String(!mixing))
  $('fxPage').setAttribute('aria-pressed',String(mixing))
  $('scrollRack').scrollTop=0
}
$('techPage').onclick=()=>setRack(false)
$('fxPage').onclick=()=>setRack(true)
