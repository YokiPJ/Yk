import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {bank,RATE,renderSound} from '../src/resonance/bank.js';
const root='Sons_V10',labels={combat:'Combate',world:'Ambiente',ui:'Interface'};
const index=['HINÁRIA 10 • RESSONÂNCIA','WAV PCM • Mono • 16 bits • '+RATE+' Hz','O jogo aplica volume, panorama e reverberação em tempo real.',''];
for(const [key,{bus,label}] of Object.entries(bank)){
 const folder=join(root,labels[bus]);
 mkdirSync(folder,{recursive:true});
 const a=renderSound(key),n=a.length*2;
 const b=Buffer.alloc(44+n);
 b.write('RIFF');b.writeUInt32LE(n+36,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(RATE,24);b.writeUInt32LE(RATE*2,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n,40);
 for(let i=0;i<a.length;i++){
  assert.ok(Number.isFinite(a[i])&&Math.abs(a[i])<1);
  b.writeInt16LE(Math.round(a[i]*32767),44+i*2);
 }
 const name=label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_');
 const file=join(folder,key+'_'+name+'.wav');
 writeFileSync(file,b);assert.ok(readFileSync(file).equals(b));
 index.push([labels[bus],key,label,(a.length/RATE).toFixed(3)+' s'].join('   |   '));
}
writeFileSync(join(root,'INDICE.txt'),index.join('\n')+'\n');
console.log('Arquivos de áudio escritos e conferidos:',Object.keys(bank).length);
