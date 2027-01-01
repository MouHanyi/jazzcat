'use strict'
// Show swung eighths as conventional straight notation. Playback keeps DSP event positions.
function abcPitch(p){
  const tone=['C','_D','D','_E','E','F','^F','G','_A','A','_B','B'][p%12]
  const oct=Math.floor(p/12)-5
  return tone+(oct<0?',':"'").repeat(Math.abs(oct))
}
const ruleNo=n=>String(n).padStart(2,'0')
function staff(events,track,bar,bassFlags){
  const ticks=new Map()
  const harmony=track!==1
  const style=data.files[file(track===1?'bass':'chords')]
  const swing=track===1&&selected.walking&&walkSwing!=null?walkSwing:JSON.parse(style)[track===1?'swing':'compSwing']
  const grid=b=>Math.floor(b)*4+(Math.abs(b%1-swing)<.00001?2:Math.round(b%1*4))
  for(const e of events.filter(e=>e.track===track)){
    const nominal=e.gridAt??e.at
    const start=grid(nominal)-bar*16
    const next=track===1&&(selected.walking||selected.bass===2)?events.find(n=>n.track===1&&n.at>e.at):null
    const stop=track===1&&(selected.walking||selected.bass===2)?(next?.at??bars.length*4):nominal+(e.writtenLength??e.length)/(track===4?1:harmony?.93:.9)
    const end=Math.max(start+1,grid(stop)-bar*16)
    if(start>=16||end<=0)continue
    const tick=Math.max(0,start)
    if(!ticks.has(tick))ticks.set(tick,{at:nominal,early:e.earlyChord,notes:[],len:end-tick,rule:start>=0?e.rule:null})
    const entry=ticks.get(tick)
    if(track===1&&e.pitch>40)entry.high=true
    entry.ghost=e.voice==='Ghost'
    entry.notes.push(entry.ghost?'D,':abcPitch(e.pitch+(track===1?12:0)))
  }
  let out=''
  const changes=harmony?barChanges[bar].map(b=>b*4):[]
  let t=0
  while(t<16){
    if(changes.includes(t)){
      const boundary=changes.find(k=>k>t)??16
      const played=events.find(e=>e.track===track&&e.pianoChord&&!e.earlyChord&&e.gridAt>=4*bar+t/4&&e.gridAt<4*bar+boundary/4)
      out+='"'+(played?.pianoChord??bars[bar][changes.indexOf(t)])+'"'
    }
    const hit=ticks.get(t),next=Math.min(changes.find(k=>k>t)??16,[...ticks.keys()].find(k=>k>t)??16)
    const len=Math.min(next-t,hit?.len??16)
    const token=hit?'['+hit.notes.join('')+']':harmony?'x':'z'
    if(hit?.early)out+='"'+hit.early+'"'
    if(hit?.rule)out+='"_'+ruleNo(hit.rule)+'"'
    let remaining=len
    while(remaining){
      const n=[16,12,8,6,4,3,2,1].find(v=>v<=remaining)
      remaining-=n
      // Count each written fragment of a tied note, skipping rests.
      if(hit){
        const fragment=t+len-remaining-n
        scoreTimes[track].push({at:fragment===t?Math.max(bar*4,hit.at):bar*4+fragment/4,end:bar*4+(fragment+n)/4})
      }
      if(track===1&&hit)bassFlags.push(hit.ghost?'ghost':!!hit.high)
      out+=token+n+(hit&&(remaining||(bar<bars.length-1&&t+len===16&&hit.len>len))?'-':' ')
    }
    if(hit&&changes.includes(t+len)&&hit.len>len&&!ticks.has(t+len)){
      ticks.set(t+len,{at:bar*4+(t+len)/4,notes:hit.notes,len:hit.len-len})
      out=out.trimEnd()+'-'
    }
    t+=len
  }
  return out+'|'
}
let bars,barChanges,drumRules,beatSeconds,pageIndex,walkSwing
let seekSong,seekPoint=0,seekNote=null,draggingSeek=false
function setSeekPoint(beat,book=null){
  seekPoint=beat
  seekNote=book
  const bar=Math.floor(beat/4)
  $('seekMeasure').value=bar+1
  $('seekBeat').value=+(beat-4*bar+1).toFixed(6)
  $('seekRange').value=beat
}
function seekPlay(beat,book=null){
  if(!takeInfo||$('seekBar').disabled)return
  halt()
  setSeekPoint(beat,book)
  play(null,beat)
}
function initSeek(){
  const range=$('seekRange'),measure=$('seekMeasure'),beat=$('seekBeat')
  $('seekBar').disabled=false
  measure.max=bars.length
  measure.min=pickupBeats()>0?0:1
  measure.title=pickupBeats()>0?'第 0 小节为弱起':'从第 1 小节起'
  range.min=-Math.ceil(pickupBeats()*4)/4
  range.max=bars.length*4-.25
  if(seekSong!==selected.song){
    seekSong=selected.song
    setSeekPoint(0)
  }else if(seekNote!=null){
    const note=events.find(e=>e.track===0&&!e.ornament&&Math.abs(bookAt(e)-seekNote)<1e-5)
    setSeekPoint(note?.at??seekNote,seekNote)
  }
  const start=()=>{
    if(!measure.reportValidity()||!beat.reportValidity())return
    if(!measure.value||!beat.value)return
    seekPlay((+measure.value-1)*4+ +beat.value-1)
  }
  $('seekGo').onclick=start
  for(const field of [measure,beat]){
    field.onkeydown=e=>{if(e.key==='Enter')start()}
    field.oninput=()=>{
      if(measure.value&&beat.value&&measure.validity.valid&&beat.validity.valid){
        seekNote=null
        seekPoint=(+measure.value-1)*4+ +beat.value-1
        range.value=seekPoint
      }
    }
  }
  range.oninput=()=>{draggingSeek=true;setSeekPoint(+range.value)}
  range.onchange=()=>{draggingSeek=false;seekPlay(+range.value)}
  range.onpointercancel=()=>{draggingSeek=false}
}
function setupScore(result){
  walkSwing=result.walkSwing
  bars=result.bars
  barChanges=result.changes??bars.map(row=>row.length===2?[0,2]:[0])
  drumRules=result.drumRules
  beatSeconds=result.beat
  initSeek()
  $('tempo').value=Math.round(60/beatSeconds)
  const page=$('page')
  page.replaceChildren()
  for(let b=0;b<bars.length;b+=4)page.add(new Option((b+1)+'–'+Math.min(b+4,bars.length)+' 小节',b/4))
  page.onchange=()=>score(+page.value)
  page.disabled=false
  showDuration()
  showProgress()
  score(pageIndex??0)
}
function showDuration(){
  const loop=$('loopSong').checked
  const seconds=loop?(bars.length*4+4)*beatSeconds:
    (bars.length*4+pickupBeats()-4)*beatSeconds+Math.max(4.2,4*beatSeconds+.65)
  $('duration').textContent=bars.length+' 小节'+(loop?' + 1 小节过门 · 每轮 ':' · 含尾奏约 ')+seconds.toFixed(1)+' 秒'
}
function showGuitarTab(index){
  const host=$('score'),capo=takeInfo.capo||0
  const box=document.createElement('section')
  box.className='guitarTab'
  const title=document.createElement('div')
  title.innerHTML='<strong>木吉他 · TAB</strong><b>'+(capo?'变调夹 '+capo+' 品':'不夹变调夹')+'</b><span>标准调弦 · 数字为相对品位 · 0 空弦 · 空白不弹</span>'
  box.append(title)
  const info=document.createElement('output')
  info.className='gripInfo'
  const list=events.filter(e=>e.track===2 && e.guitarString && e.at>=index*16 && e.at<index*16+16)
  const hits=new Map()
  for(const e of list){
    if(!hits.has(e.at))hits.set(e.at,[])
    hits.get(e.at).push(e)
  }
  for(let row=0;row<2;row++){
    const begin=index*16+row*8,stop=Math.min(begin+8,bars.length*4)
    if(begin>=stop)break
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 770 162')
    svg.setAttribute('aria-label','第 '+(begin/4+1)+' 至 '+stop/4+' 小节吉他六线谱')
    let markup=''
    const X=t=>57+89*(t-begin)
    const Y=s=>48+(s-1)*16
    for(let s=1;s<=6;s++){
      markup+='<text x="14" y="'+(Y(s)+4)+'">'+('eBGDAE'[s-1])+'</text><path d="M32 '+Y(s)+'H744"/>'
    }
    for(let beat=begin;beat<=stop;beat++){
      const x=X(beat)-25
      markup+='<path class="'+(beat%4?'tabBeat':'tabBar')+'" d="M'+x+' 45v86"/>'
      if(beat===stop)break
      if(!(beat%4))markup+='<text class="tabBarNo" x="'+(x+5)+'" y="13">第 '+(beat/4+1)+' 小节</text>'
      for(let i=0;i<2;i++)markup+='<text x="'+X(beat+i*.5)+'" y="149">'+(i?'&':beat%4+1)+'</text>'
    }
    let last=''
    for(const [at,notes] of hits){
      if(at<begin||at>=stop)continue
      const e=notes[0],name=e.pianoChord
      const x=X(at),early=!!e.earlyChord
      const fingers=Array(6).fill('–'),frets=Array(6).fill('×')
      for(const note of notes){
        fingers[6-note.guitarString]=note.finger||'○'
        frets[6-note.guitarString]=note.fret
      }
      const top=Math.max(...notes.map(n=>n.pitch))
      const topName=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'][top%12]+(Math.floor(top/12)-1)
      const detail=name+'　最高音 '+topName+'　6 → 1 弦　品位 '+frets.join('  ')+'　左手 '+fingers.join('  ')+'　规则 '+ruleNo(e.rule)
      markup+='<g data-hit="'+at+'" tabindex="0" aria-label="'+esc(detail)+'"><title>'+esc(detail)+'</title><rect class="tabGlow" x="'+(x-14)+'" y="36" width="28" height="103" rx="6"/>'
      if(last!==name || early || at%4===0){
        markup+='<text class="tabChord" x="'+x+'" y="31">'+esc(name)+'</text>'
        if(early)markup+='<text class="tabEarly" x="'+x+'" y="13">提前</text>'
      }
      last=name
      for(const n of notes){
        const y=Y(n.guitarString)
        markup+='<rect class="tabKey" x="'+(x-10)+'" y="'+(y-7)+'" width="20" height="14" rx="3"/><text class="tabFret" x="'+x+'" y="'+(y+5)+'">'+n.fret+'</text>'
      }
      markup+='</g>'
      scoreTimes[2].push({at,end:at+(e.writtenLength??e.length),detail})
    }
    svg.innerHTML=markup
    box.append(svg)
    for(const el of svg.querySelectorAll('[data-hit]')){
      const hit=scoreTimes[2].find(h=>h.at===Number(el.dataset.hit))
      hit.el=el
      el.onmouseenter=el.onfocus=el.onclick=()=>{info.textContent=hit.detail}
    }
  }
  info.textContent=scoreTimes[2][0]?.detail??''
  box.append(info)
  host.prepend(box)
}
// OpenBook positions and tie-merged lengths are independent of the performed attacks.
// A 12-tick beat represents both straight subdivisions and explicit triplets.
function scorePosition(t){
  t=Math.round(t*1e6)/1e6
  const beat=(t-4*Math.floor(t/4))+1
  return (t<0?'弱起':'第'+(Math.floor(t/4)+1)+'小节')+' '+(+beat.toFixed(2))+'拍'
}
function bookAt(e){
  return e.gridAt??e.scoreAt??e.at
}
function melodyStaff(bar){
  const left=bar*48,right=left+48
  const notes=events.filter(e=>e.track===0&&!e.ornament).map(e=>{
    const at=bookAt(e)
    return {e,start:Math.round(at*12),end:Math.round((at+e.writtenLength)*12)}
  }).filter(n=>n.start<right&&n.end>left).sort((a,b)=>a.start-b.start)
  const accidentals=new Map()
  const triplets=new Set()
  for(const n of notes)for(const t of [n.start,n.end])
    if(t>=left&&t<right&&t%3)triplets.add(Math.floor(t/24)*24)
  let out='',t=bar<0?Math.min(...notes.map(n=>n.start)):left
  while(t<right){
    const triplet=triplets.has(Math.floor(t/24)*24)
    const boundary=triplet||triplets.has(left+24)&&t<left+24?Math.floor(t/24)*24+24:right
    const segments=[]
    while(t<boundary){
      const hit=notes.find(n=>n.start<=t&&n.end>t)
      const stop=Math.min(boundary,hit?.end??notes.find(n=>n.start>t)?.start??right)
      const unit=triplet?2:3
      const size=[16,12,8,6,4,3,2,1].find(v=>v*unit<=stop-t)??1
      const until=Math.min(stop,t+size*unit)
      let token='z'
      if(hit){
        const e=hit.e
        const pitch=abcPitch(e.pitch)
        const name=pitch.replace(/^[_^]/,'')
        const sign=pitch===name?'':pitch[0]
        token=((accidentals.get(name)||'')===sign?'':sign||'=')+name
        accidentals.set(name,sign)
        const start=t===hit.start?e.at:t/12
        const end=Math.min(e.at+e.length,until===hit.end?e.at+e.length:until/12)
        scoreTimes[0].push({at:start,end,bookBeat:t/12,
          detail:'OpenBook · '+scorePosition(bookAt(e))+' · 谱面 '+ +e.writtenLength.toFixed(3)+
            ' 拍 · 实奏 '+scorePosition(e.at)+' · 按键 '+e.length.toFixed(2)+' 拍'})
      }
      segments.push(token+size+(hit&&until<hit.end?'-':' '))
      t=until
    }
    if(triplet)out+='(3:2:'+segments.length
    out+=segments.join('')
  }
  return out+'|'
}
function score(index){
  pageIndex=index
  $('page').value=index
  const offset=index*16
  const inPage=e=>e.at>=offset&&e.at<offset+16
  scoreTimes={0:[],1:[],2:[],4:[]}
  const bassFlags=[]
  const guitar=events.some(e=>e.guitarString)
  const comp=guitar?4:2
  const first=events.find(e=>e.track===0&&!e.ornament)
  const pickup=index===0&&first?Math.max(0,-bookAt(first)):0
  const tracks=[0,comp,1]
  let abc='X:1\nM:4/4\nL:1/16\n%%annotationfont Helvetica 10 bold\n%%score { ( M H ) B }\nV:M clef=treble stem=up\nV:H clef=treble stem=down\nV:B clef=bass\nK:C\n'
  for(const [v,track] of tracks.entries()){
    const prefix=pickup?(track===0?melodyStaff(-1):'x'+Math.round(pickup*4)+'|'):''
    abc+='[V:'+'MHB'[v]+'] '+prefix+bars.slice(index*4,index*4+4).map((_,b)=>
      track===0?melodyStaff(index*4+b):staff(events,track,index*4+b,bassFlags)).join(' ')+'\n'
  }
  const notation=document.createElement('div')
  notation.className='pianoScore'
  $('score').replaceChildren(notation)
  ABCJS.renderAbc(notation,abc,{add_classes:true,responsive:'resize',staffwidth:pickup?835:755,paddingleft:0,paddingright:0,paddingtop:4,paddingbottom:4})
  notation.querySelectorAll('.abcjs-note.abcjs-v2').forEach((note,i)=>{
    if(bassFlags[i]==='ghost'){
      const head=note.querySelector('.abcjs-notehead')
      if(head){
        const b=head.getBBox(),cx=b.x+b.width/2,cy=b.y+b.height/2
        const cross=document.createElementNS('http://www.w3.org/2000/svg','path')
        cross.setAttribute('d','M'+(cx-4)+' '+(cy-4)+'l8 8m0 -8l-8 8')
        cross.setAttribute('stroke','#99511a')
        cross.setAttribute('stroke-width','2')
        cross.setAttribute('class','ghostHead')
        head.parentNode.appendChild(cross)
        head.style.visibility='hidden'
      }
    }
    if(!selected.walking&&bassFlags[i])note.classList.add('high-bass')
  })
  for(const [v,track] of tracks.entries()){
    const nodes=notation.querySelectorAll('.abcjs-note.abcjs-v'+v)
    scoreTimes[track].forEach((n,i)=>{
      n.el=nodes[i]
      if(!n.el)return
      n.el.addEventListener('click',()=>seekPlay(n.at,track===0?n.bookBeat:null))
      if(track===0){
        n.el.classList.add('melodyNote')
        const title=document.createElementNS('http://www.w3.org/2000/svg','title')
        title.textContent=n.detail+' · 点击从此音起播'
        n.el.prepend(title)
      }
    })
  }

  if(guitar)showGuitarTab(index)
  const drums=events.filter(e=>e.track===3&&inPage(e)&&e.tail!==($('loopSong').checked?1:2)).map(e=>
    e.drumSample?.startsWith('HH')?{...e,voice:'Hat'}:e)
  const brush=jazzDrumMode()==='Brush'
  const laneName=v=>v==='Crash'?(brush?'刷点吊镲':'吊镲'):
    brush?({Brush:'轻拂',Snare:'刷击'})[v]||v:
    v
  const split=drumRules.some(d=>d.part==='ride')
  const topVoice=brush?'Brush':'Ride'
  const numbers=(part,label,prefix)=>'<div class="beats drumRules"><span>'+label+'</span><div>'+
    drumRules.filter(d=>inPage(d)&&(!part||d.part===part)).map(d=>'<b data-start="'+d.at+'" data-part="'+(part||'drums')+'" style="left:'+(d.at-offset)*6.25+'%">'+prefix+ruleNo(d.rule)+'</b>').join('')+'</div></div>'
  const voices=split?[topVoice,'Snare','Hat',...(drums.some(e=>e.voice==='Crash')?['Crash']:[]),...(drums.some(e=>e.voice==='Kick')?['Kick']:[])]:[...new Set(drums.map(e=>e.voice))]
  if(split&&drums.some(e=>e.voice==='Tom'))voices.splice(2,0,'Tom')
  const marks={'-4':'class="jazzFill" title="过门后首拍底鼓" ','-1':'class="jazzFill" title="三连音过门" ','-2':'class="snareAnchor" title="反拍补击" ','-3':'class="snareGhost" title="反拍鬼音" '}
  marks[-5]='class="responseHit" title="一拍呼应" '
  marks[-6]='class="responseHit" title="两拍呼应" '
  marks[-7]='class="responseHit" title="呼应收尾 · 吊镲与底鼓" '
  marks[-8]='class="jazzFill" title="Bossa · 一拍过门" '
  marks[-9]='class="jazzFill" title="Bossa · 两拍过门" '
  $('drumline').innerHTML=(split?'':numbers(null,'鼓组',''))+voices.map(v=>
    (split&&v===topVoice?numbers('ride',laneName(v),'R'):split&&v==='Snare'?numbers('snare',laneName(v),'S'):'')+
    '<div class="beats"><span>'+(split&&(v===topVoice||v==='Snare')?'':laneName(v))+'</span><div>'+drums.filter(e=>e.voice===v).map(e=>'<i '+(marks[e.rule]||'')+'data-start="'+e.at+'" style="left:'+(e.at-offset)*6.25+'%;opacity:'+Math.min(1,e.gain*20)+'"></i>').join('')+'</div></div>').join('')
  paintBeat(offset,true)
}
// The score and the rule panel share the same audio clock, including pickup time.
let chordPairs,playingPairs, takeInfo,ruleTimes,displayBeat=0,shownStep=-1,lastRow,scoreTimes
function prepareRules(result){
  takeInfo=result
  chordPairs=JSON.parse(data.files[file("chords")]).pairs
  playingPairs=JSON.parse(data.files[file('drums')]).pairs
  ruleTimes={bass:[],chords:[],drums:[],ride:[],snare:[]}
  for(const d of result.drumRules)ruleTimes[d.part==='bossa'?'drums':d.part].push(d)
  for(const d of result.patternStarts||[])if(d.part==='chords'||!selected.walking)ruleTimes[d.part].push(d)
  for(const [part,track] of [['bass',1],['chords',2]]){
    const list=ruleTimes[part]
    if(!list.length){
      // Dedicated Bossa/Walking engines and older Studio hosts expose note-level IDs.
      for(const e of events)if(e.track===track&&e.voice!=='Ghost'&&e.rule!==list.at(-1)?.rule)
        list.push({at:e.at,rule:e.rule})
    }
  }
  for(const list of Object.values(ruleTimes))list.sort((a,b)=>a.at-b.at)
  $('now').hidden=false
}
function focusPart(part){
  if(!part)return
  tab=part
  render()
  $('rules').scrollTop=0
  if(!takeInfo){refresh();return}
  showRules(takeInfo)
  paintBeat(displayBeat,true)
}
function paintBeat(beat,force=false){
  if(!takeInfo||!bars)return
  if(timer&&!force&&!draggingSeek){
    const range=$('seekRange'),prev=range.value
    range.value=beat
    if(range.value!==prev)showProgress()
  }
  displayBeat=beat
  const step=Math.floor(beat*48)
  if(!force&&shownStep===step)return
  shownStep=step
  const t=Math.max(0,Math.min(beat,bars.length*4-.001)),bar=Math.floor(t/4)
  $('drumline').classList.toggle('pickup',beat<0)
  const current={},number=k=>current[k]?.rule?ruleNo(current[k].rule):'—'
  for(const [part,list] of Object.entries(ruleTimes))current[part]=list.findLast(d=>d.at<=t+.00001)??list[0]
  const kit=current.drums
  const pair=kit?.part==='bossa'?playingPairs[kit.rule-1]:null
  const half=pair?Math.floor((t-kit.at)/4):0
  const cp=chordPairs?.[current.chords?.rule-1], chHalf=bar%2
  const tags={
    bass:selected.walking?'Walking':number('bass'),
    chords:number('chords')+(cp?' · '+(chHalf?cp.second:cp.first):''),
    drums:pair?number('drums')+' · '+(half?pair.second:pair.first):current.ride?'R'+number('ride')+' S'+number('snare'):number('drums')
  }
  const filling=current.ride && events.some(e=>e.track===3&&e.rule===-1&&Math.floor(e.at/4)===bar&&Math.floor(e.at)<=t)
  const response=current.ride && events.find(e=>e.track===3&&e.rule<=-5&&Math.floor(e.at)===Math.floor(t))
  if(response)tags.drums='R'+number('ride')+' · '+({'-5':'一拍呼应','-6':'两拍呼应','-7':'镲 + Kick'})[response.rule]
  if(filling)tags.drums='R'+number('ride')+' · 过门'
  if(pair && half && events.some(e=>e.track===3 && (e.rule===-8||e.rule===-9) &&
      Math.floor(e.at/4)===bar && t%4>=(e.rule===-8?3:2)))tags.drums=number('drums')+' · 过门'
  const pos=beat<0?'弱起':(bar+1)+' 小节 · '+(Math.floor(t%4)+1)+(t%1>=.5?'&':' 拍')
  if($('position').textContent!==pos)$('position').textContent=pos
  for(const b of $('tabs').querySelectorAll('b')){
    const tag=tags[b.parentNode.dataset.tab]
    if(b.textContent!==tag)b.textContent=tag
  }
  Array.from($('pulse').children).forEach((el,i)=>el.classList.toggle('on',beat>=0&&i===Math.floor(t%4)))
  let row
  for(const el of $('rules').querySelectorAll('.pattern')){
    const key=el.dataset.kit||tab
    const on=!((filling||response?.rule===-5||response?.rule===-6) && key==='snare') && current[key]?.rule===Number(el.dataset.rule)
    el.classList.toggle('picked',on)
    if(on&&(!row||key==='snare'&&current.snare.at>current.ride.at))row=el
  }
  if($('walkNotes'))row=$('walkNotes').children[bar]
  if(row!==lastRow||force){
    lastRow?.classList.remove('walkActive')
    lastRow=row
    if(row&&$('walkNotes'))row.classList.add('walkActive')
    if(row&&$('follow').checked&&(timer||force)&&!$('rules').contains(document.activeElement)){
      const box=$('rules'),bounds=box.getBoundingClientRect(),r=row.getBoundingClientRect()
      if(r.top<bounds.top||r.bottom>bounds.bottom)box.scrollTop+=r.top-bounds.top-Math.max(0,(bounds.height-r.height)/2)
    }
  }
  for(const lane of $('rules').querySelectorAll('.pattern .lane:not(.pairGrid)')){
    const entry=lane.closest('.pattern')
    const start=current[entry.dataset.kit||tab]?.at
    let time=entry.classList.contains('picked')&&beat>=0?beat-start:-1
    const swing=+lane.dataset.swing
    if(swing>.5&&time>=0){
      const f=time%1
      time=Math.floor(time)+(f<swing?f*.5/swing:.5+(f-swing)*.5/(1-swing))
    }
    for(const item of lane.children){
      const len=+item.style.flexGrow
      item.classList.toggle('stepNow',time>=0&&time<len)
      time-=len
    }
  }
  const grid=beat>=0?row?.querySelectorAll('.pairGrid')[tab==='chords'?chHalf:half]:null
  const cell=grid?.children[Math.floor(t%4*2)]??$('walkNotes')?.children[bar]?.querySelectorAll('span')[Math.floor(t%4)]
  for(const el of $('rules').querySelectorAll('.gridNow,.cellNow'))if(el!==grid&&el!==cell)el.classList.remove('gridNow','cellNow')
  grid?.classList.add('gridNow')
  cell?.classList.add('cellNow')
  for(const el of $('drumline').querySelectorAll('[data-start]')){
    const at=+el.dataset.start
    el.classList.toggle('sounding',el.tagName==='B'?current[el.dataset.part]?.at===at:beat>=0&&t>=at&&t-at<.26)
  }
  $('drumline').style.setProperty('--cursor',(t-pageIndex*16)*6.25+'%')
  for(const track of [0,1,2,4]){
    const hit=scoreTimes[track].findLast(n=>n.at<=beat)
    const next=hit&&beat<hit.end?hit.at:null
    if(scoreTimes[track].lit===next)continue
    scoreTimes[track].lit=next
    if(track===2&&next!=null&&hit.detail)$('score').querySelector('.gripInfo').textContent=hit.detail
    for(const n of scoreTimes[track])n.el?.classList.toggle('playingNote',n.at===next)
  }
}

