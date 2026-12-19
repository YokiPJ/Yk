import assert from 'node:assert/strict';
import {gameState as g} from '../src/core/gameState.js';
import {generateWorld,findPath,inSafeZone} from '../src/world/world.js';
import {importCapital,parseJourney} from '../src/core/journey.js';
import {walks} from '../src/world/residents.js';
import {districts,cityBridges,OFFSET} from '../src/world/capital.js';
import {SPAWN_ZONES} from '../src/combat/combat.js';
import {createQuestSystem} from '../src/quest/questSystem.js';
import {QUESTS} from '../src/quest/questData.js';
import {registerRoyal,buildRoyal,animateRoyal} from '../src/world/royal.js';
import * as T from 'three';
generateWorld();
const t=g.town;
g.P={x:34,z:35,tx:34,tz:35};g.ents=[g.P,{tx:40,tz:29},{tx:14,tz:14}];
assert.equal(t.homes.length,41);
assert.equal(t.towers.length,18);
assert.equal(t.gates.length,4);
assert.equal(t.buildings.length,8);
assert.equal(cityBridges.length,5);
const free=(x,z)=>g.RC[x*g.W+z]&&!g.B[x][z];
function route(x,z){
 assert.ok(free(x,z),[x,z].join(','));
 const path=findPath(34,35,x,z,g.P);
 assert.ok(path,'Rota para '+[x,z]);
 let a=34,b=35;
 for(const [u,v] of path){
  assert.ok(free(u,v)&&free(u,b)&&free(a,v));a=u;b=v;
 }
 return path;
}
for(const [,x,z] of districts)assert.ok(route(x,z).every(([a,b])=>inSafeZone(a,b)));
for(const h of t.homes)route(...h.door);
for(const {x,z,vertical} of t.gates){
 route(x,z);const u=x+vertical,v=z+1-vertical;route(u,v);assert.ok(!inSafeZone(u,v));
}
for(const z of cityBridges)for(let x=48;x<=50;x++){
 assert.equal(g.G[x][z],4);route(x,z);
}
for(const [x,z,u,v] of walks)for(let j=0;j<=50;j++)assert.ok(free(Math.round(x+(u-x)*j/50),Math.round(z+(v-z)*j/50)));
for(const zone of SPAWN_ZONES){
 let count=0;
 for(let x=zone.x0;x<=zone.x1;x++)for(let z=zone.z0;z<=zone.z1;z++)
  if(free(x,z)&&zone.zn.includes(g.ZN[x][z])&&!inSafeZone(x,z))count++;
 assert.ok(count>=zone.n,zone.k);
}
const geo={};registerRoyal(geo);
g.scene=new T.Scene();
const place=(model,x,z,y=0)=>{model.position.set(x,y,z);g.scene.add(model);return model};
buildRoyal(g,place,place);
assert.equal(t.people.length,37);assert.equal(t.boats.length,5);
for(let i=0;i<120;i++){g.t=i*.05;animateRoyal(g,.05)}
for(const p of t.people)assert.ok(free(p.x,p.z));
const geometries=new Set(Object.values(geo));
g.scene.traverse(m=>{if(m.geometry)geometries.add(m.geometry)});
for(const mesh of geometries)assert.ok(mesh.attributes.position.array.every(Number.isFinite));
const progress=createQuestSystem(QUESTS);progress.talk('bram','hi');progress.talk('bram','sim');progress.emit('kill',{k:'rat'});
const original={version:1,time:Date.now(),places:['Vila de Vilarrubra','Farol das Marés'],chests:['Tesouro da Caverna'],quests:progress.serialize(),seals:[7,8],
 fog:btoa('a'.repeat(128*128)),player:{cls:'so',sk:0,lv:4,xp:183,gold:259,ar:0,bonus:0,rl:0,hp:80,mana:145,cds:[0,0,0],rc:0,tx:16,tz:15}};
const mage=importCapital(JSON.stringify(original));
assert.deepEqual(mage.player,{...original.player,tx:34,tz:35});
for(const key of ['places','chests','quests','seals'])assert.deepEqual(mage[key],original[key]);
assert.deepEqual(parseJourney(JSON.stringify(mage),g.W),mage);
assert.equal(atob(mage.fog).charCodeAt(35*g.W+34),240);
original.player.tx=79;original.player.tz=17;
const far=importCapital(JSON.stringify(original));
assert.equal(far.player.tx,79+OFFSET);assert.equal(far.player.tz,17+OFFSET);
assert.equal(atob(far.fog)[far.player.tz*g.W+far.player.tx],'a');
console.log('OK • Vilarrubra Real • 41 imóveis, 18 torres, 4 portões, 5 pontes, 37 moradores, 11 rotas e migração da V11.');
