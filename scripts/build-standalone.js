'use strict'
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const name='KentonControlFreakEditor.html'
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n')
let html=read('src/editor.html.in')
for(const file of ['src/studio.css','src/studio.js','src/app.js']){
  const css=file.endsWith('.css')
  const tag=css?'style':'script'
  const marker=css?'<link rel="stylesheet" href="'+file+'">':'<script src="'+file+'"></script>'
  const source=read(file)
  if(html.split(marker).length!==2||source.toLowerCase().includes('</'+tag)) throw Error('Cannot inline '+file)
  html=html.replace(marker,()=>'<'+tag+' data-source="'+file+'">\n'+source+'\n</'+tag+'>')
}
if(/<script[^>]*\ssrc=|<link[^>]*stylesheet|@import\s|url\(/i.test(html.replace(/<script[\s\S]*?<\/script>/gi,s=>s.split('>')[0]+'>'))) throw Error('External resource found')
// Keep previously shared download links and the release asset identical.
for(const folder of ['','assets/standalone','dist']){
  const dir=path.join(root,folder)
  fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(path.join(dir,name),html)
}
console.log('Built '+name,Buffer.byteLength(html),'bytes')
