import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {webFiles,publicFile} from '../tools/web-assets.mjs';

const entries=[...webFiles()];
for(const file of ['src/package.json','server.js','../index.html','.env','tools/build-web.mjs',
 'vendor/secret.js','assets/../index.html','assets/.tmp/a.jpg','assets/a.json','src/password.js','APK_GERADO/HINARIA_V12_DEBUG.apk']){
 assert.equal(publicFile(file),null,file);
}
const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']});
try{
 const [text]=await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Servidor indisponível')})]);
 const url='http://127.0.0.1:'+String(text).match(/localhost:(\d+)/)[1]+'/';
 const get=(path,opts)=>fetch(url+path,opts);
 const first=await get('');
 assert.equal(first.status,200);
 assert.doesNotMatch(await first.text(),/https?:\/\//);
 for(const key of ['%2e%2e%2fpackage.json','src%5cmain.js','%00','%E0','src/package.json','package.json','.env','vendor/../server.js']){
  assert.equal((await get(key)).status,404,key);
 }
 assert.equal((await get('',{method:'POST'})).status,405);
 for(const [key,type] of [['src/ui/journal.css','text/css'],['vendor/three.module.js','text/javascript'],
  [entries.find(x=>x.key.endsWith('.wav'))?.key,'audio/wav'],[entries.find(x=>x.key.endsWith('.glb'))?.key,'model/gltf-binary']]){
  if(!key)continue;
  const head=await get(key+'?v=12',{method:'HEAD'});
  assert.equal(head.status,200,key);
  assert.ok(head.headers.get('content-type').startsWith(type),key);
  assert.equal((await head.arrayBuffer()).byteLength,0);
  const part=await get(key,{headers:{Range:'bytes=0-3'}});
  assert.equal(part.status,206);
  assert.equal((await part.arrayBuffer()).byteLength,4);
 }
 assert.equal((await get('index.html',{headers:{Range:'bytes=9-1'}})).status,416);
 console.log('OK • Servidor local, tipos, intervalos, bloqueios e '+entries.length+' arquivos públicos.');
}finally{child.kill()}
