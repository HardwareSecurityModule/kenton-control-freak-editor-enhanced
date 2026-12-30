const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {spawnSync}=require('node:child_process')
const mockMidi=`
let sent=[],forwarded=[],attempts=0
const inp={id:'in',state:'connected',name:'Express  128: Port 8'},o={id:'out',state:'connected',name:'Express 128: Port 8',send:b=>sent.push(b)},d={...o,id:'thru',name:location.hash==='#retry'?'Other':'AMT8-out:1',send:b=>forwarded.push(b)}
navigator.requestMIDIAccess=async options=>{
  if(!options.sysex)throw Error('SysEx required')
  if(++attempts===1&&location.hash==='#retry')throw Error('Click required')
  return {inputs:new Map([['in',inp]]),outputs:new Map([['out',o],['thru',d]])}
}
`
const script=`

(async()=>{
try{
const check=(v,s)=>{if(!v)throw Error(s)}
await new Promise(resolve=>setTimeout(resolve,0))
check(attempts===1,'one automatic request')
if(location.hash==='#retry'){
  check(!access&&!$('connect').disabled&&$('connect').textContent==='Connect MIDI','manual fallback')
  $('connect').click()
  await Promise.resolve()
  check(attempts===2,'manual retry')
}
check($('connect').textContent==='Refresh MIDI'&&input===inp&&out('output')===o,'automatic ports')
check(!sent.length&&!forwarded.length,'silent startup')
if(location.hash==='#retry'){
  check(!thru&&!out('dest'),'no arbitrary output')
  $('dest').value='thru';bind()
}
check(thru&&out('dest')===d&&$('bridge').getAttribute('aria-pressed')==='true','automatic Thru')
$('dest').value='out';bind()
check(!thru,'feedback blocked')
$('dest').value='thru';bind()
$('bridge').click()
ports()
check(!thru,'manual off survives refresh')
$('bridge').click()
check(thru,'manual on')
check($('rack').children.length===16&&model()===9,'Studio default')
check($('maker').value==='Akai'&&$('profile').selectedOptions[0].text.includes('S1K Enhanced'),'default library entry')
$('maker').value='Korg';$('maker').onchange()
$('profile').value=Array.from($('profile').options).find(o=>o.text.startsWith('DW-8000')).value
await $('loadBuiltIn').onclick()
check(!$('profile').textContent.includes('S1K Enhanced'),'manufacturer filtering')
check(!sent.length&&!forwarded.length&&thru,'load leaves MIDI alone')
check($('title').value==='DW8000 Play'&&document.documentElement.dataset.theme==='korg','DW library load')
check(getComputedStyle($('title')).color==='rgb(255, 97, 112)'&&getComputedStyle($('rack').querySelector('em')).color==='rgb(184, 228, 115)','DW red display and green values')
const sweep=Uint8Array.of(240,66,49,3,65,15,63,247)
await inp.onmidimessage({data:sweep})
check(levels[0]===127&&forwarded.pop()===sweep,'DW cutoff and transparent Thru')
check($('hint').textContent.includes('Channel 2'),'Korg channel')
$('s1k').click()
check($('title').value==='S1K Enhanced'&&$('rack').children.length===16,'S1K preset')
const theme=()=>document.documentElement.dataset.theme
check(theme()==='akai'&&getComputedStyle(document.body).colorScheme==='light','S1000 palette')
const routeBefore=thru
$('label').value='Unsaved'
$('label').dispatchEvent(new Event('input',{bubbles:true}))
for(const name of ['roland','korg','yamaha','dark','akai']){
  $('theme').value=name
  $('theme').onchange()
  check(theme()===name&&localStorage.getItem(themeKey)===name,'theme preference '+name)
  check(pending&&$('label').value==='Unsaved'&&thru===routeBefore,'theme keeps edits and routing')
}
$('theme').value='auto';$('theme').onchange()
show()
for(let i=0;i<16;i++){
  const strip=$('rack').children[i]
  check(strip.querySelector('span').scrollHeight<=strip.querySelector('span').clientHeight,'name clipped '+i)
  strip.click()
  check(+$('cc').value===S.s1kControls[i][0]&&!$('hint').hidden,'S1K assignment '+i)
}
$('model').value=8;$('model').onchange();$('fresh').click()
check(theme()==='dark','dark fallback')
check($('rack').children.length===8,'rack')
$('cc').value=74;$('edit').requestSubmit()
check(S.mapping(rec()).cc===74,'edit')
$('undo').click()
check(S.mapping(rec()).cc===1,'undo')
await inp.onmidimessage({data:Uint8Array.of(176,1,91)})
check(forwarded.length===1&&levels[0]===91,'bridge')
$('slot').value=33;$('read').click()
check(sent[0][7]===33,'read')
await inp.onmidimessage({data:S.encode(data,33)})
check(origin==='Kenton 33'&&forwarded.length===1,'receive')
check($('thruChannel').options.length===17&&forwarded[0][0]===176,'preserve input')
$('thruChannel').value='4';$('thruChannel').onchange()
const ccMsg=Uint8Array.of(176,1,48)
await inp.onmidimessage({data:ccMsg})
check(ccMsg[0]===176&&forwarded.at(-1)[0]===179&&levels[0]===48,'live channel override')
check(lines[0].includes('thru ch 4')&&lines[0].includes('B3 01 30'),'output monitor')
$('thruChannel').value='0';$('thruChannel').onchange()
await inp.onmidimessage({data:ccMsg})
check(forwarded.at(-1)[0]===176&&thru,'return to original')
window.confirm=()=>true
$('send').click()
check(sent[1].length===3208,'write')
busy=false
$('read').click()
await inp.onmidimessage({data:sent[1]})
check($('status').textContent.startsWith('Verified'),'verify')
$('send').click()
busy=false
$('read').click()
const mismatch=sent.at(-2).slice();mismatch[10]^=1
await inp.onmidimessage({data:mismatch})
check($('status').textContent.includes('1 byte differs'),'mismatch')
const captured=Uint8Array.from(atob('${require('./test-fixtures').right.toString("base64")}'),c=>c.charCodeAt(0))
replace(S.decode(captured),'Capture')
check($('title').value==='S1K Enhanced'&&$('rack').children.length===8,'hardware')
for(let g=0;g<3;g++)for(let i=0;i<8;i++){select(g,i);$('edit').requestSubmit()}
check(S.encode(data,3).every((v,i)=>v===captured[i]),'preserve')
$('model').value=9;$('model').onchange();$('fresh').click()
check($('rack').children.length===16,'studio')
$('model').value='pair';$('model').onchange()
check($('send').disabled&&$('pair').value==='2','pair settings')
const left=Uint8Array.from(atob('${require('./test-fixtures').left.toString("base64")}'),c=>c.charCodeAt(0))
const expected=S.decode(Uint8Array.from(atob('${require('./test-fixtures').expected.toString("base64")}'),c=>c.charCodeAt(0))).data
const thruBefore=forwarded.length
let num=0
o.send=b=>{
  num++
  if(b[5]!==16)throw Error('unexpected write')
  let reply=b[7]===2?left:captured
  if(b[6]===64){
    const record=S.record(expected,b[8]===96?0:b[8]+1)
    reply=Uint8Array.of(240,0,32,19,8,64,2,b[8],...Array.from(record).flatMap(v=>[v&15,v>>4]),247)
  }
  setTimeout(()=>inp.onmidimessage({data:reply}),2)
}
$('read').click()
await new Promise(resolve=>setTimeout(resolve,6000))
check(num===51&&waiting===null&&data.every((v,i)=>v===expected[i]),'pair read '+num)
check(forwarded.length===thruBefore&&$('title').value==='S1K Enhanced','pair routing')
document.body.id='PASS'
}catch(e){document.body.id='FAIL '+e}
})()

`
const standalone=process.argv.includes('--standalone')
const root=path.resolve(__dirname,'..',standalone?'dist':'.')
const file=path.join(root,'.test-'+process.pid+'.html')
const marker='<script data-source="src/app.js">'
const bundle=fs.readFileSync(path.join(root,'KentonControlFreakEditor.html'),'utf8')
for(const folder of ['','assets/standalone']){
  if(fs.readFileSync(path.resolve(__dirname,'..',folder,'KentonControlFreakEditor.html'),'utf8')!==bundle)
    throw Error('Standalone copies differ. Run node scripts/build-standalone.js')
}
if(!bundle.includes(marker)||!bundle.includes('<style data-source="src/studio.css">'))
  throw Error('Missing inline JavaScript or CSS')
const html=bundle
  .replace(marker,()=>'<script>'+mockMidi+'</script>'+marker)
  .replace('</html>',()=>'<script>'+script+'</script></html>')
fs.writeFileSync(file,html,{flag:'wx'})
try {
  for(const mode of ['#auto','#retry']){
  const chrome=process.argv.includes('--chrome')
  const result=spawnSync(chrome?'C:/Program Files/Google/Chrome/Application/chrome.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ['--headless','--disable-gpu','--no-first-run','--user-data-dir='+path.join(process.env.TEMP,'cf-test-'+process.pid+mode.slice(1)),'--virtual-time-budget=7500','--dump-dom',pathToFileURL(file).href+mode],
    {timeout:15000,encoding:'utf8'})
  if(!result.stdout?.includes('<body id="PASS">')) throw Error(result.stdout?.match(/<body[^>]*>/)?.[0]||result.error||result.stderr)
  console.log(chrome?'Chrome':'Edge','UI and mock MIDI checks passed',mode)
  }
} finally {fs.unlinkSync(file)}



