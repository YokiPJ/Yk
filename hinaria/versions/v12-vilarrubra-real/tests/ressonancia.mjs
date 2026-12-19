import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {gameState as g} from '../src/core/gameState.js';
import {bank,renderSound,RATE} from '../src/resonance/bank.js';
import {prefs} from '../src/resonance/audio.js';
import {Effects,hues} from '../src/resonance/effects.js';
import {groups} from '../src/ui/audition.js';
import {signal,progress,interrupt} from '../src/combat/cues.js';
import {warning} from '../src/combat/rhythm.js';
const keys=Object.keys(bank),digest=new Set();
assert.deepEqual(groups.flatMap(x=>x[2]).sort(),keys.sort());
for(const name of keys){
 const data=renderSound(name);
 assert.ok(data.length>RATE*.05&&data.length<=RATE*3,name);
 assert.ok(data.every(Number.isFinite));
 const peak=data.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
 assert.ok(peak>.03&&peak<.98,name+' peak '+peak);
 assert.ok(Math.abs(data.at(-1))<.003&&Math.abs(data[0])<.003,name+' release');
 digest.add(createHash('sha256').update(data).digest('hex'));
}
assert.equal(digest.size,keys.length);
const scene=g.scene=new T.Scene(),camera=new T.PerspectiveCamera();
camera.position.set(4,7,9);camera.lookAt(0,0,0);
g.getHeightAt=(x,z)=>.1*x+.15*z;
const fx=new Effects(scene,g.getHeightAt);
const p={x:2.5,z:1},t={x:1,z:1,k:'troll'};
const check=()=>{
 for(const batch of [fx.b.lit,fx.b.base]){
  assert.equal(batch.n%3,0);
  assert.equal(batch.n,batch.geo.drawRange.count);
  for(const a of Object.values(batch.geo.attributes)){
   const end=batch.n*a.itemSize;
   for(let i=0;i<end;i++)if(!Number.isFinite(a.array[i]))throw Error('Non-finite VFX vertex');
  }
 }
};
for(const density of ['low','normal','high','reduced']){
 g.reduce=density==='reduced';prefs.density=density;
 for(const name of Object.keys(hues)){
  if(name==='dust')assert.ok(['stone','grass','wood','sand'].every(k=>bank[k]));
  else assert.ok(bank[name],name);
  fx.emit(name,p,t,2,{path:[p,t]});
  let rendered=false;
  for(let i=0;i<36;i++){
   fx.render(.05,camera);check();
   rendered ||= fx.b.base.n+fx.b.lit.n>0;
  }
  if(!g.reduce)assert.ok(rendered,name);
  assert.equal(fx.events.length,0,name);
  assert.equal(fx.b.base.n+fx.b.lit.n,0);
 }
}
g.reduce=false;prefs.density='high';
for(const cls of ['kn','pa','so','dr'])for(let j=0;j<3;j++){
 const k=cls+j;assert.ok(hues[k]&&bank[k]);fx.emit(k,p,t,2);
}
t.wind=warning(t,p);signal(t.wind);
for(let j=0;j<15;j++){
 t.wind.left-=.05;progress(t.wind);
 fx.render(.05,camera);check();
 for(const layer of t.wind.group.children)assert.ok(layer.renderOrder>fx.b.lit.mesh.renderOrder);
}
interrupt(t);
for(let j=0;j<155;j++)fx.emit('so1',p,t,2);
assert.equal(fx.events.length,48);
fx.render(.05,camera);check();
assert.equal(scene.children.length,2);
fx.dispose();assert.equal(scene.children.length,0);
console.log('OK • '+keys.length+' sons, '+Object.keys(hues).length+' efeitos, 12 poderes simultâneos, quatro modos e descarte.');
