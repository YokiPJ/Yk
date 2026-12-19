import assert from 'node:assert/strict';
import * as T from 'three';
import {gameState as g} from '../src/core/gameState.js';
import {profiles,warning,impact,distance,direction,chain,advanceDodge,clearLine} from '../src/combat/rhythm.js';
import {signal,progress,interrupt} from '../src/combat/cues.js';
import {buildImprovedRig} from '../src/player/characterModels.js';
import {updateEntityAnimation} from '../src/player/characterAnimator.js';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y);
const point={x:10,z:10};
const target={x:9,z:9};
const p={...point};
for(const [i,n] of [1,2,3,1].entries())assert.equal(chain(p,target,i*.63),n);
assert.equal(chain(p,target,5),1);
assert.equal(chain(p,{},5.1),1);
const dir=direction({P:p,keys:{w:1},yaw:Math.PI/2});
near(dir.x,-1);near(dir.z,0);
const back=direction({P:p,keys:{},yaw:0,tgt:target});
assert.ok(back.x>0&&back.z>0);
for(const fps of [20,30,60,120]){
 const a={...point,dash:{t:0,...dir}};
 while(a.dash)advanceDodge(a,1/fps,()=>false);
 near(distance(a,p),2.55);
 const b={...point,dash:{t:0,...dir}};
 while(b.dash)advanceDodge(b,1/fps,x=>x<=9&&x>=8.9);
 assert.ok(b.x>9&&b.x<9.08);
}
const grid=Array.from({length:16},()=>new Uint8Array(16));
assert.ok(clearLine(p,{x:14,z:10},grid));
grid[12][10]=1;
assert.ok(!clearLine(p,{x:14,z:10},grid));
g.scene=new T.Scene();
g.getHeightAt=(x,z)=>.3*x-.19*z;
for(const k in profiles){
 const enemy={...target,k};
 const w=enemy.wind=warning(enemy,p);
 assert.equal(impact(w,p),'hit');
 assert.equal(impact(w,{...p,evade:.1}),'dodge');
 assert.equal(impact(w,{x:20,z:20}),'miss');
 signal(w);
 for(const f of [1,.75,.2,0]){
  w.left=f*w.time;progress(w);
  for(const obj of w.group.children){
   const a=obj.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    const x=w.x+a.getX(i)*w.radius,z=w.z-a.getY(i)*w.radius;
    near(a.getZ(i)+w.group.position.y,g.getHeightAt(x,z)+.092);
   }
  }
 }
 interrupt(enemy);
 assert.equal(g.scene.children.length,0);
}
for(const role of ['knight','ranger','mage','druid','sage','blacksmith',...Object.keys(profiles)]){
 const actor={kind:'p',mesh:buildImprovedRig({role}),hp:3,x:0,z:0};
 for(const [state,changes] of [['wind',{wind:{left:.3,time:.75}}],['stun',{wind:null,st:{stun:1}}],['dodge',{st:{},dash:{t:.15}}],['attack',{dash:null,action:'echo',at:.6}],['idle',{at:0}]]){
  Object.assign(actor,changes);
  for(let i=0;i<14;i++)updateEntityAnimation(actor,1/60);
  assert.equal(actor.animator.state,state);
  actor.mesh.updateMatrixWorld();
  actor.mesh.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
 }
}
console.log('OK • Eco, direção, colisão em 4 taxas de quadros, 5 avisos em declive, interrupção e poses da V9.');
