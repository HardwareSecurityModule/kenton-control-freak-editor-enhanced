'use strict'
const $=id=>document.getElementById(id)
const S=Studio, tabs=Array.from($('tabs').children)
const paired=()=>$('model').value==='pair'
const model=()=>paired()?9:Number($('model').value)
const count=()=>data.length===1600?8:16
let data=S.create(model()), origin='Local draft', original=63, saved=data.slice(), historyStack=[]
let group=0, index=0, pending=false, files=[], levels=[]
const rec=()=>S.record(data,1+group*count()+index)
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join(' ').toUpperCase()
const dirty=()=>pending||data.some((v,i)=>v!==saved[i])
const themeKey='control-freak.interface'
const isS1K=()=>/^s(?:1k|1000) enhanced$/i.test(S.name(data).trim())
function applyTheme(){
  const mode=$('theme').value
  document.documentElement.dataset.theme=mode==='auto'?S.profileTheme(data):mode
}
try{
  const savedTheme=localStorage.getItem(themeKey)
  if(Array.from($('theme').options).some(o=>o.value===savedTheme)) $('theme').value=savedTheme
}catch{} // Storage may be restricted when opened from disk.
$('theme').onchange=()=>{
  applyTheme()
  try{localStorage.setItem(themeKey,$('theme').value)}catch{}
}
function status(message,error=false){
  $('status').textContent=message
  $('status').classList.toggle('error',error)
}
function guard(fn){
  return async (...args)=>{try{await fn(...args)}catch(e){status(e.message,true)}}
}
function slots(){
  $('pair').hidden=$('pairHelp').hidden=!paired()
  $('send').disabled=paired()
  $('slot').options[0].text=paired()?'File slot…':'Slot…'
  $('slot').options.length=1
  for(let i=0;i<(model()===8?128:64);i++) $('slot').add(new Option((paired()?'File slot ':'Slot ')+i,i))
}
for(let i=0;i<128;i+=2) $('pair').add(new Option('Addresses '+i+' + '+(i+1),i))
$('pair').value='2'
slots()
$('model').onchange=()=>{
  slots();cancel();lastWrite=null
  status(paired()?'Choose the address pair and click Read Kenton.':'Transfer format changed. Read a slot or choose New.')
}
for(let i=1;i<=16;i++) $('channel').add(new Option(i,i))
for(let i=1;i<=16;i++) $('thruChannel').add(new Option('Channel '+i,i))
function fields(){
  const cc=$('kind').value==='cc'
  for(const id of ['cc','channel','value']) $(id).parentElement.hidden=!cc
  $('rawWrap').hidden=$('kind').value!=='raw'
}
function show(){
  applyTheme()
  pending=false
  $('title').value=S.name(data)
  $('source').textContent=origin+(dirty()?' • modified':'')
  $('undo').disabled=!historyStack.length
  tabs.forEach((t,i)=>t.setAttribute('aria-pressed',i===group))
  $('rack').replaceChildren()
  $('rack').classList.toggle('eight',count()===8)
  $('source').textContent+=' · '+count()+' sliders'
  for(let i=0;i<count();i++){
    const r=S.record(data,1+count()*group+i), m=S.mapping(r)
    const b=document.createElement('button')
    b.className='strip'+(group?' pad':'')+(index===i?' active':'')
    b.innerHTML=String(i+1).padStart(2,'0')+'<i></i><span></span><em></em>'
    b.querySelector('span').textContent=S.name(r).trim()||'—'
    const dw=S.dwMapping(r)
    b.querySelector('em').textContent=m?(m.ch?'Ch '+m.ch+' · ':'')+'CC '+m.cc:r[19]===255?'—':'Custom'
    if(dw) b.querySelector('em').textContent=dw.value===175?'0–'+r[17]:'Wave '+(dw.value+1)
    b.onclick=()=>select(group,i)
    $('rack').append(b)
  }
  paint()
  const r=rec(), m=S.mapping(r)
  const info=!group&&isS1K()&&S.s1kControls.find(([cc])=>cc===m?.cc)
  $('hint').hidden=!info
  $('hint').textContent=info?'CC '+info[0]+'  |  '+info[2]:''
  const dw=S.dwMapping(r)
  if(dw){
    $('hint').hidden=false
    $('hint').textContent='Korg SysEx · Channel '+dw.channel+' · '+(dw.parameter===8&&dw.value<16?'OSC 2 waveform '+(dw.value+1):'Parameter '+dw.parameter)+' · Thru channel does not change SysEx.'
  }
  $('selected').textContent=(group?tabs[group].textContent:'Slider')+' '+(index+1)
  $('label').value=S.name(r)
  for(const [id,k] of [['min',16],['max',17]]) $(id).value=r[k]<128?r[k]:''
  $('modeWrap').hidden=group!==1
  $('mode').value=r[18]<3?r[18]:-1
  $('kind').value=m?'cc':r[19]===255?'none':'raw'
  $('channel').value=m?.ch??0
  $('cc').value=m?.cc??index+1
  $('value').value=m?m.value===175?'':m.value:group===1?127:group===2?0:''
  const end=r.indexOf(255,19)
  $('raw').value=hex(r.slice(19,end<0?64:end))
  fields()
}
function select(g,i){
  if(pending&&!confirm('Discard unapplied edits to this control or program name?')) return
  group=g;index=i;show()
}
tabs.forEach((t,i)=>t.onclick=()=>select(i,index))
$('kind').onchange=fields
$('title').oninput=$('edit').oninput=()=>{pending=true;status('Apply edits to update the profile.')}
$('title').onkeydown=e=>{if(e.key==='Enter') $('edit').requestSubmit()}
$('edit').onsubmit=guard(e=>{
  e.preventDefault()
  const copy=data.slice(),r=S.record(copy,1+group*count()+index)
  if($('title').value!==S.name(data)) S.rename(copy,$('title').value)
  if($('label').value!==S.name(r)) S.rename(r,$('label').value)
  for(const [id,k] of [['min',16],['max',17]]) if($(id).value!=='') r[k]=Number($(id).value)
  if(group===1&&+$('mode').value>=0) r[18]=+$('mode').value
  const kind=$('kind').value, old=S.mapping(r)
  if(kind==='cc'){
    const ch=+$('channel').value, cc=$('cc').valueAsNumber, v=$('value').value===''?175:+$('value').value
    if(old?.ch!==ch||old.cc!==cc||old.value!==v) S.assign(r,ch,cc,v)
  }else if(kind==='none'){
    if(r[19]!==255) r.fill(255,19)
  }else{
    const tokens=$('raw').value.trim().split(/\s+/)
    if(tokens.length>45||tokens.some(x=>!(/^[0-9a-f]{2}$/i.test(x)))) throw Error('Enter 1–45 hex bytes separated by spaces.')
    const bytes=tokens.map(x=>parseInt(x,16))
    if(bytes.some((v,i)=>v!==r[19+i])||(bytes.length<45&&r[19+bytes.length]!==255)){
      r.fill(255,19);r.set(bytes,19)
    }
  }
  if(copy.some((v,i)=>v!==data[i])){
    historyStack.push(data)
    if(historyStack.length>100) historyStack.shift()
    data=copy
  }
  show();status('Applied locally. Save a file or write to the Kenton when ready.')
})
$('undo').onclick=()=>{if(!pending||confirm('Discard unapplied edits and undo?')){data=historyStack.pop();show()}}
function replace(p,label){
  if(dirty()&&!confirm('Discard unsaved changes and load '+label+'?')) return
  data=p.data;saved=data.slice();original=p.slot;origin=label
  historyStack=[];levels=[];group=index=0
  show();status(original===null?'Verified all 49 records from '+label+'. Choose a file slot before exporting.':'Loaded '+label+' - source slot '+original+'.')
}
$('fresh').onclick=()=>replace({data:S.create(model()),slot:63},'Local draft')
$('s1k').onclick=()=>replace({data:S.s1k(),slot:0},'Akai ENV2 ADSR')
const catalogue=[
  {maker:'Akai',label:'S1000 - S1K Enhanced',create:S.s1k,slot:0},
  {maker:'Korg',label:'DW-8000 - Performance (channel 2)',create:S.dw8000,slot:1},
  ...kentonProfiles
]
const makers=[...new Set(catalogue.map(p=>p.maker))].sort((a,b)=>a.localeCompare(b,'en'))
for(const maker of makers) $('maker').add(new Option(maker,maker))
$('profileCount').textContent=catalogue.length+' profiles'
function listProfiles(){
  const select=$('profile')
  select.replaceChildren()
  const matches=catalogue.filter(p=>p.maker===$('maker').value)
  matches.sort((a,b)=>a.label.localeCompare(b.label,'en',{numeric:true}))
  for(const item of matches){
    const option=new Option(item.label,catalogue.indexOf(item))
    option.title=item.file||item.label
    select.add(option)
  }
}
$('maker').onchange=listProfiles
$('maker').value='Akai'
listProfiles()
async function loadBuiltIn(item){
  if(item.create) return {data:item.create(),slot:item.slot}
  const compressed=Uint8Array.from(atob(item.bytes),c=>c.charCodeAt(0))
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))
  return S.open(new Uint8Array(await new Response(stream).arrayBuffer()))
}
$('loadBuiltIn').onclick=guard(async()=>{
  const item=catalogue[Number($('profile').value)]
  $('loadBuiltIn').disabled=true
  try{
    const profile=await loadBuiltIn(item)
    if(item===catalogue[Number($('profile').value)]) replace(profile,item.maker+' / '+item.label)
  }finally{$('loadBuiltIn').disabled=false}
})
async function openFile(f){if(f) replace(S.open(new Uint8Array(await f.arrayBuffer())),f.name)}
$('browse').onclick=()=>$('file').click()
$('file').onchange=guard(e=>{const f=e.target.files[0];e.target.value='';return openFile(f)})
$('library').onclick=()=>$('folder').click()
function filter(){
  $('list').replaceChildren()
  files.forEach((f,i)=>{
    const path=f.webkitRelativePath
    if(path.toLowerCase().includes($('search').value.toLowerCase())) $('list').add(new Option(path.split('/').slice(-3).join(' / '),i))
  })
  $('load').disabled=!$('list').length
  status($('list').length+' matching MIDI or SysEx files. Choose one and click Load profile.')
}
$('folder').onchange=e=>{
  files=Array.from(e.target.files).filter(f=>/\.(midi?|syx)$/i.test(f))
  e.target.value='';$('shelf').hidden=false;$('search').value='';filter()
}
$('search').oninput=filter
$('load').onclick=guard(()=>openFile(files[$('list').value]))
$('closeShelf').onclick=()=>$('shelf').hidden=true
function applied(){if(pending) throw Error('Apply your edits first.')}
function chosen(){return $('slot').value===''?null:Number($('slot').value)}
function save(mid){
  applied()
  const n=chosen()??original,a=document.createElement('a')
  if(n===null) throw Error('Choose a destination slot for the exported Studio file.')
  a.href=URL.createObjectURL(new Blob([(mid?S.midi:S.encode)(data,n)]))
  a.download=(S.name(data).trim()||'Studio').replace(/[^\w -]/g,'_')+' - '+n+(mid?'.mid':'.syx')
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  saved=data.slice();show();status('Download requested for slot '+n+'.')
}
$('save').onclick=guard(()=>save(false))
$('mid').onclick=guard(()=>save(true))
window.onbeforeunload=e=>{if(dirty()){e.preventDefault();e.returnValue=true}}