let loopRender,timer,playRequest=0,renderController
function halt(){
  loopRender?.();loopRender=null
  playRequest++
  $('loopSong').disabled=false
  renderController?.abort()
  renderController=null
  clearInterval(timer);timer=null
  if(!draggingSeek){$('seekRange').value=seekPoint;if(bars)showProgress()}
  $('page').disabled=!bars
  for(const src of sources)src.stop()
  sources.clear()
  buses.convolver?.disconnect()
  if(takeInfo)paintBeat(pageIndex*16,true)
  $('play').textContent='Play'
  resetGhostControls()
}
// Allow the quiet lead-in of a compensated first strike before beat zero.
function pianoLeadIn(){return .08}
const keyboardCache=new Map()
async function renderChords(signal,track=2,take=events){
  const tone=track===2?$('tone').value:'grand'
  if(tone==='synth')return null
  const notes=take.filter(e=>e.track===track&&e.gain>0).map(({at,length,writtenLength,pitch,gain,touchOffset})=>({at,length:tone==='nylon'?(writtenLength??length):length,pitch,gain,touchOffset}))
  if(!notes.length){keyboardCache.delete(track);return null}
  const body=JSON.stringify({notes,melody:track===0,pickup:track===0?pickupBeats(take):0,nylon:tone==='nylon',preroll:pianoLeadIn(),song:selected.song,bpm:selected.bpm,reverb:pianoRoomLevel()})
  const cached=keyboardCache.get(track)
  if(cached?.body===body)return cached.buf
  const res=await fetch('/keyboard',{method:'POST',headers:{'Content-Type':'application/json'},body,signal})
  if(!res.ok)throw Error(tone+' '+res.status)
  const buf=await audio.decodeAudioData(await res.arrayBuffer())
  if(!signal.aborted&&take===events)keyboardCache.set(track,{body,buf})
  return buf
}
function pickupBeats(take=events){
  return Math.max(0,-(take.find(e=>e.track!==4)?.at??0))
}
// Keep keyboard stems independent for solo, gain changes and offline export.
async function keyboardParts(signal,take,levels){
  const parts=await Promise.all([0,2,4].map(async track=>{
    if(levels&&!levels[channels[track]])return null
    const buf=await renderChords(signal,track,take)
    if(!buf)return null
    const at=-pianoLeadIn()-(track===0?pickupBeats(take)*beatSeconds:0)
    return {e:{voice:'Piano',track,gain:1},at,buf}
  }))
  return parts.filter(Boolean)
}
// Equal weight per rhythm section part. Ignore velocity and touch jitter.
function accompaniment(list){
  const parts=[new Set(),new Set(),new Set(),new Set(),new Set()]
  for(const e of list){
    // Compare the written target only, so changing speed or doubling a grace
    // does not count as moving the ornament to another place.
    if(e.graceDelay>0)parts[3].add(Math.round(e.scoreAt*12))
    if(e.ornament==='ghost')parts[4].add(Math.round(e.scoreAt*12))
    if(!e.track||e.tail||e.voice==='Ghost')continue
    parts[e.track===4?1:e.track-1].add([e.voice,e.drumSample,e.at,e.pitch].join('/'))
  }
  return parts
}
function distance(a,b){
  return a.reduce((sum,set,i)=>{
    let same=0
    for(const key of set)if(b[i].has(key))same++
    const n=set.size+b[i].size
    return sum+(n?1-2*same/n:0)
  },0)
}
function takeDistance(a,b){
  return distance(a,b)+distance(a.slice(3),b.slice(3))
}
async function play(_event=null,from=null){
  if(timer||renderController){halt();return}
  wake()
  const request=++playRequest
  renderController=new AbortController()
  $('play').textContent='Loading…'
  let keys=[]
  const take=events
  const ready=Promise.all([loadDrums(take),prepareBass()]).catch(err=>err)
  try{keys=await keyboardParts(renderController.signal,take)}
  catch(err){
    if(request!==playRequest)return
    message('音源加载失败，本次使用原合成钢琴。',true)
  }
  const failure=await ready
  if(request!==playRequest)return
  if(failure instanceof Error){halt();message(failure.message,true);return}
  const signalController=renderController,signal=signalController.signal
  renderController=null
  loopRender=()=>signalController.abort()
  function makeRound(result,variant,keys){
    const live=result.events.filter(e=>!keys.some(k=>k.e.track===e.track))
    const buffers=live.map(e=>activeBank&&e.track===1?null:buffer(e))
    return {result,variant,schedule(at,tail,left=null){
      if(!tail)for(const k of keys){
        const skip=left==null?0:Math.max(0,left*beatSeconds-k.at)
        if(skip<k.buf.duration)sound(k.e,at+k.at+skip,k.buf,audio,buses,skip)
      }
      live.forEach((e,i)=>{
        if((e.tail||0)===tail&&(left==null||e.at>=left-1e-5))sound(e,at+e.at*beatSeconds,buffers[i])
      })
    }}
  }
  score(Math.max(0,Math.floor((from??0)/16)))
  $('page').disabled=true
  let round=makeRound(takeInfo,variation,keys),next=null,loading=false
  const recent=[variation]
  async function prepareNext(){
    loading=true
    try{
      const choices=availableVariants(recent)
      const before=accompaniment(events)
      let best,variant,highest=-1
      for(let i=0;i<3&&choices.length;i++){
        const v=choices.splice(Math.floor(Math.random()*choices.length),1)[0]
        const result=await previewTake(v,false,signal)
        if(result.error)throw Error(result.error)
        const diff=takeDistance(before,accompaniment(result.events))
        if(diff>highest){highest=diff;best=result;variant=v}
      }
      const list=prepareEvents(best)
      const [nextKeys]=await Promise.all([keyboardParts(signal,list),loadDrums(list)])
      if(!signal.aborted)next=makeRound(best,variant,nextKeys)
    }catch(err){
      if(!signal.aborted)message('下一轮准备失败，本轮会自然收尾。'+err.message,true)
    }
  }
  const start=audio.currentTime+.08+pianoLeadIn()-(from??-pickupBeats())*beatSeconds
  synthRoom(audio,buses,!keys.some(k=>k.e.track===2))
  const beats=bars.length*4,cycle=(beats+4)*beatSeconds
  let down=start,lap=1,repeat=null
  let left=from
  round.schedule(down,0,left)
  $('play').textContent='Stop'
  timer=setInterval(()=>{
    let beat=(audio.currentTime-down)/beatSeconds
    if(left!=null&&beat<left)return
    if(repeat===null && !loading && $('loopSong').checked)prepareNext()
    if(repeat===null && beat>=beats-4-.3/beatSeconds){
      repeat=$('loopSong').checked && !!next
      if(!repeat&&$('loopSong').checked)message('下一轮尚未就绪，本轮自然收尾。',true)
      $('loopSong').disabled=true
      round.schedule(down,repeat?2:1,left)
      if(repeat)next.schedule(down+cycle,0)
    }
    if(repeat && beat>=beats+4-pickupBeats()){
      down+=cycle
      left=null
      lap++
      round=next;next=null;loading=false
      variation=round.variant
      usedVariants.add(variation)
      recent.push(variation)
      if(recent.length>8)recent.shift()
      events=round.result.events
      showVariation(events,' · 第 '+lap+' 轮')
      prepareRules(round.result)
      showRules(round.result)
      pageIndex=0
      setupScore(round.result)
      $('page').disabled=true
      repeat=null
      $('loopSong').disabled=false
      beat=(audio.currentTime-down)/beatSeconds
    }
    const page=Math.max(0,Math.floor(beat/16))
    if(page*4<bars.length&&page!==pageIndex)score(page)
    paintBeat(beat)
    if(beat>=beats-4 && repeat===false)$('position').textContent='尾奏 · 吊镲渐强'
    else if(beat>=beats && repeat)$('position').textContent='过门 · 第 '+(lap+1)+' 轮'
    if(beat>=beats && !sources.size)halt()
  },40)
}



