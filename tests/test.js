const path=require('node:path')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const S=require('../src/studio')
const dw=S.dw8000()
const params=[15,16,19,20,21,22,23,24,25,27,28,31,32,41,43,46]
params.forEach((parameter,i)=>{
  assert.deepEqual(S.dwMapping(S.record(dw,i+1)),{channel:2,parameter,value:175})
  assert.deepEqual(S.dwMapping(S.record(dw,i+17)),{channel:2,parameter:8,value:i})
})
for(const ext of ['syx','mid'])
  assert.deepEqual(S.open(fs.readFileSync(path.join(__dirname,'../assets/profiles/Korg/DW8000-Play.'+ext))),{slot:1,data:dw})
console.log('DW-8000 sliders, waveform buttons and both exports passed.')
const akai=S.s1k()
assert.equal(S.name(akai),'S1K Enhanced')
assert.equal(S.profileTheme(akai),'akai')
for(const [label,theme] of [['DW8000 OSC2','korg'],['Roland Juno 106','roland'],['TX81Z','yamaha'],['S1000 Enhanced','akai'],['ESI-GRAINS','dark']]){
  const profile=S.create()
  S.rename(profile,label)
  assert.equal(S.profileTheme(profile),theme)
}
const generic=S.create()
S.record(generic,1).set([0xb1,0x42],19)
assert.equal(S.profileTheme(generic),'korg')
S.record(generic,2).set([0xb1,0x43],19)
assert.equal(S.profileTheme(generic),'dark')
const controllers=[74,75,76,107,108,109,110,102,103,104,105,91,20,7,1,5]
controllers.forEach((cc,i)=>{
  const slider=S.record(akai,i+1)
  assert.deepEqual(S.mapping(slider),{cc,ch:0,value:175})
  assert.deepEqual([...slider.slice(16,18)],[0,127])
})
for(let i=17;i<=48;i++) assert.equal(S.record(akai,i)[19],255)
for(const ext of ['syx','mid']){
  assert.deepEqual(S.open(fs.readFileSync(path.join(__dirname,'../assets/profiles/Akai/S1K-Enhanced.'+ext))),{slot:0,data:akai})
}
assert.equal(Buffer.from(S.request(33)).toString('hex'),'f000201309107021f7')
const data=S.create()
assert.throws(()=>S.encode(data,64))
assert.throws(()=>S.request(-1))
const b=S.encode(data,0)
assert.throws(()=>S.decode(b.slice(1)))
const bad=b.slice()
bad[10]=16
assert.throws(()=>S.decode(bad))
const sent=[]
const port={send:b=>sent.push(b)}
for(const msg of [[176,74,80],[144,60,127],[128,60,0],[248],[240,65,1,247]]) {
  assert.equal(S.route(msg,port),'thru')
  assert.equal(sent.at(-1),msg)
}
assert.equal(S.route(b,port),'studio')
assert.equal(S.route(S.request(6),port),'studio')
assert.equal(S.route([176,7,0],null),'input')
assert.equal(sent.length,5)
const forwarded=[]
const bridge=S.thruPort({send:b=>forwarded.push([...b])},0)
for(let ch=1;ch<=16;ch++){
  bridge.setChannel(ch)
  for(const type of [128,144,160,176,192,208,224]){
    const msg=[type|7,60]
    if(type!==192&&type!==208) msg.push(80)
    const bytes=Uint8Array.from(msg)
    S.route(bytes,bridge)
    assert.deepEqual([...bytes],msg)
    assert.deepEqual(forwarded.at(-1),[type|(ch-1),...msg.slice(1)])
  }
  S.route([151,60,0],bridge)
}
for(const msg of [[240,66,49,3,247],[242,0,1],[248],[250],[252],[254]]){
  S.route(msg,bridge)
  assert.deepEqual(forwarded.at(-1),msg)
}
S.route([144,60,100],bridge)
S.route([176,64,127],bridge)
bridge.setChannel(3)
assert.deepEqual(forwarded.slice(-2),[[143,60,0],[191,64,0]])
const before=forwarded.length
S.route(S.request(1),bridge)
bridge.release()
assert.equal(forwarded.length,before)
console.log('Thru channel remapping, system messages and held-note release passed.')
const {left,right,reference}=require('./test-fixtures')
function single(i){
  const bytes=S.record(reference,i)
  return Uint8Array.of(240,0,32,19,8,64,2,i===0?96:i-1,
    ...Array.from(bytes).flatMap(v=>[v&15,v>>4]),247)
}
assert.throws(()=>S.pairedRead(3))
assert.throws(()=>S.pairedRead(2).accept(right))
const pair=S.pairedRead(2)
assert.deepEqual(pair.next(),S.request(2,8))
assert.equal(pair.accept(left),null)
assert.deepEqual(pair.next(),S.request(3,8))
const wrong=Buffer.from(right)
wrong[7]^=1
assert.throws(()=>pair.accept(wrong),/headers/)
assert.equal(pair.accept(right),null)
assert.throws(()=>pair.accept(single(1)),/Unexpected/)
const corrupt=single(0)
corrupt[9]^=1
assert.throws(()=>pair.accept(corrupt),/Mismatch/)
for(let i=0;i<49;i++){
  assert.deepEqual(pair.next(),Uint8Array.of(240,0,32,19,8,16,64,2,i===0?96:i-1,247))
  const loaded=pair.accept(single(i))
  if(i===48) assert.deepEqual(loaded,reference)
  else assert.equal(loaded,null)
}
assert.equal(pair.next(),null)
console.log('Paired read, header conflicts, wrong control and corruption checks passed.')
