import assert from 'node:assert/strict';
import {gameState as g} from '../src/core/gameState.js';
import {generateWorld,findPath,inSafeZone} from '../src/world/world.js';
import {gates,realms,routes} from '../src/world/realms.js';
import {migrateJourney,parseJourney} from '../src/core/journey.js';
import {createQuestSystem} from '../src/quest/questSystem.js';
import {QUESTS} from '../src/quest/questData.js';
import {addScenery,landmarks} from '../src/world/scenery.js';
generateWorld();
assert.equal(g.W,248);
assert.ok(g.LM.length>=50,'Mega-Archipelago landmarks');
assert.ok(g.CH.length>=25,'Mega-Archipelago chests');
assert.equal(new Set(g.CH.map(c=>c.n)).size,g.CH.length);
assert.equal(new Set(g.LM.map(l=>l.n)).size,g.LM.length);
const safe=(x,z)=>g.RC[x*g.W+z]&&!g.B[x][z];
let crossings=0;
for(let x=0;x<g.W;x++)for(let z=0;z<g.W;z++){
 assert.ok(Number.isFinite(g.getHeightAt(x,z)));
 const t=g.G[x][z];
 if(t===3||t===15)assert.ok(g.B[x][z]);
 if(t===4&&g.ZN[x][z]>=7){assert.ok(safe(x,z));crossings++}
}
assert.ok(crossings>0);
for(const c of g.CH){
 assert.ok(g.B[c.x][c.z]);
 assert.ok([[0,1],[0,-1],[1,0],[-1,0]].some(([u,v])=>safe(c.x+u,c.z+v)),c.n);
}
for(const l of g.LM)assert.ok(safe(l.x,l.z),l.n);
for(const r of gates){
 assert.ok(inSafeZone(r.x,r.z));
 assert.ok(safe(r.x,r.z+1));
 assert.ok(findPath(34,35,r.x,r.z)?.length,r.name);
}
for(const r of realms){
 assert.equal(g.ZN[r.x][r.z],r.id);
 assert.equal(g.ZN[r.bx][r.bz],r.id);
 assert.ok(safe(r.bx,r.bz));
 assert.ok(!inSafeZone(r.bx,r.bz));
 let x=r.x,z=r.z;
 const path=findPath(x,z,r.bx,r.bz);
 assert.ok(path.length<75);
 for(const [u,v] of path){
  assert.ok(safe(u,v)&&safe(x,v)&&safe(u,z));
  x=u;z=v;
 }
}
for(const path of routes)for(const [x,z] of path)assert.ok(safe(x,z)||g.CH.some(c=>c.x===x&&c.z===z),[x,z].join(','));
const geometries={};
addScenery(geometries);
const check=geo=>assert.ok(geo.attributes.position.array.every(Number.isFinite));
for(const geo of Object.values(geometries))check(geo);
landmarks(g,m=>check(m.children[0].geometry),m=>m);
assert.equal(g.portals.length,9);
const pattern=String.fromCharCode(...Array.from({length:4096},(_,i)=>i%239));
const data={version:1,time:Date.now(),quests:createQuestSystem(QUESTS).serialize(),places:['Vila de Vilarrubra'],chests:['Altar Esquecido'],
 player:{cls:'dr',sk:3,lv:2,xp:15,gold:75,ar:1,rl:1,bonus:3,hp:42,mana:33.8,cds:[1,2,0],rc:4,tx:16,tz:10},fog:btoa(pattern)};
const migrated=migrateJourney(JSON.stringify(data),128);
assert.deepEqual(migrated.player,data.player);
assert.deepEqual(migrated.quests,data.quests);
const fog=atob(migrated.fog);
for(let z=0;z<128;z++)for(let x=0;x<128;x++)
 assert.equal(fog.charCodeAt(x+128*z),x<64&&z<64?pattern.charCodeAt(x+64*z):240);
const parse=seals=>parseJourney(JSON.stringify({...migrated,seals}),128);
assert.ok(parse([7,9]));assert.ok(parse([7,8,9,10,11]));
for(const bad of [[7,7],[0],[11],[12],42])assert.equal(parse(bad),null);
console.log('OK • Atlas V13 Mega-Arquipélago •',g.RC.reduce((s,i)=>s+i),'casas acessíveis,',crossings,'casas de travessia,',g.LM.length,'locais,',g.CH.length,'baús, 8 mega-ilhas e importação de progresso.');
