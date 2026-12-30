'use strict'
const Studio = (() => {
  const header = id => [240,0,32,19,id]
  const size = id => id===8?1600:id===9?3136:0
  const matches = (b, prefix, i=0) => prefix.every((v,j)=>b[i+j]===v)
  function slot(n,id=9) {
    if (!Number.isInteger(n)||n<0||!size(id)||n>(id===8?127:63)) throw Error('Invalid program for this model.')
    return n
  }
  const request = (n,id=9) => Uint8Array.of(...header(id),16,112,slot(n,id),247)
  function decode(b) {
    const id=b[4]
    if (!size(id)||b.length!==size(id)*2+8 || !matches(b,[...header(id),112]) || b.at(-1)!==247)
      throw Error('Expected one complete Control Freak program.')
    const data=new Uint8Array(size(id))
    for(let i=0;i<data.length;i++){
      const lo=b[7+i*2], hi=b[8+i*2]
      if(lo>15||hi>15) throw Error('Damaged program data.')
      data[i]=lo|(hi<<4)
    }
    return {slot:slot(b[6],id),data}
  }
  function encode(data,n) {
    const id=data.length===1600?8:9
    if(!(data instanceof Uint8Array)||data.length!==size(id)) throw Error('Invalid profile size.')
    const b=new Uint8Array(data.length*2+8)
    b.set([...header(id),112,slot(n,id)])
    data.forEach((v,i)=>{b[7+i*2]=v&15;b[8+i*2]=v>>4})
    b[b.length-1]=247
    return b
  }
  function open(b) {
    if(b[0]===240) return decode(b)
    // Standard MIDI event length 6279, plus the E4x file's four extra prefix bytes.
    if(matches(b,[77,84,104,100])){
      for(let i=22;i<=b.length-3208;i++){
        if(b[i]!==240) continue
        if(matches(b,[240,153,7,0,32,19,8,112],i))
          return decode(Uint8Array.of(240,...b.subarray(i+3,i+3210)))
        if(matches(b,[240,177,7,0,32,19,9,112],i))
          return decode(Uint8Array.of(240,...b.subarray(i+3,i+6282)))
        if(matches(b,[240,177,11,24,33,0,240,0,32,19,9,112],i))
          return decode(b.subarray(i+6,i+6286))
      }
    }
    throw Error('No Control Freak program found. Single controls and bulk dumps are unsupported.')
  }
  function midi(data,n){
    return Uint8Array.of(77,84,104,100,0,0,0,6,0,0,0,1,1,224,
      77,84,114,107,0,0,data.length===1600?12:24,143,0,240,data.length===1600?153:177,7,...encode(data,n).slice(1),0,255,47,0)
  }
  const record=(data,i)=>data.subarray(i*64,i*64+64)
  const name=r=>Array.from(r.slice(0,16),v=>v>=32&&v<=126?String.fromCharCode(v):' ').join('').trimEnd()
  function rename(r,s){
    if(!/^[ -~]{0,16}$/.test(s)) throw Error('Use up to 16 printable ASCII characters.')
    r.fill(32,0,16)
    Array.from(s).forEach((c,i)=>r[i]=c.charCodeAt(0))
  }
  function assign(r,ch,cc,value=175){
    if(!Number.isInteger(ch)||ch<0||ch>16||!Number.isInteger(cc)||cc<0||cc>127||!Number.isInteger(value)||(value!==175&&(value<0||value>127)))
      throw Error('Check the channel and CC values.')
    r.fill(255,19)
    r.set(ch?[237+ch,176,cc,value]:[176,cc,value],19)
  }
  function mapping(r){
    const ch=r[19]>=238&&r[19]<=253?r[19]-237:0
    const i=ch?20:19
    if(r[i]===176&&r[i+1]<128&&(r[i+2]<128||r[i+2]===175)&&r[i+3]===255)
      return {ch,cc:r[i+1],value:r[i+2]}
  }
  function create(id=9){
    const count=id===8?8:16
    const d=new Uint8Array(size(id)).fill(255)
    rename(d,'New program')
    d.set([255,127,127],16)
    for(let i=1;i<=3*count;i++){
      const r=record(d,i)
      r.set([0,127,0],16)
      if(i<=count){rename(r,'Slider '+i);assign(r,0,i)}
    }
    return d
  }
  // S1K Enhanced with ENV2 ADSR. Use the Kenton program/global channel.
  const s1kControls=[
    [74,'Cutoff','Filter cutoff. Works on held notes.'],
    [75,'ENV2 Depth','ENV2 to filter. 64 is zero. Lower values invert the sweep.'],
    [76,'Keytrack','Filter key follow. 64 is neutral.'],
    [107,'Filter Attack','ENV2 attack time'],
    [108,'Filter Decay','ENV2 decay time'],
    [109,'Filter Sustain','ENV2 sustain level'],
    [110,'Filter Release','ENV2 release time'],
    [102,'Amp Attack','ENV1 attack time'],
    [103,'Amp Decay','ENV1 decay time'],
    [104,'Amp Sustain','ENV1 sustain level'],
    [105,'Amp Release','ENV1 release time. Set before note-on.'],
    [91,'Out 8 Send','Set mono out OFF and out8 snd to 100 on the Akai.'],
    [20,'Sample Start','Start offset for the next note. Virtual slices ignore it.'],
    [7,'Volume','MIDI channel volume.'],
    [1,'Mod Wheel','Modulation destination depends on the Akai program.'],
    [5,'Glide Time','Portamento time when glide is on.']
  ]
  function profileTheme(data){
    const label=name(data).trim().replace(/^[\s-]+/,'')
    if(/^(akai\b|s(?:1k|1000)\b)/i.test(label)) return 'akai'
    if(/^(roland\b|rlnd\b|(?:alpha )?juno|(?:jd|jx|jv|jp|sh|tr|mc|sc)[ -]?\d)/i.test(label)) return 'roland'
    if(/^(korg\b|(?:dw|ex)[ -]?[68]000|wavestation|trinity|er-1\b)/i.test(label)) return 'korg'
    if(/^(yamaha\b|ym\b|(?:tg|tx|dx|sy|cs|sw)[ -]?\d)/i.test(label)) return 'yamaha'
    // B1 starts a SysEx command in Kenton control records.
    const ids=new Set()
    for(let i=1;i<data.length/64;i++){
      const r=record(data,i)
      if(r[19]===0xb1) ids.add(r[20])
    }
    const vendors={0x41:'roland',0x42:'korg',0x43:'yamaha',0x47:'akai'}
    return ids.size===1?vendors[[...ids][0]]||'dark':'dark'
  }
  function s1k(){
    const d=create()
    rename(d,'S1K Enhanced')
    s1kControls.forEach(([cc,label],i)=>{
      const r=record(d,i+1)
      rename(r,label)
      assign(r,0,cc)
    })
    return d
  }
  // DW-8000 parameter numbers are decimal. B1, AF and AE are Kenton
  // commands for start of SysEx, scaled slider value and end of SysEx.
  const dwControls=[
    [15,'Cutoff',63],[16,'Resonance'],[19,'Filter EG'],
    [20,'VCF Attack'],[21,'VCF Decay'],[22,'VCF Break'],
    [23,'VCF Slope'],[24,'VCF Sustain'],[25,'VCF Release'],
    [27,'VCA Attack'],[28,'VCA Decay'],[31,'VCA Sustain'],[32,'VCA Release'],
    [41,'Delay Time',7],[43,'Delay Feedback',15],[46,'Delay Level',15]
  ]
  function dw8000(channel=2){
    if(!Number.isInteger(channel)||channel<1||channel>16) throw Error('Invalid Korg MIDI channel.')
    const d=create()
    rename(d,'DW8000 Play')
    const prefix=[0xb1,0x42,0x30+channel-1,3,0x41]
    dwControls.forEach(([parameter,label,max=31],i)=>{
      const r=record(d,i+1)
      rename(r,label)
      r.set([0,max,0,...prefix,parameter,0xaf,0xae],16)
    })
    const waves=['Sawtooth','Pulse','Acoustic Piano','Electric Piano','Hard E Piano','Clavinet','Organ','Brass',
      'Saxophone','Violin','Acoustic Guitar','Dist Guitar','Electric Bass','Digital Bass','Bell','Sine']
    waves.forEach((label,i)=>{
      const r=record(d,i+17)
      rename(r,label)
      r.set([255,i,0,...prefix,8,i,0xae],16)
    })
    return d
  }
  function dwMapping(r){
    if(r[19]===0xb1&&r[20]===0x42&&(r[21]&240)===48&&r[22]===3&&r[23]===65&&r[26]===0xae&&r[27]===255)
      return {channel:r[21]-47,parameter:r[24],value:r[25]}
  }
  // Two ID 08 program replies must agree on the complete header. Check every
  // record against a separate single request before exposing the combined data.
  function pairedRead(base){
    slot(base,8)
    if(base%2) throw Error('Start with an even MIDI address.')
    const combined=new Uint8Array(3136)
    let step=0
    const control=()=>step===2?96:step-3
    function next(){
      if(step<2) return request(base+step,8)
      if(step<51) return Uint8Array.of(...header(8),16,64,base,control(),247)
      return null
    }
    function accept(b){
      if(step>=51) throw Error('Read already finished.')
      if(step<2){
        const p=decode(b)
        if(b[4]!==8||p.slot!==base+step) throw Error('Unexpected program reply.')
        if(step===0) combined.set(record(p.data,0))
        else if(!matches(p.data,record(combined,0)))
          throw Error('Different headers at '+base+' and '+(base+1)+'. Read each address in 8-slider mode.')
        for(let group=0;group<3;group++){
          const start=64+group*512
          combined.set(p.data.subarray(start,start+512),64+group*1024+step*512)
        }
      }else{
        if(b.length!==137||!matches(b,[...header(8),64,base,control()])||b[136]!==247)
          throw Error('Unexpected single-control reply.')
        const expected=record(combined,step-2)
        if(!expected.every((v,i)=>b[8+2*i]===(v&15)&&b[9+2*i]===(v>>4)))
          throw Error('Mismatch at control '+control()+'. No profile loaded.')
      }
      step++
      return step===51?combined:null
    }
    return {next,accept,get progress(){return step}}
  }
  function thruPort(port,channel,onSend){
    // Track only notes and pedals forwarded by this bridge. A channel-wide
    // panic would also silence notes from a sequencer sharing the output.
    const held=new Map()
    function release(){
      for(const {off,count} of held.values()){
        for(let i=0;i<count;i++) port.send(off)
      }
      held.clear()
    }
    function send(input){
      const status=input[0],type=status&240
      let b=input
      if(channel&&status>=128&&status<240){
        b=Uint8Array.from(input)
        b[0]=type|(channel-1)
      }
      port.send(b)
      const ch=b[0]&15
      if(type===144||type===128){
        const key=ch*128+b[1]
        const count=(held.get(key)?.count||0)+(type===144&&b[2]>0?1:-1)
        if(count>0) held.set(key,{off:Uint8Array.of(128|ch,b[1],0),count})
        else held.delete(key)
      }else if(type===176&&[64,66,69].includes(b[1])){
        const key=2048+ch*128+b[1]
        if(b[2]>=64) held.set(key,{off:Uint8Array.of(b[0],b[1],0),count:1})
        else held.delete(key)
      }else if(type===176&&[120,121,123].includes(b[1])){
        for(const [key,{off}] of held){
          if((off[0]&15)===ch&&((key>=2048)===(b[1]===121))) held.delete(key)
        }
      }
      onSend?.(b)
    }
    return {send,release,name:port.name,setChannel(next){
      if(next!==channel){release();channel=next}
    }}
  }
  function route(b,output){
    if(matches(b,header(8))||matches(b,header(9))) return 'studio'
    if(output){output.send(b);return 'thru'}
    return 'input'
  }
  return {request,decode,encode,open,midi,record,name,rename,assign,mapping,create,route,pairedRead,s1k,s1kControls,thruPort,profileTheme,dw8000,dwMapping}
})()
if(typeof module!=='undefined') module.exports=Studio

