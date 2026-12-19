// Export the same geometry and joint poses as the in-game V9 collection.
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {generateWorld} from '../src/world/world.js';
import {catalogue} from '../src/assets/catalogue.js';
import {updateEntityAnimation,gaitRate} from '../src/player/characterAnimator.js';
import assert from 'node:assert/strict';

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
};
const out='Modelos_3D_V9';
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_');
const writer=new GLTFExporter(), loader=new GLTFLoader();
const fps=30;
function clip(title,nodes,duration,pose,loop=true){
  const frames=Math.round(fps*duration),times=[];
  const keys=nodes.map(node=>({node,position:[],rotation:[]}));
  for(let i=0;i<=frames;i++){
    pose(i/frames);
    times.push(i/fps);
    for(const {node,position,rotation} of keys){
      position.push(...node.position.toArray());rotation.push(...node.quaternion.toArray());
    }
  }
  const tracks=[];
  for(const {node,position,rotation} of keys){
    if(loop){
      position.splice(-3,3,...position.slice(0,3));
      const first=rotation.slice(0,4);
      const dot=first.reduce((sum,n,i)=>sum+n*rotation.at(-4+i),0);
      rotation.splice(-4,4,...first.map(v=>dot<0?-v:v));
    }
    tracks.push(new T.VectorKeyframeTrack(node.uuid+'.position',times,position),
      new T.QuaternionKeyframeTrack(node.uuid+'.quaternion',times,rotation));
  }
  return new T.AnimationClip(title,-1,tracks);
}
function clips(root){
  const rig=root.userData.r;
  if(rig){
    const nodes=[rig.unit,rig.head,...rig.legs,rig.armL,rig.armR,rig.tail,rig.cape,rig.weapon].filter(Boolean);
    const rest=nodes.map(n=>[n.position.clone(),n.quaternion.clone()]);
    const reset=()=>nodes.forEach((n,i)=>{n.position.copy(rest[i][0]);n.quaternion.copy(rest[i][1])});
    const animations=[];
    rig.sit=false;
    for(let [name,speed,duration] of [['Repouso',0,2.73],['Caminhada',2,1.1],['Corrida',4.4,.5],['Acao',0,.69],['Impacto',0,.46],['Queda',0,1.03],['Esquiva',0,.54],['Preparo',0,.76],['Atordoado',0,1.3],['Eco',0,.8]]){
      reset();
      const actor={mesh:root,kind:'p',hp:10,spd:speed,x:0,z:0,fl:0,at:0};
      for(let i=0;i<18;i++)updateEntityAnimation(actor,1/fps);
      if(speed){
        const stride=gaitRate(rig.role);
        duration=2*Math.PI/(stride*speed);
      }
      animations.push(clip(name,nodes,duration,t=>{
        if(name==='Acao'||name==='Eco'){
          actor.action=name==='Eco'?'echo':'basic';
          actor.at=Math.max(0,1-t*duration/(name==='Eco'?.53:.41));
        }
        if(name==='Esquiva')actor.dash=t*duration<.28?{t:t*duration}:null;
        if(name==='Preparo')actor.wind={time:1,left:1-t};
        if(name==='Atordoado')actor.st={stun:1};
        if(name==='Impacto')actor.fl=Math.max(0,.18-t*duration);
        if(name==='Queda')actor.hp=0;
        updateEntityAnimation(actor,1/fps);
      },!['Queda','Preparo'].includes(name)));
    }
    reset();
    return animations;
  }
  const rotor=root.getObjectByName('Velas'), lid=root.getObjectByName('Tampa');
  if(rotor)return [clip('Girar',[rotor],8,t=>{rotor.rotation.z=t*2*Math.PI})];
  if(lid){
    const anim=clip('Abrir',[lid],.67,t=>{lid.rotation.x=-1.2*(1-2.5*(1-t)**3+1.5*(1-t)**2)},false);
    lid.rotation.x=0;return [anim];
  }
  return [];
}

generateWorld();
const list=catalogue(), metadata=[];
let animationCount=0;
for(const [i,{build,category,title}] of list.entries()){
  const folder=join(out,clean(category));
  mkdirSync(folder,{recursive:true});
  const root=build(), animations=clips(root);
  root.name=title;
  root.getObjectByName('Sombra')?.removeFromParent();
  let count=0;
  root.traverse(m=>{
    m.userData={};
    if(m!==root)m.name=clean(m.name||'Parte')+'_'+(++count);
    if(m.material?.isMeshLambertMaterial){
      const a=m.material;
      m.material=new T.MeshStandardMaterial({color:a.color,vertexColors:a.vertexColors,
        side:a.side,roughness:.86,metalness:0,emissive:a.emissive});
    }
  });
  const bytes=await writer.parseAsync(root,{binary:true,animations,trs:true});
  const file=join(folder,String(i+1).padStart(2,'0')+'_'+clean(title)+'.glb');
  writeFileSync(file,new Uint8Array(bytes));
  const raw=readFileSync(file);
  const gltf=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
  assert.equal(gltf.animations.length,animations.length);
  const mixer=new T.AnimationMixer(gltf.scene);
  for(const motion of gltf.animations){
    assert.ok(motion.validate());
    mixer.clipAction(motion).play();mixer.setTime(motion.duration*.41);mixer.stopAllAction();
  }
  const bounds=new T.Box3().setFromObject(gltf.scene);
  assert.ok(!bounds.isEmpty() && bounds.min.toArray().concat(bounds.max.toArray()).every(Number.isFinite));
  animationCount+=animations.length;
  metadata.push([file,title,animations.map(a=>a.name).join(', ')].join('   |   '));
}
writeFileSync(join(out,'INDICE.txt'),'HINÁRIA V9 • '+list.length+' modelos em glTF 2.0 binário\n\n'+
 'Modelos em escala de jogo. Eixo Y para cima. Cores por vértice. As animações usam transformações dos grupos articulados.\n'+
 'Abra os arquivos em um visualizador compatível com GLB, como o Blender.\n\n'+metadata.join('\n')+'\n');
console.log('GLB verificados por reimportação:',list.length,'modelos e',animationCount,'animações');