let lastWrite, access, input, thru, waiting, timer, busy=false, total=0, lines=[], frame=false
function paint(){
  if(!group) levels.forEach((v,i)=>$('rack').children[i].style.setProperty('--pos',v*100/127+'%'))
  $('count').textContent=total+' messages'
  $('log').textContent=lines.join('\n')||'Waiting for input…'
  frame=false
}
function log(tag,b){
  total++
  lines.unshift(new Date().toLocaleTimeString()+'   '+tag.padEnd(9)+' '+hex(b.slice(0,22))+(b.length>22?' …  ('+b.length+' bytes)':''))
  lines.length=Math.min(80,lines.length)
  if(!frame){frame=true;requestAnimationFrame(paint)}
}
$('clear').onclick=()=>{lines=[];total=0;paint()}
const thruChannel=()=>Number($('thruChannel').value)
function showRoute(){
  status('Thru active → '+thru.name+' · '+$('thruChannel').selectedOptions[0].text)
}
$('thruChannel').onchange=guard(()=>{
  if(!thru) return
  try{thru.setChannel(thruChannel());showRoute()}
  catch(e){bridge(null);throw e}
})
function bridge(port){
  const previous=thru
  thru=port?S.thruPort(port,thruChannel(),b=>{
    log(b[0]<240?'thru ch '+((b[0]&15)+1):'thru',b)
  }):null
  $('bridge').setAttribute('aria-pressed',!!port)
  $('bridge').textContent=port?'●   Thru on':'●   Thru off'
  try{previous?.release()}catch(e){status('Could not release held notes. '+e.message,true)}
}
let pairRead, pacing
function cancel(){
  clearTimeout(pacing);pairRead=null
  $('pair').disabled=false
  clearTimeout(timer);waiting=null
}
function requestPart(){
  try{
    const b=pairRead.next()
    out('output').send(b)
    log('request',b)
    timer=setTimeout(()=>{cancel();status('Paired read timed out. No changes made.',true)},5000)
    status('Reading addresses '+waiting+' + '+(waiting+1)+' · '+pairRead.progress+' of 51 replies checked')
  }catch(e){cancel();status(e.message,true)}
}
function receive({data:b}){
  let tag
  try{tag=S.route(b,thru)}catch(e){bridge(null);status('Thru stopped. '+e.message,true);return}
  if(tag!=='thru') log(tag,b)
  if(pairRead&&tag==='studio'&&(b[5]===64||b[5]===112)){
    clearTimeout(timer)
    try{
      const combined=pairRead.accept(b)
      if(!combined){
        pacing=setTimeout(requestPart,100)
        return
      }
      const label='Kenton '+waiting+' + '+(waiting+1)
      cancel()
      replace({data:combined,slot:null},label)
    }catch(e){cancel();throw e}
    return
  }
  if(tag==='studio'&&b[5]===112){
    const p=S.decode(b)
    if(waiting!=null&&b[4]!==model()) return status('Waiting for the selected transfer format.',true)
    if(waiting!=null&&waiting!==p.slot) return status('Received a different slot. Still waiting for '+waiting+'.',true)
    const asked=waiting!=null
    cancel()
    if(asked&&lastWrite?.slot===p.slot&&lastWrite.data.length===p.data.length){
      const differences=p.data.reduce((count,v,i)=>count+Number(v!==lastWrite.data[i]),0)
      lastWrite=null
      if(differences) return status('Verification failed for slot '+p.slot+'. '+differences+(differences===1?' byte differs.':' bytes differ.')+' Your local edits are intact. Read again to load the device copy.',true)
      return status('Verified slot '+p.slot+'. All '+p.data.length+' bytes match the last write. Your local profile is unchanged.')
    }
    if(asked||confirm('Load incoming Kenton slot '+p.slot+'?')) replace(p,'Kenton '+p.slot)
  }
  if(b.length===8&&b[0]===240&&b[1]===66&&b[3]===3&&b[4]===65&&b[7]===247){
    for(let i=0;i<count();i++){
      const r=S.record(data,i+1),dw=S.dwMapping(r)
      if(dw?.value===175&&dw.channel===b[2]-47&&dw.parameter===b[5]&&r[17]>r[16])
        levels[i]=127*Math.max(0,Math.min(1,(b[6]-r[16])/(r[17]-r[16])))
    }
  }
  if((b[0]&240)===176){
    for(let i=0;i<count();i++){
      const m=S.mapping(S.record(data,i+1))
      if(m&&m.cc===b[1]&&(!m.ch||m.ch===(b[0]&15)+1)) levels[i]=b[2]
    }
  }
}
const out=id=>access?.outputs.get($(id).value)
let thruEnabled=true
function updateThru(){
  const dest=out('dest')
  if(!thruEnabled) return status('Thru is off.')
  if(!input||!dest) return status('Thru waiting for a Kenton input and a destination.')
  if(dest===out('output')) return status('Choose a different Thru destination to avoid feedback.',true)
  bridge(dest)
  showRoute()
}
function bind(){
  if(input) input.onmidimessage=null
  cancel();bridge(null);levels=[];showLevels()
  lastWrite=null
  input=access?.inputs.get($('input').value)
  if(input) input.onmidimessage=guard(receive)
  updateThru()
}
function showLevels(){
  for(const b of $('rack').children) b.style.removeProperty('--pos')
}
function ports(){
  for(const id of ['input','output','dest']){
    const el=$(id),last=el.value
    el.replaceChildren(new Option('Choose port…',''))
    const map=id==='input'?access?.inputs:access?.outputs
    if(map) for(const p of map.values()) if(p.state==='connected') el.add(new Option(p.name,p.id))
    const preferred=id==='dest'?/^AMT8\s*-\s*out\s*:\s*1\b/i:/express\s*128\s*:\s*port\s*8\b/i
    const matches=Array.from(el.options).filter(o=>preferred.test(o.text.trim()))
    el.value=last||(matches.length===1?matches[0].value:'')
    if(el.selectedIndex<0) el.selectedIndex=0
    el.onchange=bind
  }
  bind()
}
const connectMidi=guard(async()=>{
  if(!navigator.requestMIDIAccess) throw Error('Open in Chrome or Edge with Web MIDI support.')
  const button=$('connect')
  if(button.disabled) return
  button.disabled=true
  button.textContent='Connecting MIDI…'
  try{
    const next=await navigator.requestMIDIAccess({sysex:true})
    if(access&&access!==next) access.onstatechange=null
    access=next
  }catch(e){
    status(access?'MIDI refresh failed. '+e.message:'Offline. Click Connect MIDI and allow MIDI and SysEx access to retry.',true)
    return
  }finally{
    button.disabled=false
    button.textContent=access?'Refresh MIDI':'Connect MIDI'
  }
  access.onstatechange=e=>{
    if(e.port.state==='disconnected'||!Array.from($(e.port.type).options).some(o=>o.value===e.port.id)) ports()
  }
  ports()
})
$('connect').onclick=connectMidi
$('bridge').onclick=guard(()=>{
  thruEnabled=!thru
  if(thru) bridge(null)
  updateThru()
})
function target(){
  applied()
  if(busy||waiting!=null) throw Error('Wait for the current transfer.')
  if(!out('output')||(!paired()&&chosen()===null)) throw Error('Choose a Kenton output and a program slot.')
  return paired()?Number($('pair').value):chosen()
}
$('read').onclick=guard(()=>{
  const n=target()
  if(!input) throw Error('Choose the input from your Kenton.')
  if(paired()){
    pairRead=S.pairedRead(n)
    waiting=n
    $('pair').disabled=true
    return requestPart()
  }
  const b=S.request(n,model())
  out('output').send(b);log('request',b)
  waiting=n
  timer=setTimeout(()=>{cancel();status('No reply. Check MIDI ports and SysEx access. For ID 08 try Paired read.',true)},9000)
  status('Reading slot '+n+'…')
})
$('send').onclick=guard(()=>{
  if(paired()) throw Error('Paired transfers are read-only.')
  const n=target(),port=out('output')
  if(count()!==(model()===8?8:16)) throw Error('Profile and transfer format have different slider counts. Write blocked.')
  if(model()===8&&!confirm('On a Studio in 8-slider compatibility mode, writes can overwrite half a program. Even numbers target sliders 1-8, odd numbers target 9-16. Continue?')) return
  if(!confirm('Overwrite Kenton program '+n+' via '+port.name+' with “'+S.name(data)+'”? Back up the slot first. Exit SYSX RX PROG MAP or it can redirect the write.')) return
  const b=S.encode(data,n)
  port.send(b);log('write',b);busy=true
  lastWrite={slot:n,data:data.slice()}
  status('Sending program '+n+'…')
  setTimeout(()=>{busy=false;if(lastWrite) status('Write sent without acknowledgement. Read slot '+n+' back to verify.')},3000)
})
ports()
show()
connectMidi()





