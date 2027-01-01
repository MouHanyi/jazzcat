'use strict'
const $=id=>document.getElementById(id)
const labels={bass:'贝斯',chords:'钢琴',drums:'鼓组',fv:'和弦排列'}
let data,original,events=[],tab='bass',variation=Math.floor(Math.random()*100),serial=0,timeout
const selected={bpm:0,song:0,walking:true,bass:0,chords:0,drums:0,fv:7}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
function autoFile(){
  const style=JSON.parse(data.files[file('chords')])
  return (style.voicingName&&style.voicingName!=='auto'?style.voicingName:style.voicingType==='closed'?'Closed-High':'Open-Low')+'.json'
}
const file=k=>k==='fv'&&selected.fv===data.auto?autoFile():data[k][selected[k]]+'.json'
const fields=[]
function input(obj,key,kind='number',cls='',choices){
  const id=fields.push({obj,key,kind})-1
  const attr=' data-field="'+id+'" class="'+cls+'" '
  const value=obj[key]
  if(choices)return '<select'+attr+'>'+choices.map(x=>'<option value="'+esc(x)+'" '+(x===value?'selected':'')+'>'+(x==='auto'?'跟随排列倾向':esc(x))+'</option>').join('')+'</select>'
  if(kind==='toggle')return '<select'+attr+'>'+[1,0].map(x=>'<option value="'+x+'" '+(x===value?'selected':'')+'>'+(x?'on':'off')+'</option>').join('')+'</select>'
  return '<input'+attr+' type="'+(kind==='steps'?'text':kind)+'" value="'+esc(kind==='steps'?formatSteps(value):value)+'" step="any" spellcheck="false">'
}
function formatSteps(steps){
  let velocity=127
  return steps.map(s=>{
    const v=velocity===s.velocity?'':'V'+s.velocity+' '
    velocity=s.velocity
    return v+(s.action.length>1?'('+['X',s.action.slice(1),s.duration,s.direction].filter(Boolean).join(' ')+')':s.action+s.duration)
  }).join(' ')
}
function parseSteps(text){
  let velocity=127
  const steps=[]
  for(const t of text.match(/\(X [^)]*\)|\S+/g)||[]){
    if(/^V\d+$/.test(t)){velocity=Number(t.slice(1));continue}
    const m=/^\(X ([b#]?\d+) (\S+?)(?: ([UD]))?\s*\)$/.exec(t)
    const step={action:m?'X'+m[1]:t[0],duration:m?m[2]:t.slice(1),velocity}
    if(m?.[3])step.direction=m[3]
    steps.push(step)
  }
  return steps
}
function duration(s){
  return s.split('+').reduce((a,t)=>{
    const [d,n]=t.replace('.','').split('/').map(Number)
    return a+4/d*(n?(n-1)/n:1)*(t.includes('.')?1.5:1)
  },0)
}
function lane(rule){
  let v=1
  return (rule.match(/\(X [^)]*\)|\S+/g)||[]).map(t=>{
    if(t[0]==='V'){v=Number(t.slice(1))/127;return ''}
    const x=t[0]==='('?t.slice(1,-1).split(/\s+/):null
    const symbol=x?'X'+x[1]:t[0]
    const width=duration(x?x[2]:t.slice(1))
    return '<span class="'+esc(symbol)+'" title="'+esc(t)+'" style="opacity:'+(0.45+v*.55)+';flex:'+width+'">'+esc(symbol)+'</span>'
  }).join('')
}
function slider(obj,key,label,max=150,unit='%',step=1,group=false){
  const id=fields.push({obj,key,kind:'number',group})-1
  return '<label class="intensity"><span>'+esc(label)+'</span><input type="range" min="0" max="'+max+'" step="'+step+'" value="'+obj[key]+'" data-unit="'+unit+'" data-field="'+id+'"><output>'+obj[key]+unit+'</output></label>'
}
function drumPanel(style){
  const brush=style.top==='Brush'
  const partRows=(key,title)=>{
    let html='<div class="entry head"><span class="content">'+title+'</span><span class="weight">权重</span><span class="prob">基础概率</span></div>'
    style[key].forEach((rule,i)=>{
      const len=rule.steps.reduce((n,x)=>n+duration(x.duration),0)
      const code=(key==='ride'?'R':'S')+ruleNo(i+1)
      const body=slider(rule,'intensity',len+' 拍力度')+input(rule,'steps','steps','raw')+'<div class="lane">'+lane(formatSteps(rule.steps))+'</div>'
      html+='<div class="entry pattern" data-kit="'+key+'" data-index="'+i+'"><span class="num">'+code+'</span><div class="content">'+body+'</div>'+input(rule,'weight','number','weight')+'<span class="prob">…</span></div>'
    })
    return html
  }
  return stylePanel(style)+'<div class="hint">每 8 小节首拍点吊镲。轻拂沿用 Ride 节奏，刷击沿用军鼓节奏。R 表示休止。</div>'+
    '<div class="entry"><div class="content">'+slider(style,'hatIntensity','Hat · 2、4 拍 ×1.30')+
    slider(style,'kickIntensity','Kick · 第 4 拍反拍')+'<label>底鼓概率 (0–1) '+input(style,'kickChance')+'</label></div></div>'+
    (style.snareGhostChance!=null?'<div class="entry"><div class="content"><strong>军鼓 · 每小节至少一击</strong>'+
      slider(style,'snareGhostChance','空反拍加鬼音概率',100)+slider(style,'snareGhostIntensity','反拍鬼音力度')+
      '<div class="hint">蓝色为反拍补击，紫色为轻鬼音，每小节最多额外两记。关闭鬼音仍保留补击。</div></div></div>':'')+
    (style.responseIntensity!=null?'<div class="entry"><div class="content"><strong>短和弦呼应</strong>'+
      slider(style,'responseIntensity','呼应与收尾力度')+'<div class="hint">橙红色标记为一拍、两拍和弦的呼应。连续短和弦逐渐加强，换到长和弦时吊镲和底鼓齐奏。调到 0 关闭。</div></div></div>':'')+
    (style.shortFills?'<div class="entry"><div class="content"><strong>过门 · 三连音</strong>'+
      slider(style,'fill4','第 4 小节末 · 1 拍概率',100)+slider(style,'fill8','第 8 小节末 · 2 拍概率',100)+
      slider(style,'fillIntensity','过门力度')+'<div class="hint">每 8 小节循环，最后一小节不加过门。绿色标记军鼓、通鼓过门和下一小节首拍底鼓。过门期间保持'+(brush?'轻拂':'Ride')+'，不加吊镲。</div></div></div>':'')+
    partRows('ride',brush?'Brush · 军鼓轻拂':'Ride · 叮叮镲')+partRows('snare',brush?'Brush · 鼓刷敲击':'Snare · 军鼓')
}
function bossaDrumPanel(kit){
  const guitar=$('tone').value==='nylon'
  const piano=kit.subChance!=null&&(guitar||selected.fv===data.auto)
  const controls=piano?'<div class="entry"><div class="content"><b>Drop 2 · 顶声部随抽取变化，宽距轻补七音（减七、半减七保留根音）</b>'+slider(kit,'subChance','三全音代理',100)+slider(kit,'touchMs','触键错开',20,' ms')+slider(kit,'touchPercent','力度偏差 ±',20)+'</div></div>':''
  let html=tab==='chords'?stylePanel(kit)+controls+'<div class="hint">每两小节抽一次。上排 A，下排 B，格号 1–8 对应 1、1&、2、2&、3、3&、4、4&。点击调整起音。A 排 4& 提前进入 B。选择「跟随风格」后，重新抽取会改变顶声部走向、扩展音和 Drop 2 排列。伴奏踏板选「换和弦时换踏板」时，按新和弦实际落键时间换踏板。减七和半减七不加九音。普通属七的变化音按同声部半音解决。</div><div class="entry head"><span class="content">和弦 · 两小节</span><span class="weight">权重</span><span class="prob">概率</span></div>':'<div class="hint">每两小节抽取一次。每格一个八分音符，点击格子调整边击或刷击。每 8 小节首拍点吊镲。脚踩镲在 2、4 拍，底鼓在 1、2&、3、4&。</div>'+
    '<div class="entry"><div class="content"><b>'+(kit.top==='Brush'?'Brush · 军鼓轻拂与刷击':'Ride · 叮叮镲与边击')+'</b>'+
    slider(kit,'topIntensity',kit.top==='Brush'?'轻拂':'连续八分')+slider(kit,'rimIntensity',kit.top==='Brush'?'刷击':'边击')+slider(kit,'hatIntensity','脚踩镲 ×1.30')+slider(kit,'kickIntensity','底鼓')+'</div></div>'+
    (kit.shortFills?'<div class="entry"><div class="content"><strong>Bossa Nova · 句尾过门</strong>'+
      slider(kit,'fill4','第 4 小节末 · 1 拍概率',100)+slider(kit,'fill8','第 8 小节末 · 2 拍概率',100)+
      slider(kit,'fillIntensity','过门力度')+'<div class="hint">绿色标记过门。每 8 小节循环，只替换句尾的边击或刷击，保留上声部与脚部节奏。最后一小节不加过门。力度设为 0 可关闭。</div></div></div>':'')+
    '<div class="entry head"><span class="content">'+(kit.top==='Brush'?'刷击':'边击')+' · 两小节</span><span class="weight">权重</span><span class="prob">概率</span></div>'
  const grid=(p,i,key)=>'<div class="lane pairGrid">'+Array.from({length:8},(_,j)=>{
    const on=p[key].includes(String(j+1))
    return '<button type="button" aria-pressed="'+on+'" data-pair="'+i+'" data-bar="'+key+'" data-cell="'+(j+1)+'">'+(j+1)+'</button>'
  }).join('')+'</div>'
  kit.pairs.forEach((p,i)=>{
    html+='<div class="entry pattern"><span class="num">'+ruleNo(i+1)+'</span><div class="content"><b>'+esc(p.name)+'　'+esc(p.first)+' + '+esc(p.second)+'</b>'+
      grid(p,i,'first')+grid(p,i,'second')+slider(p,'intensity','组合力度')+'</div>'+input(p,'weight','number','weight')+'<span class="prob">…</span></div>'
  })
  return html
}
function patterns(style){
  if((tab==='drums'||tab==='chords')&&style.pairs)return bossaDrumPanel(style)
  if(tab==='drums'&&style.splitKit)return drumPanel(style)
  let html='<div class="entry head"><span class="num">#</span><span class="content">节奏规则　·　色块长度代表时值</span><span class="weight">权重</span><span class="prob">组内概率</span></div>'
  style[tab==='chords'?'piano':tab].forEach((rule,i)=>{
    let lines=slider(rule,'intensity','规则力度')
    for(const track of rule.tracks){
      if(track.part)lines+=slider(track,'intensity',track.part)
      lines+=input(track,'steps','steps','raw')+'<div class="lane">'+lane(formatSteps(track.steps))+'</div>'
    }
    if(rule.push)lines+='提前 '+input(rule,'push','text')
    html+='<div class="entry pattern"><span class="num">'+String(i+1).padStart(2,'0')+'</span><div class="content">'+lines+'</div>'+input(rule,'weight','number','weight')+'<span class="prob">…</span></div>'
  })
  if(tab==='drums'&&style.rideContinuity!=null){
    const hint='<div class="hint">相邻完整小节有 '+Math.round(style.rideContinuity*100)+'% 概率沿用前一小节 Ride 的反拍位置，再从同类规则中按权重抽取。两拍和一拍独立抽取。延续概率填 0–1。</div>'
    return stylePanel(style)+hint+html.replace('组内概率','基础概率')
  }
  if(tab==='chords'&&style.pianoExpression!=null&&$('tone').value!=='nylon'){
    html='<div class="entry"><div class="content"><strong>Swing 钢琴触键</strong>'+
      slider(style,'pianoExpression','演奏表情',100)+slider(style,'touchMs','最大触键跨度',20,' ms')+
      slider(style,'pianoSpace','整小节留白概率',100)+
      '<div class="hint">表情控制强弱、声部重音、触键跨度和松键时间。留白只在旋律或军鼓繁忙的小节抽取。两项百分比归零可对照原版。</div></div></div>'+html
  }
  return stylePanel(style)+html
}
const styleLabels={name:'风格名称',comments:'注释',bassLow:'贝斯最低音',bassHigh:'贝斯最高音',bassBase:'贝斯起始参考音',swing:'贝斯 Swing',compSwing:'钢琴与鼓 Swing',drumSwing:'鼓组 Swing',rideContinuity:'Ride 延续概率',chordLow:'和弦最低音',chordHigh:'和弦最高音',voicingType:'排列倾向',voicingName:'默认排列'}
function stylePanel(style){
  let panel=''
  const relevant={
    bass:['bassLow','bassHigh','bassBase','swing'],
    drums:[style.drumSwing?'drumSwing':'compSwing','rideContinuity'],
    chords:['compSwing','chordLow','chordHigh','voicingType','voicingName']
  }
  for(let [key,label] of Object.entries(styleLabels)){
    if(!relevant[tab].includes(key))continue
    if(!(key in style))continue
    if(style.pianoOnly&&key==='compSwing')label='钢琴 Swing'
    if(key==='compSwing'&&style.drumSwing)label='钢琴 Swing'
    const choices=key==='voicingType'?['open','closed']:key==='voicingName'?['auto',...data.fv]:null
    panel+='<label><span>'+label+'</span>'+input(style,key,typeof style[key]==='number'?'number':'text','',choices)+'</label>'
  }
  const tip=tab==='drums'?'':'<div>c 为中央 C，+ / − 升降八度，例如 g--、d-。</div>'
  return '<details class="stylePanel"><summary>'+labels[tab]+'参数</summary><div class="fv">'+panel+'</div>'+tip+'</details>'
}
function ranges(){
  const pitch=n=>['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'][n%12]+(Math.floor(n/12)-1)
  $('ranges').innerHTML=['LH','RH'].map((h,i)=>{
    const read=k=>Number(document.querySelector('[data-range="'+h+'-'+k+'-limit"] input').value)
    const lo=read('lower'),hi=read('upper')
    if(lo<24||hi>96||lo>hi)return ''
    return '<div>'+(i?'右手':'左手')+'　'+pitch(lo)+' – '+pitch(hi)+'</div><div class="range"><div style="margin-left:'+(lo-24)*100/73+'%;width:'+(hi-lo+1)*100/73+'%"></div></div>'
  }).join('')
}
const titles={'pref-motion':'移动方向与半音数','pref-motion-range':'移动容差','color-priority':'色彩音优先级','max-priority':'最高优先级','priority-multiplier':'优先级系数','repeat-multiplier':'重复音惩罚','half-step-reducer':'半音间距惩罚','full-step-reducer':'全音间距惩罚','invert-9th':'避免小九度','voice-all':'尽量覆盖全部音级','lower-limit':'音域下限','upper-limit':'音域上限',spread:'最大跨度','min-notes':'最少音数','max-notes':'最多音数','left-min-interval':'左手最小音程','right-min-interval':'右手最小音程','prev-voicing-multiplier':'同音偏好','half-step-multiplier':'半音偏好','full-step-multiplier':'全音偏好',rootless:'省略根音'}
function voicing(doc){
  let active=slider(doc,'intensity','排列力度')
  for(const setting of doc.settings){
    const key=setting.key
    const kind=['invert-9th','voice-all','rootless'].includes(key)?'toggle':'number'
    const hand=key.startsWith('LH-')?'左手':key.startsWith('RH-')?'右手':''
    const label=titles[hand?key.slice(3):key]
    const body='<label data-range="'+esc(key)+'"><span>'+esc(label?hand+label:key)+'</span>'+input(setting,'value',kind)+'</label>'
    active+=body
  }
  return '<div class="hint">音高用 MIDI 编号表示，中央 C = 60。跨度和音程以半音为单位。<div id="ranges"></div></div><div class="fv">'+active+'</div>'
}
function bossaPanel(doc){
  const controls=(name,obj,keys=Object.keys(obj))=>'<details class="stylePanel"><summary>'+esc(name)+'</summary><div class="fv">'+
    keys.map(k=>'<label><span>'+esc(k)+'</span>'+input(obj,k)+'</label>').join('')+'</div></details>'
  let html='<div class="hint">四拍和弦 · 1 根音，2& 重复根音，3 拍五音距下个根音 2–4 个半音时，4& 必弹同向经过音 X，否则重复五音。两拍和弦的反拍单独抽取。</div>'
  html+=controls('演奏参数 · 趋近概率仅用于两拍和弦（0–1）',doc,['基础力度','时值比例','换根趋近概率','下行趋近概率'])+controls('音域与跳进 · MIDI / 半音',doc.演奏限制)
  for(const [key,obj] of Object.entries(doc.反拍))
    html+=controls('两拍和弦 · '+key+'落音权重',obj)
  for(const key of ['四拍和弦','两拍和弦','一拍和弦']){
    html+='<div class="entry head"><span class="content">'+key+'</span><span class="weight">权重</span><span class="prob">组内概率</span></div>'
    for(const p of doc[key].音型){
      const locked=key==='四拍和弦'&&p.steps.length!==4
      html+='<div '+(locked?'hidden ':'')+'class="entry pattern"><span class="num">'+ruleNo(p.编号)+'</span><div class="content">'+slider(p,'intensity','规则力度')+input(p,'steps','steps','raw')+'<div class="lane">'+lane(formatSteps(p.steps))+'</div></div>'+input(p,'权重','number','weight')+'<span class="prob">…</span></div>'
    }
  }
  return html
}
const presets=[
  ['Swing Jazz',true,0,0,0,7],
  ['Bossa Nova',false,2,2,2,7]
].map(([label,walking,bass,chords,drums,fv])=>({label,parts:{walking,bass,chords,drums,fv}}))
let restartStyle=false
function markPreset(){
  const active=presets.findIndex(p=>p.parts.chords===selected.chords)
  for(const b of $('styleButtons').children)b.setAttribute('aria-pressed',+b.dataset.preset===active)
  $('customStyle').querySelector('summary').textContent=active<0?'自定义':'分声部'
}
function initPresets(){
  for(const [i,p] of presets.entries()){
    const b=document.createElement('button')
    b.textContent=p.label
    b.dataset.preset=i
    b.onclick=()=>{
      $('customStyle').open=false
      if(b.getAttribute('aria-pressed')==='true')return
      const resume=restartStyle||!!renderController||!!timer
      Object.assign(selected,p.parts)
      render()
      refresh(resume)
    }
    $('styleButtons').append(b)
  }
  document.addEventListener('click',e=>{if(!$('customStyle').contains(e.target))$('customStyle').open=false})
  document.addEventListener('keydown',e=>{if(e.key==='Escape')$('customStyle').open=false})
}
let lastComp,previousTone='grand',bossaTone='nylon'
function jazzDrumMode(){
  const name=file('drums')
  if(!['swing.json','bossaDrums.json'].includes(name))return null
  return JSON.parse(data.files[name]).top||'Ride'
}
function render(){
  const mode=jazzDrumMode()
  $('drumMode').hidden=!mode
  for(const btn of $('drumMode').children)btn.setAttribute('aria-pressed',mode===btn.dataset.mode)
  const selector=$('tone'),bossa=data.chords[selected.chords]==='bossaPairs'
  selector.querySelector('[value="nylon"]').hidden=!data.nylon
  if(lastComp!==bossa){
    selector.value=bossa&&data.nylon?bossaTone:previousTone
    lastComp=bossa
  }
  const nylon=selector.value==='nylon'
  const duo=nylon&&bossa
  $('arpStrip').hidden=!duo
  $('solo').querySelector('[value="arp"]').hidden=!duo
  if(!duo && $('solo').value==='arp'){$('solo').value='';$('solo').onchange()}
  labels.chords=nylon?'木吉他':'钢琴'
  document.querySelector('label[for="chordsLevel"]').textContent=nylon?'木吉他':'伴奏钢琴'
  $('solo').querySelector('[value="chords"]').textContent=nylon?'木吉他':'伴奏钢琴'
  markPreset()
  $('walkWave').hidden=tab!=='bass'||!selected.walking
  fields.length=0
  const name=file(tab),doc=JSON.parse(data.files[name])
  $('tabs').innerHTML=Object.entries(labels).map(([k,l])=>'<button data-tab="'+k+'" class="'+(tab===k?'active':'')+'">'+l+(k==='fv'?'':'<b></b>')+'</button>').join('')
  $('settings').innerHTML='<b>'+labels[tab]+' · 演奏参数</b><button id="reset">还原参数</button>'
  $('reset').onclick=()=>{data.files[name]=original[name];render();refresh()}
  $('rules').innerHTML=tab==='fv'&&nylon?'<div class="hint">标准调弦 E A D G B E。自动比较 0–5 品变调夹位置，整首固定。左手 1–4 分别为食指、中指、无名指、小指，○ 表示空弦，× 表示不弹。吉他使用独立指法库。</div>':tab==='fv'?voicing(doc):name==='bossanova.json'?bossaPanel(doc):patterns(doc)
  for(const btn of $('rules').querySelectorAll('[data-pair]'))btn.onclick=()=>{
    const {pair,bar,cell}=btn.dataset
    const p=doc.pairs[pair],old=p[bar]
    const next=old.includes(cell)?old.replace(cell,''):[...old,cell].sort().join('')
    if(!next)return message('每小节至少保留一个起音。',true)
    p[bar]=next
    data.files[name]=JSON.stringify(doc,null,2)+'\n'
    const scroll=$('rules').scrollTop
    render();$('rules').scrollTop=scroll;refresh()
  }
  if(tab==='bass'&&selected.walking){
    $('settings').innerHTML='<b>Double bass · Walking</b><a href="/patterns.html?song='+selected.song+'&profile='+profileId+'" target="_blank" rel="noopener">音型与力度 ↗</a>'
    $('rules').innerHTML='<div class="hint">换和弦落根音。下表为实际音高，总谱高记八度。</div><div id="walkNotes"></div>'
  }
  if(nylon&&tab==='chords'&&doc.pairs){
    const title=$('rules').querySelector('.entry .content b')
    if(title)title.textContent='吉他 · 3–4 弦指弹，省略根音'
    $('rules').querySelector('.hint').textContent='每两小节抽取一次。A 排 4& 提前进入 B。钢琴每小节第一拍齐奏一次开放和弦，触键错开与力度偏差可调。左手优先保留同弦同品，六线谱从上到下为 1–6 弦。'
  }
  if(tab==='fv'&&!nylon)ranges()
  const partNames={bass:['Swing Jazz',null,'Bossa Nova'],fv:data.fv}
  window.dispatchEvent(new CustomEvent('instrumentchange',{detail:{nylon:duo,tab}}))
  $('mix').replaceChildren()
  for(const [k,title] of Object.entries(labels)){
    if(!partNames[k]||k==='bass'&&selected.bass===2)continue
    const label=document.createElement('label'),select=document.createElement('select')
    label.textContent=title
    select.dataset.part=k
    label.htmlFor=select.id='part-'+k
    if(k==='fv'&&nylon){
      select.add(new Option('吉他 · 就近手位',String(selected.fv)))
      select.disabled=true
      $('mix').append(label,select)
      continue
    }
    if(k==='bass')select.add(new Option('Walking · Studio','walk'))
    if(k==='fv')select.add(new Option('跟随风格',data.auto))
    partNames[k].slice(0,k==="bass"?1:data[k].length).forEach((name,i)=>select.add(new Option(name,i)))
    select.value=k==='bass'&&selected.walking?'walk':String(selected[k])
    $('mix').append(label,select)
  }
  document.querySelector('.range-warning').textContent=selected.walking?'贝斯谱高记八度':'红色表示贝斯实际音高高于 E2'
  const perf=JSON.parse(data.files['Performance.json'])
  perf.vibesDynamics??=0
  perf.melodySwing??=0
  perf.melodySyncopation??=0
  perf.melodyGrace??=0
  perf.melodyGhost??=0
  renderDrumLevels(perf)
  if(perf.version!==2)throw Error('请重启 ninelives.exe 加载新版踏板配置')
  function pedal(key,label){
    if(key==='pianoPedal' && data.chords[selected.chords].startsWith('swing'))
      return '<label class="pedal">伴奏踏板<select disabled><option>关闭（Swing）</option></select></label>'
    const id=fields.push({obj:perf,key,kind:'text',group:true})-1
    const modes={off:'关闭',chord:'换和弦时换踏板',bar:'每小节换踏板',hold:'全程踩住'}
    return '<label class="pedal">'+label+'<select data-field="'+id+'">'+Object.entries(modes).map(([mode,title])=>
      '<option value="'+mode+'" '+(perf[key]===mode?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'
  }
  function swingControls(){
    if(!data.chords[selected.chords].startsWith('swing'))return ''
    const id=fields.push({obj:perf,key:'melodySyncopation',kind:'number',group:true})-1
    return '<label class="pedal">旋律切分<select id="melodySyncopation" data-field="'+id+'">'+
      '<option value="0">保留原谱落点</option><option value="1" '+(perf.melodySyncopation===1?'selected':'')+'>跨小节提前 + 去附点</option>'+
      '<option value="2" '+(perf.melodySyncopation===2?'selected':'')+'>第 4 拍长音移至 4&amp; + 去附点</option></select></label>'+
      slider(perf,'melodySwing','旋律 Swing',100,'%',1,true)+
      slider(perf,'melodyGrace','倚音密度',300,'%',1,true)+
      slider(perf,'melodyGhost','旋律鬼音密度',300,'%',1,true)+
      '<small>0% 关闭 · 超过 100% 允许更密集的落点。鬼音仅用和弦内的下方三度。</small>'
  }
  $('roomDrums')?.remove()
  $('performance').innerHTML=(nylon&&!duo?'':pedal('pianoPedal','伴奏踏板'))+pedal('vibesPedal','旋律踏板')+
    slider(perf,'pianoReverb',nylon?'吉他与钢琴混响':'钢琴混响',100,'%',1,true)+('<div id="roomDrums">'+slider(perf,'drumReverb','鼓组混响',100,'%',1,true)+'</div>')+slider(perf,'melodyIntensity','旋律力度',150,'%',1,true)+
    slider(perf,'vibesDynamics','旋律力度变化',150,'%',1,true)+
    swingControls()+
    '<button id="resetPerf">还原演奏参数</button>'
  $('drumPanel').prepend($('roomDrums'))
  if($('inspector').open)mountTech($('inspector').dataset.part)
  $('resetPerf').onclick=()=>{data.files['Performance.json']=original['Performance.json'];render();refresh()}
  for(const el of document.querySelectorAll('[data-field]')){
    el.oninput=()=>{
      const f=fields[el.dataset.field]
      f.obj[f.key]=f.kind==='steps'?parseSteps(el.value):f.kind==='text'?el.value:Number(el.value)
      if(el.type==='range')el.nextElementSibling.value=el.value+el.dataset.unit
      data.files[f.group?'Performance.json':name]=JSON.stringify(f.group?perf:doc,null,2)+'\n'
      if(el.classList.contains('raw'))el.nextElementSibling.innerHTML=lane(el.value)
      if(tab==='fv'&&!nylon)ranges()
      refresh(!!timer||!!renderController||restartStyle)
    }
  }
}
function showRules(result){
    const style=JSON.parse(data.files[file(tab)])
    const swing=tab==='bass'?style.swing:tab==='drums'?style.drumSwing||style.compSwing:style.compSwing
    for(const lane of $('rules').querySelectorAll('.lane'))lane.dataset.swing=swing||.5
    if($('walkNotes')){
      const line=events.filter(e=>e.track===1&&e.voice!=='Ghost')
      const name=p=>'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' ')[p%12]+(Math.floor(p/12)-1)
      const cells=Array.from({length:result.bars.length*4},()=>[])
      line.forEach((e,i)=>{
        const d=e.pitch-line[i-1]?.pitch
        cells[Math.floor(e.at)].push((d>0?'↑ ':d<0?'↓ ':'')+name(e.pitch))
      })
      const end=line.at(-1)
      if(end?.length>=2){
        for(let t=Math.floor(end.at)+1;t<cells.length;t++)cells[t].push(t%4===0?name(end.pitch)+' 延音':'延')
      }
      for(const g of result.ghosts||[])cells[Math.floor(g.at)].push('<em class="ghostMark">× 闷音</em>')
      renderWave(result,line)
      $('walkNotes').innerHTML=result.bars.map((b,i)=>'<div><small>'+(i+1)+'</small><b>'+esc(b.join(' / '))+'</b>'+cells.slice(i*4,i*4+4).map((cell,j)=>
        '<span class="'+(!j||(result.changes?.[i]?.includes(j)??(j===2&&b.length===2))?'anchor':'')+'">'+(cell.join('<br>')||'—')+'</span>'
      ).join('')+'</div>').join('')
    }
    if(!result.bars)throw Error('请重新启动 ninelives 以试听全曲。')
    document.querySelectorAll('.pattern').forEach((el,i)=>{
      const key=el.dataset.kit||tab
      if(el.dataset.index!=null)i=Number(el.dataset.index)
      const chance=result.stats[key]?.[i]||0
      el.classList.toggle('off',!chance)
      el.dataset.rule=i+1
      const group=result.groups[key][i]
      const prob=el.querySelector('.prob')
      prob.textContent=chance?(100*chance).toFixed(1)+'%':group===0?'不匹配':'已停用'
      if(group){
        const label=document.createElement('div')
        label.textContent=group===8?'2 小节':group+' 拍'
        prob.prepend(label)
      }
    })
}
function dirty(){return Object.keys(original).filter(k=>original[k]!==data.files[k])}
function message(s,error=false){
  if(error&&/\.json|\.exe|JSON|[\\\/]|TypeError|undefined/i.test(s))s='无法应用当前设置，请检查演奏参数。'
  $('message').textContent=s
  $('message').className=error?'error':''
}
const usedVariants=new Set([variation])
function availableVariants(recent=[]){
  const all=Array.from({length:100},(_,i)=>i).filter(i=>i!==variation&&!recent.includes(i))
  const fresh=all.filter(i=>!usedVariants.has(i))
  if(fresh.length)return fresh
  usedVariants.clear()
  usedVariants.add(variation)
  return all
}
function showVariation(list,suffix=''){
  const count=k=>list.filter(e=>e.ornament===k).length
  const detail=data.chords[selected.chords].startsWith('swing')?' · 倚音 '+count('grace')+' 音 · 鬼音 '+count('ghost')+' 音':''
  $('take').textContent='VARIATION　'+String(variation).padStart(2,'0')+detail+suffix
}
function refresh(resume=false,roll=false){
  $('seekBar').disabled=true
  restartStyle=resume===true
  takeInfo=null
  $('now').hidden=true
  for(const badge of $('tabs').querySelectorAll('b'))badge.textContent=''
  halt()
  const id=++serial
  clearTimeout(timeout)
  $('save').disabled=$('play').disabled=$('exportMp3').disabled=true
  $('ghostOnly').disabled=$('ghostAB').disabled=true
  $('take').textContent='VARIATION　'+String(variation).padStart(2,'0')
  $('status').textContent=profileId
  timeout=setTimeout(()=>request(id,false,roll),150)
}
async function previewTake(variant,save,signal){
    const res=await fetch('/preview',{method:'POST',headers:{'Content-Type':'application/json'},signal,body:JSON.stringify({files:data.files,original,...selected,comp:selected.chords,nylon:$('tone').value==='nylon',variation:variant,save,profile:profileId,state:save?mixSnapshot():null,concert:true})})
    const result=await res.json()
    return result
}
function prepareEvents(result){
    const events=result.events
    for(const g of result.ghosts||[]){
      if(g.at>=result.bars.length*4-4)continue
      const previous=events.findLast(e=>e.voice==='Bass'&&e.at<g.at)
      events.push({...g,track:1,voice:'Ghost',pitch:previous?.pitch??40})
    }
    events.sort((a,b)=>a.at-b.at)
    const takes=new Map()
    for(const e of events.filter(e=>e.track===1)){
      e.rr=takes.get(e.pitch)===1?2:1
      takes.set(e.pitch,e.rr)
    }
    return events
}
async function request(id,save,roll=false){
  try{
    let result
    if(roll){
      const choices=availableVariants()
      const before=accompaniment(events)
      let highest=-1,picked
      for(let i=0;i<3&&choices.length;i++){
        const v=choices.splice(Math.floor(Math.random()*choices.length),1)[0]
        const candidate=await previewTake(v,false)
        if(id!==serial)return
        if(candidate.error)throw Error(candidate.error)
        const parts=accompaniment(candidate.events)
        const diff=takeDistance(before,parts)
        if(diff>highest){highest=diff;result=candidate;picked=v}
      }
      variation=picked
      usedVariants.add(variation)
    }else result=await previewTake(variation,save)
    if(id!==serial)return
    if(result.error)throw Error(result.error)
    if(save){
      original={...data.files}
      $('status').textContent='已保存'
      $('save').disabled=true
      message('规则已保存到本机，下一次生成自动沿用。')
      return
    }
    if(!result.groups)
      throw Error('请用 ninelives.exe 重新启动新版 Studio。')
    if(!result.drumRules)throw Error('请用 ninelives.exe 重新启动新版 Studio，查看规则编号。')
    if(result.resolved===undefined)throw Error('请从 ninelives.exe 启动新版 Studio')
    if(selected.walking&&!result.walking)throw Error('请重启 Studio 以使用 Walking 贝斯')
    events=prepareEvents(result)
    showVariation(events)
    prepareRules(result)
    showRules(result)
    setupScore(result)
    $('save').disabled=false
    $('play').disabled=$('exportMp3').disabled=false
    resetGhostControls()
    queueSave()
    if(restartStyle){restartStyle=false;play()}
    message(result.events.some(e=>e.guitarString)?'木吉他 · 无根音指法，整首固定变调夹。悬停或点击六线谱查看左手指号。':result.events.some(e=>e.track===2&&e.gridAt!=null)?'Drop 2 · 顶声部随抽取变化，宽距轻补七音（减七、半减七保留根音）　A 的 4& 实际和弦已标在谱上。':'当前排列 '+data.fv[result.resolved]+'。'+(result.reduced?'音域交集过窄，部分和弦已减少音数。':''))
  }catch(e){
    if(id!==serial)return
    restartStyle=false
    if(!save){
      $('score').textContent='请检查当前规则'
      $('drumline').replaceChildren()
      document.querySelectorAll('.pattern .prob').forEach(el=>el.textContent='—')
    }
    message(e.message.replace('no voicing for chord','无法排列和弦编号'),true)
  }finally{if(save){document.body.inert=false;applyWalkUpdate()}}
}
let pendingWalkUpdate=false
function applyWalkUpdate(){
  if(!pendingWalkUpdate||document.body.inert)return
  pendingWalkUpdate=false
  if(selected.walking){
    refresh()
    message('停用列表已更新，正在重算当前变奏…')
  }
}
async function init(){
  data=await(await fetch('/files')).json()
  if(!data.files['Performance.json'])throw Error('请重启 ninelives.exe 加载 JSON 规则')
  if(data.auto===undefined)throw Error('请从 ninelives.exe 启动新版 Studio')
  original={...data.files}
  const requestedSong=new URLSearchParams(location.search).get('song')
  if(requestedSong!==null&&Array.from($('song').options).some(opt=>opt.value===requestedSong))selected.song=Number(requestedSong)

  if([3,4].includes(selected.song)&&(!location.hash||location.hash==='#swing-drums'))Object.assign(selected,presets[1].parts)
  if(location.hash==='#swing-drums'){
    if(selected.song<3)Object.assign(selected,presets[0].parts);tab='drums'
  }
  if(location.hash==='#bossa-comp'&&data.chords.includes('bossaPairs')){
    Object.assign(selected,presets[1].parts);tab='chords'
  }
  if(location.hash==='#bossa-drums'&&data.files['bossaDrums.json']){
    Object.assign(selected,{walking:false,bass:2,chords:2,drums:data.drums.indexOf('bossaDrums')})
    tab='drums'
  }
  $('tabs').onclick=e=>focusPart(e.target.closest('button')?.dataset.tab)
  $('follow').onchange=()=>paintBeat(displayBeat,true)
  $('song').value=selected.song
  $('tempo').onchange=e=>{
    selected.bpm=Math.min(220,Math.max(60,Math.round(+e.target.value||112)))
    refresh(!!timer||!!renderController)
  }
  $('song').onchange=e=>{selected.bpm=0;const old=selected.song;selected.song=+e.target.value;if((old>=3)!==(selected.song>=3))Object.assign(selected,presets[selected.song>=3?1:0].parts);pageIndex=0;render();refresh()}
  window.addEventListener('storage',e=>{
    if(e.key==='studio.walk.saved'){
      pendingWalkUpdate=true
      applyWalkUpdate()
    }
  })
  $('drumMode').onclick=e=>{
    const mode=e.target.dataset.mode
    if(!mode||!jazzDrumMode()||mode===jazzDrumMode())return
    const name=file('drums'),kit=JSON.parse(data.files[name])
    kit.top=mode
    const base=JSON.parse(original[name])
    data.files[name]=JSON.stringify(kit)===JSON.stringify(base)?original[name]:JSON.stringify(kit,null,2)+'\n'
    const resume=restartStyle||!!timer||!!renderController
    render();refresh(resume)
  }
  $('tone').onchange=()=>{
    if(lastComp)bossaTone=$('tone').value
    else previousTone=$('tone').value
    render()
    const resume=!!timer||!!renderController
    refresh(resume)
  }
  new ResizeObserver(([e])=>document.documentElement.style.setProperty('--barHeight',e.target.offsetHeight+'px')).observe(document.querySelector('header'))
  initPresets()
  setupMixer()
  $('mix').onchange=e=>{
    tab=e.target.dataset.part
    if(tab==='bass')selected.walking=e.target.value==='walk'
    selected[tab]=e.target.value==='walk'?0:+e.target.value
    const resume=restartStyle||!!timer||!!renderController
    render();refresh(resume)
  }
  $('ghostLevel').oninput=()=>{
    const val=Number($('ghostLevel').value)
    $('ghostValue').value=val+'%'
    if(ghostBus)ghostBus.gain.setTargetAtTime(val/100,audio.currentTime,.012)
  }
  $('ghostOnly').onclick=()=>auditionGhost(false)
  $('ghostAB').onclick=()=>auditionGhost(true)
  $('play').onclick=play
  $('loopSong').onchange=()=>{if(takeInfo){showDuration();score(pageIndex??0)}}
  $('exportMp3').onclick=exportMp3
  $('roll').onclick=()=>refresh(!!timer||!!renderController||restartStyle,true)
  $('save').onclick=()=>savePreset(true).catch(()=>{})
  await loadPreset('default')
}
if(location.protocol==='http:')window.addEventListener('DOMContentLoaded',()=>init().catch(e=>message(e.message,true)))



let waveResize
function renderWave(result,line){
  const box=$('walkWave'),wave=result.wave,n=result.bars.length
  waveResize?.disconnect()
  const initialWidth=box.clientWidth
  waveResize=new ResizeObserver(()=>{if(!box.hidden&&box.clientWidth!==initialWidth)renderWave(result,line)})
  waveResize.observe(box)
  const actual=result.bars.map((_,i)=>{
    const hits=line.filter(e=>e.at>=i*4&&e.at<i*4+4)
    if(!hits.length)return line.findLast(e=>e.at<i*4).pitch
    return hits.reduce((sum,e,j)=>sum+e.pitch*((hits[j+1]?.at??i*4+4)-e.at),0)/4
  })
  const target=wave?.targets||[],lo=Math.floor(Math.min(...actual,...target,36))-1,hi=Math.ceil(Math.max(...actual,...target,48))+1
  const width=Math.max(620,box.clientWidth-32),step=(width-42)/n
  const x=i=>30+step*(i+.5),y=m=>24+(hi-m)*100/(hi-lo)
  const path=values=>values.map((v,i)=>x(i)+','+y(v)).join(' ')
  const ghost=result.ghosts||[]
  let plot='<svg viewBox="0 0 '+width+' 154" role="img" aria-label="每小节目标及实际平均 MIDI 音高">'
  if(wave)wave.labels.forEach((v,i)=>{
    const start=i*wave.bars,width=step*Math.min(wave.bars,n-start)
    plot+='<rect x="'+(x(start)-step/2)+'" width="'+width+'" height="129" fill="'+(i%2?'#faf8f1':'#edf3ec')+'"/><text x="'+(x(start)-step/2+width/2)+'" y="15">'+esc(v)+'</text>'
  })
  for(let m=Math.ceil(lo/6)*6;m<=hi;m+=6)plot+='<path d="M30 '+y(m)+'H'+(width-12)+'" stroke="#c7d5ce" stroke-dasharray="2 4"/><text x="12" y="'+(y(m)+4)+'">'+m+'</text>'
  if(wave)plot+='<polyline fill="none" stroke="#bb661e" stroke-dasharray="5 3" stroke-width="2" points="'+path(target)+'"/>'
  plot+='<polyline fill="none" stroke="#146956" stroke-width="2.2" points="'+path(actual)+'"/>'
  actual.forEach((v,i)=>{
    plot+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3" fill="#146956"><title>第 '+(i+1)+' 小节 · 实际 '+v.toFixed(1)+(wave?' · 目标 '+target[i].toFixed(1):'')+'</title></circle>'
    if(step>=26||i%2===0||i===n-1)plot+='<text x="'+x(i)+'" y="146">'+(i+1)+'</text>'
  })
  box.innerHTML='<div><b>全曲走向 · '+(wave?wave.bars+' 小节前瞻':'关闭规划')+'</b>　Swing '+Math.round(result.walkSwing*100)+'%　闷音 '+ghost.length+' 次</div><div class="waveScroll">'+plot+'</svg></div><div>实线为每小节平均音高（MIDI）'+(wave?'，虚线为目标音区':'')+'。× 表示反拍闷音。</div>'
}
