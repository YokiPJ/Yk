import assert from 'node:assert/strict';
import {Box3,Scene} from 'three';
import {SKINS,CLASSES,applyAppearance} from '../src/player/player.js';
import {gameState as g} from '../src/core/gameState.js';
import {parseJourney} from '../src/core/journey.js';
import {Q} from '../src/quest/quests.js';
import {disposeActor} from '../src/player/characterModels.js';
import {updateEntityAnimation} from '../src/player/characterAnimator.js';
import {portraits} from '../src/player/portraits.js';
import {travelers} from '../src/player/anime.js';

assert.deepEqual(SKINS.slice(13).map(s=>s.id),['moon','sun','fox','tide','bloom','crow','naruto','luffy','goku','zoro','sasuke','jotaro']);
assert.equal(portraits.length,travelers.length);
assert.ok(portraits.every(p=>p.startsWith('data:image/webp;base64,')));
g.scene=new Scene();
g.getHeightAt=()=>0;
const p={x:12,z:12,tx:12,tz:12,cls:'dr',sk:0,ar:0,lv:2,hp:30,xp:14,mana:15,cds:[0,0,0],rc:0,
 gold:120,bonus:0,rl:0,kind:'p',fl:0,at:0,spd:0,mesh:new Scene()};
const save={time:Date.now(),version:1,quests:Q.serialize(),places:[],chests:[],fog:btoa('a'.repeat(168*168))};
for(let sk=0;sk<=SKINS.length;sk++){
 const serialized=JSON.stringify({...save,player:{...p,mesh:undefined,sk}});
 const data=parseJourney(serialized,168);
 if(sk<SKINS.length)assert.equal(data.player.sk,sk);
 else assert.equal(data,null);
}
let maxTris=0,maxParts=0;
for(const cls of Object.keys(CLASSES)){
 for(let sk=13;sk<SKINS.length;sk++){
  Object.assign(p,{cls,sk,ar:(sk-13)%4,at:0,hp:30,spd:0});
  applyAppearance(p);
  const mesh=p.mesh,r=mesh.userData.r;
  assert.equal(mesh.name,SKINS[sk].n);
  assert.equal(g.scene.children.length,1);
  assert.equal(r.role,({dr:'druid',so:'mage',pa:'ranger',kn:'knight'})[cls]);
  assert.ok(r.weapon&&r.legs.length===2);
  let tris=0,parts=0;
  mesh.traverse(m=>{
   if(!m.isMesh)return;
   parts++;
   const geo=m.geometry;
   tris+=(geo.index||geo.attributes.position).count/3;
   for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite));
  });
  maxTris=Math.max(tris,maxTris);maxParts=Math.max(maxParts,parts);
  for(const [state,spd,at,hp,dash] of [['idle',0,0,30],['walk',1,0,30],['run',5,0,30],
   ['attack',0,.5,30],['dodge',0,0,30,{t:.125}],['death',0,0,0]]){
   Object.assign(p,{spd,at,hp,dash});
   for(let i=0;i<10;i++)updateEntityAnimation(p,.033);
   const box=new Box3().setFromObject(mesh,true);
   if(sk>=19){
    const expected={
     19:['Naruto','Bandana e cabelo'],
     20:['Luffy','Chapéu de palha'],
     21:['Goku','Cabelo Saiyajin'],
     22:['Zoro','Cabelo Marimo'],
     23:['Sasuke','Cabelo Uchiha'],
     24:['Jotaro','Quepe e cabelo'],
    }[sk];
    assert.ok(r.expression);
    assert.ok(mesh.getObjectByName(expected[1]));
    assert.equal(mesh.name,expected[0]);
    assert.equal(r.expression.face.material.map,state==='idle'?r.expression.resting:r.expression.active);
   }
   assert.equal(p.animator.state,state);
   assert.equal(p.animator.rig,r);
   assert.ok([...box.min,...box.max].every(Number.isFinite));
  }
  assert.equal(p.gold,120);
  assert.equal(p.xp,14);
 }
}
p.sk=0;applyAppearance(p);
assert.equal(g.scene.children.length,1);
disposeActor(p.mesh);
console.log('OK • 8 viajantes × 4 classes, 6 poses, saves, até '+maxTris+' triângulos e '+maxParts+' partes por herói.');