function resetGhostControls(){
  const first=events.find(e=>e.voice==='Ghost')
  $('ghostPanel').hidden=!selected.walking
  $('ghostOnly').disabled=$('ghostAB').disabled=!first||$('play').disabled
  $('ghostOnly').textContent='单听闷音'
  $('ghostAB').textContent='贝斯对比'
  $('ghostInfo').textContent=first?'首次在第 '+(1+Math.floor(first.at/4))+' 小节第 '+(1+Math.floor(first.at%4))+' 拍后。对比先无闷音，再加闷音。':'此版本没有闷音。'
}
async function auditionGhost(compare){
  const btn=$(compare?'ghostAB':'ghostOnly')
  const stopping=btn.textContent==='停止'
  halt()
  if(stopping)return
  const hits=events.filter(e=>e.voice==='Ghost')
  if(!hits.length)return
  if(muted('bass')){$('solo').value='bass';$('solo').onchange()}
  wake()
  const request=++playRequest
  renderController=new AbortController()
  $('play').textContent='Loading…'
  await prepareBass()
  if(request!==playRequest)return
  renderController=null
  const start=audio.currentTime+.08
  btn.textContent='停止'
  $('play').textContent='Stop'
  const begin=Math.floor(hits[0].at/4)*4
  const gap=4*beatSeconds+.36
  if(compare){
    score(begin/16|0)
    $('page').disabled=true
    for(const e of events.filter(e=>e.track===1&&e.at>=begin&&e.at<begin+4)){
      const when=start+(e.at-begin)*beatSeconds
      if(e.voice!=='Ghost')sound(e,when)
      sound(e,when+gap)
    }
  }else{
    for(let i=0;i<3;i++)sound(hits[i%hits.length],start+.62*i)
  }
  const update=()=>{
    const t=audio.currentTime-start
    $('ghostInfo').textContent=compare?'第 '+(begin/4+1)+' 小节 · '+(t<gap?'第一遍，关闭闷音':'第二遍，加入闷音'):'闷音单听 · '+Math.min(3,1+Math.floor(Math.max(0,t)/.62))+' / 3'
    if(!sources.size)halt()
  }
  timer=setInterval(update,40)
  update()
}

