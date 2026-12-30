const S=require('../src/studio')
const reference=S.s1k()
function half(bank){
  const data=S.create(8)
  data.set(S.record(reference,0))
  for(let g=0;g<3;g++)for(let i=0;i<8;i++)
    S.record(data,1+g*8+i).set(S.record(reference,1+g*16+bank*8+i))
  return Buffer.from(S.encode(data,2+bank))
}
module.exports={left:half(0),right:half(1),reference,expected:Buffer.from(S.encode(reference,2))}
