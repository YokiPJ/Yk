import {Box3} from 'three';
import assert from 'node:assert/strict';
import {generateWorld} from '../src/world/world.js';
import {catalogue} from '../src/assets/catalogue.js';
import {updateEntityAnimation} from '../src/player/characterAnimator.js';

generateWorld();
const list=catalogue();
assert.equal(list.length,52);
assert.equal(new Set(list.map(m=>m.title)).size,list.length);
const counts={};
for(const {category,title,build} of list){
  counts[category]=(counts[category]||0)+1;
  const mesh=build();
  mesh.traverse(m=>{
    if(!m.isMesh)return;
    const {position,normal,color}=m.geometry.attributes;
    assert.ok(position.count>0 && position.count===normal.count,title);
    for(const attr of [position,normal,color].filter(Boolean))assert.ok(attr.array.every(Number.isFinite),title);
    for(let i=0;i<normal.count;i++){
      const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));
      assert.ok(Math.abs(length-1)<.001,title+' • normal inválida');
    }
  });
  function checkBounds(){
    const box=new Box3().setFromObject(mesh,true);
    assert.ok(!box.isEmpty() && [...box.min,...box.max].every(Number.isFinite),title);
  }
  checkBounds();
  if(['Personagens','Monstros'].includes(category)){
    assert.ok(mesh.userData.r?.legs.length>=2,title);
    const actor={mesh,kind:'p',hp:10,spd:0,x:0,z:0,fl:0,at:0};
    for(const [spd,at,fl,hp,state] of [[0,0,0,10,'idle'],[2,0,0,10,'walk'],[5,0,0,10,'run'],[0,.5,0,10,'attack'],[0,0,.12,10,'damage'],[0,0,0,0,'death']]){
      Object.assign(actor,{spd,at,fl,hp});
      for(let i=0;i<12;i++)updateEntityAnimation(actor,1/30);
      assert.equal(actor.animator.state,state,title);
      checkBounds();
    }
  }
}
assert.deepEqual(counts,{Personagens:6,Monstros:5,'Construções':12,'Cenário':29});
console.log('OK • 52 modelos, 11 personagens e criaturas em 6 estados de animação.');