async function exportMp3(){
  const button=$('exportMp3'),status=$('exportStatus')
  if(button.disabled)return
  const levels=Object.fromEntries(channels.map(k=>[k,muted(k)?0:Number($(k+'Level').value)/100]))
  if(!Object.values(levels).some(Boolean)){
    status.textContent='当前声部全部静音，请先调高音量。'
    return
  }
  const solo=$('solo').value?' - '+$('solo').value:''
  const filename=$('song').selectedOptions[0].textContent+' - VAR '+String(variation).padStart(2,'0')+solo+'.mp3'
  const request=serial
  button.disabled=true
  document.body.inert=true
  const controller=new AbortController()
  try{
    wake()
    status.textContent='正在准备当前音色…'
    const take=events.filter(e=>e.tail!==2)
    const [keys]=await Promise.all([
      keyboardParts(controller.signal,take,levels),
      levels.drums?loadDrums(take):null,levels.bass?prepareBass():null
    ])
    const chords=keys.some(k=>k.e.track===2)
    if(serial!==request)throw Error('曲目已变化，请重新导出。')
    const rate=48000,start=pianoLeadIn()+pickupBeats()*beatSeconds
    const live=take.filter(e=>levels[channels[e.track]]&&!keys.some(k=>k.e.track===e.track))
    const parts=live.map(e=>({e,at:start+e.at*beatSeconds,
      buf:activeBank&&e.track===1?null:buffer(e)}))
    for(const k of keys)parts.push({...k,at:start+k.at})
    let end=start+bars.length*4*beatSeconds
    for(const {e,at,buf} of parts)end=Math.max(end,at+(buf?.duration??(e.length*beatSeconds+.16)))
    if(!chords&&levels.chords&&pianoRoomLevel())end+=1.25
    if(Object.values(stripState).some(f=>f.room))end+=1.6
    const ctx=new OfflineAudioContext(2,Math.ceil(end*rate),rate)
    const mix={},out=ctx.createGain()
    out.gain.value=master.gain.value
    out.connect(ctx.destination)
    for(const key of channels){
      mix[key]=ctx.createGain()
      mix[key].gain.value=levels[key]
      connectChannel(ctx,key,mix[key],out)
    }
    connectDrums(ctx,mix)
    mix.ghost=ctx.createGain()
    mix.ghost.gain.value=Number($('ghostLevel').value)/100
    mix.ghost.connect(mix.bass)
    synthRoom(ctx,mix,!chords)
    for(const {e,at,buf} of parts)sound(e,at,buf,ctx,mix)
    status.textContent='正在混音并编码 MP3…'
    const rendered=await ctx.startRendering()
    const left=rendered.getChannelData(0),right=rendered.getChannelData(1)
    let peak=0
    for(let i=0;i<left.length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
    if(!peak)throw Error('混音没有声音，请检查推子和独听设置。')
    // One common attenuation only when necessary. Never normalize individual tracks.
    const scale=Math.min(1,.89/peak),pcm=new Float32Array(left.length*2)
    for(let i=0;i<left.length;i++){
      pcm[2*i]=left[i]*scale
      pcm[2*i+1]=right[i]*scale
    }
    const blob=await new Promise((resolve,reject)=>{
      const worker=new Worker('encoder.js')
      worker.onmessage=e=>{worker.terminate();resolve(e.data)}
      worker.onerror=()=>{worker.terminate();reject(Error('MP3 编码失败'))}
      worker.postMessage(pcm,[pcm.buffer])
    })
    if(!blob.size||blob.type!=='audio/mpeg')throw Error('未收到有效 MP3 文件。')
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob)
    link.download=filename
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    status.textContent='已生成 '+filename+' · 320 kbps'+(scale<1?' · 已等比例降低峰值':'')
  }catch(err){
    status.textContent='导出失败 · '+err.message
  }finally{
    controller.abort()
    document.body.inert=false
    button.disabled=$('play').disabled
    applyWalkUpdate()
  }
}
